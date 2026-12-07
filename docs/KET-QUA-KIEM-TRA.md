# Kết quả kiểm tra v3.1

Ngày: 07/12/2026. Các kiểm tra chạy cục bộ, chưa triển khai lên tài khoản Cloudflare/Supabase của người dùng.

| Nhóm | Kết quả |
| --- | --- |
| Đối chiếu workbook | 318 dòng, 365 bản, toàn bộ vị trí có nguồn; file gốc giữ nguyên |
| SQL PostgreSQL/PGlite | 19/19 đạt |
| Trình duyệt trên dữ liệu đầu ra SQL | 12/12 đạt, không có pageerror |
| Build production | Thành công, 1.623 modules; phiên bản 3.1.0 |

## SQL

Đã chạy thật SQL trên PostgreSQL qua PGlite: đồng bộ từ lô cũ kèm dữ liệu ngoài danh sách, kiểm tra tất cả trường và tủ/tầng của 318 dòng, giữ 101 UUID khớp, loại dữ liệu không thuộc nguồn, giữ QR của mã tủ chính thức và tạo QR mới tại thời điểm chạy. Đã đối chiếu snapshot cả năm bảng, quyền truy cập bản sao, chạy lại giữ ID/QR, đồng bộ lại sửa đổi, cố tình gây lỗi muộn để xác minh rollback toàn giao dịch, và phục hồi chính xác toàn bộ trạng thái trước đó. Cài trên schema v3 trống cũng đạt.

## Giao diện

Trình duyệt sử dụng đầu ra RPC của database kiểm thử có dữ liệu danh mục thật từ file. Supabase Auth và HTTP được mô phỏng cục bộ; UUID/QR chỉ thuộc database kiểm thử và không được đưa vào mã nguồn bàn giao.

Đã xác minh trang chủ không có tủ/danh mục giả; ba tủ hiển thị đúng số dòng/số bản từng tầng; chọn tầng và xem chi tiết đúng vị trí; tải thêm hiển thị đủ 152 dòng của Tủ 1; admin có318 dòng,365 bản,3 tủ và0 chờ xếp; QR đúng tủ; có78 nhãn loại; QR sai hiện lỗi và không thay bằng danh sách mẫu. Trang tra cứu và quản trị tủ ở chiều rộng390px không tràn ngang.

## Phạm vi bàn giao

Gói website không chứa script sinh dữ liệu mẫu, danh sách sách thật, ảnh tủ gốc hoặc token QR. File SQL đồng bộ và báo cáo đối chiếu nằm ngoài thư mục website. Các fixture, ảnh chụp trình duyệt và dữ liệu kiểm thử không nằm trong gói.

Chưa xác nhận đăng nhập thật, camera điện thoại hoặc máy in trên thiết bị người dùng. Sau khi chạy SQL và deploy source, kiểm tra lại ba QR trên website thật theo hướng dẫn cập nhật.
