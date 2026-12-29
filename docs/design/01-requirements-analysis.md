# 01 – Phân tích yêu cầu DermaBooking

> Phiên bản: 0.1 (giai đoạn phân tích, chưa code) · Ngày: 2026-12-14

## 1. Tóm tắt phạm vi

Website riêng của **một bệnh viện, nhiều cơ sở** (demo 2 cơ sở) cho chuyên khoa Da liễu. Ba phân hệ trên một SPA: Patient Portal, Staff Portal (Bác sĩ, Tiếp đón), Admin Portal (Branch Admin, Super Admin). Backend Spring Boot modular monolith, MySQL 8.

Lõi nghiệp vụ khó, cần đầu tư nhiều nhất:

| # | Bài toán | Rủi ro chính |
|---|----------|--------------|
| 1 | Tính khung giờ theo thời lượng dịch vụ | Sai phép giao khoảng, sai múi giờ |
| 2 | Chống đặt trùng khi đồng thời | Race condition giữa online và tại quầy |
| 3 | Tự động phân công bác sĩ | Phân công lệch tải, kết quả không tất định |
| 4 | Bác sĩ làm việc ở 2 cơ sở | Trùng ca, thiếu khoảng đệm di chuyển |
| 5 | Giữ chỗ + thanh toán + IPN | Callback lặp, thanh toán sau khi hết hạn |
| 6 | Data scope theo cơ sở + quyền dữ liệu y tế | IDOR, admin đọc hồ sơ khám |

## 2. Điểm mâu thuẫn và chưa rõ

Ký hiệu: **[HỎI]** = ảnh hưởng DB/API/phân quyền, cần bạn xác nhận. **[TỰ CHỌN]** = quyết định kỹ thuật nhỏ, ghi vào `DECISIONS.md`.

| ID | Vấn đề | Đề xuất mặc định |
|----|--------|------------------|
| Q1 [HỎI] | **Giá giữa 2 cơ sở**: Mục 8 nói "giá cùng dịch vụ tại hai cơ sở giống nhau", nhưng Branch Admin "cấu hình giá và thời lượng trong phạm vi được cấp quyền". | Giá và thời lượng đặt ở cấp **dịch vụ** (toàn viện), chỉ Super Admin sửa, có lịch sử giá. Branch Admin chỉ bật/tắt dịch vụ tại cơ sở mình. Bảng `branch_services` có cột `price_override` NULL để mở rộng sau, mặc định không dùng. |
| Q2 [HỎI] | **Bệnh nhân không có tài khoản** (đặt tại quầy cho người vãng lai). | `patients.owner_user_id` cho phép NULL. Lễ tân tạo hồ sơ chỉ cần họ tên + SĐT + ngày sinh. Sau này bệnh nhân đăng ký bằng cùng SĐT có thể **liên kết** hồ sơ qua xác minh (OTP email/SĐT ngoài phạm vi → lễ tân xác nhận tại quầy). |
| Q3 [HỎI] | **Quyền bác sĩ xem lịch sử khám**: "trong phạm vi được cấp quyền". | Bác sĩ xem được lịch sử khám (tóm tắt + ảnh) của bệnh nhân **chỉ khi có lịch hẹn với bác sĩ đó** ở trạng thái CHECKED_IN / IN_PROGRESS hoặc trong ngày khám, hoặc đã từng khám cho bệnh nhân đó. Mọi lần truy cập dữ liệu y tế ghi audit log. |
| Q4 [HỎI] | **"Kết quả khám được công bố"**: khi nào bệnh nhân thấy? | Bác sĩ lưu nháp → bấm **Hoàn thành lượt khám** = công bố. Sau khi công bố chỉ được bổ sung (addendum), không sửa đè. |
| Q5 [HỎI] | **Thanh toán sau khi giữ chỗ hết hạn**. | Nếu suất cũ vẫn còn trống → **không tự giành lại**, vẫn đưa vào `REFUND_PENDING` + thông báo bệnh nhân đặt lại (đơn giản, tất định). Phương án thay thế: tự khôi phục nếu còn trống. |
| Q6 [HỎI] | **Phòng khám**: gán vào ca làm việc hay tại check-in? | Ca làm việc có `room_id` mặc định; lễ tân có thể đổi phòng khi check-in. Phòng **không** là ràng buộc công suất (công suất = bác sĩ). Có kiểm tra 1 phòng không có 2 ca chồng nhau. |
| Q7 [HỎI] | **Ai sửa hồ sơ bác sĩ làm ở 2 cơ sở?** | Super Admin quản lý hồ sơ bác sĩ, gán cơ sở, gán dịch vụ. Branch Admin chỉ xếp lịch/nghỉ cho bác sĩ đã được gán vào cơ sở mình và xem thông tin bác sĩ. |
| Q8 [TỰ CHỌN] | Hủy do bệnh viện (bác sĩ nghỉ) có áp thời hạn 2 giờ? | Không. Hạn 2 giờ chỉ áp cho bệnh nhân tự thao tác. Hủy do bệnh viện luôn hoàn 100%. |
| Q9 [TỰ CHỌN] | Mã bệnh nhân, mã lịch hẹn. | `BN` + 8 số tăng dần; lịch hẹn `DB-yyMMdd-XXXXX` (base32 ngẫu nhiên, unique). QR chứa mã lịch hẹn + chữ ký HMAC để chống làm giả. |
| Q10 [TỰ CHỌN] | Số thứ tự khám. | Theo (cơ sở, bác sĩ, ngày), cấp khi check-in, tăng dần qua bảng counter có khóa dòng. |
| Q11 [TỰ CHỌN] | NO_SHOW tự động hay thủ công? | Cả hai: scheduler đánh dấu sau 30 phút (cấu hình), lễ tân có thể ghi nhận thủ công. |
| Q12 [TỰ CHỌN] | Bước thời gian 15 phút, dịch vụ 45 phút → giờ bắt đầu bất kỳ bội 15 phút trong ca. | Đúng như vậy; mốc tính từ giờ bắt đầu ca. |
| Q13 [TỰ CHỌN] | Khoảng đệm di chuyển 60 phút áp vào **ca làm việc** (không áp vào lịch hẹn). | Hai ca của cùng bác sĩ ở 2 cơ sở khác nhau phải cách nhau ≥ 60 phút; cùng cơ sở chỉ cần không giao nhau. |
| Q14 [TỰ CHỌN] | Lưu thời gian. | Cột `DATETIME` lưu giờ **UTC**, JVM/Hibernate `jdbc.time_zone=UTC`, API trả ISO-8601 có offset `+07:00`. Ngày làm việc (`work_date`) là `DATE` theo giờ VN. |
| Q15 [TỰ CHỌN] | Đổi lịch: một hồ sơ không được có 2 lịch giao nhau ⇒ khi đổi lịch phải loại trừ chính lịch cũ khỏi kiểm tra. | Có. |
| Q16 [HỎI – hạ tầng] | Máy hiện chỉ có Java 26 + git; **không có Maven, Node, Docker, MySQL**. Yêu cầu "kiểm tra build và test sau mỗi Phase" cần các công cụ này. | Xem câu hỏi gửi kèm. |
| Q17 [HỎI – hạ tầng] | Chưa có VNPay Sandbox TMN code/hash secret, chưa có SMTP. | `PaymentGateway` interface + `MockPaymentProvider` (mặc định dev) + `VnPayProvider` hiện thực theo tài liệu, bật bằng env. Email dev qua **Mailpit** trong Docker Compose. Ghi rõ trạng thái "chưa kiểm thử với VNPay thật". |

## 3. Giả định đã chốt (không cần hỏi)

- Một lịch hẹn = một dịch vụ = một bác sĩ = một hồ sơ bệnh nhân.
- Công suất khám = thời gian rảnh của bác sĩ (1 bác sĩ khám 1 bệnh nhân tại 1 thời điểm).
- Lịch tái khám là appointment mới có `parent_appointment_id`; có thể đặt bởi bệnh nhân (từ follow-up request) hoặc lễ tân.
- Hủy/đổi lịch không xóa vật lý; mọi thay đổi ghi `appointment_histories`.
- Hồ sơ người thân do tài khoản tạo; tài khoản tạo là chủ (OWNER). `patient_access_grants` cho phép chia sẻ quyền quản lý với tài khoản khác (MANAGE) – phase sau nếu không kịp.
- Admin (Branch/Super) **không** đọc nội dung `medical_records`; chỉ thấy metadata (đã có kết quả / chưa).
- Lễ tân thấy thông tin hành chính + lý do khám, **không** thấy tóm tắt kết quả khám và ảnh triệu chứng.
- Đăng nhập Google, PDF, Excel, danh sách chờ, màn hình hàng đợi: Phase 7 (tùy chọn).

## 4. Requirement Traceability Matrix (RTM)

Mã yêu cầu: `FR-<module>-<số>`, `BR-<mục>`, `NFR-SEC-<số>`. Cột *Test* tham chiếu kịch bản kiểm thử bắt buộc (mục 14 đề bài, T1–T27).

| Mã | Yêu cầu | Module BE | Màn hình | API | Test | Phase |
|----|---------|-----------|----------|-----|------|-------|
| FR-01-01 | Trang chủ, banner, CTA | cms | P-01 | GET /cms/banners, /articles | – | 3 |
| FR-01-02 | Danh sách/chi tiết cơ sở | branch | P-03, P-04 | GET /branches | – | 3 |
| FR-01-03 | Danh sách/chi tiết bác sĩ, lọc | doctor | P-05, P-06 | GET /doctors | – | 3 |
| FR-01-04 | Dịch vụ, bảng giá, tìm kiếm | catalog | P-07..P-09 | GET /services, /search | – | 3 |
| FR-01-05 | Quản lý bài viết, banner | cms | A-16, A-17 | /admin/articles, /banners | – | 5 |
| FR-02-01 | Đăng ký, xác thực email | auth | P-10 | POST /auth/register, /verify-email | T1 | 1 |
| FR-02-02 | Đăng nhập, JWT + refresh rotation | auth | P-11 | POST /auth/login, /refresh, /logout | T1 | 1 |
| FR-02-03 | Quên/đổi mật khẩu | auth | P-12 | POST /auth/forgot-password, /reset-password, /change-password | – | 1 |
| FR-02-04 | Quản lý tài khoản NV, khóa/mở, gán vai trò + cơ sở | identity | A-05, A-06 | /users | T2, T3 | 1/5 |
| FR-02-05 | RBAC + Data Scope tại API | security | – | (mọi API) | T2, T3, T4 | 1 |
| FR-02-06 | Audit log | audit | A-19 | GET /audit-logs | – | 1 |
| FR-03-01 | CRUD cơ sở, giờ hoạt động, ngày nghỉ | branch | A-02 | /branches, /branches/{id}/working-hours, /holidays | – | 1 |
| FR-03-02 | Phòng khám | branch | A-03 | /rooms | – | 1 |
| FR-03-03 | Không hard-code số cơ sở | (toàn hệ thống) | – | – | – | 1 |
| FR-04-01 | Hồ sơ bác sĩ, chuyên môn, bằng cấp | doctor | A-04 | /doctors | – | 1 |
| FR-04-02 | Gán bác sĩ vào nhiều cơ sở, gán dịch vụ | doctor | A-04 | /doctors/{id}/branches, /services | – | 1 |
| FR-04-03 | Thống kê hiệu suất bác sĩ | report | A-20 | /reports/doctors | T27 | 5 |
| FR-05-01 | 2 nhóm dịch vụ, CRUD dịch vụ | catalog | A-08, A-09 | /service-categories, /services | – | 1 |
| FR-05-02 | Giá, thời lượng, lịch sử giá, ngừng dịch vụ | catalog | A-10 | /services/{id}/price-history | – | 1 |
| FR-06-01 | Ca làm việc, xếp lịch theo ngày/cơ sở | scheduling | A-11, S-02 | /schedules | T9 | 2 |
| FR-06-02 | Sao chép lịch tuần | scheduling | A-11 | POST /schedules/copy-week | – | 2 |
| FR-06-03 | Lịch nghỉ, nghỉ đột xuất, khóa khung giờ | scheduling | A-12 | /schedule-exceptions, /blocked-ranges | T24 | 2 |
| FR-06-04 | Kiểm tra xung đột + đệm di chuyển | scheduling | A-11 | (validator) | T9 | 2 |
| FR-06-05 | Tính khung giờ khả dụng | availability | P-13 | GET /availability/slots | T5, T6, T8 | 2 |
| FR-06-06 | Lịch hẹn bị ảnh hưởng + xử lý | scheduling | A-13 | GET /schedules/{id}/affected-appointments, POST /appointments/{id}/reassign | T24 | 2 |
| FR-07-01 | Luồng đặt lịch 13 bước | booking | P-13..P-16 | POST /appointments | T5, T6, T7 | 2/3 |
| FR-07-02 | Tự phân công bác sĩ | booking | P-13 | (trong POST /appointments) | T10, T11 | 2 |
| FR-07-03 | Đổi ngày/giờ/bác sĩ/cơ sở | booking | P-19 | POST /appointments/{id}/reschedule | T12, T13 | 2 |
| FR-07-04 | Hủy lịch | booking | P-20 | POST /appointments/{id}/cancel | T14 | 2 |
| FR-07-05 | Phiếu hẹn + QR | booking | P-17 | GET /appointments/{id}/ticket | – | 3/6 |
| FR-08-01 | DS lịch theo ngày, lọc, tìm mã/SĐT | reception | S-04 | GET /appointments?branchId&date… | T3 | 4 |
| FR-08-02 | Đặt lịch tại quầy (chung công suất) | booking | S-09 | POST /appointments (channel=COUNTER) | T7 | 4 |
| FR-08-03 | Check-in mã/QR, cấp số, phân phòng | reception | S-08 | POST /check-in | T19, T20 | 4/6 |
| FR-08-04 | Thanh toán tại quầy | payment | S-10 | POST /payments/{id}/counter | – | 4 |
| FR-08-05 | Ghi nhận không đến | booking | S-04 | POST /appointments/{id}/no-show | T21 | 4 |
| FR-09-01 | Hồ sơ bản thân + người thân | patient | P-21, P-22 | /patients | T4 | 3 |
| FR-09-02 | Tóm tắt kết quả khám, hoàn thành | medical | S-11, S-12 | /medical-records | T22 | 4 |
| FR-09-03 | Hẹn + đặt lịch tái khám | medical, booking | S-13, P-25 | /follow-ups | T23 | 4 |
| FR-09-04 | Ảnh triệu chứng, theo dõi ảnh | medical | P-15, S-07 | /appointments/{id}/images, /files/{id} | T26 | 6 |
| FR-10-01 | Tính phí, lưu giá tại thời điểm đặt | booking | P-15 | – | T5 | 2 |
| FR-10-02 | Giữ chỗ 15 phút, hết hạn giải phóng | payment | P-16 | (scheduler) | T18 | 6 |
| FR-10-03 | VNPay/Mock, IPN, chữ ký, idempotency | payment | P-16 | POST /payments/{id}/checkout, GET /payments/vnpay/ipn | T15, T16, T17 | 6 |
| FR-10-04 | Hoàn tiền sandbox | payment | A-15 | POST /refunds | T14, T18 | 6 |
| FR-11-01 | Thông báo in-app, chưa đọc, đánh dấu đọc | notification | P-28, S-15 | /notifications | T25 | 3 |
| FR-11-02 | Email, retry, chống gửi trùng, nhắc lịch | notification | – | (scheduler) | T25 | 6 |
| FR-12-01 | KPI + biểu đồ + bộ lọc, data scope | report | A-01, A-20 | /reports/* | T27, T3 | 5 |
| BR-7.6 | State machine lịch hẹn | booking | – | – | T21 | 2 |
| NFR-SEC-01 | BCrypt, JWT, rotation, rate limit | security | – | – | T1 | 1 |
| NFR-SEC-02 | Upload an toàn (MIME, magic bytes, ≤5MB, ≤5 ảnh) | file | – | – | T26 | 6 |
| NFR-SEC-03 | Ảnh triệu chứng không public URL | file | – | GET /files/{id} (có auth) | T4 | 6 |
| NFR-CFG-01 | Mọi tham số mục 8 cấu hình được | settings | A-18 | /settings | – | 1 |

## 5. Ma trận phân quyền (tóm tắt)

| Tài nguyên | Guest | Patient | Doctor | Receptionist | Branch Admin | Super Admin |
|------------|-------|---------|--------|--------------|--------------|-------------|
| Nội dung công khai, availability | R | R | R | R | R | R |
| Hồ sơ bệnh nhân | – | Của mình + được cấp | Bệnh nhân được phân công | Hành chính, trong cơ sở | Hành chính, trong cơ sở | Hành chính, tất cả |
| Lịch hẹn | – | Của hồ sơ mình quản lý | Được phân công | CRUD trong cơ sở | CRUD trong cơ sở | CRUD tất cả |
| Tóm tắt kết quả khám | – | Đã công bố, của mình | R/W khi được phân công | – | Chỉ metadata | Chỉ metadata |
| Ảnh triệu chứng | – | Của mình | Khi được phân công | – | – | – |
| Lịch làm việc | – | – | R (của mình) | R (cơ sở) | CRUD (cơ sở) | CRUD |
| Dịch vụ, giá | R | R | R | R | Bật/tắt tại cơ sở | CRUD |
| Bác sĩ | R | R | R (của mình) | R | R + xếp lịch | CRUD + gán cơ sở |
| Tài khoản & vai trò | – | Của mình | Của mình | Của mình | NV trong cơ sở (không tạo admin) | Tất cả |
| Thanh toán | – | Của mình | – | Thu tại quầy (cơ sở) | R (cơ sở) | R + hoàn tiền |
| Báo cáo | – | – | Cá nhân | – | Cơ sở | Toàn viện + so sánh |
| Cấu hình, audit log | – | – | – | – | R audit cơ sở | CRUD |
