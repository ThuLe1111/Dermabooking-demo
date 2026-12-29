# PROJECT STATUS – DERMABOOKING

Cập nhật: 14/12/2026

## 1. Hiện trạng

**Hướng hiện tại: website demo chạy hoàn toàn trên trình duyệt** (ADR-023). Theo yêu cầu "xoá hết các backend và csdl… chỉ tạo ra website demo", phần backend Spring Boot và MySQL không được làm; JDK, Maven và MySQL đã tải về trước đó đã bị xóa.

| Hạng mục | Trạng thái |
|---|---|
| Frontend React 19 + TypeScript + Vite + Tailwind v4 | Xong bản demo, `npm run build` thành công |
| Dữ liệu | Giả lập, sinh tự động, lưu `localStorage` (khóa `dermabooking-demo-v1`) |
| Backend Spring Boot, MySQL, Flyway | Chưa làm (tạm dừng theo yêu cầu) |
| Unit test / Integration test tự động | Chưa có |
| Docker, Docker Compose | Chưa có |
| Báo cáo đồ án (Word) | Không đưa vào repo (chứa thông tin cá nhân) |

Không chức năng nào đạt Definition of Done (cần API và CSDL thật), nên cột "Trạng thái" trong FUNCTION_LIST vẫn là TODO. Mức độ có trong bản demo nằm ở cột "Bản demo".

## 2. Độ phủ của bản demo (theo FUNCTION_LIST)

| Ưu tiên | Có | Một phần | Chỉ xem | Chưa có | Tổng |
|---|---:|---:|---:|---:|---:|
| P0 | 58 | 5 | 15 | 9 | 87 |
| P1 | 7 | 2 | 0 | 18 | 27 |
| P2 | 2 | 2 | 0 | 12 | 16 |
| Tổng | 67 | 9 | 15 | 39 | 130 |

P0 còn thiếu: đăng ký tài khoản, đổi mật khẩu, quản lý thông tin tài khoản, quản lý tài khoản nhân viên, gán vai trò, khóa tài khoản (F02.01, 03, 05–08), phân công nhân viên theo cơ sở (F03.05), điều chỉnh ca làm việc (F06.06), ngừng cung cấp dịch vụ (F05.07). Những chức năng này cần backend để có ý nghĩa.

## 3. Đã kiểm thử thủ công trên trình duyệt (14/12/2026)

| # | Kịch bản | Kết quả |
|---|---|---|
| 1 | Bệnh nhân đặt lịch, không chỉ định bác sĩ → hệ thống tự phân công, sinh mã và phiếu hẹn có QR | Đạt |
| 2 | Khung giờ hết chỗ hoặc quá hạn bị vô hiệu hóa | Đạt |
| 3 | Lễ tân check-in lịch thuộc cơ sở khác → bị chặn với thông báo rõ | Đạt |
| 4 | Check-in đúng cơ sở → cấp số thứ tự | Đạt |
| 5 | Check-in lần thứ hai → bị chặn | Đạt |
| 6 | Bác sĩ hoàn thành lượt khám khi chưa ghi tình trạng da và nhận định → bị chặn | Đạt |
| 7 | Bác sĩ ghi kết quả, hẹn tái khám, hoàn thành → kết quả được công bố | Đạt |
| 8 | Quản trị cơ sở chỉ thấy dữ liệu cơ sở mình; Super Admin so sánh hai cơ sở | Đạt |
| 9 | Ghi nhận bác sĩ nghỉ đột xuất → liệt kê 3 lịch bị ảnh hưởng và gửi 3 thông báo | Đạt |
| 10 | Giao diện điện thoại (375 px) trang chủ và dashboard | Đạt |

Lỗi tìm thấy và đã sửa khi chạy thử: tên thứ trong tuần hiển thị "undefined" ở bước xác nhận; menu đầu trang bị xuống dòng ở màn hình hẹp; ô doanh thu tràn chữ; class Tailwind v4 không nhận `@apply` trong `@layer components`.

## 4. Câu hỏi mở (bản demo đang dùng đề xuất)

| # | Câu hỏi | Đề xuất đang áp dụng |
|---|---|---|
| Q1 | Ai đặt giá và thời lượng dịch vụ? | Chỉ Super Admin, giá chung toàn viện |
| Q2 | Khách đến quầy không có tài khoản? | Lễ tân tạo hồ sơ cho họ |
| Q3 | Bác sĩ xem lịch sử khám tới đâu? | Chỉ bệnh nhân đang có lịch hoặc từng khám với mình |
| Q4 | Khi nào bệnh nhân thấy kết quả? | Khi bác sĩ hoàn thành lượt khám |
| Q5 | Phòng khám có giới hạn công suất? | Không; số bác sĩ mỗi buổi ≤ số phòng |
| Q6 | Đã check-in nhưng không khám tiếp được? | Chỉ nhân viên hủy, bắt buộc nhập lý do |
| Q7 | Hồ sơ người thân? | Người tạo là chủ, cảnh báo trùng; chia sẻ quyền để P1 |
| Q8 | Ai sửa hồ sơ bác sĩ làm hai cơ sở? | Super Admin |

## 5. Việc tiếp theo (nếu làm tiếp bản full-stack)

1. Dựng backend Spring Boot + MySQL theo `docs/design/` (máy còn ~34 GB trống; cần khoảng 2–2,5 GB nếu không dùng Docker).
2. Chuyển logic trong `frontend/src/lib/scheduling.ts` và `store.tsx` sang Service, thêm khóa CSDL và integration test đặt lịch đồng thời.
3. Thay `store.tsx` bằng API client (Axios + TanStack Query).
4. Làm các P0 còn thiếu (tài khoản, quản lý danh mục), rồi P1: thanh toán VNPay Sandbox, upload ảnh, email, QR camera.

## Báo cáo môn học (14/12/2026)
- Báo cáo Word 100 trang theo mẫu báo cáo Project 2 (không đưa vào repo).
- Kiểm thử ghi trong báo cáo: 26 trường hợp — 12 tự động (Puppeteer + Chrome), 10 thủ công, tất cả 22 đạt; 4 Not Run (đặt đồng thời thực sự, VNPay/IPN, upload ảnh, email) vì cần Backend hoặc chức năng P1.
- Trên bìa còn để trống Mã lớp, Mã học phần, Giảng viên hướng dẫn.
