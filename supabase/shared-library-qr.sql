-- V3.2 · Một QR chung để chọn tủ, sau đó tra cứu tài liệu.
-- Chạy trên cơ sở dữ liệu đã có schema/migration v3.
-- Có thể chạy lại: không sửa sách, vị trí hoặc các mã QR đã được cấp.
-- Mã QR chung được tạo lần đầu từ trang quản trị, không được ghi sẵn trong mã nguồn.
BEGIN;

DO $requirements$
BEGIN
  IF to_regclass('public.cabinets') IS NULL OR to_regclass('public.books') IS NULL
     OR to_regclass('public.locations') IS NULL OR to_regclass('public.doc_types') IS NULL
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'cabinets' AND column_name = 'floor_count')
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'books' AND column_name = 'quantity') THEN
    RAISE EXCEPTION 'Cần chạy schema.sql hoặc migration-v3.sql trước khi bổ sung QR chung.';
  END IF;
END;
$requirements$;

-- Không phụ thuộc vào một tủ cụ thể: đổi/xếp lại sách không làm thay mã QR chung.
CREATE TABLE IF NOT EXISTS public.library_qr_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  token_value text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  CONSTRAINT library_qr_token_value_check CHECK (
    (status = 'active' AND token_value IS NOT NULL AND token_value ~ '^[a-f0-9]{64}$'
      AND token_hash = encode(sha256(convert_to(token_value, 'UTF8')), 'hex') AND revoked_at IS NULL)
    OR (status = 'revoked' AND token_value IS NULL AND revoked_at IS NOT NULL)
  )
);

-- Cả ràng buộc và khóa giao dịch bảo đảm chỉ có một QR chung còn hiệu lực.
CREATE UNIQUE INDEX IF NOT EXISTS library_qr_one_active
  ON public.library_qr_tokens ((true)) WHERE status = 'active';
ALTER TABLE public.library_qr_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.library_qr_tokens FROM PUBLIC, anon, authenticated;
-- Máy chủ chỉ đọc trực tiếp; tạo/đổi mã đi qua các RPC nguyên tử bên dưới.
REVOKE ALL ON public.library_qr_tokens FROM service_role;
GRANT SELECT ON public.library_qr_tokens TO service_role;

CREATE OR REPLACE FUNCTION public.library_qr_ensure(p_token text, p_token_hash text, p_actor uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
DECLARE v_token public.library_qr_tokens%ROWTYPE;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$'
     OR p_token_hash IS DISTINCT FROM encode(sha256(convert_to(p_token, 'UTF8')), 'hex') THEN
    RAISE EXCEPTION 'APP:INVALID:Mã QR chung chưa hợp lệ.';
  END IF;
  PERFORM pg_advisory_xact_lock(32032001);
  SELECT * INTO v_token FROM public.library_qr_tokens WHERE status = 'active';
  IF NOT FOUND THEN
    INSERT INTO public.library_qr_tokens(token_hash, token_value, created_by)
      VALUES(p_token_hash, p_token, p_actor) RETURNING * INTO v_token;
  END IF;
  RETURN jsonb_build_object('token', v_token.token_value, 'created_at', v_token.created_at);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.library_qr_rotate(p_token text, p_token_hash text, p_actor uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
DECLARE v_created timestamptz;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$'
     OR p_token_hash IS DISTINCT FROM encode(sha256(convert_to(p_token, 'UTF8')), 'hex') THEN
    RAISE EXCEPTION 'APP:INVALID:Mã QR chung chưa hợp lệ.';
  END IF;
  PERFORM pg_advisory_xact_lock(32032001);
  UPDATE public.library_qr_tokens SET status = 'revoked', revoked_at = now(), token_value = NULL WHERE status = 'active';
  INSERT INTO public.library_qr_tokens(token_hash, token_value, created_by)
    VALUES(p_token_hash, p_token, p_actor) RETURNING created_at INTO v_created;
  RETURN jsonb_build_object('token', p_token, 'created_at', v_created);
END;
$fn$;

-- Không cấp quyền truy cập bằng UUID tủ. Luôn kiểm tra QR chung đang hoạt động trước.
-- Không chọn tủ: chỉ trả thông tin tủ và số lượng, chưa gửi danh mục sách.
-- Đã chọn tủ: chỉ trả sách đã gán đúng tủ và tầng hợp lệ.
CREATE OR REPLACE FUNCTION public.public_library(p_token_hash text, p_cabinet_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
DECLARE v_cabinets jsonb; v_cabinet public.cabinets%ROWTYPE; v_books jsonb;
        v_total_books bigint; v_total_copies bigint; v_unknown bigint;
BEGIN
  IF p_token_hash IS NULL OR p_token_hash !~ '^[a-f0-9]{64}$' OR NOT EXISTS (
    SELECT 1 FROM public.library_qr_tokens WHERE token_hash = p_token_hash AND status = 'active'
  ) THEN RETURN NULL; END IF;

  IF p_cabinet_id IS NULL THEN
    WITH cabinet_counts AS (
      SELECT c.id, c.code, c.name, c.room, c.floor_count,
        count(b.id)::bigint AS book_count, coalesce(sum(b.quantity), 0)::bigint AS copy_count,
        count(b.id) FILTER (WHERE b.quantity IS NULL)::bigint AS unknown_quantity_count
      FROM public.cabinets c
      LEFT JOIN public.locations l ON l.cabinet_id = c.id AND l.level_no BETWEEN 1 AND c.floor_count
      LEFT JOIN public.books b ON b.id = l.book_id AND b.cabinet_id = c.id
      GROUP BY c.id, c.code, c.name, c.room, c.floor_count
    )
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'code', code, 'name', name, 'room', room, 'floor_count', floor_count,
      'book_count', book_count, 'copy_count', copy_count, 'unknown_quantity_count', unknown_quantity_count
    ) ORDER BY code, id), '[]'::jsonb), coalesce(sum(book_count), 0)::bigint,
      coalesce(sum(copy_count), 0)::bigint, coalesce(sum(unknown_quantity_count), 0)::bigint
    INTO v_cabinets, v_total_books, v_total_copies, v_unknown FROM cabinet_counts;
    RETURN jsonb_build_object('cabinets', v_cabinets, 'total_books', v_total_books,
      'total_copies', v_total_copies, 'unknown_quantity_count', v_unknown);
  END IF;

  SELECT * INTO v_cabinet FROM public.cabinets WHERE id = p_cabinet_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id, 'code', b.code, 'title', b.title, 'author', b.author,
    'category', coalesce(d.name, b.category), 'doc_type_id', b.doc_type_id, 'status', b.status,
    'cabinet_id', b.cabinet_id, 'cabinet_code', v_cabinet.code, 'cabinet_name', v_cabinet.name,
    'level_no', l.level_no, 'location', jsonb_build_object('level_no', l.level_no),
    'quantity', b.quantity, 'publication_year', b.publication_year, 'source_group', b.source_group
  ) ORDER BY l.level_no, b.code, b.id), '[]'::jsonb) INTO v_books
  FROM public.books b LEFT JOIN public.doc_types d ON d.id = b.doc_type_id
  JOIN public.locations l ON l.book_id = b.id AND l.cabinet_id = b.cabinet_id
    AND l.level_no BETWEEN 1 AND v_cabinet.floor_count
  WHERE b.cabinet_id = v_cabinet.id;
  RETURN jsonb_build_object('cabinet', jsonb_build_object(
    'id', v_cabinet.id, 'code', v_cabinet.code, 'name', v_cabinet.name,
    'room', v_cabinet.room, 'floor_count', v_cabinet.floor_count
  ), 'books', v_books);
END;
$fn$;

REVOKE ALL ON FUNCTION public.library_qr_ensure(text, text, uuid),
  public.library_qr_rotate(text, text, uuid), public.public_library(text, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.library_qr_ensure(text, text, uuid),
  public.library_qr_rotate(text, text, uuid), public.public_library(text, uuid) TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
SELECT 'Đã sẵn sàng. Mở Quản trị → QR chung để tạo hoặc xem lại mã.' AS ket_qua;
