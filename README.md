# DermaBooking – Website demo

Website đặt lịch khám và quản lý lịch khám chuyên khoa Da liễu cho một bệnh viện giả định có hai cơ sở (đồ án Project 3).

> **Đây là bản demo giao diện.** Website chạy hoàn toàn trên trình duyệt, dữ liệu giả lập lưu trong `localStorage`. **Chưa có backend và cơ sở dữ liệu thật**, nên chưa đạt Definition of Done trong `docs/MASTER_PROMPT.md`. Toàn bộ bệnh nhân, bác sĩ, địa chỉ là dữ liệu giả lập.

## Chạy website

Cần Node.js 20 trở lên.

```bash
npm install
npm run dev
```

Mở http://localhost:5173. Bản build production: `npm run build` (kết quả trong `dist/`), xem thử bằng `npm run preview`.

Muốn về dữ liệu ban đầu: bấm **"Đặt lại dữ liệu demo"** trên dải vàng đầu trang.

## Đưa lên GitHub và GitHub Pages

```bash
git init -b main
git add .
git commit -m "DermaBooking: website demo"
git remote add origin https://github.com/<tài-khoản>/dermabooking-demo.git
git push -u origin main
```

Bật trang demo: vào repo trên GitHub → **Settings → Pages → Source: GitHub Actions**. Mỗi lần push lên `main`, workflow `.github/workflows/deploy.yml` tự build và đăng website tại `https://<tài-khoản>.github.io/<tên-repo>/`.

Build cho thư mục con khác: `BASE_PATH=/ten-thu-muc/ npm run build`.

## Tài khoản demo

Vào trang **Đăng nhập** và chọn một tài khoản (bản demo không dùng mật khẩu):

| Vai trò | Tên | Phạm vi | Vào trang |
|---|---|---|---|
| Bệnh nhân | Nguyễn Văn An | Quản lý hồ sơ bản thân, con, mẹ | `/tai-khoan` |
| Lễ tân | Phan Thị Hồng | Cơ sở Trung tâm | `/staff` |
| Lễ tân | Lý Văn Quân | Cơ sở Phía Tây | `/staff` |
| Bác sĩ | TS.BS Trần Minh Khang | Làm việc ở cả hai cơ sở | `/staff` |
| Bác sĩ | ThS.BS Lê Thu Hà | Cơ sở Trung tâm | `/staff` |
| Quản trị cơ sở | Trịnh Văn Sơn | Cơ sở Trung tâm | `/admin` |
| Quản trị bệnh viện | Mai Thị Quỳnh | Toàn bệnh viện | `/admin` |

## Có gì trong bản demo

- **Website công khai:** trang chủ, giới thiệu, 2 cơ sở, 10 bác sĩ, 12 dịch vụ, bảng giá, hướng dẫn.
- **Đặt lịch 6 bước:** tính khung giờ trống theo thời lượng từng dịch vụ (15/30/45/60 phút, bước 15 phút), khung giờ hết chỗ bị vô hiệu hóa, tự phân công bác sĩ ít lịch nhất, kiểm tra lại trước khi ghi, sinh mã và phiếu hẹn có QR.
- **Tài khoản bệnh nhân:** lịch hẹn, đổi/hủy theo hạn (≥ 2 giờ), hồ sơ bản thân và người thân, kết quả khám đã công bố, tái khám, lịch sử thanh toán, thông báo.
- **Lễ tân:** danh sách lịch hẹn theo cơ sở, check-in bằng mã (chặn sai cơ sở, check-in hai lần), cấp số thứ tự, phân phòng, đặt lịch tại quầy (chung nguồn công suất với online), thu tiền tại quầy, ghi nhận không đến, hàng đợi.
- **Bác sĩ:** bệnh nhân hôm nay, bắt đầu khám, ghi tóm tắt kết quả, hoàn thành lượt khám, hẹn tái khám, lịch làm việc.
- **Quản trị:** dashboard KPI và biểu đồ (lọc theo cơ sở, thời gian, bác sĩ, dịch vụ; so sánh hai cơ sở), lịch làm việc theo tuần, ghi nhận bác sĩ nghỉ đột xuất và danh sách lịch bị ảnh hưởng, danh mục bác sĩ/dịch vụ/cơ sở (chỉ xem), cấu hình hệ thống.

**Chưa có** (ghi rõ trên giao diện): thanh toán online VNPay Sandbox, upload ảnh triệu chứng, email, quét QR bằng camera, thêm/sửa danh mục, quản lý tài khoản, audit log. Chi tiết từng chức năng: cột "Bản demo" trong `docs/FUNCTION_LIST.md`.

## Cấu trúc mã nguồn

```
src/
├── App.tsx            # Định tuyến 3 phân hệ: công khai/bệnh nhân, /staff, /admin
├── store.tsx          # Hành động nghiệp vụ (đặt, đổi, hủy, check-in, khám…), lưu localStorage
├── lib/scheduling.ts  # Tính khung giờ, kiểm tra trùng, tự phân công bác sĩ
├── lib/time.ts        # Thời gian theo giờ Việt Nam
├── data/              # Kiểu dữ liệu, danh mục, sinh dữ liệu giả lập
├── components/        # Bố cục, thành phần giao diện dùng chung
└── pages/             # public, account, staff, admin
```

Công nghệ: React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Recharts, qrcode, lucide-react.

## Tài liệu

| File | Nội dung |
|---|---|
| `docs/MASTER_PROMPT.md` | Đề bài gốc |
| `docs/FUNCTION_LIST.md` | 130 chức năng, ưu tiên P0/P1/P2, mức độ có trong demo |
| `docs/BUSINESS_RULES.md` | Quy tắc nghiệp vụ BR01–BR14 |
| `docs/PROJECT_STATUS.md` | Tiến độ, việc còn lại, câu hỏi mở |
| `docs/DECISIONS.md` | Các quyết định kiến trúc (ADR) |
| `docs/design/` | Phân tích yêu cầu, kiến trúc, ERD, API, danh sách màn hình, kế hoạch (thiết kế cho bản full-stack) |
