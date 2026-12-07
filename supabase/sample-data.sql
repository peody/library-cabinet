-- TÙY CHỌN: dữ liệu minh họa, không cần chạy khi nhập danh sách Excel thật.
-- Chạy sau schema.sql hoặc migration-v3.sql; chạy lại không tạo bản trùng.
BEGIN;
INSERT INTO public.doc_types(name) VALUES('Sổ tay mẫu'), ('Sách mẫu') ON CONFLICT (name) DO NOTHING;
INSERT INTO public.cabinets(code, name, room, floor_count)
VALUES('DEMO-A01', 'Tủ minh họa A01', 'Khu vực mô phỏng', 4) ON CONFLICT (code) DO NOTHING;
INSERT INTO public.books(code, title, author, category, doc_type_id, status, cabinet_id, quantity, publication_year, source_group)
SELECT v.code, v.title, 'Tác giả minh họa', d.name, d.id, 'Đang lưu trữ', c.id, 1, 2026, 'Dữ liệu mẫu'
FROM (VALUES('DEMO-001', 'Sổ tay minh họa A'), ('DEMO-002', 'Sổ tay minh họa B'), ('DEMO-003', 'Sổ tay minh họa C')) v(code, title)
CROSS JOIN public.cabinets c CROSS JOIN public.doc_types d
WHERE c.code = 'DEMO-A01' AND d.name = 'Sổ tay mẫu' ON CONFLICT (code) DO NOTHING;
INSERT INTO public.locations(book_id, cabinet_id, shelf_no, level_no, position_no)
SELECT b.id, b.cabinet_id, 1, CASE WHEN b.code = 'DEMO-003' THEN 2 ELSE 1 END, 1
FROM public.books b JOIN public.cabinets c ON c.id = b.cabinet_id
WHERE b.code IN ('DEMO-001','DEMO-002','DEMO-003') AND c.code = 'DEMO-A01'
ON CONFLICT (book_id) DO NOTHING;
COMMIT;
