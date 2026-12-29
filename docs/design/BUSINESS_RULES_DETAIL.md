# Business Rules

Giá trị trong ngoặc `{}` là khóa trong `system_settings` (mặc định ở cột bên phải).

## Cấu hình
| Khóa | Mặc định |
|------|----------|
| `booking.advance_days` | 30 |
| `booking.min_lead_minutes` (đặt online) | 60 |
| `booking.patient_change_deadline_minutes` | 120 |
| `payment.hold_minutes` | 15 |
| `slot.step_minutes` | 15 |
| `schedule.travel_buffer_minutes` | 60 |
| `appointment.no_show_after_minutes` | 30 |
| `refund.valid_cancel_percent` | 100 |
| `reminder.offsets_minutes` | 1440,120 |
| `payment.provider` | mock (env) |
| `upload.max_files` / `upload.max_bytes` | 5 / 5242880 |
| `upload.allowed_types` | image/jpeg,image/png,image/webp |

## Khung giờ (BR-SLOT)
- **BR-SLOT-1** `end = start + service.duration`. A, B giao nhau ⇔ `startA < endB AND endA > startB`; liền nhau (endA = startB) hợp lệ.
- **BR-SLOT-2** Giờ bắt đầu = mốc bắt đầu ca + k × `{slot.step_minutes}`; `end ≤ ca.end`.
- **BR-SLOT-3** Loại trừ: ngày nghỉ cơ sở, ngoài giờ cơ sở, lịch nghỉ bác sĩ, khung giờ bị khóa, lịch hẹn chiếm công suất.
- **BR-SLOT-4** Chỉ trả slot trong `[now + {booking.min_lead_minutes}, today + {booking.advance_days}]` cho kênh online. Kênh tại quầy cho phép đến tận giờ hiện tại.
- **BR-SLOT-5** Lịch chiếm công suất: CONFIRMED, CHECKED_IN, IN_PROGRESS, COMPLETED, hoặc PENDING_PAYMENT còn hạn giữ chỗ.

## Đặt lịch (BR-BOOK)
- **BR-BOOK-1** Backend kiểm tra lại toàn bộ BR-SLOT trong transaction có khóa (ADR-003).
- **BR-BOOK-2** Một bác sĩ không có 2 lịch giao nhau; một hồ sơ bệnh nhân không có 2 lịch giao nhau (ở bất kỳ cơ sở nào).
- **BR-BOOK-3** Online và tại quầy dùng chung công suất và chung một service.
- **BR-BOOK-4** Không chỉ định bác sĩ ⇒ phân công theo (phút đã đặt trong ngày ASC, mã bác sĩ ASC).
- **BR-BOOK-5** Lưu snapshot giá và thời lượng. Đổi giá sau đó không ảnh hưởng lịch đã đặt.
- **BR-BOOK-6** Thanh toán tại viện ⇒ CONFIRMED + UNPAID. Online ⇒ PENDING_PAYMENT, giữ chỗ `{payment.hold_minutes}`.
- **BR-BOOK-7** Hết chỗ ⇒ HTTP 409, FE tải lại slot.
- **BR-BOOK-8** Bệnh nhân chỉ đặt cho hồ sơ mình sở hữu hoặc có grant MANAGE.

## Vòng đời (BR-STATE)
```
PENDING_PAYMENT → CONFIRMED | EXPIRED | CANCELLED
CONFIRMED       → CHECKED_IN | CANCELLED | NO_SHOW
CHECKED_IN      → IN_PROGRESS
IN_PROGRESS     → COMPLETED
```
- **BR-STATE-1** Mọi chuyển trạng thái qua `AppointmentStateMachine`; sai ⇒ 409 `INVALID_STATUS_TRANSITION`.
- **BR-STATE-2** Bệnh nhân không hủy/đổi lịch từ CHECKED_IN trở đi.
- **BR-STATE-3** Đổi lịch không tạo trạng thái mới; ghi `appointment_histories` (RESCHEDULED, DOCTOR_CHANGED, BRANCH_CHANGED).
- **BR-STATE-4** NO_SHOW: scheduler sau `{appointment.no_show_after_minutes}` nếu chưa check-in; lễ tân cũng ghi nhận được.

## Đổi / hủy (BR-CHG)
- **BR-CHG-1** Bệnh nhân đổi/hủy khi còn ≥ `{booking.patient_change_deadline_minutes}` trước giờ khám. Nhân viên không bị giới hạn này nhưng bắt buộc nhập lý do.
- **BR-CHG-2** Đổi lịch: khóa tài nguyên cũ + mới, kiểm tra slot mới (loại trừ chính lịch đang đổi), cập nhật trong một transaction; lỗi ⇒ rollback, lịch cũ nguyên vẹn.
- **BR-CHG-3** Hủy ⇒ giải phóng công suất; nếu PAID ⇒ REFUND_PENDING với `{refund.valid_cancel_percent}`%.
- **BR-CHG-4** Đổi bác sĩ/cơ sở do bệnh viện ⇒ phải ghi nhận xác nhận của bệnh nhân (`patientConsent`, kênh xác nhận) trước khi cập nhật, sau đó gửi thông báo.

## Lịch làm việc (BR-SCH)
- **BR-SCH-1** Ca nằm trong giờ hoạt động cơ sở, không vào ngày nghỉ cơ sở.
- **BR-SCH-2** Không có 2 ca giao nhau của cùng bác sĩ; hai ca ở hai cơ sở khác nhau cách nhau ≥ `{schedule.travel_buffer_minutes}`.
- **BR-SCH-3** Bác sĩ phải được gán vào cơ sở (doctor_branches) mới xếp được ca.
- **BR-SCH-4** Không xóa/thu hẹp ca có lịch hẹn CONFIRMED/PENDING_PAYMENT/CHECKED_IN nằm ngoài phần còn lại ⇒ 409 `SCHEDULE_HAS_APPOINTMENTS` kèm danh sách.
- **BR-SCH-5** Nghỉ đột xuất ⇒ liệt kê lịch bị ảnh hưởng, đề xuất bác sĩ thay thế (cùng cơ sở, cùng dịch vụ, rảnh) và giờ khác; lịch vẫn giữ nguyên tới khi nhân viên xử lý.

## Thanh toán (BR-PAY)
- **BR-PAY-1** Trạng thái thanh toán tách khỏi trạng thái lịch.
- **BR-PAY-2** Chỉ IPN có chữ ký hợp lệ + số tiền khớp mới chuyển PAID; trang return chỉ hiển thị.
- **BR-PAY-3** IPN lặp ⇒ không ghi nhận lần hai (UK txn_ref + khóa dòng payments).
- **BR-PAY-4** Thanh toán thành công khi lịch đã EXPIRED/CANCELLED ⇒ REFUND_PENDING, không chiếm lại suất (chờ xác nhận Q5).
- **BR-PAY-5** Hết hạn giữ chỗ ⇒ lịch EXPIRED, payment FAILED (nếu chưa có kết quả).

## Dữ liệu y tế (BR-MED)
- **BR-MED-1** Mỗi lượt khám có tối đa một `medical_record` chính; chỉ bác sĩ được phân công ghi khi IN_PROGRESS.
- **BR-MED-2** Hoàn thành lượt khám ⇒ công bố kết quả cho bệnh nhân; sau đó chỉ thêm addendum.
- **BR-MED-3** Admin và lễ tân không đọc nội dung kết quả khám/ảnh triệu chứng.
- **BR-MED-4** Mọi lượt đọc dữ liệu y tế ghi audit log.
- **BR-MED-5** Email không chứa lý do khám, kết quả, ảnh.

## Check-in (BR-CHK)
- **BR-CHK-1** Chỉ check-in tại đúng cơ sở của lịch và cơ sở lễ tân phụ trách ⇒ sai: 409 `WRONG_BRANCH_CHECKIN`.
- **BR-CHK-2** Chỉ check-in trong ngày khám, trạng thái CONFIRMED; lần 2 ⇒ 409 `ALREADY_CHECKED_IN`.
- **BR-CHK-3** Lịch PENDING_PAYMENT không check-in được (phải đổi sang thanh toán tại quầy trước).
- **BR-CHK-4** Số thứ tự tăng dần theo (cơ sở, bác sĩ, ngày).
