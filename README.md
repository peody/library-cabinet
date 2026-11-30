# Website tra cứu tủ sách (MVP 1.0)

Ứng dụng mẫu gồm:
- Tra cứu công khai bằng QR token riêng cho từng tủ (không cần đăng nhập).
- Tìm kiếm sách theo tên, mã, tác giả.
- Xem vị trí tủ / ngăn / tầng / thứ tự và sơ đồ ngăn.
- Khu vực `/admin` đăng nhập Supabase Auth, chỉ tài khoản được liệt kê trong `admin_users` được thao tác.
- Quản lý tủ, tài liệu, tạo và thu hồi QR.
- Không có chức năng lưu hoặc đọc file/nội dung sách.

> **Cảnh báo triển khai:** QR là bearer link. Ai có được đường dẫn/ảnh QR đều có thể xem danh mục của tủ đó. Không dùng với dữ liệu mật, bí mật nhà nước, dữ liệu nội bộ bị hạn chế hoặc dữ liệu có yêu cầu bảo vệ chuyên ngành trên hosting công cộng khi chưa được đơn vị có thẩm quyền phê duyệt. Bản mẫu dùng dữ liệu giả lập. Để thử nghiệm, chỉ nhập metadata không nhạy cảm.

## 1. Tạo Supabase project
1. Tạo project tại https://supabase.com.
2. Mở SQL Editor, chạy toàn bộ `supabase/schema.sql`.
3. Trong Authentication > Users, tạo một user quản trị bằng email/mật khẩu.
4. Mở SQL Editor và thêm user đó vào allowlist (thay UUID):
   ```sql
   insert into public.admin_users(user_id)
   values ('UUID_CUA_USER_VUA_TAO');
   ```
5. Trong Project Settings > API, lấy Project URL và `anon` key. Không đưa `service_role` key vào frontend.

## 2. Chạy thử trên máy
1. Cài Node.js LTS (18+).
2. Giải nén source, mở terminal tại thư mục dự án.
3. Chạy `npm install`.
4. Sao chép `.env.example` thành `.env` và điền:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Chạy `npm run dev`, mở URL Vite hiện ra.
6. Vào `/admin`, đăng nhập bằng user đã tạo và được thêm vào `admin_users`.

Các function API cần chạy trong môi trường Cloudflare Pages. Khi chạy local thuần `vite dev`, API Pages Functions chưa chạy. Có thể deploy bản preview lên Cloudflare để kiểm tra end-to-end; hoặc dùng Wrangler Pages dev sau khi build.

## 3. Đưa source lên GitHub
1. Tạo repository mới, ví dụ `library-cabinet`.
2. Đẩy toàn bộ source lên repository:
   ```bash
   git init
   git add .
   git commit -m "Initial library cabinet MVP"
   git branch -M main
   git remote add origin https://github.com/YOUR_NAME/library-cabinet.git
   git push -u origin main
   ```

## 4. Deploy miễn phí lên Cloudflare Pages
1. Cloudflare Dashboard > Workers & Pages > Create > Pages > Connect to Git.
2. Chọn repository vừa tạo.
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Framework preset: Vite (hoặc None).
6. Deploy.
7. Vào Settings > Variables and Secrets, thêm **Production** variables/secrets:
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role key (đặt dạng Secret).
8. Redeploy để function nhận secrets.
9. URL website sẽ có dạng `https://TEN-PROJECT.pages.dev`.

`SUPABASE_SERVICE_ROLE_KEY` chỉ dùng trong Pages Functions, tuyệt đối không đặt trong `VITE_*`, không commit vào GitHub và không gửi cho người dùng.

## 5. Kiểm tra
1. Mở `/admin`, đăng nhập.
2. Tạo tủ A01. Hệ thống trả QR và link.
3. Mở QR/link trên điện thoại ở chế độ không đăng nhập.
4. Thêm sách và gán vị trí.
5. Quét lại QR, thử tìm kiếm.
6. Thu hồi QR cũ và tạo mã mới để kiểm tra mã cũ không còn hoạt động.

## 6. Dữ liệu mẫu
Chạy `supabase/sample-data.sql` sau khi chạy schema. Dữ liệu mẫu tạo một tủ và một số sách. Mã QR mẫu được sinh trong trang admin, không có token cố định trong SQL.

## 7. Ghi chú kỹ thuật và vận hành
- Supabase RLS bật trên các bảng. Frontend chỉ dùng anon key để đăng nhập; mọi truy vấn dữ liệu đi qua Pages Functions.
- Pages Functions dùng service role ở server-side, tự xác thực JWT và kiểm tra `admin_users` trước thao tác quản trị.
- QR token có entropy 256-bit; database lưu hash để xác thực QR và token hiện tại để admin có thể hiển thị lại QR. Token chỉ được đọc qua Pages Function đã xác thực admin.
- Không có API công khai liệt kê toàn bộ tủ hoặc toàn bộ danh mục.
- Nên bật MFA cho tài khoản quản trị nếu phù hợp, dùng mật khẩu riêng mạnh, thu hồi QR khi nghi bị lộ và định kỳ xuất bản sao lưu.
- Free tier có giới hạn và điều khoản thay đổi. Supabase Free có thể tạm dừng project ít hoạt động; không có SLA/backup tự động tương đương gói trả phí. Kiểm tra trang pricing chính thức trước khi vận hành lâu dài.
- Với dữ liệu cần bảo mật thực sự, triển khai trong môi trường được phê duyệt thay vì dịch vụ cloud miễn phí công cộng.


## Nâng cấp từ MVP v1 lên v2

Bản v2 bổ sung: sửa/xóa tủ (không cho xóa tủ còn tài liệu), xem QR hiện tại cạnh nút cấp lại QR, quản lý danh mục loại tài liệu, chọn loại bằng dropdown, cảnh báo và chặn trùng vị trí, sơ đồ ngăn/tầng/vị trí ở trang quét QR và trang quản trị.

**Nếu website v1 đã chạy và bạn đã có dữ liệu:**
1. Mở Supabase → SQL Editor.
2. Chạy toàn bộ `supabase/migration-v2.sql` đúng một lần. Nếu migration báo có vị trí trùng, xem các nhóm trùng bằng truy vấn:
   ```sql
   select cabinet_id,shelf_no,level_no,position_no,count(*)
   from public.locations group by cabinet_id,shelf_no,level_no,position_no having count(*)>1;
   ```
   Chỉnh vị trí các tài liệu trùng trong hệ thống trước, sau đó chạy lại migration.
3. QR cũ chỉ lưu mã băm nên không thể khôi phục nguyên mã QR. Sau khi cập nhật website, bấm **Cấp lại QR** một lần cho từng tủ cũ; mã mới sẽ được lưu để từ đó có thể bấm **Xem QR hiện tại**. QR cũ bị vô hiệu hóa.
4. Cập nhật source code trên GitHub, để Cloudflare Pages tự build/deploy. Build command `npm run build`, output directory `dist`, deploy command để trống. Thư mục `functions/` ở root cần được giữ nguyên để Pages Functions hoạt động.

**Nếu cài mới:** chạy `supabase/schema.sql`, sau đó `supabase/sample-data.sql`; không cần chạy migration-v2.sql.

Lưu ý: `cabinet_tokens.token_value` chứa token QR hiện tại để admin có thể hiển thị lại QR. Cột này chỉ được truy cập từ Pages Functions bằng service-role key; không cấp quyền cho anon/authenticated. Không đưa service-role key lên frontend hoặc GitHub.
