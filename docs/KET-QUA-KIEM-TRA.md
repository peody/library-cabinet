# Kết quả kiểm tra QR chung · v3.2

Ngày kiểm tra: 07/12/2026. Source được kiểm tra cục bộ; chưa triển khai hoặc thay đổi dữ liệu trên Cloudflare/Supabase của người dùng.

## Kết quả

| Nhóm | Kết quả |
| --- | --- |
| Database PostgreSQL/PGlite và API Pages Functions | 28/28 đạt |
| Trình duyệt Chromium, API dùng đầu ra SQL với dữ liệu chính thức | 21/21 đạt, không có lỗi JavaScript |
| Giải mã QR từ ảnh xem trước, PNG xuất và bản PDF đã render | 3/3 giải mã đúng đường dẫn được truyền vào |
| Bản in PDF | 1 trang A4 dọc, chữ tiếng Việt đúng, không có giao diện quản trị |
| Production build | Thành công; 1.627 modules, phiên bản 3.2.0 |

## Dữ liệu và quyền truy cập

Chạy migration trên database đã có 318 dòng tài liệu chính thức, 365 bản, ba tủ, 78 nhãn loại tài liệu. Đã đối chiếu giữ nguyên các bản ghi, vị trí và mã QR riêng. Màn hình chọn tủ có đúng 152/131/35 dòng và 176/149/40 bản cho Tủ 1/2/3.

API công khai kiểm tra token chung trước khi trả thông tin. UUID tủ đơn lẻ không truy cập được danh mục. Màn hình chọn tủ không nhận tên sách hoặc QR riêng; sau khi chọn chỉ tải tài liệu của tủ đó. Không có source_payload, khóa nhập liệu hay thông tin quản trị trong API tra cứu.

Đã kiểm tra tạo lần đầu, gọi tạo lại trả cùng mã, ràng buộc chỉ một mã hoạt động, cấp lại thu hồi mã trước, cấp lại lỗi giữ mã hiện tại. Các lời gọi tạo được xếp hàng cùng dùng khóa giao dịch; đây là kiểm tra cục bộ, không phải kiểm thử tải đồng thời trên Supabase production. Chạy lại migration giữ dữ liệu và QR. RLS và quyền của anon, authenticated, service_role đã được kiểm tra.

## Luồng sử dụng

Đã kiểm tra chọn cả ba tủ, tải lại đường dẫn trực tiếp, nút Back của trình duyệt, Chọn tủ khác, tìm theo mã, lọc tầng, chi tiết tài liệu và đánh dấu tầng. QR riêng cũ vẫn hoạt động.

Đã kiểm tra trạng thái đang tải, lỗi máy chủ, thử lại, danh mục rỗng, đường dẫn sai, QR thu hồi, tủ không tồn tại và thiếu migration. Trang quản trị tạo mã khi bấm nút; mở lại hoặc làm mới giữ mã. Hủy cấp lại không thay đổi; xác nhận mới đổi một lần. Màn hình chọn tủ và QR quản trị không tràn ngang ở chiều rộng 390 px và 320 px.

## Thiết kế và xuất QR

Mã QR được tạo từ URL thực bằng qrcode.react, có khoảng trắng bốn module và thêm vùng trắng của khung. Hình trang trí nằm ngoài mã. SVG chứa toàn bộ hình vector; PNG xuất 2520 × 3564 px. Bản in chỉ có poster trên một trang A4; sau in trang quản trị được khôi phục.

Đã dùng jsQR giải mã ba ảnh: ảnh giao diện, PNG tải xuống và ảnh render từ PDF. Cả ba trả đúng URL đầu vào. Đã mở ảnh để kiểm tra bố cục, khoảng trắng, chữ tiếng Việt và không có cắt mép nội dung. Mã dùng trong kiểm tra thuộc môi trường cục bộ, không phải QR đã được tạo trên website của người dùng; không được đóng gói bàn giao.

## Phạm vi bàn giao và kiểm tra tại chỗ

Thư mục website chỉ chứa source và cấu hình mẫu trống. Không có danh sách sách thật, workbook, token QR, ảnh chụp màn hình hoặc fixture kiểm thử. SQL nhập danh mục chính thức nằm bên ngoài website, chỉ dùng nếu còn thiếu bước nhập ở bản cập nhật trước. SQL 04 chỉ bổ sung QR chung, không nhập lại dữ liệu.

Sau khi người dùng chạy SQL, push source và deployment thành công, cần tạo QR chung ở trang quản trị production, rồi dùng camera điện thoại quét bản giấy thực tế. Chưa xác nhận camera, máy in hoặc phiên đăng nhập thật trên thiết bị của người dùng.
