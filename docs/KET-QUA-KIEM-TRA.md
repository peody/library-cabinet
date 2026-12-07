# Kết quả kiểm tra bản 3

Ngày kiểm tra: 07/12/2026. Phạm vi: mã nguồn và SQL được bàn giao trong gói này.

## Kết quả

| Nhóm kiểm tra | Kết quả | Môi trường |
| --- | --- | --- |
| Build production | Thành công, 1.623 modules | Vite 6.4.6, Node.js 24 |
| Database, migration, nhập dữ liệu | 38/38 đạt | PostgreSQL qua PGlite, database kiểm thử riêng |
| API quản trị và tra cứu | 16/16 đạt | Chạy handler Node với phản hồi Supabase mô phỏng |
| Luồng giao diện | 14/14 đạt, không có pageerror | Chromium/Playwright, API và đăng nhập mô phỏng |
| Dữ liệu thật trong bundle | Không phát hiện tên/mã của 121 dòng nguồn | Đối chiếu dist với danh sách đã đọc từ Excel |

## Những hành vi đã xác minh

### Database

- Cài mới và nâng cấp từ schema v1/v2; chạy lại migration vẫn giữ sách, vị trí theo tầng và QR đang có.
- Nhập đủ 121 bản ghi, 138 bản có số lượng xác định và ba số lượng NULL; toàn bộ lô mới chưa được gán tủ/tầng.
- Chạy lại SQL không tạo thêm bản sao và không ghi đè tên, số lượng hoặc vị trí đã sửa.
- Cho phép nhiều sách chung một tầng; mã tài liệu vẫn phải duy nhất.
- Lưu sách cùng vị trí trong một giao dịch; lỗi tầng/mã không để lại thay đổi dở dang.
- Gán hàng loạt cùng thành công hoặc cùng bị hủy nếu có dòng không hợp lệ.
- Chặn xóa tủ hoặc loại tài liệu đang được dùng; chặn giảm số tầng xuống dưới tầng có sách.
- QR chỉ trả sách có tầng hợp lệ trong đúng tủ; bản ghi chờ xếp hoặc vị trí cũ không khớp không xuất hiện công khai.
- Khôi phục đường dẫn QR cũ đúng tủ, cấp lại và thu hồi; lỗi không làm mất QR đang hoạt động.
- Role anon và authenticated không có quyền đọc/ghi trực tiếp bảng hoặc gọi RPC nghiệp vụ. Functions kiểm tra phiên quản trị và allowlist rồi dùng khóa server.

### API

- Từ chối người chưa đăng nhập hoặc tài khoản không nằm trong admin_users.
- Hỗ trợ khóa Supabase secret mới và service_role cũ, không đưa secret mới vào Bearer.
- Kiểm tra định dạng đầu vào, lỗi JSON, mã định danh, tầng, danh sách gán hàng loạt.
- Không trả lỗi SQL thô cho trình duyệt.
- Phân trang danh sách lớn hơn 1.000 bản ghi.
- QR sai/không tồn tại có phản hồi phù hợp, không cache dữ liệu danh mục.

### Giao diện

- Mở QR, tìm tiếng Việt không dấu, lọc theo tầng và xem tầng được đánh dấu trong chi tiết tài liệu.
- Trang tra cứu ở chiều rộng 390px không tràn ngang.
- Đăng nhập quản trị bằng dịch vụ mô phỏng và tải danh mục.
- Lọc hai sách chờ xếp, chọn cả hai và gán đúng tủ/tầng.
- Sửa sách chưa có số lượng vẫn giữ NULL nếu người dùng không điền.
- Thêm một tài liệu nữa vào tầng đã có tài liệu, chọn loại từ dropdown.
- Hộp xác nhận xóa có sơ đồ đúng tầng; xóa đúng bản ghi đã chọn.
- Xem QR hiện tại, kiểm tra đúng URL tủ và tải PNG.
- Trang quản trị tủ và hộp sửa tủ ở chiều rộng 390px không tràn ngang.
- Tra cứu sau khi làm mới phản ánh các tài liệu vừa được xếp và không còn bản ghi đã xóa.

## Phạm vi chưa được xác nhận trên hệ thống thật

Các kiểm tra trên không dùng tài khoản Cloudflare/Supabase của người dùng và không thay đổi website đang chạy. Chưa thực hiện đăng nhập thật, deploy vào dự án thật, quét bằng camera điện thoại hoặc in QR bằng máy in thật. Sau khi cập nhật, thực hiện mục kiểm tra trong HUONG-DAN-CAP-NHAT.md trên website của bạn.

PGlite giúp thực thi SQL PostgreSQL trong môi trường kiểm thử; đây không phải một lần chạy trên hạ tầng Supabase đang dùng. Kiểm tra trình duyệt dùng dữ liệu giả, không hiển thị danh sách tài liệu thật trên một URL xem trước.

Các file JSON trong thư mục ket-qua/ ghi từng trường hợp đã chạy. Mã nguồn giao diện và SQL nhập không chứa chức năng đọc nội dung sách.
