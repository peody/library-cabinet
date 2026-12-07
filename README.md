# Tủ sách — phiên bản 3.1

Tra cứu tài liệu bằng QR riêng của từng tủ; quản trị bằng Supabase Auth. Vị trí gồm **Tủ → Tầng**. Danh mục và mọi số liệu trên sơ đồ được đọc từ database.

## Cập nhật từ v3 đang chạy

Đọc `docs/HUONG-DAN-CAP-NHAT.md`. Gói cập nhật có thư mục `website/` để chép vào repository và file **03-dong-bo-du-lieu-chinh-thuc.sql** ở ngoài thư mục website để chạy trong Supabase SQL Editor.

File chính thức có 318 dòng tài liệu, 365 bản, ba tủ. Script đồng bộ toàn bộ danh mục theo file này, gán tủ/tầng, loại bỏ bản ghi ngoài danh sách và tạo bản sao trước khi thay đổi. Chạy lại sẽ áp dụng lại dữ liệu và vị trí trong file chính thức, không cộng thêm một lô vào danh mục cũ.

File SQL chứa danh mục thật chỉ dùng ở Supabase; giữ bên ngoài repository GitHub. Mã nguồn không nhúng tên sách, số liệu từng tủ, ảnh tủ hoặc đường dẫn QR.

## Chức năng

- Quét QR để tra cứu không cần đăng nhập.
- Tìm tiếng Việt có hoặc không dấu; lọc loại, nhóm sách và tầng.
- Sơ đồ từng tầng hiển thị số dòng tài liệu và tổng số bản theo dữ liệu được tải về.
- Chọn một tài liệu để xem tủ/tầng trên sơ đồ.
- Quản trị tài liệu, tủ và loại tài liệu; chọn loại từ danh mục.
- Gán tủ/tầng cho một hoặc nhiều tài liệu.
- Xem, tải PNG, in, khôi phục đường dẫn QR hiện tại và cấp lại QR.
- Không lưu file sách, ảnh trang sách hoặc nội dung tài liệu.

## Chạy và build

Node.js 22 trở lên. Dùng các phiên bản đã ghim trong package-lock.json.

```bash
npm ci
npm run dev
```

Vite chạy giao diện. Để thử cả API local, cấu hình biến server trong `.dev.vars`, build rồi chạy `npx wrangler pages dev dist`. Trên Cloudflare Pages: build `npm run build`, output `dist`; thư mục `functions/` ở gốc repository.

## Biến môi trường

| Tên | Công dụng |
| --- | --- |
| VITE_SUPABASE_URL | Project URL Supabase, đọc lúc build |
| VITE_SUPABASE_ANON_KEY | Publishable key hoặc legacy anon key |
| SUPABASE_URL | Project URL cho Pages Functions |
| SUPABASE_SERVICE_ROLE_KEY | Secret key hoặc legacy service_role, chỉ dùng ở server |

Project URL có dạng `https://<project-ref>.supabase.co`. Các biến VITE_* được nhúng vào giao diện; chỉ dùng URL và khóa công khai. Khóa server chỉ đặt ở Cloudflare Pages Functions hoặc file cấu hình local không được commit.

## Quy tắc dữ liệu

Một dòng danh mục có thể đại diện nhiều bản có cùng thông tin và cùng tủ/tầng. Khi phân các bản sang nhiều tầng, tách thành các mã tài liệu khác nhau và chia số lượng tương ứng. Nhiều tài liệu có thể cùng một tầng. Mã tài liệu duy nhất, tên tài liệu có thể trùng.

File chính thức dùng nhãn Ngăn n; hệ thống giữ nguyên số n và hiển thị Tầng n. Sơ đồ hiện tầng 1 ở trên cùng. Tầng chưa có bản ghi được ghi rõ là chưa ghi nhận tài liệu trong danh mục.

Các cột shelf_no/position_no cũ còn trong database để tương thích lịch sử; giao diện và API chỉ dùng level_no. Thông tin nguồn gốc ở source_payload không được đưa vào API tra cứu.

## Cài trên database mới

Chạy `supabase/schema.sql`, tạo người quản trị trong Supabase Auth và thêm UUID vào admin_users. Sau đó dùng script đồng bộ chính thức gửi riêng. Nếu đã nâng cấp v3, tiếp tục theo hướng dẫn cập nhật, không tạo lại dự án.

## Tài liệu chính thức

- [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/)
- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/)
- [Vite environment variables](https://vite.dev/guide/env-and-mode.html)
- [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)
