# 03 – Thiết kế cơ sở dữ liệu

Quy ước: `BIGINT AUTO_INCREMENT` PK, `utf8mb4_unicode_ci`, `created_at/updated_at DATETIME(3)` UTC, enum lưu `VARCHAR(30)` + `CHECK`, tiền `BIGINT` (VND, không có phần thập phân), xóa mềm bằng `status`/`deleted_at` cho dữ liệu đã phát sinh nghiệp vụ.

## 1. ERD

```mermaid
erDiagram
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  roles ||--o{ role_permissions : has
  users ||--o{ refresh_tokens : owns
  users ||--o{ verification_tokens : owns
  users ||--o{ staff_branches : "scoped to"
  branches ||--o{ staff_branches : scopes

  branches ||--o{ rooms : has
  branches ||--o{ branch_working_hours : opens
  branches ||--o{ branch_holidays : closes

  users ||--o| doctors : "login of"
  doctors ||--o{ doctor_branches : "works at"
  branches ||--o{ doctor_branches : employs
  doctors ||--o{ doctor_qualifications : has
  doctors ||--o{ doctor_services : performs
  services ||--o{ doctor_services : "done by"

  service_categories ||--o{ services : groups
  services ||--o{ branch_services : "offered at"
  branches ||--o{ branch_services : offers
  services ||--o{ service_price_histories : tracks

  doctors ||--o{ work_schedules : has
  branches ||--o{ work_schedules : at
  rooms ||--o{ work_schedules : "default room"
  doctors ||--o{ schedule_exceptions : "leave"
  doctors ||--o{ blocked_time_ranges : blocks

  users ||--o{ patients : "owner of"
  patients ||--o{ patient_access_grants : shared
  users ||--o{ patient_access_grants : "granted to"

  patients ||--o{ appointments : attends
  doctors ||--o{ appointments : serves
  branches ||--o{ appointments : at
  services ||--o{ appointments : for
  work_schedules ||--o{ appointments : "within shift"
  appointments ||--o| appointments : "follow-up of"
  appointments ||--o{ appointment_histories : logs
  appointments ||--o{ appointment_images : "symptom photos"
  stored_files ||--o{ appointment_images : file

  appointments ||--o| medical_records : summarizes
  medical_records ||--o{ medical_record_addenda : amends
  medical_records ||--o{ follow_up_requests : recommends
  follow_up_requests ||--o| appointments : "booked as"

  appointments ||--|| payments : "billed by"
  payments ||--o{ payment_transactions : attempts
  payments ||--o{ refunds : refunds

  users ||--o{ notifications : receives
  notifications ||--o{ notification_deliveries : "sent via"

  users ||--o{ audit_logs : performs

  users {
    bigint id PK
    varchar email UK
    varchar phone UK
    varchar password_hash
    varchar full_name
    varchar status "ACTIVE|LOCKED|PENDING_VERIFY"
    datetime email_verified_at
    int failed_login_count
  }
  roles {
    bigint id PK
    varchar code UK "PATIENT|DOCTOR|RECEPTIONIST|BRANCH_ADMIN|SUPER_ADMIN"
  }
  branches {
    bigint id PK
    varchar code UK
    varchar name
    varchar address
    varchar hotline
    varchar status
  }
  rooms {
    bigint id PK
    bigint branch_id FK
    varchar code
    varchar name
    varchar status
  }
  doctors {
    bigint id PK
    varchar code UK
    bigint user_id FK,UK
    varchar title
    text bio
    int years_experience
    varchar status
  }
  service_categories {
    bigint id PK
    varchar code UK
    varchar name
  }
  services {
    bigint id PK
    varchar code UK
    bigint category_id FK
    varchar name
    bigint price
    int duration_minutes
    varchar status
  }
  work_schedules {
    bigint id PK
    bigint doctor_id FK
    bigint branch_id FK
    bigint room_id FK
    date work_date
    datetime start_at
    datetime end_at
    varchar status "ACTIVE|CANCELLED"
  }
  patients {
    bigint id PK
    varchar patient_code UK
    bigint owner_user_id FK "nullable"
    varchar relationship "SELF|CHILD|PARENT|SPOUSE|OTHER"
    varchar full_name
    date dob
    varchar gender
    varchar phone
  }
  appointments {
    bigint id PK
    varchar code UK
    bigint patient_id FK
    bigint doctor_id FK
    bigint branch_id FK
    bigint service_id FK
    bigint work_schedule_id FK
    bigint room_id FK
    bigint parent_appointment_id FK
    datetime start_at
    datetime end_at
    int duration_minutes "snapshot"
    bigint price "snapshot"
    varchar status
    varchar channel "ONLINE|COUNTER"
    varchar payment_method "AT_HOSPITAL|ONLINE"
    datetime hold_expires_at
    int queue_number
    datetime checked_in_at
    bigint booked_by_user_id FK
    text reason
    bigint version
  }
  payments {
    bigint id PK
    bigint appointment_id FK,UK
    bigint amount
    varchar method
    varchar status
    datetime paid_at
  }
  payment_transactions {
    bigint id PK
    bigint payment_id FK
    varchar provider
    varchar txn_ref UK
    varchar provider_txn_no
    bigint amount
    varchar status
    json raw_payload
  }
  medical_records {
    bigint id PK
    bigint appointment_id FK,UK
    bigint doctor_id FK
    text skin_findings
    text assessment
    text care_instructions
    text follow_up_advice
    date follow_up_date
    varchar status "DRAFT|PUBLISHED"
  }
  notification_deliveries {
    bigint id PK
    bigint notification_id FK
    varchar channel
    varchar dedup_key UK
    varchar status
    int attempts
    datetime next_attempt_at
  }
```

## 2. Danh sách bảng và quan hệ

### Authentication & Identity
| Bảng | Mô tả | Ràng buộc / Index |
|------|-------|-------------------|
| `users` | Tài khoản đăng nhập (mọi vai trò) | UK email, UK phone |
| `roles`, `user_roles` | RBAC; một user có thể nhiều vai trò | PK(user_id, role_id) |
| `permissions`, `role_permissions` | Quyền chi tiết (`APPOINTMENT_CHECKIN`…) dùng cho `@PreAuthorize` | UK code |
| `staff_branches` | Data scope: NV/Branch Admin thuộc cơ sở nào | PK(user_id, branch_id) |
| `refresh_tokens` | hash, family_id, expires_at, revoked_at, replaced_by | UK token_hash, IX(user_id) |
| `verification_tokens` | Gộp xác thực email + reset mật khẩu (`type`), hash, hết hạn, đã dùng | UK token_hash |

### Hospital
| Bảng | Mô tả | Ràng buộc |
|------|-------|-----------|
| `branches` | Cơ sở; không giới hạn số lượng | UK code |
| `rooms` | Phòng khám thuộc cơ sở | UK(branch_id, code) |
| `branch_working_hours` | Giờ mở cửa theo thứ (1–7), cho phép nhiều khoảng/ngày | IX(branch_id, day_of_week) |
| `branch_holidays` | Ngày nghỉ/lễ theo cơ sở | UK(branch_id, holiday_date) |

### Doctor & Service
| Bảng | Mô tả | Ràng buộc |
|------|-------|-----------|
| `doctors` | Hồ sơ chuyên môn, liên kết 1-1 `users` | UK code, UK user_id |
| `doctor_branches` | Bác sĩ được phân công cơ sở (n-n) | PK(doctor_id, branch_id) |
| `doctor_specializations`, `doctor_qualifications` | Chuyên môn, bằng cấp | FK doctor |
| `doctor_services` | Dịch vụ bác sĩ thực hiện được | PK(doctor_id, service_id) |
| `service_categories` | 2 nhóm: Bệnh lý da, Thẩm mỹ | UK code |
| `services` | Giá + thời lượng hiện hành | UK code, CHECK duration % 5 = 0 |
| `branch_services` | Dịch vụ cung cấp tại cơ sở + `price_override` (NULL) | PK(branch_id, service_id) |
| `service_price_histories` | Lịch sử giá/thời lượng: old/new, changed_by, effective_at | IX(service_id, effective_at) |

### Scheduling
| Bảng | Mô tả | Ràng buộc |
|------|-------|-----------|
| `work_schedules` | Ca làm việc cụ thể theo ngày (không dùng mẫu lặp; "sao chép tuần" tạo bản ghi mới) | IX(doctor_id, start_at, end_at), IX(branch_id, work_date) |
| `schedule_exceptions` | Nghỉ phép/nghỉ đột xuất của bác sĩ (khoảng thời gian, lý do, loại) | IX(doctor_id, start_at) |
| `blocked_time_ranges` | Khóa khung giờ (theo bác sĩ hoặc cả cơ sở) | IX(branch_id, start_at) |

### Patient
| Bảng | Mô tả | Ràng buộc |
|------|-------|-----------|
| `patients` | Người thực sự đi khám; tách khỏi `users` | UK patient_code, IX(phone), IX(owner_user_id) |
| `patient_access_grants` | Tài khoản khác được quản lý hồ sơ (VIEW/MANAGE), có revoked_at | UK(patient_id, user_id) |

### Appointment
| Bảng | Mô tả | Ràng buộc |
|------|-------|-----------|
| `appointments` | Lịch hẹn, snapshot giá + thời lượng, `version` (optimistic lock phụ) | UK code; IX(doctor_id, start_at, end_at, status); IX(patient_id, start_at); IX(branch_id, start_at, status); IX(status, hold_expires_at) |
| `appointment_histories` | Mọi thay đổi: action, from/to status, old/new (doctor, branch, start), reason, actor, patient_consent | IX(appointment_id) |
| `appointment_images` | Ảnh triệu chứng của lượt khám | ≤ 5 ảnh/lịch (kiểm tra ở service) |
| `stored_files` | Metadata file (đường dẫn nội bộ, mime, size, sha256, owner) | không lưu URL public |
| `checkin_counters` | Số thứ tự theo (branch_id, doctor_id, date) | PK 3 cột |

### Medical Summary
| Bảng | Mô tả |
|------|-------|
| `medical_records` | Một tóm tắt chính/lượt khám (UK appointment_id), DRAFT → PUBLISHED |
| `medical_record_addenda` | Bổ sung sau khi công bố (không sửa đè) |
| `medical_images` | Ảnh do bác sĩ chụp khi khám (theo dõi tiến triển) |
| `follow_up_requests` | Hẹn tái khám: ngày dự kiến, dịch vụ gợi ý, trạng thái (PENDING/BOOKED/EXPIRED), `booked_appointment_id` |

### Payment
| Bảng | Mô tả |
|------|-------|
| `payments` | 1-1 với appointment; status UNPAID/PENDING/PAID/FAILED/REFUND_PENDING/REFUNDED |
| `payment_transactions` | Mỗi lần gọi cổng/IPN; UK(provider, txn_ref) đảm bảo idempotency |
| `refunds` | Yêu cầu hoàn tiền, lý do, trạng thái, provider_ref |
| `idempotency_keys` | key + user + request hash + response, TTL 24h |

### Notification, CMS, System
| Bảng | Mô tả |
|------|-------|
| `notifications` | Thông báo in-app (user, type, title, body, link, read_at) |
| `notification_deliveries` | Outbox email: UK dedup_key, attempts, next_attempt_at, last_error |
| `articles`, `banners`, `faqs` | Nội dung website |
| `system_settings` | key UK, value, value_type, description, updated_by |
| `audit_logs` | actor, action, entity_type, entity_id, branch_id, ip, metadata JSON; IX(created_at), IX(entity_type, entity_id) |

## 3. Nguyên tắc toàn vẹn

1. Không xóa vật lý: `appointments`, `patients`, `payments`, `medical_records`, `work_schedules` đã có lịch hẹn.
2. Snapshot `price`, `duration_minutes` vào `appointments` lúc đặt.
3. Truy vấn giao khoảng dùng index `(doctor_id, start_at, end_at)`; MySQL dùng range scan trên `start_at < :end`.
4. `CHECK (end_at > start_at)` trên `work_schedules`, `appointments`, `schedule_exceptions`.
5. FK `ON DELETE RESTRICT` mặc định.
