# Tủ sách · Phiên bản 3.2

**Một QR chung → chọn tủ → tìm tài liệu → xem tầng.** Người tra cứu không cần đăng nhập; quản trị viên dùng Supabase Auth.

## Cập nhật website đang chạy

Đọc `docs/HUONG-DAN-CAP-NHAT.md`. Chạy SQL QR chung trong Supabase, chép source vào repository hiện tại, commit và push để Cloudflare Pages triển khai.

- Migration: `supabase/shared-library-qr.sql`, cũng gửi riêng với tên `04-qr-chung-ba-tu.sql`.
- Mở `/admin` → **QR chung** → **Tạo QR chung** sau khi triển khai. Những lần mở sau dùng lại mã đã tạo.
- QR chung mở danh sách tất cả tủ đang quản lý. Số tủ, số tài liệu, số bản và sơ đồ tầng đều lấy từ database.
- Thêm sách, chuyển tầng hay đổi tên tủ không làm đổi mã QR. Chỉ thao tác cấp lại QR chung mới làm mã chung trước đó hết hiệu lực.
- QR riêng của từng tủ vẫn được hỗ trợ để bản in cũ tiếp tục dùng được.

SQL 04 chỉ bổ sung QR chung, không nhập lại hoặc thay đổi danh mục. SQL đồng bộ dữ liệu chính thức được gửi riêng, nằm ngoài thư mục website; chỉ dùng nếu chưa nhập file vị trí chính thức trước đó.

## Chức năng

- Chọn tủ từ QR chung; tra cứu không cần tài khoản.
- Tìm tên, tác giả và mã có hoặc không dấu; lọc loại, nhóm và tầng.
- Sơ đồ từng tầng hiển thị số tài liệu và số bản; chọn tài liệu để xem nơi lưu.
- Quản trị tài liệu, tủ, loại tài liệu; gán tủ/tầng riêng lẻ hoặc hàng loạt.
- Bảng QR thiết kế riêng: xuất SVG, PNG, in A4 hoặc lưu PDF từ hộp thoại in.
- Xem lại, sao chép và cấp lại QR chung; quản lý QR riêng từng tủ.
- Chỉ lưu danh mục và nơi lưu trữ, không lưu nội dung hay bản chụp tài liệu.

## Cấu trúc

React/Vite ở `src/`; Cloudflare Pages Functions ở `functions/`; PostgreSQL ở Supabase.

QR chung dùng đường dẫn `/library/<token>`. Chọn tủ mở `/library/<token>/c/<UUID-tủ>`. API kiểm tra QR chung còn hiệu lực trước khi trả dữ liệu. Màn hình chọn tủ chỉ nhận thông tin tủ và số lượng; danh sách tài liệu được tải khi chọn tủ.

API quản trị xác thực phiên Supabase và kiểm tra `admin_users`. Các bảng dữ liệu và RPC không cấp quyền trực tiếp cho khách hoặc tài khoản đăng nhập. Pages Functions gọi database bằng khóa server. Bảng QR chung có RLS và chỉ một mã hoạt động; thao tác tạo/cấp lại thực hiện nguyên tử trong database.

Không đưa file Excel, danh sách sách thật hoặc QR đã tạo vào repository. Mã nguồn không nhúng danh mục hoặc token; các file này được cung cấp ngoài thư mục website.

## Chạy và build

Node.js 22 trở lên; các phiên bản được ghim trong `package-lock.json`.

```bash
npm ci
npm run dev
```

Vite chạy giao diện. Để thử cả API local, đặt biến server trong `.dev.vars`, chạy `npm run build`, rồi `npx wrangler pages dev dist`. Khi lấy QR để in thực tế, mở trang quản trị trên domain production đã triển khai.

Cloudflare Pages: build `npm run build`, output `dist`; `functions/` ở gốc repository. Git integration tự triển khai khi push vào nhánh production đang cấu hình.

## Biến môi trường

| Biến | Công dụng |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL cho giao diện, đọc lúc build |
| `VITE_SUPABASE_ANON_KEY` | Publishable key hoặc legacy anon key |
| `SUPABASE_URL` | Project URL cho Pages Functions |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key hoặc legacy service_role, chỉ đặt ở server |

Bản 3.2 dùng lại bốn biến hiện tại. Biến bắt đầu bằng `VITE_` được nhúng vào giao diện; chỉ dùng URL và khóa công khai ở đây.

## Danh mục và vị trí

Vị trí gồm tủ và tầng. Nhiều tài liệu có thể cùng tầng. Một dòng có thể đại diện nhiều bản cùng thông tin và nơi lưu. Khi chia các bản sang nhiều tầng, tách mã tài liệu và chia số lượng tương ứng. Tầng 1 hiển thị trên cùng. Tầng chưa có bản ghi được ghi là chưa ghi nhận tài liệu.

Các cột lịch sử `shelf_no`/`position_no` còn trong database để tương thích; giao diện dùng `level_no`. Dữ liệu nguồn `source_payload` không đưa ra API tra cứu.

## Cài trên database mới

Chạy `supabase/schema.sql` để cài đầy đủ schema 3.2. Tạo quản trị viên trong Supabase Auth, thêm UUID vào `admin_users`, rồi nhập danh mục bằng SQL riêng. Website đã nâng cấp v3 chỉ cần SQL QR chung như hướng dẫn cập nhật.

## Tài liệu nền tảng

- [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/)
- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/)
- [Supabase SQL Editor](https://supabase.com/docs/guides/database/overview)
- [Vite environment variables](https://vite.dev/guide/env-and-mode.html)
