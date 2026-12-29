# 02 – Kiến trúc hệ thống

## 1. Sơ đồ tổng thể

```mermaid
flowchart LR
  subgraph Client["Trình duyệt (Responsive SPA)"]
    PP[Patient Portal]
    SP[Staff Portal]
    AP[Admin Portal]
  end

  subgraph FE["frontend – React + Vite (Nginx khi chạy Docker)"]
    Router[React Router + Role Guard]
    Query[TanStack Query + Axios<br/>interceptor refresh token]
  end

  subgraph BE["backend – Spring Boot 3 (Modular Monolith)"]
    API[REST /api/v1 + Swagger]
    SEC[Spring Security<br/>JWT + RBAC + Data Scope]
    MOD[Modules nghiệp vụ]
    SCH[Spring Scheduler<br/>expire hold · no-show · reminder · email retry]
    EVT[Domain Events<br/>@TransactionalEventListener]
  end

  DB[(MySQL 8)]
  FS[(File storage riêng tư<br/>volume /data/uploads)]
  MAIL[SMTP<br/>Mailpit khi dev]
  PAY[PaymentGateway<br/>Mock · VNPay Sandbox]

  Client --> FE --> API
  API --> SEC --> MOD
  MOD --> DB
  MOD --> FS
  MOD --> EVT --> MAIL
  SCH --> MOD
  MOD <--> PAY
  PAY -- IPN / Return URL --> API
```

## 2. Module backend (package `vn.dermabooking.<module>`)

| Module | Trách nhiệm | Phụ thuộc |
|--------|-------------|-----------|
| `common` | BaseEntity, ApiResponse, ErrorCode, exception, paging, clock, mã sinh | – |
| `security` | JWT, filter, `CurrentUser`, `DataScopeService`, rate limit | common |
| `auth` | Đăng ký, đăng nhập, refresh, quên mật khẩu, xác thực email | identity, notification |
| `identity` | users, roles, staff_branches, khóa/mở, gán vai trò | common |
| `branch` | Cơ sở, phòng, giờ hoạt động, ngày nghỉ | common |
| `doctor` | Hồ sơ bác sĩ, gán cơ sở, gán dịch vụ | branch, catalog |
| `catalog` | Nhóm dịch vụ, dịch vụ, giá, lịch sử giá, dịch vụ tại cơ sở | branch |
| `scheduling` | Ca làm việc, ngoại lệ, khóa khung giờ, kiểm tra xung đột, sao chép tuần | doctor, branch |
| `availability` | Slot engine (thuần tính toán, dễ unit test) | scheduling, catalog |
| `patient` | Hồ sơ bệnh nhân, người thân, cấp quyền | identity |
| `booking` | Đặt/đổi/hủy, state machine, phân công, khóa, lịch sử | availability, patient, payment |
| `reception` | Check-in, số thứ tự, phân phòng, no-show | booking |
| `medical` | Tóm tắt kết quả, ảnh, tái khám | booking, file |
| `payment` | Payment, transaction, IPN, refund, gateway | common |
| `notification` | In-app, email outbox, retry, dedup, nhắc lịch | common |
| `file` | Lưu trữ ảnh riêng tư, kiểm tra magic bytes | common |
| `cms` | Bài viết, banner, FAQ | common |
| `report` | KPI, biểu đồ, so sánh cơ sở | (đọc nhiều bảng, read-only) |
| `settings` | system_settings có cache, typed accessor | common |
| `audit` | audit_logs (ghi bất đồng bộ trong cùng DB) | common |

Mỗi module: `controller / service / repository / entity / dto / mapper / validator`. Module khác chỉ gọi qua **service public** của module đó, không gọi repository chéo (trừ `report`). Thứ tự phụ thuộc không tạo vòng; `booking → payment` qua interface, `payment → booking` qua domain event `PaymentSucceededEvent`.

## 3. Chiến lược chống đặt trùng (BR-7.2)

1. **Tài nguyên khóa ổn định**: dòng `work_schedules` chứa khung giờ (mỗi lịch hẹn phải nằm trọn trong một ca) và dòng `patients` của người đi khám.
2. Trong `@Transactional(isolation = READ_COMMITTED)`:
   1. `SELECT … FROM work_schedules WHERE id IN (…) ORDER BY id FOR UPDATE` (đổi bác sĩ ⇒ khóa cả ca cũ và mới, luôn theo id tăng dần để tránh deadlock).
   2. `SELECT … FROM patients WHERE id = ? FOR UPDATE`.
   3. Kiểm tra lại: cơ sở/dịch vụ hoạt động, slot nằm trong ca, không giao ngoại lệ/khóa khung giờ, **không giao lịch hẹn đang chiếm công suất** của bác sĩ (`start < :end AND end > :start`), **không giao lịch** của hồ sơ bệnh nhân.
   4. Insert appointment + history + payment, commit.
3. Lịch "chiếm công suất": `CONFIRMED, CHECKED_IN, IN_PROGRESS, COMPLETED` hoặc `PENDING_PAYMENT` có `hold_expires_at > now`.
4. Online và tại quầy đi chung `BookingService.book(...)` ⇒ chung cơ chế khóa.
5. Lỗi khóa (`CannotAcquireLockException`, deadlock) → retry tối đa 3 lần có jitter; vẫn thất bại hoặc hết chỗ → **HTTP 409** `SLOT_UNAVAILABLE`.
6. Không dùng unique `(doctor_id, start_time)` làm cơ chế chính (chỉ là chốt chặn phụ không cần thiết, bỏ qua vì đổi lịch hủy để lại bản ghi cũ).
7. Integration test: 20 luồng cùng đặt một slot → đúng 1 thành công, 19 nhận 409 (Testcontainers MySQL).

## 4. Tự động phân công (BR-7.3)

Ứng viên = bác sĩ ACTIVE ∩ gán cơ sở ∩ làm được dịch vụ ∩ có ca chứa slot ∩ không bận. Sắp xếp `(tổng phút đã đặt trong ngày ASC, doctor.code ASC)`. Trong transaction lần lượt thử khóa + kiểm tra lại từng ứng viên theo thứ tự; người đầu tiên đạt ⇒ phân công. Hết ứng viên ⇒ 409 `NO_DOCTOR_AVAILABLE`.

## 5. Thanh toán

- `PaymentGateway` interface: `createCheckout`, `verifyCallback`, `refund`, `queryTransaction`.
- `MockPaymentProvider` (mặc định dev): trang giả lập chọn Thành công/Thất bại, ký HMAC-SHA512 như VNPay để luồng IPN đi đúng code path.
- `VnPayPaymentProvider`: tạo URL `vpc` v2.1.0, HMAC-SHA512 theo `vnp_HashSecret`, xử lý IPN trả `RspCode` theo tài liệu. Bật bằng `PAYMENT_PROVIDER=vnpay`. **Trạng thái: chưa kiểm thử với sandbox thật** cho đến khi có thông tin cấu hình.
- Idempotency: `payment_transactions` unique `(provider, provider_txn_ref)`; xử lý IPN trong transaction có `SELECT … FOR UPDATE` trên `payments`; đã PAID thì trả "đã xác nhận" mà không ghi lại.
- Thanh toán đến khi lịch đã EXPIRED ⇒ payment `REFUND_PENDING`, tạo `refunds` + thông báo; không khôi phục slot (chờ chốt Q5).
- Header `Idempotency-Key` cho `POST /appointments` và `POST /payments/*/checkout`: lưu bảng `idempotency_keys` 24 giờ.

## 6. Thông báo

Outbox pattern: nghiệp vụ ghi `notifications` + `notification_deliveries(channel=EMAIL, status=PENDING)` trong cùng transaction. Scheduler gửi, retry lũy thừa (1, 5, 15, 60 phút, tối đa 5 lần). Unique `dedup_key` (ví dụ `REMINDER_24H:<appointmentId>`) chống gửi trùng. Email không chứa lý do khám, kết quả, ảnh.

## 7. Bảo mật

- BCrypt(12); access token 15 phút (trong bộ nhớ FE), refresh token 7 ngày ở **cookie HttpOnly, SameSite=Strict, path=/api/v1/auth**; DB chỉ lưu SHA-256 của refresh token; rotation + phát hiện dùng lại (reuse ⇒ thu hồi cả family).
- `@PreAuthorize` theo permission + `DataScopeService.assertBranch(branchId)` / `assertPatientAccess(patientId)` ở tầng service (chống IDOR, không tin tham số FE).
- Rate limit Bucket4j (in-memory): login 5/phút/IP+email, forgot-password 3/giờ, đặt lịch 10/phút/user.
- Upload: kiểm tra phần mở rộng + magic bytes (Apache Tika), re-encode không cần thiết; tên file ngẫu nhiên, lưu ngoài web root, tải qua `/api/v1/files/{id}` có kiểm quyền.
- Global exception handler trả `{code, message, details, traceId}`; không lộ stack trace.
- Logging: mask email/SĐT, không log body request y tế.

## 8. Triển khai

`docker-compose.yml`: `mysql`, `mailpit`, `backend` (Spring profile `dev` nạp seed bằng Flyway location `db/seed`), `frontend` (Nginx, proxy `/api`). Profile `prod` không nạp seed.

## 9. Cấu trúc thư mục

```
dermabooking/
├── backend/            Spring Boot (Maven wrapper)
│   └── src/main/resources/db/{migration,seed}
├── frontend/           React + Vite
│   └── src/{app,portals/{patient,staff,admin},features,components,lib}
├── docs/               Phân tích, ERD, API, màn hình, kế hoạch, demo
├── docker-compose.yml  .env.example
├── README.md PROJECT_STATUS.md FUNCTION_LIST.md BUSINESS_RULES.md DECISIONS.md
```
