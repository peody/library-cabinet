# Cập nhật website đang chạy lên v3

Dành cho website Cloudflare Pages + Supabase đã hoạt động ở v1 hoặc v2. Không tạo lại dự án, repository hoặc tài khoản admin.

## 1. Chuẩn bị

Giải nén gói v3 vào một thư mục riêng. Gói có thư mục **website/** chứa mã nguồn và hai file SQL được đánh số **01**, **02** ở ngoài. Trong GitHub Desktop, chọn đúng repository đang kết nối với Pages, rồi dùng **Repository → Show in Explorer** để mở đúng thư mục chứa package.json. Giữ bản sao source hiện tại và xuất danh mục để đối chiếu. CSV không thay thế bản sao toàn bộ database nếu bạn đã có quy trình backup riêng.

Nếu còn thay đổi chưa commit, lưu riêng hoặc commit trước khi chép bản cập nhật.

## 2. Nâng cấp database

1. Mở **01-nang-cap-v3.sql** trong gói tải về bằng Notepad hoặc VS Code. File này có nội dung giống `website/supabase/migration-v3.sql`; chỉ cần chạy một trong hai bản.
2. Sao chép toàn bộ nội dung.
3. Mở đúng dự án Supabase đang dùng → **SQL Editor → New query**.
4. Dán nội dung và bấm **Run**.
5. Chỉ chuyển bước khi không có lỗi.

Migration giữ sách và QR, bổ sung dữ liệu số lượng/năm/nhóm nguồn, cho phép chưa xếp tủ và bỏ ràng buộc một sách trên một ô. Vị trí cũ giữ phần tầng đã ghi. Script có thể chạy lại, không tự xóa sách hoặc reset QR.

**Không chạy lại schema.sql, sample-data.sql hoặc migration-v2.sql trong quy trình nâng cấp này.**

## 3. Nhập toàn bộ danh sách Excel

1. Mở **02-nhap-danh-muc-sach.sql** ở ngoài thư mục website.
2. Dán toàn bộ nội dung vào một **New query** khác.
3. Bấm **Run** và đối chiếu kết quả: **121 bản ghi**, **138 bản đã biết số lượng**, **3 dòng chưa ghi số lượng**.

Mã tài liệu bắt đầu bằng SHTS-. Ba nhóm nguồn CPD-CKB, Dân tộc và Tôn giáo có lần lượt 11, 79 và 31 dòng. Bốn dòng chỉ có STT không được nhập thành sách. Tác giả ghi x hiển thị là chưa cập nhật; dữ liệu gốc vẫn được giữ.

Tất cả tài liệu mới chưa có tủ/tầng, theo lựa chọn **Chờ xếp vị trí**. Chúng xuất hiện trong admin, chưa xuất hiện khi quét QR của một tủ cho đến khi bạn gán vị trí.

Chạy lại script không tạo bản sao hoặc ghi đè các dòng đã nhập. Vị trí và thông tin đã sửa sau lần nhập đầu được giữ. Nếu mã dành cho lô nhập đã thuộc sách khác, script báo lỗi để kiểm tra.

## 4. Cập nhật source trên GitHub

1. Mở thư mục **website/** trong gói v3, chọn các file/thư mục bên trong nơi có package.json.
2. Chép vào đúng thư mục repository đã mở từ GitHub Desktop và ghi đè file tương ứng.
3. Không chép thêm một tầng thư mục library-cabinet-v3 hoặc website vào repository: package.json phải vẫn ở gốc. File 02 chứa danh sách sách thật và file đối chiếu dữ liệu để bên ngoài repository, chỉ dùng cho Supabase và đối chiếu.
4. Giữ nguyên .git và các file .env/.dev.vars riêng của bạn.
5. Trong GitHub Desktop, kiểm tra Changes → nhập Summary `Upgrade catalog to v3 - cabinet and floor` → **Commit to main** → **Push origin**.

Cloudflare Pages tự build khi nhánh production nhận commit nếu đã bật tự động triển khai. Giữ đúng dự án Pages đang có địa chỉ pages.dev.

| Mục | Giá trị |
| --- | --- |
| Build command | npm run build |
| Build output | dist |
| Root directory | Thư mục chứa package.json |
| Node.js | 22 trở lên |

Không tạo Worker mới hoặc thêm npx wrangler deploy. Giữ các biến Supabase đang hoạt động.

## 5. Gán tủ và tầng

1. Mở /admin, đăng nhập tài khoản cũ.
2. Trong mục tủ, kiểm tra tên tủ và số tầng thực tế.
3. Trong danh mục tài liệu, lọc **Chờ xếp vị trí**, lọc nhóm nguồn nếu cần.
4. Đánh dấu những sách bạn đã kiểm tra nằm cùng một tủ/tầng.
5. Bấm **Gán tủ / tầng**, chọn tủ và tầng, rồi bấm **Xác nhận xếp vị trí**.
6. Với một sách, dùng nút Sửa để chọn tủ và tầng trong biểu mẫu.

Sơ đồ đặt **Tầng 1 trên cùng**, tăng xuống dưới. Gáy sách trong hình là minh họa cho tầng, không phải vị trí đánh số. Nhiều tài liệu trên cùng tầng được lưu bình thường.

Một dòng có số lượng lớn hơn 1 đại diện các bản cùng nằm tại một tủ/tầng; nếu chia ra nhiều tầng, hãy tách dòng bằng các mã khác nhau và điều chỉnh số lượng.

## 6. Dùng lại QR hiện tại

QR đã dán vẫn truy cập được sau nâng cấp nếu còn hoạt động. Xem QR chỉ mở lại mã.

Nếu QR cũ chưa có link để hiển thị: quét tờ QR, sao chép URL và dùng chức năng khôi phục trong admin của đúng tủ. Server kiểm tra link khớp token hoạt động trước khi lưu; không cần in lại.

Chỉ bấm **Cấp lại QR** khi muốn đổi mã. Khi đó mã trước mất hiệu lực và cần thay tờ in.

## 7. Kiểm tra sau cập nhật

| Kiểm tra | Kết quả mong đợi |
| --- | --- |
| Lọc ba nhóm nguồn | Có 11 / 79 / 31 dòng từ Excel |
| Xếp ba sách cùng một tầng | Thành công, không báo trùng ô |
| Quét QR của tủ vừa xếp | Chỉ thấy sách thuộc tủ đó |
| Tìm không dấu | Khớp tên có dấu tương ứng |
| Bấm một tầng | Danh mục lọc đúng tầng |
| Chọn một tài liệu | Đánh dấu tầng trên sơ đồ |
| Sửa dòng chưa có số lượng | Vẫn trống nếu chưa điền |
| Chạy lại SQL nhập | Không tăng 121 dòng, không mất vị trí đã gán |
| Giảm tầng của tủ xuống dưới tầng có sách | Bị từ chối, cần chuyển sách trước |

## Khi gặp lỗi

Gửi thông báo lỗi và bước đang làm. Với SQL, gửi dòng ERROR và tên script; với Cloudflare, gửi đoạn lỗi build. Không gửi mật khẩu/khóa server. Xem KET-QUA-KIEM-TRA.md để phân biệt kiểm tra trong môi trường phát triển và kiểm tra trên tài khoản thật.
