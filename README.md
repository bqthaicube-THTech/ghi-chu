# Ghi chú cá nhân

Web ghi chú nhanh bằng chữ hoặc giọng nói, dùng không cần đăng nhập: https://bqthaicube-thtech.github.io/ghi-chu/

- Tự xếp danh mục theo từ khóa, lọc theo danh mục, nhãn và thời gian
- Xuất file Excel, sao lưu và khôi phục
- Đồng bộ giữa điện thoại và máy tính qua Google Sheet riêng của bạn

Kho này không chứa ghi chú nào. Ghi chú nằm trên trình duyệt, hoặc trong Google Sheet của chủ sổ khi bật đồng bộ.

<a name="dong-bo"></a>
## Cài đồng bộ (làm một lần, khoảng 5 phút)

1. Vào [sheets.new](https://sheets.new) để tạo một Google Sheet mới, đặt tên ví dụ "Sổ ghi chú".
2. Trong Sheet, chọn **Tiện ích mở rộng > Apps Script**.
3. Xóa hết mã có sẵn, dán toàn bộ nội dung file [Code.gs](Code.gs) vào.
4. Bấm biểu tượng lưu.
5. Bấm **Triển khai > Triển khai mới**. Ở bánh răng chọn **Ứng dụng web**, rồi chọn:
   - Thực thi với tư cách: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
6. Bấm **Triển khai**, rồi **Cấp quyền truy cập** và chọn tài khoản Google của bạn. Nếu Google báo "ứng dụng chưa được xác minh", bấm **Nâng cao > Đi tới … (không an toàn)**, vì đây là mã do chính bạn tạo.
7. Sao chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/.../exec`).
8. Mở web ghi chú trên máy tính, bấm **Đồng bộ điện thoại và máy tính**, dán link, đặt mã PIN (4 đến 12 chữ số) rồi bấm **Kết nối**. Lần đầu kết nối, mã bạn nhập sẽ thành mã PIN của sổ. Ghi chú đang có trên máy sẽ tự chuyển lên Sheet.
9. Bấm lại nút đồng bộ để lấy link cho điện thoại. Mở link đó trên điện thoại và nhập mã PIN.

Muốn đổi mã PIN: trong Apps Script chọn hàm `datLaiPin` rồi bấm **Chạy**, sau đó kết nối lại từ web với mã mới. Mỗi máy khác sẽ hỏi lại mã PIN.

Tự sao lưu 2 lần mỗi ngày: trong Apps Script mở **Trình kích hoạt** (biểu tượng đồng hồ), thêm hai trình kích hoạt cho hàm `saoLuu`, loại theo thời gian, hẹn hằng ngày lúc 7 đến 8 giờ sáng và 7 đến 8 giờ tối. Mỗi lần chạy tạo một trang ẩn "Sao lưu ...", giữ 14 bản gần nhất.

Nhập sai mã PIN 5 lần, sổ sẽ khóa 10 phút. Giữ kín link có mã sổ (phần sau dấu #).
