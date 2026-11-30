-- Chạy một lần trong Supabase SQL Editor sau khi website MVP v1 đang hoạt động.
-- Mở rộng danh mục loại tài liệu, QR hiện tại, và chống trùng vị trí vật lý.

create table if not exists public.doc_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

alter table public.books add column if not exists doc_type_id uuid references public.doc_types(id) on delete set null;
alter table public.cabinet_tokens add column if not exists token_value text;

-- Chuyển các loại tài liệu dạng text hiện có thành danh mục chuẩn.
insert into public.doc_types(name)
select distinct trim(category) from public.books
where category is not null and trim(category) <> ''
on conflict (name) do nothing;

update public.books b set doc_type_id = d.id
from public.doc_types d
where b.doc_type_id is null and b.category = d.name;

alter table public.doc_types enable row level security;
revoke all on public.doc_types from anon, authenticated;
grant all on public.doc_types to service_role;

-- Kiểm tra trước khi tạo unique index. Nếu có vị trí trùng sẵn, câu lệnh sẽ dừng
-- để quản trị viên chỉnh vị trí trong admin; không tự ý di chuyển tài liệu.
do $$
begin
  if exists (
    select 1 from public.locations
    group by cabinet_id, shelf_no, level_no, position_no
    having count(*) > 1
  ) then
    raise exception 'Đang có tài liệu trùng vị trí. Hãy kiểm tra bảng locations và xử lý trùng trước, sau đó chạy lại migration-v2.sql.';
  end if;
end $$;

create unique index if not exists uq_locations_physical_slot
on public.locations(cabinet_id, shelf_no, level_no, position_no);

-- QR cũ chỉ lưu hash nên không thể khôi phục lại token. Sau migration,
-- vào Quản trị > Tủ sách & QR và bấm Cấp lại QR một lần cho từng tủ cũ.
