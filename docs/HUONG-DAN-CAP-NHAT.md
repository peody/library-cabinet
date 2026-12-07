# QR chung cho ba tủ · Hướng dẫn cập nhật v3.2

Quy trình mới: **quét một mã → chọn Tủ 1, Tủ 2 hoặc Tủ 3 → tìm tài liệu → xem tầng lưu trữ**. Người tra cứu không cần đăng nhập. Trang quản trị có bảng QR để tải và in.

Hướng dẫn dành cho website library-cabinet đã nâng cấp v3, đang dùng Cloudflare Pages, Supabase và GitHub Desktop như những bước trước. Bản cập nhật tiếp tục dùng các tài khoản và cấu hình hiện tại.

## 1. Tải và giải nén

1. Tải gói `library-cabinet-v3.2.zip` được gửi kèm.
2. Nhấp chuột phải file ZIP → **Extract All…** → **Extract**.
3. Mở thư mục vừa giải nén. Có thư mục **website/**, file **04-qr-chung-ba-tu.sql**, hướng dẫn **HUONG-DAN-QR-CHUNG.md**, báo cáo kiểm tra và thư mục **neu-chua-nhap-file-chinh-thuc/**.

Mã nguồn để chép vào GitHub nằm bên trong website. Thư mục dữ liệu chính thức ở ngoài website chỉ phục vụ bước nhập còn thiếu từ lần cập nhật trước.

## 2. Xác định đã nhập dữ liệu chính thức hay chưa

Nếu bạn đã chạy SQL số 03 ở lần cập nhật trước, chuyển ngay sang bước 3. Dữ liệu trong file vị trí chính thức có:

| Tủ | Mã | Dòng tài liệu | Số bản |
| --- | --- | ---: | ---: |
| Tủ 1 | T01 | 152 | 176 |
| Tủ 2 | T02 | 131 | 149 |
| Tủ 3 | T03 | 35 | 40 |
| Tổng | | 318 | 365 |

Sau khi bạn thêm hoặc sửa dữ liệu thật, số liệu có thể thay đổi; không chạy lại SQL 03 chỉ để đưa các con số về bảng trên.

Nếu chưa từng nhập file vị trí chính thức, mở thư mục **neu-chua-nhap-file-chinh-thuc/** và đọc hướng dẫn ở đó. SQL 03 thay danh mục bằng đúng file Excel đã gửi, loại các dòng ngoài danh sách và tự tạo bản sao trước thay đổi. Chạy lại sẽ áp dụng lại nội dung/vị trí từ Excel và loại các dòng được bổ sung sau đó. **Thêm QR chung chỉ cần SQL 04; SQL 03 chỉ dùng khi còn thiếu bước nhập danh mục chính thức.**

## 3. Bổ sung QR chung trong Supabase

1. Nhấp chuột phải file **04-qr-chung-ba-tu.sql** → **Open with** → **Notepad**.
2. Nhấp trong nội dung → **Ctrl+A** → **Ctrl+C**.
3. Mở [Supabase Dashboard](https://supabase.com/dashboard), chọn đúng dự án website đang dùng.
4. Chọn **SQL Editor** → tạo **New query**.
5. Nhấn **Ctrl+V** để dán toàn bộ. Nhấn **Ctrl+End** để bỏ vùng chọn, tránh chỉ chạy một đoạn.
6. Nhấn **Run** và chờ hoàn tất.
7. Kết quả thành công có thông báo: **Đã sẵn sàng. Mở Quản trị → QR chung để tạo hoặc xem lại mã.**

SQL 04 không thêm, xóa hay di chuyển sách, không đổi tài khoản quản trị và không thay QR riêng từng tủ. Có thể chạy lại SQL 04; QR chung đang hoạt động được giữ. QR chung được tạo sau trong trang quản trị, nên chưa thấy mã ngay trong SQL Editor là bình thường.

Nếu có ERROR, giữ nguyên nội dung lỗi để xử lý trước khi triển khai. Nếu lỗi yêu cầu migration v3, kiểm tra đã chọn đúng dự án Supabase được nâng cấp v3 trước đó.

## 4. Chép mã nguồn vào repository hiện tại

1. Mở **GitHub Desktop**.
2. Ở **Current repository**, chọn **library-cabinet**.
3. Chọn **Repository → Show in Explorer**. Cửa sổ mở ra là thư mục đích.
4. Mở một cửa sổ File Explorer khác, vào thư mục **website** trong gói vừa giải nén.
5. Khi đang ở **bên trong website**, nhấn **Ctrl+A** rồi **Ctrl+C**.
6. Quay lại thư mục repository ở bước 3 → **Ctrl+V**.
7. Nếu Windows hỏi, chọn **Replace the files in the destination** để ghi đè source cũ.
8. Kiểm tra ở gốc repository có **package.json**, **src/**, **functions/**, **public/**. Đúng là **library-cabinet/src**, không phải **library-cabinet/website/src**.

Chỉ chép nội dung bên trong website. File Excel và SQL chứa danh mục thật được giữ bên ngoài repository. Các file cấu hình riêng `.env` hoặc `.dev.vars` trên máy được giữ; gói này chỉ có `.env.example`.

Nếu chưa dọn source ở bản v3.1, xóa các mục cũ sau trong repository nếu còn: `supabase/sample-data.sql`, `supabase/import-so-hoa-tu-sach.sql`, `supabase/migration-v2.sql`, `docs/ket-qua/`, `docs/DOI-CHIEU-DU-LIEU.md`. Chép đè không tự xóa những file đã bỏ khỏi phiên bản mới.

## 5. Commit, push và chờ triển khai

1. Quay lại GitHub Desktop → **Changes**.
2. Kiểm tra có các file mới **functions/api/library.js**, **src/pages/Library.jsx**, **src/components/SharedQrPoster.jsx**, cùng các file thay đổi khác.
3. Nhập **Summary**: `Add shared library QR v3.2`.
4. Nhấn **Commit to main** nếu vẫn dùng nhánh main như trước.
5. Nhấn **Push origin**.
6. Mở Cloudflare → **Workers & Pages** → chọn dự án **Pages hiện tại** → **Deployments**.
7. Chờ deployment ứng với commit mới báo thành công.
8. Mở website đang dùng, vào **/admin** và nhấn **Ctrl+F5**.

Git integration của Pages tự triển khai khi push lên nhánh production đang cấu hình. Build vẫn là **npm run build**, output **dist**. Bốn biến Supabase đang hoạt động tiếp tục dùng được. Chạy SQL 04 trước bước này để API mới có đủ hàm trong database.

## 6. Tạo một QR dùng chung

1. Đăng nhập quản trị trên **địa chỉ website production đã triển khai**.
2. Chọn mục **QR chung** trên thanh điều hướng.
3. Lần đầu, nhấn **Tạo QR chung**.
4. Chờ hệ thống tạo mã và hiển thị bảng QR.
5. Nhấn nút **Mở trang chọn tủ** để kiểm tra đường dẫn.
6. Phải thấy ba thẻ **Tủ 1**, **Tủ 2**, **Tủ 3**. Chọn từng tủ để xem danh mục; **Chọn tủ khác** đưa về màn hình lựa chọn.

Các lần vào QR chung sau hiển thị lại đúng mã hiện tại. Bạn có thể in thêm bất cứ lúc nào. Nếu mở admin trên localhost hoặc địa chỉ preview, bảng QR sẽ chứa địa chỉ đó; hãy dùng domain production để tải bản in dán tủ.

## 7. Tải và in bảng QR

Bảng QR có các lựa chọn:

| Lựa chọn | Công dụng |
| --- | --- |
| Tải PNG | Ảnh độ phân giải cao, tiện gửi đi in hoặc chèn vào tài liệu |
| Tải SVG | Hình vector, phóng to khi in vẫn sắc nét |
| In / Lưu PDF | Mở hộp thoại in; chọn máy in hoặc Save as PDF |
| Sao chép đường dẫn | Sao chép đúng đường dẫn QR chung đang hiển thị |
| Mở trang chọn tủ | Kiểm tra trải nghiệm của người quét |

Để in:

1. Nhấn nút **In / Lưu PDF**.
2. Chọn giấy **A4**, chiều **dọc**.
3. Chọn tỉ lệ **100%** nếu có. Bản thiết kế đã chừa khoảng cách với mép giấy.
4. Tắt **Headers and footers / Đầu trang và chân trang** để trình duyệt không thêm ngày, số trang và URL.
5. Kiểm tra bản xem trước có một trang, đầy đủ thiết kế và QR.
6. Chọn máy in rồi **Print**, hoặc **Save as PDF** rồi lưu.

Có thể đặt một bảng ở khu vực chung của ba tủ, hoặc in nhiều bản giống hệt nhau trên các cửa tủ. Dùng camera điện thoại quét thử bản giấy trước khi dán cố định. Giữ vùng trắng quanh QR khi cắt/dán để mã dễ nhận diện.

## 8. Khi nào cần cấp lại QR?

Thêm sách, sửa thông tin, đổi tầng hay đổi tên tủ đều không cần mã mới. QR chung đọc danh mục hiện tại. Nếu sau này thêm tủ, tủ mới cũng có trong màn hình chọn.

Chỉ dùng **Cấp lại QR chung** khi muốn thu hồi đường dẫn chung trước đó. Hệ thống hỏi xác nhận trước khi đổi. Sau khi cấp lại, mã chung cũ hết hiệu lực; cần tải và in bảng mới. Thao tác này không thay các QR riêng từng tủ.

QR riêng đã in ở phiên bản trước vẫn mở trực tiếp tủ tương ứng. Để dùng màn hình chọn ba tủ mới, dán bảng QR chung vừa tạo.

## 9. Kiểm tra sau cập nhật

| Kiểm tra | Kết quả cần thấy |
| --- | --- |
| Quét QR chung trên điện thoại | Mở màn hình chọn tủ, không yêu cầu đăng nhập |
| Chọn Tủ 1, 2, 3 | Mỗi tủ có đúng danh mục của mình |
| Chọn tài liệu | Thấy tên tủ và tầng lưu trữ |
| Chọn tủ khác | Trở về màn hình chọn tủ |
| Làm mới trang khi đang ở một tủ | Vẫn mở đúng tủ qua QR chung |
| Mở lại quản trị → QR chung | Giữ cùng mã đã tạo |
| Tải hoặc in bảng QR | Có cả thiết kế và mã quét, một trang A4 |

## 10. Nếu chưa thấy thay đổi

- **Không có mục QR chung:** kiểm tra đúng thư mục website, đã push và deployment mới thành công; nhấn Ctrl+F5.
- **Báo thiếu 04-qr-chung-ba-tu.sql:** chạy SQL 04 trong đúng Supabase project mà website đang kết nối.
- **Danh mục chưa đúng file chính thức:** kiểm tra bước 2, không tạo thêm tủ trùng mã để chữa lỗi.
- **QR mở localhost hoặc preview:** mở admin trên domain production, tải lại bảng QR hiện tại để lấy đúng domain.
- **Mã cũ báo không hoạt động sau cấp lại:** tải bảng mới trong QR chung và thay bản in cũ.

## Nguồn hướng dẫn nền tảng

- [Supabase: database và SQL Editor](https://supabase.com/docs/guides/database/overview)
- [GitHub Desktop: commit và push](https://docs.github.com/en/desktop/making-changes-in-a-branch/committing-and-reviewing-changes-to-your-project-in-github-desktop)
- [Cloudflare Pages: triển khai qua Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/)
