# 05 – Danh sách màn hình & Sitemap

## Sitemap

```mermaid
flowchart TB
  root["/"] --> about["/gioi-thieu"]
  root --> br["/co-so"] --> brd["/co-so/:code"]
  root --> doc["/bac-si"] --> docd["/bac-si/:code"]
  root --> svc["/dich-vu"] --> svcd["/dich-vu/:code"]
  root --> price["/bang-gia"]
  root --> news["/tin-tuc"] --> newsd["/tin-tuc/:slug"]
  root --> guide["/huong-dan"]
  root --> auth["/dang-nhap · /dang-ky · /quen-mat-khau"]
  root --> book["/dat-lich (stepper)"] --> pay["/thanh-toan/:id"] --> ok["/dat-lich/thanh-cong/:id"]
  root --> acc["/tai-khoan/*"]
  acc --> a1[lich-hen] --> a1d["lich-hen/:id · doi-lich · huy"]
  acc --> a2[ho-so · nguoi-than]
  acc --> a3[lich-su-kham · ket-qua/:id · tai-kham]
  acc --> a4[thanh-toan · thong-bao]
  root --> staff["/staff/*"]
  root --> admin["/admin/*"]
```

## Patient Portal (P)

| Mã | Màn hình | Route | Phase |
|----|----------|-------|-------|
| P-01 | Trang chủ | / | 3 |
| P-02 | Giới thiệu | /gioi-thieu | 3 |
| P-03/04 | Danh sách / chi tiết cơ sở | /co-so, /co-so/:code | 3 |
| P-05/06 | Danh sách / chi tiết bác sĩ | /bac-si, /bac-si/:code | 3 |
| P-07/08 | Danh sách / chi tiết dịch vụ | /dich-vu, /dich-vu/:code | 3 |
| P-09 | Bảng giá | /bang-gia | 3 |
| P-10/11/12 | Đăng ký / Đăng nhập / Quên mật khẩu (+ đặt lại, xác thực email) | /dang-ky … | 1 |
| P-13 | Đặt lịch – chọn cơ sở, dịch vụ, bác sĩ, ngày giờ | /dat-lich | 3 |
| P-14 | Đặt lịch – chọn hồ sơ, lý do, ảnh | /dat-lich (bước 6–7) | 3 |
| P-15 | Xác nhận thông tin + hình thức thanh toán | /dat-lich (bước 8–9) | 3 |
| P-16 | Thanh toán | /thanh-toan/:id | 6 |
| P-17 | Đặt lịch thành công / Phiếu hẹn + QR | /dat-lich/thanh-cong/:id | 3 |
| P-18 | Quản lý lịch hẹn | /tai-khoan/lich-hen | 3 |
| P-19 | Chi tiết + đổi lịch | /tai-khoan/lich-hen/:id | 3 |
| P-20 | Hủy lịch (dialog) | – | 3 |
| P-21/22 | Hồ sơ cá nhân / người thân | /tai-khoan/ho-so, /nguoi-than | 3 |
| P-23/24 | Lịch sử khám / Kết quả khám | /tai-khoan/lich-su-kham, /ket-qua/:id | 4 |
| P-25 | Lịch tái khám | /tai-khoan/tai-kham | 4 |
| P-26 | Lịch sử thanh toán | /tai-khoan/thanh-toan | 6 |
| P-27 | Đổi mật khẩu | /tai-khoan/bao-mat | 1 |
| P-28 | Trung tâm thông báo (dropdown + trang) | /tai-khoan/thong-bao | 3 |
| P-29 | Tin tức, hướng dẫn đặt lịch, hướng dẫn đi khám | /tin-tuc, /huong-dan | 5 |

## Staff Portal (S) – `/staff`

| Mã | Màn hình | Vai trò | Phase |
|----|----------|---------|-------|
| S-01 | Dashboard cá nhân | D, R | 4 |
| S-02 | Lịch làm việc (calendar theo cơ sở) | D | 4 |
| S-03 | Calendar lịch khám (FullCalendar) | D, R | 4 |
| S-04 | Danh sách lịch hẹn (lọc ngày/bác sĩ/trạng thái, tìm mã/SĐT) | R, D | 4 |
| S-05 | Chi tiết lịch hẹn (drawer) | R, D | 4 |
| S-06 | Danh sách bệnh nhân | R, D | 4 |
| S-07 | Hồ sơ bệnh nhân + lịch sử khám + dòng thời gian ảnh | D | 4/6 |
| S-08 | Check-in (nhập mã / quét QR camera) | R | 4/6 |
| S-09 | Đặt lịch tại quầy | R | 4 |
| S-10 | Ghi nhận thanh toán | R | 4 |
| S-11 | Ghi nhận kết quả khám | D | 4 |
| S-12 | Hoàn thành lượt khám (xác nhận) | D | 4 |
| S-13 | Hẹn tái khám | D | 4 |
| S-14 | Hàng đợi khám | R, D | 4 |
| S-15 | Thông báo | D, R | 4 |
| S-16 | Xử lý lịch bị ảnh hưởng | R | 4 |

## Admin Portal (A) – `/admin`

| Mã | Màn hình | Vai trò | Phase |
|----|----------|---------|-------|
| A-01 | Dashboard tổng quan (KPI, charts, bộ lọc cơ sở) | BA, SA | 5 |
| A-02 | Quản lý cơ sở (giờ hoạt động, ngày lễ) | SA, BA(sửa cơ sở mình) | 1/5 |
| A-03 | Quản lý phòng khám | BA, SA | 5 |
| A-04 | Quản lý bác sĩ (hồ sơ, cơ sở, dịch vụ) | SA, BA(xem) | 5 |
| A-05 | Quản lý nhân viên | BA, SA | 5 |
| A-06 | Quản lý tài khoản (khóa/mở, vai trò, cơ sở) | SA | 5 |
| A-07 | Vai trò & quyền (xem ma trận) | SA | 5 |
| A-08/09 | Nhóm dịch vụ / Dịch vụ | SA, BA(bật/tắt) | 5 |
| A-10 | Giá khám + lịch sử giá | SA | 5 |
| A-11 | Lịch làm việc (calendar, sao chép tuần) | BA, SA | 2/5 |
| A-12 | Lịch nghỉ / khóa khung giờ | BA, SA | 2/5 |
| A-13 | Quản lý lịch hẹn (+ lịch bị ảnh hưởng) | BA, SA | 5 |
| A-14 | Quản lý giao dịch | BA, SA | 6 |
| A-15 | Hoàn tiền | SA | 6 |
| A-16/17 | Bài viết / Banner / FAQ | SA | 5 |
| A-18 | Cấu hình hệ thống | SA | 5 |
| A-19 | Audit log | SA, BA | 5 |
| A-20 | Báo cáo thống kê | BA, SA | 5 |
| A-21 | Theo dõi gửi thông báo/email | SA | 6 |

Mọi màn hình có: loading skeleton, empty state, error state + thử lại, toast thành công, validation Zod, dialog xác nhận thao tác quan trọng, responsive.
