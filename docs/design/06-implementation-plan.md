# 06 – Kế hoạch triển khai

Nguyên tắc: mỗi Phase kết thúc khi **build xanh + test của Phase xanh + cập nhật PROJECT_STATUS/FUNCTION_LIST**. Ưu tiên một lát cắt dọc chạy được (FE → API → DB) trước khi mở rộng.

| Phase | Nội dung | Kết quả kiểm chứng | Test bắt buộc |
|-------|----------|--------------------|---------------|
| **0. Khởi tạo** | Monorepo, Maven wrapper, Vite + Tailwind + design tokens, docker-compose (mysql, mailpit), CI script `make verify` | `./mvnw verify`, `npm run build` chạy được | – |
| **1. Foundation** | Flyway V1 toàn bộ schema; common (error, paging); security (JWT, refresh rotation, RBAC, DataScope, rate limit); auth; identity; branch; doctor; catalog; settings; audit; seed dev (2 cơ sở, 10 bác sĩ, 12 dịch vụ, tài khoản demo) ; FE: layout 3 portal, login/register, route guard | Đăng nhập 6 vai trò, CRUD cơ sở/bác sĩ/dịch vụ qua Swagger | T1, T2, T3 |
| **2. Core Booking** | Scheduling (xung đột, đệm di chuyển, copy tuần, nghỉ, khóa); AvailabilityEngine (unit test thuần); BookingService (khóa, phân công, state machine, đổi, hủy, history); scheduler expire/no-show | Integration test đồng thời với Testcontainers | T5–T14, T21, T24 (phần BE) |
| **3. Patient Portal** | Trang công khai, tìm kiếm, stepper đặt lịch (giữ state khi quay lại), hồ sơ + người thân, phiếu hẹn, quản lý/đổi/hủy lịch, thông báo in-app | Demo đặt lịch end-to-end trên trình duyệt | T4 |
| **4. Staff Portal** | DS lịch theo ngày, calendar, đặt tại quầy, check-in mã, số thứ tự, phân phòng, thu tại quầy, kết quả khám, hoàn thành, tái khám, hàng đợi, xử lý lịch bị ảnh hưởng | Kịch bản lễ tân → bác sĩ → bệnh nhân xem kết quả | T19–T23 |
| **5. Admin Portal** | Dashboard KPI/charts (Recharts), quản trị dữ liệu, tài khoản, phân quyền, cấu hình, audit log, CMS cơ bản, báo cáo theo cơ sở | **MVP xuyên suốt** | T27 |
| **6. Advanced** | Payment gateway (Mock + VNPay), giữ chỗ 15 phút, IPN idempotent, hoàn tiền, upload ảnh an toàn, dòng thời gian ảnh, email outbox + retry + nhắc lịch, QR check-in, báo cáo nâng cao | | T15–T18, T25, T26 |
| **7. Optional** | CMS nâng cao, PDF phiếu hẹn, Excel báo cáo, danh sách chờ, màn hình hàng đợi TV, Google login | Chỉ làm khi 1–6 xong | – |
| **8. Hoàn thiện** | E2E Playwright (đặt lịch, check-in, hoàn thành khám), Dockerfile BE/FE, compose đầy đủ, README, kịch bản demo, Use case + business flow diagrams | `docker compose up` chạy từ đầu | Toàn bộ |

## Cách làm việc theo từng lượt

Khối lượng ước tính: ~250–350 file nguồn. Mình sẽ làm **mỗi Phase trong một hoặc vài lượt trao đổi**, cuối mỗi Phase báo cáo: đã làm gì, kết quả build/test thật, việc còn lại. Không tuyên bố hoàn thành khi chưa chạy được test.

## Rủi ro

| Rủi ro | Giảm thiểu |
|--------|-----------|
| Máy chưa có Maven/Node/Docker/MySQL → không kiểm chứng được build | Cài qua Homebrew (cần bạn đồng ý) hoặc bạn tự chạy và gửi log |
| Testcontainers cần Docker | Nếu không có Docker: chạy test đồng thời với MySQL cài cục bộ qua profile `it-local` |
| VNPay sandbox chưa có tài khoản | Mock provider; ghi rõ trạng thái |
| Phạm vi lớn so với đồ án | Bám thứ tự Phase; Phase 7 chỉ làm khi còn thời gian |
