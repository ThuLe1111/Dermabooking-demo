# 04 – Thiết kế API (REST, `/api/v1`)

## Quy ước chung

- JSON, `camelCase`, thời gian ISO-8601 có offset `+07:00`, tiền VND kiểu số nguyên.
- Phân trang: `?page=0&size=20&sort=startAt,desc` → `{ content, page, size, totalElements, totalPages }`.
- Lỗi: `{ "code": "SLOT_UNAVAILABLE", "message": "Khung giờ vừa được đặt, vui lòng chọn khung giờ khác", "details": [...], "traceId": "..." }`.
- Mã HTTP: 200/201/204, 400 (validation), 401, 403, 404, 409 (xung đột nghiệp vụ / trạng thái), 422 (vi phạm quy tắc nghiệp vụ, ví dụ quá hạn hủy), 429, 500.
- Header `Idempotency-Key` bắt buộc cho `POST /appointments`, `POST /payments/{id}/checkout`, `POST /refunds`.
- Swagger UI: `/swagger-ui.html`, spec `/v3/api-docs`.

## Error codes chính

`VALIDATION_FAILED, UNAUTHORIZED, FORBIDDEN, OUT_OF_BRANCH_SCOPE, NOT_FOUND, ACCOUNT_LOCKED, EMAIL_NOT_VERIFIED, INVALID_CREDENTIALS, TOKEN_REUSED, SLOT_UNAVAILABLE, NO_DOCTOR_AVAILABLE, PATIENT_TIME_CONFLICT, BOOKING_WINDOW_EXCEEDED, BOOKING_TOO_LATE, CHANGE_DEADLINE_PASSED, INVALID_STATUS_TRANSITION, SCHEDULE_CONFLICT, TRAVEL_BUFFER_VIOLATION, OUTSIDE_BRANCH_HOURS, BRANCH_HOLIDAY, SCHEDULE_HAS_APPOINTMENTS, WRONG_BRANCH_CHECKIN, ALREADY_CHECKED_IN, PAYMENT_SIGNATURE_INVALID, PAYMENT_AMOUNT_MISMATCH, FILE_TYPE_NOT_ALLOWED, FILE_TOO_LARGE, TOO_MANY_FILES, RATE_LIMITED, IDEMPOTENCY_KEY_REUSED`

## Endpoint

Cột *Quyền*: G=Guest, P=Patient, D=Doctor, R=Receptionist, BA=Branch Admin, SA=Super Admin. "(scope)" = lọc/kiểm tra theo cơ sở được phân công.

### Auth – `/auth`
| Method | Path | Quyền | Ghi chú |
|--------|------|-------|---------|
| POST | /auth/register | G | Tạo user PATIENT + hồ sơ SELF, gửi mail xác thực |
| POST | /auth/verify-email | G | `{token}` |
| POST | /auth/login | G | Trả accessToken, set cookie refresh |
| POST | /auth/refresh | G (cookie) | Rotation |
| POST | /auth/logout | * | Thu hồi refresh family |
| POST | /auth/forgot-password, /auth/reset-password | G | Luôn trả 200 (không lộ email tồn tại) |
| POST | /auth/change-password | * | |
| GET/PUT | /me | * | Thông tin tài khoản + roles + branchIds |

### Users & Roles – `/users`, `/roles`
| GET | /users?role&branchId&status&q | BA(scope), SA |
| POST | /users | BA (chỉ RECEPTIONIST/DOCTOR trong cơ sở), SA |
| PUT | /users/{id} · POST /users/{id}/lock · /unlock | BA(scope), SA |
| PUT | /users/{id}/roles · /users/{id}/branches | SA |
| GET | /roles | SA |

### Branches & Rooms
| GET | /branches · /branches/{id} | G |
| POST/PUT | /branches · /branches/{id} | SA (PUT: BA scope) |
| GET/PUT | /branches/{id}/working-hours | G / BA(scope), SA |
| GET/POST/DELETE | /branches/{id}/holidays | G / BA(scope), SA |
| GET/POST/PUT | /rooms?branchId | R,D,BA(scope),SA |

### Doctors
| GET | /doctors?branchId&serviceId&q · /doctors/{id} | G |
| POST/PUT | /doctors · /doctors/{id} | SA |
| PUT | /doctors/{id}/branches · /doctors/{id}/services | SA |
| GET | /doctors/me · /doctors/me/schedules · /doctors/me/appointments | D |

### Services
| GET | /service-categories · /services?categoryId&branchId&q · /services/{id} | G |
| POST/PUT | /service-categories · /services | SA |
| PUT | /services/{id}/price | SA – ghi lịch sử |
| GET | /services/{id}/price-history | BA, SA |
| PUT | /branches/{branchId}/services/{serviceId} | BA(scope), SA – bật/tắt |
| GET | /search?q | G – tìm bác sĩ, dịch vụ, bài viết |

### Schedules – `/schedules`
| GET | /schedules?branchId&doctorId&from&to | D(của mình), R, BA(scope), SA |
| POST | /schedules | BA(scope), SA – kiểm tra xung đột, giờ cơ sở, ngày nghỉ, đệm di chuyển |
| PUT/DELETE | /schedules/{id} | BA(scope), SA – 409 nếu còn lịch hẹn chưa xử lý |
| POST | /schedules/copy-week | BA(scope), SA – `{branchId, fromWeekStart, toWeekStart, doctorIds?}`, trả danh sách tạo/bỏ qua kèm lý do |
| GET/POST/DELETE | /schedule-exceptions | BA(scope), SA |
| GET/POST/DELETE | /blocked-ranges | BA(scope), SA |
| GET | /schedule-exceptions/{id}/affected-appointments | BA(scope), SA, R(scope) – kèm đề xuất bác sĩ thay thế/giờ khác |

### Availability
| GET | /availability/dates?branchId&serviceId&doctorId&from&to | G – ngày còn chỗ (cho lịch chọn ngày) |
| GET | /availability/slots?branchId&serviceId&doctorId&date | G – `[{startAt, endAt, available, doctorIds?}]` |

### Patients
| GET | /patients/mine | P – hồ sơ bản thân + người thân |
| POST/PUT | /patients · /patients/{id} | P (của mình), R(scope) |
| GET | /patients?q (mã/SĐT/tên) | R, D(được phân công), BA(scope), SA |
| GET | /patients/{id} | P(quyền), D, R, BA, SA – DTO khác nhau theo vai trò |
| GET | /patients/{id}/history | P(quyền), D(liên quan) – lịch sử khám + ảnh |
| POST/DELETE | /patients/{id}/grants | P (chủ hồ sơ) |

### Appointments
| POST | /appointments | P (channel ONLINE), R (COUNTER) – `{branchId, serviceId, doctorId?, startAt, patientId, reason, paymentMethod, imageIds[], parentAppointmentId?}` |
| GET | /appointments?branchId&date&doctorId&status&q | P(mine), D(mine), R/BA(scope), SA |
| GET | /appointments/{id} · /appointments/code/{code} | theo quyền |
| GET | /appointments/{id}/ticket | P, R – phiếu hẹn + QR (PNG base64) |
| POST | /appointments/{id}/reschedule | P (trước hạn), R/BA(scope) – `{startAt, doctorId?, branchId?, reason}` |
| POST | /appointments/{id}/cancel | P (trước hạn), R/BA(scope) – `{reason}` |
| POST | /appointments/{id}/reassign | R/BA(scope) – xử lý lịch bị ảnh hưởng, kèm `patientConsent` |
| POST | /appointments/{id}/no-show | R(scope) |
| POST | /appointments/{id}/start | D (được phân công) |
| POST | /appointments/{id}/complete | D – yêu cầu medical record hợp lệ |
| GET | /appointments/{id}/history | theo quyền |
| POST | /appointments/{id}/images (multipart) · POST /files/symptoms | P – tối đa 5 ảnh, 5MB |

### Check-in – `/check-in`
| POST | /check-in | R(scope) – `{code}` hoặc `{qrPayload}`, `{roomId?}` → số thứ tự |
| GET | /queue?branchId&doctorId&date | R, D |

### Medical records & follow-ups
| GET/PUT | /appointments/{id}/medical-record | D (được phân công, khi IN_PROGRESS); P đọc khi PUBLISHED |
| POST | /medical-records/{id}/addenda | D |
| POST | /appointments/{id}/medical-images | D |
| GET | /follow-ups?mine | P, D |
| POST | /follow-ups/{id}/book | P, R → tạo appointment mới có parentAppointmentId |

### Payments
| POST | /payments/{id}/checkout | P – trả `redirectUrl` |
| GET | /payments/vnpay/ipn | Cổng thanh toán (public, xác minh chữ ký) |
| GET | /payments/vnpay/return | Chuyển về FE; FE gọi lại GET /payments/{id} để lấy trạng thái thật |
| GET/POST | /payments/mock/* | Chỉ khi provider=mock |
| POST | /payments/{id}/counter | R(scope) – ghi nhận thu tại quầy |
| GET | /payments?branchId&status&from&to · /payments/mine | BA, SA · P |
| POST | /refunds · GET /refunds | SA (BA scope xem) |

### Notifications
| GET | /notifications?unread · /notifications/unread-count | * |
| POST | /notifications/{id}/read · /notifications/read-all | * |
| GET | /admin/notification-deliveries?status | SA – theo dõi email lỗi |

### Reports – `/reports`
| GET | /reports/kpis?from&to&branchId&doctorId&serviceId&status | D(cá nhân), BA(scope), SA |
| GET | /reports/bookings-trend?granularity=day|week|month | BA, SA |
| GET | /reports/status-distribution · /top-services · /by-doctor · /follow-up-rate · /utilization | BA, SA |
| GET | /reports/branch-comparison | SA |

### CMS, Settings, Audit
| GET | /cms/banners · /cms/articles · /cms/articles/{slug} · /cms/faqs | G |
| POST/PUT/DELETE | /admin/articles · /admin/banners · /admin/faqs | SA |
| GET/PUT | /settings | SA (GET public subset: /settings/public) |
| GET | /audit-logs?actor&action&entityType&from&to | SA, BA(scope) |
