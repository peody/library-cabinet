-- Chạy sau schema.sql. Dữ liệu hoàn toàn giả lập, không chứa tài liệu thật.
insert into public.doc_types(name) values ('Sổ tay'),('Tham khảo'),('Danh mục'),('Hướng dẫn') on conflict (name) do nothing;

-- Chạy sau schema.sql. Dữ liệu hoàn toàn giả lập, không chứa tài liệu thật.
with c as (
  insert into public.cabinets(code,name,room,shelf_count)
  values ('DEMO-A01','Tủ mẫu A01','Phòng mô phỏng',4)
  on conflict (code) do update set name=excluded.name
  returning id
), b as (
  insert into public.books(code,title,author,category,status,cabinet_id)
  select x.code,x.title,x.author,x.category,'Đang lưu trữ',c.id
  from c cross join (values
    ('DEMO-001','Sổ tay hướng dẫn mẫu','Nhóm biên soạn','Sổ tay'),
    ('DEMO-002','Tài liệu tham khảo giả lập','Nguyễn Văn A','Tham khảo'),
    ('DEMO-003','Danh mục quy trình mẫu','Phòng nghiệp vụ','Danh mục'),
    ('DEMO-004','Hướng dẫn kỹ thuật mô phỏng','Nhóm kỹ thuật','Hướng dẫn')
  ) as x(code,title,author,category)
  on conflict (code) do nothing
  returning id,code
)
update public.books b set doc_type_id=d.id from public.doc_types d where b.category=d.name and b.code like 'DEMO-%';

insert into public.locations(book_id,cabinet_id,shelf_no,level_no,position_no)
select b.id,c.id,
  case b.code when 'DEMO-001' then 1 when 'DEMO-002' then 1 when 'DEMO-003' then 2 else 2 end,
  case b.code when 'DEMO-001' then 1 when 'DEMO-002' then 1 when 'DEMO-003' then 2 else 2 end,
  case b.code when 'DEMO-001' then 1 when 'DEMO-002' then 2 when 'DEMO-003' then 1 else 2 end
from b cross join c
on conflict (book_id) do nothing;