import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer } from 'lucide-react';
import { branchById, doctorById, doctorLabel, roomById, serviceById } from '../data/catalog';
import type { Appointment, Patient } from '../data/types';
import { fmtDateLong, fmtMoney, timePart } from '../lib/time';
import { KV, PaymentBadge, StatusBadge } from './ui';

export default function Ticket({ appt, patient }: { appt: Appointment; patient?: Patient }) {
  const [qr, setQr] = useState('');
  useEffect(() => { QRCode.toDataURL(`DERMABOOKING:${appt.code}`, { margin: 1, width: 220, color: { dark: '#0F172A' } }).then(setQr); }, [appt.code]);
  const b = branchById(appt.branchId);
  return (
    <div className="card overflow-hidden print:border-0 print:shadow-none">
      <div className="flex items-center justify-between bg-primary px-5 py-4 text-white">
        <div><p className="text-xs uppercase tracking-wider text-teal-100">Phiếu hẹn khám</p><p className="text-xl font-bold tracking-wide">{appt.code}</p></div>
        <button onClick={() => window.print()} className="btn rounded-lg bg-white/15 text-white hover:bg-white/25 print:hidden"><Printer className="size-4" />In</button>
      </div>
      <div className="grid gap-6 p-5 sm:grid-cols-[1fr_auto]">
        <div className="divide-y divide-slate-100">
          <KV k="Trạng thái" v={<StatusBadge status={appt.status} />} />
          {patient && <KV k="Bệnh nhân" v={`${patient.name} · ${patient.code}`} />}
          <KV k="Ngày khám" v={fmtDateLong(appt.start)} />
          <KV k="Giờ khám" v={`${timePart(appt.start)} – ${timePart(appt.end)} (${appt.duration} phút)`} />
          <KV k="Cơ sở" v={b.shortName} />
          <KV k="Địa chỉ" v={b.address} />
          <KV k="Bác sĩ" v={doctorLabel(doctorById(appt.doctorId))} />
          <KV k="Dịch vụ" v={serviceById(appt.serviceId).name} />
          {appt.roomId && <KV k="Phòng" v={roomById(appt.roomId)?.name} />}
          {appt.queueNo && <KV k="Số thứ tự" v={<span className="text-lg font-bold text-primary">{appt.queueNo}</span>} />}
          <KV k="Phí khám" v={fmtMoney(appt.price)} />
          <KV k="Thanh toán" v={<span className="flex items-center justify-end gap-2">Tại bệnh viện <PaymentBadge status={appt.paymentStatus} /></span>} />
        </div>
        <div className="flex flex-col items-center gap-2">
          {qr ? <img src={qr} alt={`Mã QR lịch hẹn ${appt.code}`} className="size-44 rounded-lg border border-slate-200" /> : <div className="size-44 animate-pulse rounded-lg bg-slate-100" />}
          <p className="max-w-44 text-center text-xs text-muted">Xuất trình mã tại quầy tiếp đón. Vui lòng đến trước 15 phút.</p>
        </div>
      </div>
    </div>
  );
}
