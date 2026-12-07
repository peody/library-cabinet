# Tủ sách — phiên bản 3

Website tra cứu bằng QR, quản trị bằng Supabase Auth. Vị trí sử dụng duy nhất **Tủ → Tầng**. Nhiều tài liệu được phép nằm cùng một tầng. Không lưu trang sách, bản scan hoặc nội dung tài liệu.

## Nâng cấp website v1/v2 đang chạy

Đọc **docs/HUONG-DAN-CAP-NHAT.md**. Thứ tự: nâng cấp database → nhập danh sách → cập nhật mã nguồn → gán tủ/tầng. Có thể cập nhật trực tiếp từ v1; không cần cài v2 trước.

- `supabase/migration-v3.sql`: cập nhật database hiện tại, giữ sách và QR.
- `02-nhap-danh-muc-sach.sql` (gửi kèm, nằm ngoài thư mục website): nhập 121 bản ghi từ Excel; 138 bản đã ghi số lượng và 3 dòng chưa ghi số lượng.
- `DOI-CHIEU-DU-LIEU.md` (gửi kèm, nằm ngoài thư mục website): nguồn dữ liệu, ô thiếu và cách bảo toàn các dòng lặp.
- `docs/KET-QUA-KIEM-TRA.md`: các kiểm tra đã thực hiện trước khi bàn giao.

Mọi tài liệu trong lô Excel được nhập **Chờ xếp vị trí**. Không suy luận ba sheet thành ba tủ. Chạy lại script nhập không tạo bản trùng, không ghi đè thông tin hoặc vị trí bạn đã sửa sau lần nhập đầu.

## Chức năng

- Tra cứu không cần đăng nhập qua QR riêng của từng tủ.
- Sơ đồ tủ gỗ tương tác; bấm tầng để lọc, chọn tài liệu để đánh dấu tầng.
- Tìm tiếng Việt có/không dấu; lọc tầng, loại tài liệu và nhóm nguồn.
- Quản trị sách, tủ và loại tài liệu; chọn loại bằng dropdown.
- Xếp tủ/tầng riêng lẻ hoặc cho nhiều sách được đánh dấu.
- Xem, tải và in QR hiện tại; cấp lại QR khi được xác nhận.
- Phục hồi hiển thị QR v1 bằng đường dẫn còn hợp lệ, không bắt buộc reset.
- Không có endpoint công khai liệt kê toàn bộ tủ hoặc tài liệu chưa xếp.

## Chạy trên máy và build

Yêu cầu Node.js 22 trở lên. Dùng package-lock.json để cài cùng các phiên bản đã build.

```bash
npm ci
npm run dev
```

Vite chỉ chạy giao diện. Để thử đầy đủ API local, build trước rồi chạy `npx wrangler pages dev dist` từ thư mục gốc; đặt các biến server trong `.dev.vars` riêng trên máy. Trên Cloudflare Pages đang dùng: build `npm run build`, output `dist`; thư mục `functions/` nằm ở gốc repository.

## Biến môi trường

Giữ nguyên bốn tên biến đang hoạt động:

| Biến | Mục đích |
| --- | --- |
| VITE_SUPABASE_URL | URL Supabase, đọc lúc build giao diện |
| VITE_SUPABASE_ANON_KEY | Publishable key hoặc legacy anon key |
| SUPABASE_URL | URL Supabase cho Pages Functions |
| SUPABASE_SERVICE_ROLE_KEY | Secret key hoặc legacy service_role, chỉ dùng ở server |

URL có dạng `https://<project-ref>.supabase.co`, không phải dashboard. Không commit `.env`, `.dev.vars`, mật khẩu hoặc khóa server. VITE_* được nhúng vào bundle nên chỉ chứa URL và khóa công khai.

## Quy tắc dữ liệu và vị trí

- Một dòng danh mục có thể đại diện nhiều bản cùng thông tin qua trường **Số lượng**. Ô trống không bị đổi thành 1 khi nhập Excel.
- Một dòng có một tủ/tầng. Nếu các bản của cùng tài liệu ở nhiều tầng, tách thành các mã tài liệu khác nhau và chia số lượng cho đúng.
- Sơ đồ quy ước tầng 1 trên cùng, tăng dần xuống dưới. Hình gáy sách là minh họa, không phải ô vị trí hay sức chứa vật lý.
- Mã tài liệu duy nhất; tên có thể lặp. Tên sheet được giữ làm nhóm nguồn.
- Các cột ngăn/thứ tự cũ có thể còn trong database để giữ lịch sử; API/giao diện v3 không sử dụng chúng.
- `source_payload` giữ dữ liệu nguồn và xuất xứ của từng dòng; không trả qua API tra cứu công khai.

## QR đã in

Nâng cấp không tự reset QR. Bản v1 chỉ giữ hash nên không thể suy ngược link từ hash. Hãy quét QR đang dán, lấy URL và dùng chức năng khôi phục QR trong admin. Server đối chiếu token với QR còn hoạt động của đúng tủ trước khi lưu để xem lại. Nếu mất link, có thể chủ động cấp lại và in mã mới.

## Cài mới

Chỉ khi dùng database mới: chạy `supabase/schema.sql`, tạo admin trong Supabase Auth và thêm UUID vào `admin_users`. Nếu đang nâng cấp, chỉ dùng migration v3 theo hướng dẫn. Không chạy dữ liệu mẫu vào dự án đang nhập danh mục thật.

## Tài nguyên công khai

File SQL chứa danh sách sách thật và báo cáo đối chiếu được gửi riêng ngoài thư mục `website/`. Chỉ chép nội dung `website/` vào GitHub; mở file nhập danh mục bằng trình soạn thảo rồi chạy trong Supabase SQL Editor. Ảnh tủ gốc và danh sách sách không được nhúng vào bundle. Mã QR là đường dẫn cho phép xem danh mục của tủ tương ứng, không phải tài khoản người xem.

## Tài liệu chính thức

- [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/)
- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/)
- [Vite environment variables](https://vite.dev/guide/env-and-mode.html)
- [Supabase API keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)
