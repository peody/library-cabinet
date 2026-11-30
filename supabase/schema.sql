-- Library Cabinet MVP 1.0
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.cabinets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  room text,
  shelf_count integer not null default 1 check (shelf_count > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.doc_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  author text,
  category text,
  doc_type_id uuid references public.doc_types(id) on delete set null,
  status text not null default 'Đang lưu trữ',
  cabinet_id uuid not null references public.cabinets(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null unique references public.books(id) on delete cascade,
  cabinet_id uuid not null references public.cabinets(id) on delete restrict,
  shelf_no integer not null default 1 check (shelf_no > 0),
  level_no integer not null default 1 check (level_no > 0),
  position_no integer not null default 1 check (position_no > 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.cabinet_tokens (
  id uuid primary key default gen_random_uuid(),
  cabinet_id uuid not null references public.cabinets(id) on delete cascade,
  token_hash text not null unique,
  token_value text, -- Chỉ service role đọc; dùng để hiển thị QR hiện tại trong khu vực admin.
  status text not null default 'active' check (status in ('active','revoked')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index if not exists idx_books_cabinet on public.books(cabinet_id);
create index if not exists idx_locations_cabinet on public.locations(cabinet_id);
create unique index if not exists uq_locations_physical_slot on public.locations(cabinet_id,shelf_no,level_no,position_no);
create index if not exists idx_tokens_hash_status on public.cabinet_tokens(token_hash,status);

-- Tất cả bảng bật RLS. Browser không được đọc trực tiếp dữ liệu.
alter table public.admin_users enable row level security;
alter table public.cabinets enable row level security;
alter table public.books enable row level security;
alter table public.doc_types enable row level security;
alter table public.locations enable row level security;
alter table public.cabinet_tokens enable row level security;

-- RPC chỉ được gọi từ Pages Function bằng service role.
create or replace function public.public_catalog(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cabinet public.cabinets%rowtype;
  v_token_id uuid;
  v_books jsonb;
begin
  select ct.id, c into v_token_id, v_cabinet
  from public.cabinet_tokens ct
  join public.cabinets c on c.id = ct.cabinet_id
  where ct.token_hash = p_token_hash and ct.status = 'active'
  limit 1;

  if v_token_id is null then return null; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',b.id,'code',b.code,'title',b.title,'author',b.author,
    'category',b.category,'status',b.status,
    'location',jsonb_build_object('shelf_no',l.shelf_no,'level_no',l.level_no,'position_no',l.position_no)
  ) order by l.shelf_no,l.level_no,l.position_no,b.code),'[]'::jsonb)
  into v_books
  from public.books b
  left join public.locations l on l.book_id=b.id
  where b.cabinet_id=v_cabinet.id;

  return jsonb_build_object('cabinet',jsonb_build_object(
    'id',v_cabinet.id,'code',v_cabinet.code,'name',v_cabinet.name,
    'room',v_cabinet.room,'shelf_count',v_cabinet.shelf_count
  ),'books',v_books);
end;
$$;

revoke all on function public.public_catalog(text) from public, anon, authenticated;
grant execute on function public.public_catalog(text) to service_role;

-- Không cấp quyền truy cập bảng cho anon/authenticated.
revoke all on public.admin_users, public.cabinets, public.books, public.doc_types, public.locations, public.cabinet_tokens from anon, authenticated;
grant all on public.admin_users, public.cabinets, public.books, public.doc_types, public.locations, public.cabinet_tokens to service_role;