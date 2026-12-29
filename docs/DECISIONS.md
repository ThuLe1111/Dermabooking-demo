# Architecture Decision Records

Trạng thái: **Đề xuất** = chờ xác nhận · **Chấp nhận** = đã áp dụng.

| ADR | Quyết định | Lý do | Trạng thái |
|-----|-----------|-------|------------|
| 001 | Modular monolith, package theo module nghiệp vụ | Đề bài yêu cầu; dễ triển khai và kiểm thử cho đồ án | Chấp nhận |
| 002 | Một SPA React cho 3 phân hệ, tách layout + route guard theo vai trò | Dùng chung design system, auth, API client | Chấp nhận |
| 003 | Khóa bi quan `SELECT … FOR UPDATE` trên `work_schedules` + `patients`, kiểm tra giao khoảng trong transaction | Đơn giản, đúng với MySQL InnoDB; unique constraint không bắt được giao khoảng | Chấp nhận |
| 004 | Khóa theo thứ tự id tăng dần, retry 3 lần khi deadlock | Tránh deadlock khi đổi lịch giữa 2 bác sĩ | Chấp nhận |
| 005 | Lưu `DATETIME` ở UTC, `work_date` là ngày VN, API trả ISO-8601 `+07:00` | Thời điểm nhất quán, hiển thị đúng múi giờ | Chấp nhận |
| 006 | Refresh token trong cookie HttpOnly, access token trong bộ nhớ | Giảm rủi ro XSS đánh cắp token | Chấp nhận |
| 007 | Lưu hash SHA-256 của refresh/reset token, rotation có token family | Lộ DB không lộ token; phát hiện reuse | Chấp nhận |
| 008 | `PaymentGateway` interface + Mock provider mặc định; VNPay bật bằng env | Chưa có thông tin sandbox; không giả mạo đã tích hợp thật | Chấp nhận |
| 009 | Outbox (notification_deliveries) + scheduler gửi email, dedup_key unique | Retry, chống gửi trùng, không mất email khi SMTP lỗi | Chấp nhận |
| 010 | Seed demo bằng Flyway location riêng `db/seed`, chỉ bật ở profile `dev` | Đề bài: seed chỉ ở development | Chấp nhận |
| 011 | Cấu hình nghiệp vụ trong bảng `system_settings` (key/value có kiểu), cache 60s | Mục 8: không hard-code | Chấp nhận |
| 012 | Mapper bằng MapStruct | Không trả entity ra API, giảm code lặp | Chấp nhận |
| 013 | Rate limit Bucket4j in-memory | Một instance, đủ cho đồ án; ghi chú cần Redis khi scale | Chấp nhận |
| 014 | Kiểm tra file bằng Apache Tika (magic bytes) | Không tin `Content-Type` client gửi | Chấp nhận |
| 015 | Integration test dùng Testcontainers MySQL (không dùng H2) | `FOR UPDATE`, hành vi lock phải giống MySQL thật | Chấp nhận |
| 016 | Giá/thời lượng ở cấp dịch vụ (toàn viện); `branch_services.price_override` để mở rộng | Q1 – mục 8 yêu cầu giá giống nhau | **Đề xuất** |
| 017 | `patients.owner_user_id` nullable cho bệnh nhân vãng lai | Q2 | **Đề xuất** |
| 018 | Thanh toán sau hết hạn giữ chỗ → luôn hoàn tiền, không khôi phục slot | Q5 | **Đề xuất** |
| 019 | Phòng không phải ràng buộc công suất; gán mặc định theo ca, đổi khi check-in | Q6 | **Đề xuất** |
| 020 | Java 21 là target (`maven.compiler.release=21`) dù máy có JDK 26 | Đúng stack đề bài; JDK mới hơn biên dịch được target 21 | Chấp nhận |
| 021 | Bốn tài liệu `docs/MASTER_PROMPT.md`, `FUNCTION_LIST.md`, `BUSINESS_RULES.md`, `PROJECT_STATUS.md` là nguồn yêu cầu chính; mã chức năng chuẩn là `Fxx.yy`. Tài liệu thiết kế chi tiết nằm ở `docs/design/` | Thống nhất một nguồn sự thật | Chấp nhận |
| 022 | Nhắc lịch trong website làm ở P0; email nhắc lịch ở P1 | F11.03/F11.04 là P0, F11.07 là P1 | Chấp nhận |
| 023 | **Đổi hướng sang website demo** (14/12/2026): chỉ làm frontend React + Vite + Tailwind, dữ liệu giả lập lưu localStorage; xóa JDK/Maven/MySQL đã tải. ADR 001, 003–015, 020 tạm hoãn cho đến khi làm backend | Yêu cầu của người dùng: "xoá hết các backend và csdl… chỉ tạo ra website demo" | Chấp nhận |
| 024 | Logic đặt lịch (tính khung giờ, giao khoảng, tự phân công, kiểm tra lại trước khi ghi, máy trạng thái) viết trong `frontend/src/lib/scheduling.ts` và `store.tsx`, theo đúng BUSINESS_RULES, để sau này chuyển nguyên sang Service của backend | Demo vẫn thể hiện chiều sâu nghiệp vụ; không phải viết lại thuật toán | Chấp nhận |
| 025 | Bản demo áp dụng các đề xuất Q1–Q8 làm mặc định (người dùng chưa trả lời) | Cần một phương án để dựng màn hình; ghi rõ là đề xuất | **Đề xuất** |
| 026 | Ca làm việc mẫu sinh tự động theo quy tắc (buổi sáng/chiều, kẹp theo giờ cơ sở, bác sĩ 2 cơ sở đổi cơ sở theo buổi cách ≥ 60 phút, mỗi bác sĩ nghỉ 1 ngày/tuần, số bác sĩ mỗi buổi ≤ số phòng) | Không có CSDL để lưu ca; vẫn bảo đảm không trùng ca và đủ khoảng đệm | Chấp nhận |
| 027 | Đăng nhập demo bằng cách chọn tài khoản theo vai trò, không mật khẩu | Không có backend xác thực; tránh tạo cảm giác bảo mật giả | Chấp nhận |
| 028 | Chức năng cần backend (thanh toán online, upload ảnh, email, quét QR bằng camera, thêm/sửa danh mục) hiển thị nhãn "chưa triển khai – P1" hoặc ghi chú "chỉ xem", không có nút giả | Mục 11 và Definition of Done | Chấp nhận |
