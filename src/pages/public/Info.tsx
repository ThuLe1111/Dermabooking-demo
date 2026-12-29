import { Link } from 'react-router-dom';
import { CalendarCheck, ClipboardCheck, IdCard, QrCode, ShieldCheck, Stethoscope } from 'lucide-react';
import { PageHeader } from '../../components/ui';

export function About() {
  return (
    <div className="container-page py-10">
      <PageHeader title="Giới thiệu" subtitle="DermaBooking – website đặt lịch và quản lý lịch khám Da liễu" />
      <div className="card max-w-3xl space-y-4 p-6 leading-relaxed text-slate-700">
        <p>DermaBooking là website riêng của một <b>bệnh viện Da liễu giả định có hai cơ sở</b>, giúp bệnh nhân tìm hiểu thông tin bác sĩ, dịch vụ và đặt lịch khám trực tuyến; đồng thời hỗ trợ bệnh viện quản lý lịch làm việc, tiếp đón, kết quả khám và tái khám.</p>
        <p>Đây là sản phẩm đồ án Project 3. Toàn bộ tên bệnh viện, địa chỉ, bác sĩ và bệnh nhân trong website đều là <b>dữ liệu giả lập</b>.</p>
        <p>Phạm vi không bao gồm: bảo hiểm y tế, bệnh án điện tử đầy đủ, kê đơn điện tử, khám từ xa, AI chẩn đoán.</p>
      </div>
    </div>
  );
}

export function Guide() {
  const booking = [
    [CalendarCheck, 'Chọn cơ sở, dịch vụ, bác sĩ', 'Có thể chọn "Không chỉ định bác sĩ" để hệ thống tự phân công bác sĩ phù hợp.'],
    [IdCard, 'Đăng nhập và chọn hồ sơ', 'Đặt cho bản thân hoặc người thân trong cùng tài khoản.'],
    [ClipboardCheck, 'Kiểm tra và xác nhận', 'Hệ thống kiểm tra lại khung giờ ngay lúc xác nhận và cấp mã lịch hẹn.'],
  ];
  const visit = [
    [QrCode, 'Đến trước 15 phút', 'Đọc mã lịch hẹn hoặc đưa phiếu hẹn cho quầy tiếp đón để check-in và nhận số thứ tự.'],
    [Stethoscope, 'Vào phòng khám', 'Chờ gọi số tại phòng khám được phân công.'],
    [ShieldCheck, 'Nhận kết quả', 'Xem tóm tắt kết quả và lịch tái khám trong mục Tài khoản sau khi bác sĩ hoàn thành lượt khám.'],
  ];
  const Block = ({ title, items }: { title: string; items: typeof booking }) => (
    <div className="card p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ol className="mt-4 space-y-4">
        {items.map(([Icon, t, d], i) => { const I = Icon as typeof QrCode; return <li key={i} className="flex gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><I className="size-4" /></span><div><p className="font-semibold">{i + 1}. {t as string}</p><p className="text-sm text-muted">{d as string}</p></div></li>; })}
      </ol>
    </div>
  );
  return (
    <div className="container-page py-10">
      <PageHeader title="Hướng dẫn" subtitle="Đặt lịch khám và đi khám tại bệnh viện" actions={<Link className="btn-primary" to="/dat-lich">Đặt lịch ngay</Link>} />
      <div className="grid gap-6 md:grid-cols-2"><Block title="Hướng dẫn đặt lịch" items={booking} /><Block title="Hướng dẫn đi khám" items={visit} /></div>
      <div className="card mt-6 p-6 text-sm text-slate-700">
        <h2 className="text-lg font-semibold text-ink">Chính sách đổi, hủy lịch</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Bạn tự đổi hoặc hủy lịch khi còn ít nhất 2 giờ trước giờ khám.</li>
          <li>Lịch online phải đặt trước giờ khám ít nhất 1 giờ; đặt trước tối đa 30 ngày.</li>
          <li>Không đến sau giờ hẹn 30 phút mà chưa check-in, lịch được ghi nhận là không đến khám.</li>
        </ul>
      </div>
    </div>
  );
}
