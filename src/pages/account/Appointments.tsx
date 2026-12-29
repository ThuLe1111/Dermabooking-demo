import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarClock, ChevronRight, History, XCircle } from 'lucide-react';
import { BRANCHES, branchById, doctorById, doctorLabel, serviceById } from '../../data/catalog';
import type { Appointment } from '../../data/types';
import { useStore } from '../../store';
import { diffMinutes, fmtDate, fmtDateTime, fmtMoney, nowVN, timePart, todayVN } from '../../lib/time';
import { eligibleDoctors } from '../../lib/scheduling';
import Ticket from '../../components/Ticket';
import SlotPicker from '../../components/SlotPicker';
import { Alert, EmptyState, Field, Modal, PageHeader, PaymentBadge, StatusBadge, useToast } from '../../components/ui';

export function useMyAppointments() {
  const { user, patients, appointments } = useStore();
  const ids = new Set(patients.filter((p) => p.ownerUserId === user?.id).map((p) => p.id));
  return appointments.filter((a) => ids.has(a.patientId)).sort((a, b) => b.start.localeCompare(a.start));
}

export function AppointmentRow({ a, to }: { a: Appointment; to: string }) {
  const { patients } = useStore();
  return (
    <Link to={to} className="card flex items-center gap-4 p-4 transition hover:border-primary">
      <div className="hidden w-16 shrink-0 rounded-xl bg-primary-soft py-2 text-center text-primary-dark sm:block"><p className="text-xs">Th{a.start.slice(5, 7)}</p><p className="text-2xl font-bold">{a.start.slice(8, 10)}</p></div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{serviceById(a.serviceId).name}</p><StatusBadge status={a.status} /></div>
        <p className="mt-1 text-sm text-muted">{timePart(a.start)} {fmtDate(a.start)} · {branchById(a.branchId).shortName} · {doctorLabel(doctorById(a.doctorId))}</p>
        <p className="text-xs text-muted">{patients.find((p) => p.id === a.patientId)?.name} · Mã {a.code}</p>
      </div>
      <ChevronRight className="size-5 shrink-0 text-muted" />
    </Link>
  );
}

export default function MyAppointments() {
  const list = useMyAppointments();
  const [tab, setTab] = useState<'up' | 'past'>('up');
  const now = nowVN();
  const shown = tab === 'up' ? list.filter((a) => a.end >= now && ['CONFIRMED', 'PENDING_PAYMENT', 'CHECKED_IN', 'IN_PROGRESS'].includes(a.status)).reverse() : list.filter((a) => !(a.end >= now && ['CONFIRMED', 'PENDING_PAYMENT', 'CHECKED_IN', 'IN_PROGRESS'].includes(a.status)));
  return (
    <div>
      <PageHeader title="Lịch hẹn của tôi" subtitle="Lịch của bạn và người thân" actions={<Link to="/dat-lich" className="btn-primary">Đặt lịch mới</Link>} />
      <div className="mb-4 flex gap-2">{([['up', 'Sắp tới'], ['past', 'Đã qua / đã hủy']] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-primary text-white' : 'bg-white ring-1 ring-slate-200'}`}>{l}</button>)}</div>
      {shown.length === 0 ? <EmptyState title={tab === 'up' ? 'Chưa có lịch hẹn sắp tới' : 'Chưa có lịch sử'} action={tab === 'up' && <Link to="/dat-lich" className="btn-primary">Đặt lịch khám</Link>} /> : <div className="space-y-3">{shown.map((a) => <AppointmentRow key={a.id} a={a} to={`/tai-khoan/lich-hen/${a.id}`} />)}</div>}
    </div>
  );
}

export function RescheduleModal({ appt, open, onClose, staff }: { appt: Appointment; open: boolean; onClose: () => void; staff?: boolean }) {
  const { reschedule } = useStore();
  const toast = useToast();
  const [branchId, setBranchId] = useState(appt.branchId);
  const [doctorId, setDoctorId] = useState<string>(appt.doctorId);
  const [date, setDate] = useState(appt.start.slice(0, 10) < todayVN() ? todayVN() : appt.start.slice(0, 10));
  const [start, setStart] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const doctors = eligibleDoctors(branchId, appt.serviceId);
  const serviceOk = serviceById(appt.serviceId).branchIds;
  const submit = () => {
    if (!start) return;
    if (staff && !note.trim()) { setError('Nhân viên phải nhập lý do điều chỉnh'); return; }
    const r = reschedule(appt.id, { branchId, doctorId: doctorId === 'auto' ? null : doctorId, start, note, consent });
    if (!r.ok) { setError(r.error); setStart(null); return; }
    toast('success', 'Đã đổi lịch thành công');
    onClose();
  };
  return (
    <Modal wide open={open} onClose={onClose} title={`Đổi lịch ${appt.code}`} footer={<><button className="btn-outline" onClick={onClose}>Hủy</button><button className="btn-primary" disabled={!start} onClick={submit}>Xác nhận đổi lịch</button></>}>
      {error && <div className="mb-3"><Alert>{error}</Alert></div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Cơ sở"><select className="input" value={branchId} onChange={(e) => { setBranchId(e.target.value); setDoctorId('auto'); setStart(null); }}>{BRANCHES.filter((b) => serviceOk.includes(b.id)).map((b) => <option key={b.id} value={b.id}>{b.shortName}</option>)}</select></Field>
        <Field label="Bác sĩ"><select className="input" value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setStart(null); }}><option value="auto">Không chỉ định (tự phân công)</option>{doctors.map((d) => <option key={d.id} value={d.id}>{doctorLabel(d)}</option>)}</select></Field>
      </div>
      <div className="mt-4"><SlotPicker branchId={branchId} serviceId={appt.serviceId} doctorId={doctorId === 'auto' ? null : doctorId} patientId={appt.patientId} channel={staff ? 'COUNTER' : 'ONLINE'} excludeAppointmentId={appt.id} date={date} start={start} onDate={(d) => { setDate(d); setStart(null); }} onSlot={(s) => setStart(s.start)} days={14} /></div>
      {staff && <div className="mt-3 space-y-3"><Field label="Lý do điều chỉnh *"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: bác sĩ nghỉ đột xuất, bệnh nhân đề nghị…" /></Field>
        {doctorId !== appt.doctorId && <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-primary" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Đã liên hệ và bệnh nhân đồng ý đổi bác sĩ/cơ sở</label>}</div>}
      <p className="mt-3 text-xs text-muted">Lịch cũ chỉ được giải phóng khi lịch mới được giữ thành công; nếu thất bại, lịch cũ giữ nguyên.</p>
    </Modal>
  );
}

export function CancelModal({ appt, open, onClose, staff }: { appt: Appointment; open: boolean; onClose: () => void; staff?: boolean }) {
  const { cancel } = useStore();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  return (
    <Modal open={open} onClose={onClose} title="Xác nhận hủy lịch" footer={<><button className="btn-outline" onClick={onClose}>Không hủy</button><button className="btn-danger" onClick={() => { const r = cancel(appt.id, reason); if (!r.ok) setError(r.error); else { toast('success', 'Đã hủy lịch hẹn'); onClose(); } }}>Hủy lịch</button></>}>
      {error && <div className="mb-3"><Alert>{error}</Alert></div>}
      <p className="text-sm">Hủy lịch <b>{appt.code}</b> lúc {fmtDateTime(appt.start)}? Khung giờ sẽ được giải phóng cho người khác.</p>
      <div className="mt-3"><Field label={staff ? 'Lý do hủy *' : 'Lý do (không bắt buộc)'}><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field></div>
    </Modal>
  );
}

export function HistoryList({ a }: { a: Appointment }) {
  return (
    <ol className="relative ml-2 border-l border-slate-200 pl-5">
      {[...a.history].reverse().map((h, i) => (
        <li key={i} className="mb-4 last:mb-0"><span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-white bg-primary" /><p className="text-sm font-semibold">{h.action}</p><p className="text-xs text-muted">{fmtDateTime(h.at)} · {h.by}</p>{h.note && <p className="mt-0.5 text-xs text-slate-600">{h.note}</p>}</li>
      ))}
    </ol>
  );
}

export function RecordView({ a }: { a: Appointment }) {
  if (!a.record?.publishedAt) return null;
  const r = a.record;
  return (
    <div className="card p-5">
      <h2 className="font-semibold">Tóm tắt kết quả khám</h2>
      <p className="text-xs text-muted">{doctorLabel(doctorById(a.doctorId))} · công bố {fmtDateTime(r.publishedAt!)}</p>
      <dl className="mt-3 space-y-3 text-sm">
        {[['Lý do khám', a.reason], ['Tình trạng da', r.findings], ['Nhận định của bác sĩ', r.assessment], ['Hướng dẫn chăm sóc', r.care], ['Khuyến nghị theo dõi', r.advice]].map(([k, v]) => v && <div key={k}><dt className="font-medium text-muted">{k}</dt><dd className="mt-0.5">{v}</dd></div>)}
      </dl>
      {r.followUpDate && <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary-soft p-3 text-sm"><span>Hẹn tái khám: <b>{fmtDate(r.followUpDate)}</b></span><Link to={`/dat-lich?taiKham=${a.id}`} className="btn-primary px-3 py-1.5">Đặt lịch tái khám</Link></div>}
    </div>
  );
}

export function AppointmentDetail() {
  const { id } = useParams();
  const { patients, settings } = useStore();
  const mine = useMyAppointments();
  const a = mine.find((x) => x.id === id);
  const [modal, setModal] = useState<'cancel' | 'move' | null>(null);
  if (!a) return <EmptyState title="Không tìm thấy lịch hẹn" hint="Lịch hẹn không tồn tại hoặc không thuộc hồ sơ bạn quản lý." />;
  const minsLeft = diffMinutes(nowVN(), a.start);
  const canChange = ['CONFIRMED', 'PENDING_PAYMENT'].includes(a.status) && minsLeft >= settings.patientChangeDeadlineMinutes;
  return (
    <div className="space-y-6">
      <PageHeader title={`Lịch hẹn ${a.code}`} subtitle={`${serviceById(a.serviceId).name} · ${fmtMoney(a.price)}`} actions={canChange && <>
        <button className="btn-outline" onClick={() => setModal('move')}><CalendarClock className="size-4" />Đổi lịch</button>
        <button className="btn-outline text-danger" onClick={() => setModal('cancel')}><XCircle className="size-4" />Hủy lịch</button>
      </>} />
      {['CONFIRMED'].includes(a.status) && !canChange && minsLeft > 0 && <Alert kind="info">Đã quá hạn tự đổi/hủy (trước {settings.patientChangeDeadlineMinutes / 60} giờ). Vui lòng liên hệ hotline {branchById(a.branchId).hotline}.</Alert>}
      {a.status === 'CANCELLED' && <Alert kind="info">Lịch đã hủy{a.cancelReason ? `: ${a.cancelReason}` : ''}.</Alert>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6"><Ticket appt={a} patient={patients.find((p) => p.id === a.patientId)} /><RecordView a={a} /></div>
        <div className="card h-fit p-5"><h2 className="mb-3 flex items-center gap-2 font-semibold"><History className="size-4" />Lịch sử thay đổi</h2><HistoryList a={a} /></div>
      </div>
      {modal === 'move' && <RescheduleModal appt={a} open onClose={() => setModal(null)} />}
      {modal === 'cancel' && <CancelModal appt={a} open onClose={() => setModal(null)} />}
    </div>
  );
}

export function Results() {
  const list = useMyAppointments().filter((a) => a.status === 'COMPLETED');
  return (
    <div>
      <PageHeader title="Lịch sử khám & kết quả" subtitle="Chỉ hiển thị kết quả đã được bác sĩ công bố" />
      {list.length === 0 ? <EmptyState title="Chưa có lượt khám hoàn thành" /> : <div className="space-y-3">{list.map((a) => <AppointmentRow key={a.id} a={a} to={`/tai-khoan/lich-hen/${a.id}`} />)}</div>}
    </div>
  );
}

export function FollowUps() {
  const { appointments } = useStore();
  const list = useMyAppointments().filter((a) => a.status === 'COMPLETED' && a.record?.followUpDate);
  return (
    <div>
      <PageHeader title="Lịch tái khám" subtitle="Ngày bác sĩ đề xuất chưa giữ suất khám – bạn cần đặt lịch để xác nhận" />
      {list.length === 0 ? <EmptyState title="Không có lịch tái khám" /> : (
        <div className="space-y-3">{list.map((a) => {
          const booked = appointments.find((x) => x.parentId === a.id && x.status !== 'CANCELLED');
          return (
            <div key={a.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div><p className="font-semibold">{serviceById(a.serviceId).name}</p><p className="text-sm text-muted">Hẹn tái khám {fmtDate(a.record!.followUpDate!)} · {doctorLabel(doctorById(a.doctorId))} · sau lượt {a.code}</p></div>
              {booked ? <Link to={`/tai-khoan/lich-hen/${booked.id}`} className="chip bg-green-100 py-1 text-green-800">Đã đặt: {fmtDateTime(booked.start)}</Link> : <Link to={`/dat-lich?taiKham=${a.id}`} className="btn-primary">Đặt lịch tái khám</Link>}
            </div>
          );
        })}</div>
      )}
    </div>
  );
}

export function Payments() {
  const list = useMyAppointments().filter((a) => a.status !== 'CANCELLED' || a.paymentStatus !== 'UNPAID');
  return (
    <div>
      <PageHeader title="Lịch sử thanh toán" subtitle="Phí khám theo giá tại thời điểm đặt lịch" />
      {list.length === 0 ? <EmptyState title="Chưa có giao dịch" /> : (
        <div className="card overflow-x-auto"><table className="w-full min-w-[600px]"><thead className="bg-slate-50"><tr><th className="th">Mã lịch</th><th className="th">Dịch vụ</th><th className="th">Ngày khám</th><th className="th">Hình thức</th><th className="th text-right">Số tiền</th><th className="th">Trạng thái</th></tr></thead>
          <tbody>{list.map((a) => <tr key={a.id} className="border-t border-slate-100"><td className="td font-medium">{a.code}</td><td className="td">{serviceById(a.serviceId).name}</td><td className="td">{fmtDate(a.start)}</td><td className="td">Tại bệnh viện</td><td className="td text-right">{fmtMoney(a.price)}</td><td className="td"><PaymentBadge status={a.paymentStatus} /></td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const { notifications, user, markRead, markAllRead } = useStore();
  const list = notifications.filter((n) => n.userId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div>
      <PageHeader title="Thông báo" actions={<button className="btn-outline" onClick={markAllRead}>Đánh dấu tất cả đã đọc</button>} />
      {list.length === 0 ? <EmptyState title="Chưa có thông báo" /> : <div className="space-y-2">{list.map((n) => (
        <Link key={n.id} to={n.link ?? '#'} onClick={() => markRead(n.id)} className={`card block p-4 ${n.read ? '' : 'border-primary/40 bg-teal-50/50'}`}><div className="flex justify-between gap-3"><p className="font-semibold">{n.title}</p><span className="shrink-0 text-xs text-muted">{fmtDateTime(n.createdAt)}</span></div><p className="mt-1 text-sm text-muted">{n.body}</p></Link>
      ))}</div>}
    </div>
  );
}
