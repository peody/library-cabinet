-- LIBRARY CABINET v3 — TỦ → TẦNG
-- Chạy TOÀN BỘ file trong SQL Editor. Dùng được trực tiếp cho v1 hoặc v2.
-- Không xóa sách, không đổi QR, không tự xếp vị trí tài liệu.
-- shelf_no / position_no còn giữ trong bảng cũ để bảo toàn dữ liệu v1/v2;
-- v3 không dùng hai trường này và cho phép nhiều sách cùng một tầng.
BEGIN;

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.cabinets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE,
  name text NOT NULL, room text, shelf_count integer NOT NULL DEFAULT 1 CHECK (shelf_count > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.doc_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE,
  description text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE,
  title text NOT NULL, author text, category text,
  status text NOT NULL DEFAULT 'Chưa cập nhật',
  cabinet_id uuid REFERENCES public.cabinets(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL UNIQUE REFERENCES public.books(id) ON DELETE CASCADE,
  cabinet_id uuid NOT NULL REFERENCES public.cabinets(id) ON DELETE RESTRICT,
  shelf_no integer NOT NULL DEFAULT 1 CHECK (shelf_no > 0),
  level_no integer NOT NULL DEFAULT 1 CHECK (level_no > 0),
  position_no integer NOT NULL DEFAULT 1 CHECK (position_no > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.cabinet_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_id uuid NOT NULL REFERENCES public.cabinets(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_by uuid REFERENCES auth.users(id), created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

ALTER TABLE public.cabinets ADD COLUMN IF NOT EXISTS floor_count integer;
-- Chỉ khởi tạo floor_count mới: không ghi đè cấu hình sau mỗi lần chạy lại.
UPDATE public.cabinets c SET floor_count = greatest(4, coalesce((
  SELECT max(l.level_no) FROM public.locations l WHERE l.cabinet_id = c.id
), 0)) WHERE c.floor_count IS NULL;
ALTER TABLE public.cabinets ALTER COLUMN floor_count SET DEFAULT 4;
ALTER TABLE public.cabinets ALTER COLUMN floor_count SET NOT NULL;
ALTER TABLE public.books ALTER COLUMN cabinet_id DROP NOT NULL;
ALTER TABLE public.books ALTER COLUMN status SET DEFAULT 'Chưa cập nhật';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS doc_type_id uuid REFERENCES public.doc_types(id) ON DELETE RESTRICT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS quantity integer;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS publication_year integer;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS source_group text;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS source_key text;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS source_row integer;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS source_payload jsonb;
ALTER TABLE public.cabinet_tokens ADD COLUMN IF NOT EXISTS token_value text;

DO $migration_checks$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cabinets'::regclass AND conname = 'cabinets_floor_count_v3_check') THEN
    ALTER TABLE public.cabinets ADD CONSTRAINT cabinets_floor_count_v3_check CHECK (floor_count > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.books'::regclass AND conname = 'books_quantity_v3_check') THEN
    ALTER TABLE public.books ADD CONSTRAINT books_quantity_v3_check CHECK (quantity IS NULL OR quantity > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.books'::regclass AND conname = 'books_year_v3_check') THEN
    ALTER TABLE public.books ADD CONSTRAINT books_year_v3_check CHECK (publication_year IS NULL OR publication_year BETWEEN 1 AND 9999);
  END IF;
END;
$migration_checks$;

-- Quan trọng: không còn ràng buộc một sách trên mỗi ô.
ALTER TABLE public.locations DROP CONSTRAINT IF EXISTS uq_locations_physical_slot;
DROP INDEX IF EXISTS public.uq_locations_physical_slot;
CREATE INDEX IF NOT EXISTS idx_books_cabinet ON public.books(cabinet_id);
CREATE INDEX IF NOT EXISTS idx_locations_cabinet ON public.locations(cabinet_id);
CREATE INDEX IF NOT EXISTS idx_tokens_hash_status ON public.cabinet_tokens(token_hash, status);
CREATE INDEX IF NOT EXISTS idx_books_source_group ON public.books(source_group);
CREATE UNIQUE INDEX IF NOT EXISTS books_source_key_unique ON public.books(source_key);

-- Giữ nguyên nhãn thể loại nguồn. Không gộp các nhãn gần giống nhau.
INSERT INTO public.doc_types(name)
SELECT DISTINCT btrim(category) FROM public.books WHERE nullif(btrim(category), '') IS NOT NULL
ON CONFLICT (name) DO NOTHING;
UPDATE public.books b SET doc_type_id = d.id
FROM public.doc_types d WHERE b.doc_type_id IS NULL AND btrim(b.category) = d.name;

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cabinets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cabinet_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users, public.cabinets, public.books, public.doc_types, public.locations, public.cabinet_tokens FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_users, public.cabinets, public.books, public.doc_types, public.locations, public.cabinet_tokens TO service_role;

-- Helper trả một sách; không bao gồm token hoặc bản sao dữ liệu nguồn.
CREATE OR REPLACE FUNCTION public.v3_book_json(p_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
  SELECT jsonb_build_object(
    'id', b.id, 'code', b.code, 'title', b.title, 'author', b.author,
    'category', coalesce(d.name, b.category), 'doc_type_id', b.doc_type_id,
    'status', b.status, 'cabinet_id', b.cabinet_id, 'cabinet_code', c.code, 'cabinet_name', c.name,
    'level_no', l.level_no, 'location', CASE WHEN l.book_id IS NULL THEN NULL ELSE jsonb_build_object('level_no', l.level_no) END,
    'quantity', b.quantity, 'publication_year', b.publication_year, 'source_group', b.source_group,
    'source_key', b.source_key, 'source_row', b.source_row,
    'created_at', b.created_at, 'updated_at', b.updated_at
  ) FROM public.books b
  LEFT JOIN public.doc_types d ON d.id = b.doc_type_id
  LEFT JOIN public.cabinets c ON c.id = b.cabinet_id
  LEFT JOIN public.locations l ON l.book_id = b.id AND l.cabinet_id = b.cabinet_id
  WHERE b.id = p_id;
$fn$;

-- Lưu sách và tầng trong CÙNG giao dịch, tránh sách có vị trí cập nhật dở dang.
CREATE OR REPLACE FUNCTION public.book_save(p_book jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
DECLARE
  v_id uuid := nullif(p_book->>'id', '')::uuid;
  v_cabinet_id uuid := nullif(p_book->>'cabinet_id', '')::uuid;
  v_doc_type_id uuid := nullif(p_book->>'doc_type_id', '')::uuid;
  v_level integer := nullif(p_book->>'level_no', '')::integer;
  v_quantity integer := nullif(p_book->>'quantity', '')::integer;
  v_year integer := nullif(p_book->>'publication_year', '')::integer;
  v_code text := btrim(p_book->>'code'); v_title text := btrim(p_book->>'title');
  v_category text; v_floor_count integer; v_status text;
BEGIN
  IF v_code IS NULL OR v_code = '' OR length(v_code) > 120 OR v_title IS NULL OR v_title = '' OR length(v_title) > 2000 THEN
    RAISE EXCEPTION 'APP:INVALID:Mã và tên tài liệu là bắt buộc.';
  END IF;
  IF v_quantity IS NOT NULL AND (v_quantity < 1 OR v_quantity > 1000000) THEN RAISE EXCEPTION 'APP:INVALID:Số lượng phải là số nguyên dương hoặc để trống.'; END IF;
  IF v_year IS NOT NULL AND (v_year < 1 OR v_year > 9999) THEN RAISE EXCEPTION 'APP:INVALID:Năm không hợp lệ.'; END IF;
  IF v_id IS NOT NULL THEN
    PERFORM 1 FROM public.books WHERE id = v_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Tài liệu không còn tồn tại.'; END IF;
  END IF;
  IF v_cabinet_id IS NOT NULL THEN
    SELECT floor_count INTO v_floor_count FROM public.cabinets WHERE id = v_cabinet_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Tủ không còn tồn tại.'; END IF;
    IF v_level IS NULL OR v_level < 1 OR v_level > v_floor_count THEN RAISE EXCEPTION 'APP:INVALID:Tầng phải nằm trong số tầng đã cấu hình của tủ.'; END IF;
  ELSE
    v_level := NULL;
  END IF;
  IF v_doc_type_id IS NOT NULL THEN
    SELECT name INTO v_category FROM public.doc_types WHERE id = v_doc_type_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Loại tài liệu không còn tồn tại.'; END IF;
  END IF;
  v_status := coalesce(nullif(btrim(p_book->>'status'), ''), 'Chưa cập nhật');
  IF length(v_status) > 120 OR length(p_book->>'author') > 1000 OR length(p_book->>'source_group') > 200 THEN RAISE EXCEPTION 'APP:INVALID:Thông tin tài liệu quá dài.'; END IF;
  IF v_id IS NULL THEN
    INSERT INTO public.books(code, title, author, category, doc_type_id, status, cabinet_id, quantity, publication_year, source_group)
    VALUES(v_code, v_title, nullif(btrim(p_book->>'author'), ''), v_category, v_doc_type_id, v_status, v_cabinet_id, v_quantity, v_year, nullif(btrim(p_book->>'source_group'), ''))
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.books SET code = v_code, title = v_title, author = nullif(btrim(p_book->>'author'), ''),
      category = v_category, doc_type_id = v_doc_type_id, status = v_status, cabinet_id = v_cabinet_id,
      quantity = v_quantity, publication_year = v_year, source_group = nullif(btrim(p_book->>'source_group'), ''), updated_at = now()
    WHERE id = v_id;
  END IF;
  IF v_cabinet_id IS NULL THEN
    DELETE FROM public.locations WHERE book_id = v_id;
  ELSE
    INSERT INTO public.locations(book_id, cabinet_id, shelf_no, level_no, position_no)
    VALUES(v_id, v_cabinet_id, 1, v_level, 1)
    ON CONFLICT (book_id) DO UPDATE SET cabinet_id = excluded.cabinet_id, shelf_no = 1, level_no = excluded.level_no, position_no = 1, updated_at = now();
  END IF;
  RETURN public.v3_book_json(v_id);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.book_delete(p_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
BEGIN
  DELETE FROM public.books WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Tài liệu không còn tồn tại.'; END IF;
  RETURN jsonb_build_object('ok', true);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.books_assign(p_ids uuid[], p_cabinet_id uuid, p_level_no integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
DECLARE v_count integer; v_floor_count integer;
BEGIN
  IF p_ids IS NULL OR cardinality(p_ids) < 1 OR cardinality(p_ids) > 1000 OR array_position(p_ids, NULL) IS NOT NULL THEN RAISE EXCEPTION 'APP:INVALID:Chọn từ 1 đến 1.000 tài liệu.'; END IF;
  IF (SELECT count(DISTINCT x) FROM unnest(p_ids) x) <> cardinality(p_ids) THEN RAISE EXCEPTION 'APP:INVALID:Danh sách tài liệu có mã lặp.'; END IF;
  -- Khóa theo thứ tự ổn định để các lượt xếp hàng loạt không ghi chồng lẫn nhau.
  PERFORM id FROM public.books WHERE id = ANY(p_ids) ORDER BY id FOR UPDATE;
  SELECT count(*) INTO v_count FROM public.books WHERE id = ANY(p_ids);
  IF v_count <> cardinality(p_ids) THEN RAISE EXCEPTION 'APP:NOT_FOUND:Một tài liệu đã bị xóa. Hãy làm mới danh sách.'; END IF;
  IF p_cabinet_id IS NOT NULL THEN
    SELECT floor_count INTO v_floor_count FROM public.cabinets WHERE id = p_cabinet_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Tủ không còn tồn tại.'; END IF;
    IF p_level_no IS NULL OR p_level_no < 1 OR p_level_no > v_floor_count THEN RAISE EXCEPTION 'APP:INVALID:Tầng không nằm trong số tầng đã cấu hình của tủ.'; END IF;
  END IF;
  UPDATE public.books SET cabinet_id = p_cabinet_id, updated_at = now() WHERE id = ANY(p_ids);
  IF p_cabinet_id IS NULL THEN
    DELETE FROM public.locations WHERE book_id = ANY(p_ids);
  ELSE
    INSERT INTO public.locations(book_id, cabinet_id, shelf_no, level_no, position_no)
    SELECT id, p_cabinet_id, 1, p_level_no, 1 FROM public.books WHERE id = ANY(p_ids)
    ON CONFLICT (book_id) DO UPDATE SET cabinet_id = excluded.cabinet_id, shelf_no = 1, level_no = excluded.level_no, position_no = 1, updated_at = now();
  END IF;
  RETURN jsonb_build_object('ok', true, 'count', v_count);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.cabinet_save(p_cabinet jsonb, p_token text DEFAULT NULL, p_token_hash text DEFAULT NULL, p_actor uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
DECLARE
  v_id uuid := nullif(p_cabinet->>'id', '')::uuid;
  v_code text := btrim(p_cabinet->>'code'); v_name text := btrim(p_cabinet->>'name');
  v_floor_count integer := nullif(p_cabinet->>'floor_count', '')::integer;
  v_cabinet public.cabinets%ROWTYPE;
BEGIN
  IF v_code IS NULL OR v_code = '' OR length(v_code) > 80 OR v_name IS NULL OR v_name = '' OR length(v_name) > 200 THEN RAISE EXCEPTION 'APP:INVALID:Mã và tên tủ là bắt buộc.'; END IF;
  IF v_floor_count IS NULL OR v_floor_count < 1 OR v_floor_count > 30 THEN RAISE EXCEPTION 'APP:INVALID:Số tầng phải từ 1 đến 30.'; END IF;
  IF length(p_cabinet->>'room') > 300 THEN RAISE EXCEPTION 'APP:INVALID:Tên phòng/khu vực quá dài.'; END IF;
  IF v_id IS NULL THEN
    IF p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' OR p_token_hash IS DISTINCT FROM encode(sha256(convert_to(p_token, 'UTF8')), 'hex') THEN RAISE EXCEPTION 'APP:INVALID:Mã QR chưa hợp lệ.'; END IF;
    INSERT INTO public.cabinets(code, name, room, floor_count) VALUES(v_code, v_name, nullif(btrim(p_cabinet->>'room'), ''), v_floor_count) RETURNING * INTO v_cabinet;
    INSERT INTO public.cabinet_tokens(cabinet_id, token_hash, token_value, created_by) VALUES(v_cabinet.id, p_token_hash, p_token, p_actor);
  ELSE
    SELECT * INTO v_cabinet FROM public.cabinets WHERE id = v_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Tủ không còn tồn tại.'; END IF;
    IF EXISTS (SELECT 1 FROM public.locations WHERE cabinet_id = v_id AND level_no > v_floor_count) THEN RAISE EXCEPTION 'APP:CONFLICT:Còn tài liệu ở tầng cao hơn. Hãy chuyển tài liệu trước khi giảm số tầng.'; END IF;
    UPDATE public.cabinets SET code = v_code, name = v_name, room = nullif(btrim(p_cabinet->>'room'), ''), floor_count = v_floor_count WHERE id = v_id RETURNING * INTO v_cabinet;
  END IF;
  RETURN jsonb_build_object('id', v_cabinet.id, 'code', v_cabinet.code, 'name', v_cabinet.name, 'room', v_cabinet.room, 'floor_count', v_cabinet.floor_count, 'created_at', v_cabinet.created_at);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.cabinet_delete(p_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
BEGIN
  PERFORM 1 FROM public.cabinets WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Tủ không còn tồn tại.'; END IF;
  IF EXISTS (SELECT 1 FROM public.books WHERE cabinet_id = p_id) OR EXISTS (SELECT 1 FROM public.locations WHERE cabinet_id = p_id) THEN
    RAISE EXCEPTION 'APP:CONFLICT:Tủ đang có tài liệu. Hãy chuyển tài liệu trước khi xóa tủ.';
  END IF;
  DELETE FROM public.cabinets WHERE id = p_id;
  RETURN jsonb_build_object('ok', true);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.cabinet_rotate_qr(p_cabinet_id uuid, p_token text, p_token_hash text, p_actor uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
BEGIN
  IF p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' OR p_token_hash IS DISTINCT FROM encode(sha256(convert_to(p_token, 'UTF8')), 'hex') THEN RAISE EXCEPTION 'APP:INVALID:Mã QR chưa hợp lệ.'; END IF;
  PERFORM 1 FROM public.cabinets WHERE id = p_cabinet_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Tủ không còn tồn tại.'; END IF;
  UPDATE public.cabinet_tokens SET status = 'revoked', revoked_at = now(), token_value = NULL WHERE cabinet_id = p_cabinet_id AND status = 'active';
  INSERT INTO public.cabinet_tokens(cabinet_id, token_hash, token_value, created_by) VALUES(p_cabinet_id, p_token_hash, p_token, p_actor);
  RETURN jsonb_build_object('ok', true);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.cabinet_restore_qr(p_cabinet_id uuid, p_token text, p_token_hash text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
BEGIN
  IF p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' OR p_token_hash IS DISTINCT FROM encode(sha256(convert_to(p_token, 'UTF8')), 'hex') THEN RAISE EXCEPTION 'APP:INVALID:Mã QR chưa hợp lệ.'; END IF;
  PERFORM 1 FROM public.cabinets WHERE id = p_cabinet_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Tủ không còn tồn tại.'; END IF;
  UPDATE public.cabinet_tokens SET token_value = p_token WHERE cabinet_id = p_cabinet_id AND token_hash = p_token_hash AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'APP:CONFLICT:QR không thuộc tủ này hoặc đã bị thu hồi. Mã đang dùng không bị thay đổi.'; END IF;
  RETURN jsonb_build_object('ok', true);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.doc_type_save(p_id uuid, p_name text, p_description text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
DECLARE v_type public.doc_types%ROWTYPE;
BEGIN
  p_name := btrim(p_name);
  IF p_name IS NULL OR p_name = '' OR length(p_name) > 200 OR length(p_description) > 2000 THEN RAISE EXCEPTION 'APP:INVALID:Tên loại tài liệu là bắt buộc, tối đa 200 ký tự.'; END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.doc_types(name, description) VALUES(p_name, nullif(btrim(p_description), '')) RETURNING * INTO v_type;
  ELSE
    UPDATE public.doc_types SET name = p_name, description = nullif(btrim(p_description), '') WHERE id = p_id RETURNING * INTO v_type;
    IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Loại tài liệu không còn tồn tại.'; END IF;
    UPDATE public.books SET category = p_name, updated_at = now() WHERE doc_type_id = p_id;
  END IF;
  RETURN jsonb_build_object('id', v_type.id, 'name', v_type.name, 'description', v_type.description);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.doc_type_delete(p_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
BEGIN
  PERFORM 1 FROM public.doc_types WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'APP:NOT_FOUND:Loại tài liệu không còn tồn tại.'; END IF;
  IF EXISTS (SELECT 1 FROM public.books WHERE doc_type_id = p_id) THEN RAISE EXCEPTION 'APP:CONFLICT:Loại tài liệu đang được sử dụng. Hãy đổi loại cho tài liệu trước khi xóa.'; END IF;
  DELETE FROM public.doc_types WHERE id = p_id;
  RETURN jsonb_build_object('ok', true);
END;
$fn$;

-- QR riêng chỉ nhận tài liệu đã gán đúng tủ đó. QR chung được bổ sung ở phần V3.2.
CREATE OR REPLACE FUNCTION public.public_catalog(p_token_hash text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public
AS $fn$
DECLARE v_cabinet public.cabinets%ROWTYPE; v_books jsonb;
BEGIN
  SELECT c.* INTO v_cabinet FROM public.cabinets c
  JOIN public.cabinet_tokens t ON t.cabinet_id = c.id
  WHERE t.token_hash = p_token_hash AND t.status = 'active' LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id, 'code', b.code, 'title', b.title, 'author', b.author,
    'category', coalesce(d.name, b.category), 'doc_type_id', b.doc_type_id, 'status', b.status,
    'cabinet_id', b.cabinet_id, 'cabinet_code', v_cabinet.code, 'cabinet_name', v_cabinet.name,
    'level_no', l.level_no, 'location', CASE WHEN l.book_id IS NULL THEN NULL ELSE jsonb_build_object('level_no', l.level_no) END,
    'quantity', b.quantity, 'publication_year', b.publication_year, 'source_group', b.source_group
  ) ORDER BY l.level_no NULLS LAST, b.code), '[]'::jsonb) INTO v_books
  FROM public.books b LEFT JOIN public.doc_types d ON d.id = b.doc_type_id
  JOIN public.locations l ON l.book_id = b.id AND l.cabinet_id = b.cabinet_id
    AND l.level_no BETWEEN 1 AND v_cabinet.floor_count
  WHERE b.cabinet_id = v_cabinet.id;
  RETURN jsonb_build_object('cabinet', jsonb_build_object(
    'id', v_cabinet.id, 'code', v_cabinet.code, 'name', v_cabinet.name, 'room', v_cabinet.room, 'floor_count', v_cabinet.floor_count
  ), 'books', v_books);
END;
$fn$;

-- Các hàm SECURITY DEFINER chỉ được gọi bởi Pages Functions bằng service role.
REVOKE ALL ON FUNCTION public.v3_book_json(uuid), public.book_save(jsonb), public.book_delete(uuid),
  public.books_assign(uuid[], uuid, integer), public.cabinet_save(jsonb, text, text, uuid),
  public.cabinet_delete(uuid), public.cabinet_rotate_qr(uuid, text, text, uuid),
  public.cabinet_restore_qr(uuid, text, text), public.doc_type_save(uuid, text, text),
  public.doc_type_delete(uuid), public.public_catalog(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.v3_book_json(uuid), public.book_save(jsonb), public.book_delete(uuid),
  public.books_assign(uuid[], uuid, integer), public.cabinet_save(jsonb, text, text, uuid),
  public.cabinet_delete(uuid), public.cabinet_rotate_qr(uuid, text, text, uuid),
  public.cabinet_restore_qr(uuid, text, text), public.doc_type_save(uuid, text, text),
  public.doc_type_delete(uuid), public.public_catalog(text) TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;

-- BEGIN V3.2 SHARED QR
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
