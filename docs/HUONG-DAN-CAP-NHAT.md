# Cập nhật dữ liệu và vị trí chính thức — v3.1

Dành cho website đã chạy thành công file 01 nâng cấp v3 và file 02 nhập dữ liệu trước đó. Bản này sử dụng workbook **Số hoá tủ sách(1).xlsx** làm danh mục chính thức.

## Kết quả sau đồng bộ

| Tủ | Mã | Dòng tài liệu | Số bản |
| --- | --- | ---: | ---: |
| Tủ 1 | T01 | 152 | 176 |
| Tủ 2 | T02 | 131 | 149 |
| Tủ 3 | T03 | 35 | 40 |
| **Tổng** | | **318** | **365** |

Mỗi dòng đã có tủ/tầng theo file; không cần xếp lại bằng tay. Cột Ngăn n được hiển thị thành Tầng n và giữ nguyên số. Ba tủ dùng sơ đồ 4 tầng theo ảnh đã cung cấp; Tủ 3 chưa có bản ghi ở tầng 1 và 4 trong file. Sơ đồ vẫn dùng quy ước tầng 1 ở trên cùng.

## 1. Giải nén gói cập nhật

Mở gói v3.1. Bạn sẽ thấy thư mục **website/**, file **03-dong-bo-du-lieu-chinh-thuc.sql** và các tài liệu hướng dẫn. Mã nguồn để đưa lên GitHub nằm bên trong website; SQL có danh sách sách thật nằm bên ngoài.

## 2. Chạy SQL đồng bộ

1. Nhấp phải file 03 → Open with → Notepad.
2. Bấm vào nội dung, nhấn Ctrl+A rồi Ctrl+C để sao chép toàn bộ.
3. Mở đúng dự án Supabase đang dùng → SQL Editor → New query.
4. Dán bằng Ctrl+V; nhấn Ctrl+End để bỏ vùng đang chọn.
5. Bấm Run và chờ hoàn tất.
6. Kiểm tra báo cáo cuối: đúng 3 tủ, 318 dòng tài liệu, 365 bản; không còn dòng chờ xếp hoặc bản ghi ngoài danh sách.

**Đây là đồng bộ thay thế danh mục hiện tại theo file chính thức.** Script loại bỏ các sách, tủ và loại tài liệu ngoài danh sách, bao gồm dữ liệu demo hoặc dòng tự nhập không có trong file. Script chụp bản sao các bảng danh mục trước khi thay đổi; bản sao nằm trong schema riêng, không xuất hiện ở website hay API.

Chạy lại không nhân đôi dữ liệu nhưng sẽ áp dụng lại tên, loại, số lượng, năm và vị trí từ file này, đồng thời loại các dòng thêm ngoài danh sách. Sau này chỉ chạy lại khi muốn đưa danh mục về đúng bản Excel này. Tình trạng của bản ghi khớp được giữ vì file không có cột tình trạng.

Bạn đã chạy migration v3 nên dùng file 03 mới. File 02 cũ là danh sách trước khi có vị trí chính thức, không dùng để nhập thêm sau bản cập nhật này.

Nếu query báo ERROR, dừng ở thông báo đó và gửi nội dung lỗi. Phần thay đổi chính được thực hiện trong một giao dịch để lỗi không để lại danh mục đang sửa dở.

## 3. Cập nhật mã nguồn

1. Mở GitHub Desktop → chọn repository library-cabinet → Repository → Show in Explorer. Đây là thư mục đích.
2. Mở thư mục website trong gói v3.1 bằng một cửa sổ khác.
3. Trong website, chọn tất cả nội dung bằng Ctrl+A rồi Ctrl+C.
4. Quay về thư mục đích, Ctrl+V; chọn Replace the files in the destination nếu Windows hỏi ghi đè.
5. package.json, src, functions và public phải cùng nằm ngay ở gốc repository.

### Xóa các file cũ đã được thay thế

Việc chép đè không tự xóa file cũ vắng mặt trong gói mới. Trong **thư mục repository**, xóa các mục sau nếu còn:

- `supabase/sample-data.sql` — script tạo dữ liệu mẫu của các bản trước.
- `supabase/import-so-hoa-tu-sach.sql` — script nhập danh sách trước khi có vị trí chính thức, nếu từng chép vào repo.
- `supabase/migration-v2.sql` — migration cũ, không dùng ở quy trình v3.1.
- `docs/ket-qua/` — các báo cáo máy kiểm tra v3 cũ; bản bàn giao có báo cáo mới thay thế.
- `docs/DOI-CHIEU-DU-LIEU.md` — đối chiếu lô cũ, nếu còn trong repo.

Giữ file SQL số 03 và tài liệu đối chiếu bên ngoài repository. Các file cấu hình riêng đang hoạt động được giữ trong thư mục dự án.

## 4. Commit và triển khai

1. Quay lại GitHub Desktop → Changes. Các file vừa xóa phải hiện là deleted, các file giao diện hiện modified/added.
2. Nhập Summary: `Use official cabinet inventory v3.1`.
3. Bấm Commit to main → Push origin.
4. Mở Cloudflare → Workers & Pages → dự án Pages đang dùng → Deployments.
5. Chờ đúng commit vừa gửi báo thành công.
6. Mở website/admin và nhấn Ctrl+F5 để tải bản mới.

Build vẫn là npm run build, output dist. Giữ các biến Supabase đang dùng; không cần tạo lại tài khoản admin, project hay kết nối GitHub.

## 5. Kiểm tra dữ liệu chính thức và QR

1. Vào Tài liệu: Tổng tài liệu 318, Chờ xếp vị trí 0, Tủ đang quản lý 3, Bản đã ghi số lượng 365.
2. Vào Tủ sách & QR: có T01 — Tủ 1, T02 — Tủ 2, T03 — Tủ 3.
3. Chọn Xem QR hiện tại → Mở trang tra cứu ở từng tủ.
4. Đối chiếu số tài liệu mỗi tủ: 152, 131, 35.
5. Chọn một tầng và một tài liệu để kiểm tra đúng số tầng.
6. Chọn Tải PNG hoặc In QR để lấy mã dán cho đúng tủ.

Tủ đã có đúng mã T01/T02/T03 được giữ ID và QR đang hoạt động. Tủ ngoài ba mã này bị loại khỏi danh mục; QR của các tủ đó không còn truy cập được. Tủ chính thức mới được tạo QR ngẫu nhiên ngay trong database. Nếu một tủ cũ chỉ lưu hash mà chưa lưu link, chức năng khôi phục bằng đường dẫn QR đang hoạt động vẫn dùng được.

## 6. Phục hồi nếu cần

Thư mục khoi-phuc trong gói có SQL xem các bản sao và script phục hồi có chặn chạy khi chưa chọn UUID bản sao. Chỉ dùng phần này khi cần hoàn tác toàn bộ danh mục; hướng dẫn trong chính các file. Không dùng phục hồi trong quy trình cập nhật bình thường.

## Giới hạn dữ liệu nguồn

File có 78 nhãn phân loại, giữ theo cách ghi nguồn; 3 dòng thiếu loại và 5 dòng thiếu năm vẫn được giữ trống. Ô tác giả x/X được coi là chưa ghi tên, còn nguyên giá trị gốc để đối chiếu. Những dòng trùng tên vẫn được giữ vì là các dòng độc lập của danh mục chính thức.
