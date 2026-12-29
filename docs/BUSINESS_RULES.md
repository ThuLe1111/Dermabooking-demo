# BUSINESS RULES – DERMABOOKING V1.0

Baseline: Business Rules V1.0 và MASTER_PROMPT.md. Các quy tắc chi tiết là thiết kế đề xuất cho bệnh viện giả định, không phải quy trình nội bộ đã xác thực. 14 yêu cầu sản phẩm đã được người dùng xác nhận; cấu hình và ngoại lệ còn mở.

## BR01 – Tài khoản và hồ sơ bệnh nhân

| ID | Quy tắc |
|---|---|
| BR01.01 | Khách chưa đăng nhập được xem thông tin công khai |
| BR01.02 | Bắt buộc đăng nhập trước khi xác nhận đặt lịch online |
| BR01.03 | Một tài khoản có thể quản lý nhiều hồ sơ bệnh nhân |
| BR01.04 | Một tài khoản chỉ có một hồ sơ bản thân |
| BR01.05 | Có thể tạo hồ sơ người thân được phép quản lý |
| BR01.06 | Mỗi hồ sơ có mã bệnh nhân duy nhất dùng chung hai cơ sở |
| BR01.07 | Không xóa vật lý hồ sơ đã phát sinh lịch sử khám |
| BR01.08 | Chỉ truy cập hồ sơ trong phạm vi quyền quản lý |

## BR02 – Cơ sở và phân quyền

| ID | Quy tắc |
|---|---|
| BR02.01 | Một bệnh viện có hai cơ sở trong dữ liệu demo |
| BR02.02 | Mỗi phòng khám thuộc một cơ sở |
| BR02.03 | Mỗi cơ sở có giờ hoạt động và ngày nghỉ riêng |
| BR02.04 | Bác sĩ có thể được phân công nhiều cơ sở |
| BR02.05 | Tiếp đón chỉ thao tác tại cơ sở được phân công |
| BR02.06 | Branch Admin chỉ quản lý cơ sở phụ trách |
| BR02.07 | Super Admin quản trị cả hai cơ sở |
| BR02.08 | Quyền quản trị không mặc nhiên cho phép đọc nội dung khám |
| BR02.09 | Backend kiểm tra quyền tại từng API |

## BR03 – Dịch vụ khám

| ID | Quy tắc |
|---|---|
| BR03.01 | Dịch vụ thuộc nhóm bệnh lý da hoặc da liễu thẩm mỹ |
| BR03.02 | Mỗi dịch vụ có tên, giá, thời lượng |
| BR03.03 | Dịch vụ có thể cung cấp tại một hoặc hai cơ sở |
| BR03.04 | Bác sĩ có thể thực hiện nhiều dịch vụ |
| BR03.05 | Chỉ hiển thị bác sĩ đủ điều kiện thực hiện dịch vụ |
| BR03.06 | Dịch vụ ngừng hoạt động không nhận lịch mới |
| BR03.07 | Lưu giá và thời lượng tại thời điểm đặt lịch |
| BR03.08 | Thay đổi giá không ảnh hưởng lịch đã xác nhận |
| BR03.09 | Mỗi lịch hẹn chỉ đặt một dịch vụ chính (đề xuất) |

## BR04 – Lịch làm việc

| ID | Quy tắc |
|---|---|
| BR04.01 | Lịch làm việc nằm trong giờ hoạt động cơ sở |
| BR04.02 | Bác sĩ phải được phân công tại cơ sở trước khi xếp lịch |
| BR04.03 | Không tạo hai ca trùng thời gian cho cùng bác sĩ kể cả khác cơ sở |
| BR04.04 | Không xếp lịch vào ngày nghỉ bác sĩ hoặc cơ sở |
| BR04.05 | Tính khung giờ theo thời lượng dịch vụ |
| BR04.06 | Khung giờ kết thúc không vượt ca |
| BR04.07 | Khung giờ khóa không nhận lịch mới |
| BR04.08 | Điều chỉnh lịch phải kiểm tra lịch hẹn phát sinh |
| BR04.09 | Không xóa ca có lịch hẹn chưa xử lý |
| BR04.10 | Chuyển cơ sở trong ngày phải đáp ứng khoảng đệm cấu hình |

## BR05 – Khung giờ khám

| ID | Quy tắc |
|---|---|
| BR05.01 | Giờ kết thúc bằng giờ bắt đầu cộng thời lượng dịch vụ |
| BR05.02 | Giờ bắt đầu theo bước cấu hình (đề xuất 15 phút) |
| BR05.03 | Một bác sĩ chỉ khám một bệnh nhân tại cùng thời điểm |
| BR05.04 | Hai lịch giao nhau là xung đột |
| BR05.05 | Loại trừ lịch nghỉ, khóa, lịch chiếm công suất và giữ chỗ hợp lệ |
| BR05.06 | Sau xác nhận, các khung giờ giao nhau không còn khả dụng |
| BR05.07 | Online và tại quầy dùng chung công suất |

## BR06 – Tự động phân công bác sĩ

| ID | Quy tắc |
|---|---|
| BR06.01 | Cho phép chọn hoặc không chỉ định bác sĩ |
| BR06.02 | Chỉ phân công bác sĩ đủ điều kiện cơ sở, dịch vụ và thời gian |
| BR06.03 | Ưu tiên tổng thời lượng đã đặt trong ngày thấp nhất |
| BR06.04 | Nếu bằng nhau chọn theo mã bác sĩ |
| BR06.05 | Không có bác sĩ phù hợp thì yêu cầu chọn giờ khác |
| BR06.06 | Hiển thị bác sĩ được phân công khi xác nhận |

## BR07 – Đặt lịch

| ID | Quy tắc |
|---|---|
| BR07.01 | Phải đăng nhập trước khi xác nhận online |
| BR07.02 | Lịch xác định cơ sở, dịch vụ, hồ sơ, bác sĩ và thời gian |
| BR07.03 | Không đặt lịch quá khứ |
| BR07.04 | Không đặt hai lịch giao nhau cho cùng hồ sơ |
| BR07.05 | Backend kiểm tra lại khung giờ trước khi tạo |
| BR07.06 | Xử lý đồng thời đảm bảo không trùng |
| BR07.07 | Thanh toán tại viện tự xác nhận nếu còn suất |
| BR07.08 | Online chỉ xác nhận sau thanh toán hợp lệ |
| BR07.09 | Mã lịch hẹn duy nhất |
| BR07.10 | Xác nhận thành công sinh phiếu và thông báo |
| BR07.11 | Không xóa vật lý lịch đã phát sinh |
| BR07.12 | Lưu lịch sử thay đổi |

## BR08 – Đổi và hủy lịch

| ID | Quy tắc |
|---|---|
| BR08.01 | Chỉ đổi/hủy ở trạng thái hợp lệ |
| BR08.02 | Bệnh nhân tự đổi/hủy trước hạn cấu hình |
| BR08.03 | Khung giờ mới phải còn khả dụng |
| BR08.04 | Giữ lịch mới và giải phóng cũ nhất quán |
| BR08.05 | Đổi thất bại giữ nguyên lịch cũ |
| BR08.06 | Hủy giải phóng công suất nếu còn thời gian đặt |
| BR08.07 | Nhân viên hủy phải ghi lý do |
| BR08.08 | Không tự ý đổi bác sĩ/cơ sở nếu chưa có thông báo và xác nhận phù hợp |
| BR08.09 | Bệnh nhân không tự hủy sau check-in hoặc hoàn thành |
| BR08.10 | Đã thanh toán online thì xử lý hoàn tiền theo chính sách |

## BR09 – Vòng đời lịch khám

| ID | Quy tắc |
|---|---|
| BR09.01 | Backend kiểm soát chuyển trạng thái theo ma trận bên dưới |
| BR09.02 | Thanh toán tại viện bắt đầu CONFIRMED; online bắt đầu PENDING_PAYMENT |
| BR09.03 | COMPLETED, CANCELLED, EXPIRED, NO_SHOW là trạng thái kết thúc thông thường |
| BR09.04 | Đổi lịch giữ CONFIRMED và lưu lịch sử, không tạo RESCHEDULED |

## BR10 – Tiếp đón và khám

| ID | Quy tắc |
|---|---|
| BR10.01 | Check-in đúng cơ sở |
| BR10.02 | Kiểm tra thông tin bệnh nhân trước check-in |
| BR10.03 | Không check-in nhiều lần |
| BR10.04 | Lịch tại quầy kiểm tra công suất chung |
| BR10.05 | Chỉ bác sĩ được phân công hoặc thay thế hợp lệ được khám |
| BR10.06 | Chỉ bắt đầu khám sau check-in |
| BR10.07 | Ghi tóm tắt kết quả trước hoàn thành |
| BR10.08 | Phòng thuộc đúng cơ sở và không xung đột sử dụng |

## BR11 – Hồ sơ và tái khám

| ID | Quy tắc |
|---|---|
| BR11.01 | Hồ sơ dùng chung hai cơ sở |
| BR11.02 | Mỗi lượt có tối đa một tóm tắt kết quả chính |
| BR11.03 | Tóm tắt ghi bác sĩ, ngày và nội dung khám |
| BR11.04 | Bác sĩ chỉ xem hồ sơ liên quan được cấp quyền |
| BR11.05 | Ảnh liên kết hồ sơ và lượt khám |
| BR11.06 | Không công khai URL ảnh |
| BR11.07 | Bác sĩ có thể đề xuất ngày tái khám |
| BR11.08 | Tái khám là lịch mới liên kết lần trước |
| BR11.09 | Ngày đề xuất chưa giữ suất; bệnh nhân phải xác nhận đặt |
| BR11.10 | Tái khám kiểm tra khả dụng như lịch thường |
| BR11.11 | Bệnh nhân chỉ xem kết quả được phép công bố |

## BR12 – Thanh toán

| ID | Quy tắc |
|---|---|
| BR12.01 | Hỗ trợ tại viện và online Sandbox |
| BR12.02 | Số tiền theo giá snapshot lịch hẹn |
| BR12.03 | Tại viện do nhân viên có quyền ghi nhận |
| BR12.04 | Online giữ chỗ trong thời gian giao dịch |
| BR12.05 | Backend xác minh kết quả hợp lệ trước ghi nhận thành công |
| BR12.06 | Không dựa vào kết quả Frontend |
| BR12.07 | Callback lặp không ghi nhận trùng |
| BR12.08 | Hết hạn giữ chỗ giải phóng công suất |
| BR12.09 | Thanh toán đến muộn phải đối soát/hoàn tiền, không chiếm lại suất đã cấp |
| BR12.10 | Hủy hợp lệ sau thanh toán phát sinh hoàn tiền |

## BR13 – Thông báo

| ID | Quy tắc |
|---|---|
| BR13.01 | Hỗ trợ website và email |
| BR13.02 | Thông báo ngay khi đặt thành công |
| BR13.03 | Thông báo khi đổi/hủy |
| BR13.04 | Nhắc trước giờ khám theo cấu hình |
| BR13.05 | Nhắc tái khám theo ngày đề xuất |
| BR13.06 | Không nhắc lịch đã hủy/hết hạn |
| BR13.07 | Không gửi trùng cùng sự kiện |
| BR13.08 | Email thất bại không rollback lịch đã xác nhận |
| BR13.09 | Email không chứa ảnh hoặc dữ liệu y tế nhạy cảm |

## BR14 – Báo cáo

| ID | Quy tắc |
|---|---|
| BR14.01 | Branch Admin chỉ xem báo cáo cơ sở mình |
| BR14.02 | Super Admin xem và so sánh hai cơ sở |
| BR14.03 | Lọc theo khoảng thời gian |
| BR14.04 | Doanh thu từ giao dịch thành công trừ khoản hoàn |
| BR14.05 | Lượt hoàn thành chỉ tính COMPLETED |
| BR14.06 | Không tính EXPIRED là lượt hoàn thành |

## Ma trận trạng thái lịch hẹn

| Từ | Đến | Điều kiện |
|---|---|---|
| PENDING_PAYMENT | CONFIRMED | Thanh toán hợp lệ |
| PENDING_PAYMENT | EXPIRED | Hết hạn giữ chỗ |
| PENDING_PAYMENT | CANCELLED | Hủy yêu cầu |
| CONFIRMED | CHECKED_IN | Tiếp đón hợp lệ |
| CONFIRMED | CANCELLED | Hủy hợp lệ |
| CONFIRMED | NO_SHOW | Quá thời gian cho phép |
| CHECKED_IN | IN_PROGRESS | Bác sĩ bắt đầu khám |
| IN_PROGRESS | COMPLETED | Đã ghi kết quả |

Trạng thái thanh toán độc lập: UNPAID, PENDING, PAID, FAILED, REFUND_PENDING, REFUNDED. CONFIRMED + UNPAID hợp lệ khi trả tại viện.

## Logic kỹ thuật bắt buộc

- Khoảng thời gian nửa mở [start, end); xung đột nếu `startA < endB AND endA > startB`. Hai lịch liền nhau được phép.
- Khóa tài nguyên ổn định trong transaction trước kiểm tra và ghi; kiểm tra cả bác sĩ và hồ sơ bệnh nhân. Unique doctor_id/start_time không đủ. Hết suất trả HTTP 409.
- Tự phân công: lọc hoạt động, cơ sở, dịch vụ, ca, nghỉ/khóa và lịch giao nhau; sắp theo tổng thời lượng đã đặt, rồi mã bác sĩ; kiểm tra lại trong transaction.
- Nghỉ đột xuất: xác định lịch ảnh hưởng, đề xuất thay thế, ghi nhận xác nhận bệnh nhân, cập nhật và thông báo; lưu lịch sử.
- Thanh toán: xác minh chữ ký/số tiền, idempotency callback, giải phóng giữ chỗ; xử lý đối soát khi thanh toán đến muộn. Nếu chưa có cấu hình VNPay, dùng mock được ghi nhãn rõ ràng.
- Bảo mật: RBAC + branch scope + quyền hồ sơ; private file storage, kiểm tra MIME/nội dung/dung lượng, audit, không log dữ liệu nhạy cảm. Chỉ dùng dữ liệu giả lập.

## Cấu hình tạm thời – CHƯA XÁC NHẬN

| Cấu hình | Giá trị đề xuất |
|---|---|
| Đặt trước tối đa | 30 ngày |
| Hạn đặt online | Trước 1 giờ |
| Hạn tự đổi/hủy | Trước 2 giờ |
| Giữ chỗ | 15 phút |
| Bước bắt đầu | 15 phút |
| Đệm chuyển cơ sở | 60 phút |
| No-show | Sau giờ hẹn 30 phút nếu chưa check-in |
| Hoàn tiền hủy hợp lệ | 100% |
| Nhắc lịch | Trước 24 giờ và 2 giờ |
| Cổng Sandbox | VNPay |
| Ảnh triệu chứng | 5 ảnh, 5 MB/ảnh, JPG/JPEG/PNG/WEBP |
| Giá giữa hai cơ sở | Giống nhau |

Không hard-code các giá trị này.

## Các vấn đề còn mở

- Xử lý bệnh nhân đã check-in hoặc đang khám nhưng không thể tiếp tục; chưa có transition được duyệt.
- Cách xác nhận quyền quản lý hồ sơ người thân, chống tạo trùng hồ sơ và thu hồi quyền.
- Chính sách đổi lịch đã thanh toán nếu chênh lệch giá, xử lý no-show đã thanh toán.
- Quy trình xác nhận đổi bác sĩ/cơ sở và xử lý khi bệnh nhân không phản hồi.
- Phân công phòng khám và kiểm soát công suất khi đặt lịch; cần thống nhất trước thiết kế DB/API.
- Các điểm trên là câu hỏi bổ sung phát hiện khi đối chiếu, chưa phải quyết định nghiệp vụ.
