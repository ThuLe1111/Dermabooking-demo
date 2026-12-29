# FUNCTION LIST – DERMABOOKING V1.0

Baseline: 14 yêu cầu đã xác nhận và Function List V1.0 trong cuộc trao đổi; đối chiếu MASTER_PROMPT.md.

**Cập nhật 14/12/2026 – website demo:** theo yêu cầu, dự án đã chuyển sang làm **website demo chạy hoàn toàn trên trình duyệt** (React, dữ liệu giả lập lưu trong localStorage), chưa có backend và CSDL. Vì Definition of Done bắt buộc có API và CSDL thật, cột "Trạng thái" vẫn giữ TODO cho mọi chức năng. Cột "Bản demo" ghi mức độ có trong website demo:
- **Có**: có giao diện và logic nghiệp vụ chạy được trên dữ liệu giả lập (đã chạy thử trên trình duyệt).
- **Một phần**: chỉ có một phần (ví dụ ca làm việc được sinh tự động, chưa có màn hình tạo/sửa).
- **Chỉ xem**: hiển thị dữ liệu danh mục, chưa có thêm/sửa/xóa.
- **Chưa có**: chưa có trong bản demo; giao diện ghi rõ "chưa triển khai" ở chỗ liên quan, không có nút giả.

- P0: MVP bắt buộc; P1: hoàn thiện Project 3; P2: mở rộng tùy thời gian.
- TODO: chưa xác minh triển khai; IN_PROGRESS: đang làm; DONE: có bằng chứng đạt Definition of Done; BLOCKED: có trở ngại.
- Admin = Branch Admin hoặc Super Admin theo phạm vi; Staff = nhân viên được cấp quyền; All = người dùng đã đăng nhập; System = xử lý tự động.

## Tổng hợp

| Module | Tên | P0 | P1 | P2 | Tổng |
|---|---|---:|---:|---:|---:|
| 01 | Website và CMS | 6 | 1 | 2 | 9 |
| 02 | Tài khoản và phân quyền | 7 | 3 | 1 | 11 |
| 03 | Quản lý cơ sở | 5 | 1 | 1 | 7 |
| 04 | Quản lý bác sĩ | 6 | 1 | 1 | 8 |
| 05 | Quản lý dịch vụ | 7 | 1 | 1 | 9 |
| 06 | Quản lý lịch làm việc | 9 | 2 | 1 | 12 |
| 07 | Đặt lịch khám | 15 | 2 | 2 | 19 |
| 08 | Tiếp đón | 7 | 2 | 2 | 11 |
| 09 | Hồ sơ bệnh nhân và tái khám | 12 | 2 | 1 | 15 |
| 10 | Thanh toán | 3 | 7 | 0 | 10 |
| 11 | Thông báo | 6 | 1 | 1 | 8 |
| 12 | Dashboard và báo cáo | 4 | 4 | 3 | 11 |
| | Tổng | 87 | 27 | 16 | 130 |

## Module 01 – Website và CMS

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F01.01 | Xem trang chủ và giới thiệu bệnh viện | Guest | P0 | TODO | Có |
| F01.02 | Xem thông tin hai cơ sở | Guest | P0 | TODO | Có |
| F01.03 | Tra cứu danh sách và chi tiết bác sĩ | Guest | P0 | TODO | Có |
| F01.04 | Tra cứu danh sách và chi tiết dịch vụ | Guest | P0 | TODO | Có |
| F01.05 | Tìm kiếm, lọc bác sĩ và dịch vụ | Guest | P0 | TODO | Có |
| F01.06 | Xem bảng giá khám | Guest | P0 | TODO | Có |
| F01.07 | Xem hướng dẫn đặt lịch và đi khám | Guest | P1 | TODO | Có |
| F01.08 | Xem tin tức, kiến thức da liễu | Guest | P2 | TODO | Chưa có |
| F01.09 | Quản lý bài viết và banner | Super Admin | P2 | TODO | Chưa có |

## Module 02 – Tài khoản và phân quyền

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F02.01 | Đăng ký tài khoản bệnh nhân | Guest | P0 | TODO | Chưa có |
| F02.02 | Đăng nhập, đăng xuất | All | P0 | TODO | Một phần |
| F02.03 | Đổi mật khẩu | All | P0 | TODO | Chưa có |
| F02.04 | Quên và khôi phục mật khẩu | All | P1 | TODO | Chưa có |
| F02.05 | Quản lý thông tin tài khoản | All | P0 | TODO | Chưa có |
| F02.06 | Quản lý tài khoản nhân viên | Admin | P0 | TODO | Chưa có |
| F02.07 | Gán vai trò và phạm vi cơ sở | Super Admin | P0 | TODO | Chưa có |
| F02.08 | Khóa, mở khóa tài khoản | Admin | P0 | TODO | Chưa có |
| F02.09 | Xác thực email | Patient | P1 | TODO | Chưa có |
| F02.10 | Tra cứu nhật ký hoạt động | Super Admin | P1 | TODO | Chưa có |
| F02.11 | Đăng nhập bằng Google | Patient | P2 | TODO | Chưa có |

## Module 03 – Quản lý cơ sở

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F03.01 | Quản lý thông tin cơ sở | Super Admin | P0 | TODO | Chỉ xem |
| F03.02 | Cấu hình giờ hoạt động | Admin | P0 | TODO | Chỉ xem |
| F03.03 | Cấu hình ngày nghỉ, ngày lễ | Admin | P0 | TODO | Chỉ xem |
| F03.04 | Quản lý phòng khám theo cơ sở | Admin | P0 | TODO | Chỉ xem |
| F03.05 | Phân công nhân viên theo cơ sở | Super Admin | P0 | TODO | Chưa có |
| F03.06 | Tạm ngừng hoạt động cơ sở | Super Admin | P1 | TODO | Chưa có |
| F03.07 | Cấu hình công suất từng kênh đặt lịch | Admin | P2 | TODO | Chưa có |

## Module 04 – Quản lý bác sĩ

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F04.01 | Quản lý hồ sơ bác sĩ | Admin | P0 | TODO | Chỉ xem |
| F04.02 | Quản lý chức danh, chuyên môn | Admin | P0 | TODO | Chỉ xem |
| F04.03 | Phân công bác sĩ tại một hoặc hai cơ sở | Super Admin | P0 | TODO | Chỉ xem |
| F04.04 | Gán dịch vụ bác sĩ có thể thực hiện | Admin | P0 | TODO | Chỉ xem |
| F04.05 | Quản lý trạng thái hoạt động | Admin | P0 | TODO | Chỉ xem |
| F04.06 | Bác sĩ xem thông tin cá nhân | Doctor | P0 | TODO | Một phần |
| F04.07 | Bác sĩ cập nhật thông tin được phép | Doctor | P1 | TODO | Chưa có |
| F04.08 | Thống kê hiệu suất bác sĩ | Admin | P2 | TODO | Một phần |

## Module 05 – Quản lý dịch vụ

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F05.01 | Quản lý nhóm dịch vụ | Admin | P0 | TODO | Chỉ xem |
| F05.02 | Quản lý danh mục dịch vụ | Admin | P0 | TODO | Chỉ xem |
| F05.03 | Cấu hình giá dịch vụ | Admin | P0 | TODO | Chỉ xem |
| F05.04 | Cấu hình thời lượng khám | Admin | P0 | TODO | Chỉ xem |
| F05.05 | Gán dịch vụ theo cơ sở | Admin | P0 | TODO | Chỉ xem |
| F05.06 | Gán bác sĩ thực hiện dịch vụ | Admin | P0 | TODO | Chỉ xem |
| F05.07 | Ngừng cung cấp dịch vụ | Admin | P0 | TODO | Chưa có |
| F05.08 | Quản lý lịch sử thay đổi giá | Admin | P1 | TODO | Chưa có |
| F05.09 | Quản lý gói liệu trình điều trị | Admin | P2 | TODO | Chưa có |

## Module 06 – Quản lý lịch làm việc

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F06.01 | Cấu hình ca làm việc | Admin | P0 | TODO | Một phần |
| F06.02 | Xếp lịch bác sĩ theo ngày và cơ sở | Admin | P0 | TODO | Một phần |
| F06.03 | Kiểm tra xung đột lịch liên cơ sở | System | P0 | TODO | Một phần |
| F06.04 | Tính toán khung giờ khám khả dụng | System | P0 | TODO | Có |
| F06.05 | Xem lịch làm việc dạng Calendar | Doctor, Admin | P0 | TODO | Có |
| F06.06 | Điều chỉnh lịch làm việc | Admin | P0 | TODO | Chưa có |
| F06.07 | Quản lý lịch nghỉ và khóa lịch | Admin | P0 | TODO | Có |
| F06.08 | Xác định lịch hẹn bị ảnh hưởng | System | P0 | TODO | Có |
| F06.09 | Xử lý lịch hẹn khi bác sĩ nghỉ đột xuất | Admin | P0 | TODO | Có |
| F06.10 | Sao chép lịch làm việc theo tuần | Admin | P1 | TODO | Chưa có |
| F06.11 | Kiểm tra khoảng đệm di chuyển giữa hai cơ sở | System | P1 | TODO | Một phần |
| F06.12 | Tự động tối ưu lịch làm việc | System | P2 | TODO | Chưa có |

## Module 07 – Đặt lịch khám

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F07.01 | Lựa chọn cơ sở khám | Patient | P0 | TODO | Có |
| F07.02 | Lựa chọn dịch vụ khám | Patient | P0 | TODO | Có |
| F07.03 | Lựa chọn bác sĩ cụ thể | Patient | P0 | TODO | Có |
| F07.04 | Đặt lịch không chỉ định bác sĩ | Patient | P0 | TODO | Có |
| F07.05 | Tra cứu ngày và giờ khám khả dụng | Patient | P0 | TODO | Có |
| F07.06 | Tự động phân công bác sĩ phù hợp | System | P0 | TODO | Có |
| F07.07 | Chọn hồ sơ bản thân hoặc người thân | Patient | P0 | TODO | Có |
| F07.08 | Nhập lý do khám | Patient | P0 | TODO | Có |
| F07.09 | Upload ảnh triệu chứng | Patient | P1 | TODO | Chưa có |
| F07.10 | Xem lại thông tin đặt lịch | Patient | P0 | TODO | Có |
| F07.11 | Kiểm tra suất khám và chống trùng lịch | System | P0 | TODO | Có |
| F07.12 | Tự động xác nhận lịch hợp lệ | System | P0 | TODO | Có |
| F07.13 | Sinh mã và phiếu hẹn khám | System | P0 | TODO | Có |
| F07.14 | Tra cứu danh sách và chi tiết lịch hẹn | Patient | P0 | TODO | Có |
| F07.15 | Hủy lịch khám | Patient | P0 | TODO | Có |
| F07.16 | Đổi ngày giờ khám | Patient | P0 | TODO | Có |
| F07.17 | Đổi bác sĩ hoặc cơ sở khám | Patient | P1 | TODO | Có |
| F07.18 | Tải phiếu hẹn PDF | Patient | P2 | TODO | Chưa có |
| F07.19 | Đăng ký danh sách chờ khi hết lịch | Patient | P2 | TODO | Chưa có |

## Module 08 – Tiếp đón

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F08.01 | Xem danh sách lịch hẹn tại cơ sở | Receptionist | P0 | TODO | Có |
| F08.02 | Tìm kiếm, lọc và xem chi tiết lịch hẹn | Receptionist | P0 | TODO | Có |
| F08.03 | Tạo lịch khám tại quầy | Receptionist | P0 | TODO | Có |
| F08.04 | Check-in bằng mã lịch hẹn | Receptionist | P0 | TODO | Có |
| F08.05 | Check-in bằng QR Code | Receptionist | P1 | TODO | Một phần |
| F08.06 | Phân công phòng khám | Receptionist | P0 | TODO | Có |
| F08.07 | Điều chỉnh hoặc hủy lịch hẹn | Receptionist | P0 | TODO | Có |
| F08.08 | Ghi nhận bệnh nhân không đến | Receptionist | P0 | TODO | Có |
| F08.09 | Cấp số thứ tự khám | Receptionist | P1 | TODO | Có |
| F08.10 | Quản lý màn hình hàng đợi | Receptionist | P2 | TODO | Một phần |
| F08.11 | In phiếu khám tại quầy | Receptionist | P2 | TODO | Chưa có |

## Module 09 – Hồ sơ bệnh nhân và tái khám

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F09.01 | Quản lý hồ sơ bệnh nhân | Patient | P0 | TODO | Có |
| F09.02 | Quản lý hồ sơ người thân | Patient | P0 | TODO | Có |
| F09.03 | Sinh mã bệnh nhân dùng chung hai cơ sở | System | P0 | TODO | Có |
| F09.04 | Tra cứu bệnh nhân đã từng khám | Staff | P0 | TODO | Có |
| F09.05 | Xem danh sách bệnh nhân được phân công | Doctor | P0 | TODO | Có |
| F09.06 | Xem thông tin, lý do và lịch sử khám | Doctor | P0 | TODO | Có |
| F09.07 | Bắt đầu lượt khám | Doctor | P0 | TODO | Có |
| F09.08 | Ghi nhận tóm tắt kết quả khám | Doctor | P0 | TODO | Có |
| F09.09 | Hoàn thành lượt khám | Doctor | P0 | TODO | Có |
| F09.10 | Hẹn ngày tái khám | Doctor | P0 | TODO | Có |
| F09.11 | Xem lịch sử và kết quả khám được công bố | Patient | P0 | TODO | Có |
| F09.12 | Đặt lịch tái khám | Patient | P0 | TODO | Có |
| F09.13 | Quản lý và xem ảnh triệu chứng | Doctor | P1 | TODO | Chưa có |
| F09.14 | Theo dõi hình ảnh qua các lần khám | Doctor | P1 | TODO | Chưa có |
| F09.15 | Xuất tóm tắt kết quả khám | Patient | P2 | TODO | Chưa có |

## Module 10 – Thanh toán

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F10.01 | Tính phí khám | System | P0 | TODO | Có |
| F10.02 | Chọn thanh toán tại bệnh viện | Patient | P0 | TODO | Có |
| F10.03 | Ghi nhận thanh toán tại quầy | Receptionist | P0 | TODO | Có |
| F10.04 | Thanh toán online Sandbox | Patient | P1 | TODO | Chưa có |
| F10.05 | Giữ chỗ trong thời gian thanh toán | System | P1 | TODO | Chưa có |
| F10.06 | Xử lý callback/webhook thanh toán | System | P1 | TODO | Chưa có |
| F10.07 | Giải phóng suất khám hết hạn giữ chỗ | System | P1 | TODO | Chưa có |
| F10.08 | Tra cứu giao dịch thanh toán | Patient | P1 | TODO | Chưa có |
| F10.09 | Quản lý giao dịch | Admin | P1 | TODO | Chưa có |
| F10.10 | Hoàn tiền Sandbox | Admin | P1 | TODO | Chưa có |

## Module 11 – Thông báo

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F11.01 | Thông báo đặt lịch thành công | System | P0 | TODO | Có |
| F11.02 | Thông báo đổi, hủy lịch | System | P0 | TODO | Có |
| F11.03 | Nhắc lịch khám tự động | System | P0 | TODO | Có |
| F11.04 | Nhắc lịch tái khám | System | P0 | TODO | Có |
| F11.05 | Thông báo thay đổi lịch bác sĩ | System | P0 | TODO | Có |
| F11.06 | Xem thông báo và đánh dấu đã đọc | All | P0 | TODO | Có |
| F11.07 | Gửi email xác nhận và nhắc lịch | System | P1 | TODO | Chưa có |
| F11.08 | Gửi thông báo qua SMS, Zalo | System | P2 | TODO | Chưa có |

## Module 12 – Dashboard và báo cáo

| ID | Chức năng | Actor | Ưu tiên | Trạng thái | Bản demo |
|---|---|---|---|---|---|
| F12.01 | Thống kê tổng lượt đặt khám | Admin | P0 | TODO | Có |
| F12.02 | Thống kê theo trạng thái lịch hẹn | Admin | P0 | TODO | Có |
| F12.03 | Thống kê theo cơ sở và thời gian | Admin | P0 | TODO | Có |
| F12.04 | So sánh hoạt động hai cơ sở | Super Admin | P0 | TODO | Có |
| F12.05 | Thống kê dịch vụ được đặt nhiều | Admin | P1 | TODO | Có |
| F12.06 | Thống kê lượt khám theo bác sĩ | Admin | P1 | TODO | Có |
| F12.07 | Thống kê doanh thu phí khám | Admin | P1 | TODO | Có |
| F12.08 | Thống kê tỷ lệ hủy và không đến | Admin | P1 | TODO | Có |
| F12.09 | Thống kê tỷ lệ tái khám | Admin | P2 | TODO | Có |
| F12.10 | Thống kê công suất sử dụng | Admin | P2 | TODO | Có |
| F12.11 | Xuất báo cáo Excel | Admin | P2 | TODO | Chưa có |

## Ghi chú truy vết Master Prompt
- JWT/refresh token, kiểm tra API, bảo mật upload, audit và validation là tiêu chí kỹ thuật xuyên suốt, không phải chức năng độc lập trong bảng.
- QR thuộc P1; email, ảnh triệu chứng và Sandbox thuộc P1, không được loại bỏ khỏi phạm vi sản phẩm đã xác nhận.
- Quản lý toàn bộ liệu trình thẩm mỹ không thuộc Project 3; F05.09 chỉ là ý tưởng mở rộng tương lai.
- Các cấu hình hệ thống và xử lý ngoại lệ cần xác nhận theo BUSINESS_RULES.md. Không tự mở rộng quyền Admin.
- Definition of Done: UI nếu cần, API và DB thật, validation, phân quyền, xử lý lỗi, kiểm thử, dữ liệu demo và tài liệu. Không đánh dấu DONE nếu chưa có bằng chứng.
