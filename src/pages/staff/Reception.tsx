import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CircleCheck, Search, UserPlus, Wallet, XCircle } from 'lucide-react';
import { BRANCHES, CATEGORIES, DOCTORS, SERVICES, branchById, doctorById, doctorLabel, roomById, serviceById } from '../../data/catalog';
import type { Appointment, AppointmentStatus, Patient } from '../../data/types';
import { STATUS_LABEL, useStore } from '../../store';
import { fmtDate, fmtMoney, nowVN, timePart, todayVN } from '../../lib/time';
import { eligibleDoctors } from '../../lib/scheduling';
import SlotPicker from '../../components/SlotPicker';
import { Alert, EmptyState, Field, KV, Modal, PageHeader, PaymentBadge, StatusBadge, useToast } from '../../components/ui';
import { CancelModal, HistoryList, RescheduleModal } from '../account/Appointments';
import { PatientFormModal } from '../account/Profiles';

/** Cơ sở thao tác của nhân viên (data scope): lễ tân / quản trị cơ sở chỉ thấy cơ sở được phân công. */
export function useScopeBranches() {
  const { user } = useStore();
  if (!user) return [];
  return user.role === 'SUPER_ADMIN' ? BRANCHES : BRANCHES.filter((b) => user.branchIds.includes(b.id));
}

export function BranchSelect({ value, onChange, allowAll }: { value: string; onChange: (v: string) => void; allowAll?: boolean }) {
  const branches = useScopeBranches();
  if (branches.length === 1 && !allowAll) return <span className="chip bg-primary-soft py-1.5 text-primary-dark">{branches[0].shortName}</span>;
  return <select className="input w-auto" aria-label="Cơ sở" value={value} onChange={(e) => onChange(e.target.value)}>{allowAll && <option value="">Tất cả cơ sở</option>}{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName}</option>)}</select>;
}

export function AppointmentDrawer({ a, onClose }: { a: Appointment; onClose: () => void }) {
  const { patients, user, collectPayment, markNoShow } = useStore();
  const toast = useToast();
  const [modal, setModal] = useState<'cancel' | 'move' | null>(null);
  const p = patients.find((x) => x.id === a.patientId);
  const act = (r: { ok: boolean; error?: string }, msg: string) => (r.ok ? toast('success', msg) : toast('error', (r as { error: string }).error));
  const canReception = user?.role !== 'DOCTOR';
  return (
    <Modal wide open onClose={onClose} title={`Lịch hẹn ${a.code}`} footer={canReception && <>
      {a.status === 'CONFIRMED' && <Link to={`/staff/check-in?ma=${a.code}`} className="btn-primary"><CircleCheck className="size-4" />Check-in</Link>}
      {a.paymentStatus !== 'PAID' && ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'].includes(a.status) && <button className="btn-outline" onClick={() => act(collectPayment(a.id), `Đã thu ${fmtMoney(a.price)}`)}><Wallet className="size-4" />Thu phí tại quầy</button>}
      {a.status === 'CONFIRMED' && <button className="btn-outline" onClick={() => setModal('move')}><CalendarClock className="size-4" />Điều chỉnh</button>}
      {a.status === 'CONFIRMED' && a.start < nowVN() && <button className="btn-outline" onClick={() => act(markNoShow(a.id), 'Đã ghi nhận không đến')}>Không đến</button>}
      {['CONFIRMED', 'PENDING_PAYMENT'].includes(a.status) && <button className="btn-outline text-danger" onClick={() => setModal('cancel')}><XCircle className="size-4" />Hủy</button>}
    </>}>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="divide-y divide-slate-100">
          <KV k="Trạng thái" v={<StatusBadge status={a.status} />} />
          <KV k="Bệnh nhân" v={p?.name} /><KV k="Mã BN" v={p?.code} /><KV k="Điện thoại" v={p?.phone} /><KV k="Ngày sinh" v={p && fmtDate(p.dob)} />
          <KV k="Giờ" v={`${timePart(a.start)}–${timePart(a.end)} ${fmtDate(a.start)}`} />
          <KV k="Dịch vụ" v={serviceById(a.serviceId).name} /><KV k="Bác sĩ" v={doctorLabel(doctorById(a.doctorId))} />
          <KV k="Phòng" v={roomById(a.roomId)?.name ?? '—'} /><KV k="Số thứ tự" v={a.queueNo ?? '—'} />
          <KV k="Phí khám" v={fmtMoney(a.price)} /><KV k="Thanh toán" v={<PaymentBadge status={a.paymentStatus} />} />
          <KV k="Kênh đặt" v={a.channel === 'ONLINE' ? 'Online' : 'Tại quầy'} />
          <KV k="Lý do khám" v={a.reason} />
        </div>
        <div><h3 className="mb-3 text-sm font-semibold">Lịch sử</h3><HistoryList a={a} /><p className="mt-4 text-xs text-muted">Nhân viên tiếp đón không xem nội dung kết quả khám.</p></div>
      </div>
      {modal === 'move' && <RescheduleModal staff appt={a} open onClose={() => setModal(null)} />}
      {modal === 'cancel' && <CancelModal staff appt={a} open onClose={() => setModal(null)} />}
    </Modal>
  );
}

export function AppointmentTable({ allowAllBranches }: { allowAllBranches?: boolean }) {
  const { appointments, patients } = useStore();
  const scope = useScopeBranches();
  const [branchId, setBranchId] = useState(allowAllBranches ? '' : scope[0]?.id ?? '');
  const [date, setDate] = useState(todayVN());
  const [doctorId, setDoctorId] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const scopeIds = scope.map((b) => b.id);
  const rows = useMemo(() => appointments.filter((a) => scopeIds.includes(a.branchId) && (!branchId || a.branchId === branchId)
    && (q ? true : a.start.startsWith(date)) && (!doctorId || a.doctorId === doctorId) && (!status || a.status === status)
    && (!q || a.code.toLowerCase().includes(q.toLowerCase()) || patients.find((p) => p.id === a.patientId)?.phone.includes(q)))
    .sort((a, b) => a.start.localeCompare(b.start)), [appointments, patients, branchId, date, doctorId, status, q, scopeIds]);
  const open = appointments.find((a) => a.id === openId);
  return (
    <div>
      <div className="card mb-4 grid gap-3 p-4 md:grid-cols-[auto_auto_1fr_1fr_1.4fr] md:items-center">
        <BranchSelect value={branchId} onChange={setBranchId} allowAll={allowAllBranches} />
        <input type="date" className="input w-auto" aria-label="Ngày" value={date} onChange={(e) => setDate(e.target.value)} />
        <select className="input" aria-label="Bác sĩ" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}><option value="">Tất cả bác sĩ</option>{DOCTORS.filter((d) => !branchId || d.branchIds.includes(branchId)).map((d) => <option key={d.id} value={d.id}>{doctorLabel(d)}</option>)}</select>
        <select className="input" aria-label="Trạng thái" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Tất cả trạng thái</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <label className="relative"><span className="sr-only">Tìm mã lịch hẹn hoặc số điện thoại</span><Search className="absolute left-3 top-3 size-4 text-muted" /><input className="input pl-9" placeholder="Mã lịch hẹn / SĐT (mọi ngày)" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      {rows.length === 0 ? <EmptyState title="Không có lịch hẹn phù hợp" hint="Đổi ngày hoặc bỏ bớt bộ lọc." /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead className="bg-slate-50"><tr><th className="th">Giờ</th><th className="th">Mã</th><th className="th">Bệnh nhân</th><th className="th">Dịch vụ</th><th className="th">Bác sĩ</th><th className="th">STT</th><th className="th">Trạng thái</th><th className="th">Thanh toán</th></tr></thead>
            <tbody>
              {rows.map((a) => { const p = patients.find((x) => x.id === a.patientId); return (
                <tr key={a.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" onClick={() => setOpenId(a.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpenId(a.id)}>
                  <td className="td font-semibold">{timePart(a.start)}{q && <span className="block text-xs font-normal text-muted">{fmtDate(a.start)}</span>}</td>
                  <td className="td text-xs">{a.code}</td>
                  <td className="td"><p className="font-medium">{p?.name}</p><p className="text-xs text-muted">{p?.phone}</p></td>
                  <td className="td">{serviceById(a.serviceId).name}<span className="block text-xs text-muted">{branchById(a.branchId).shortName}</span></td>
                  <td className="td">{doctorLabel(doctorById(a.doctorId))}</td>
                  <td className="td">{a.queueNo ?? '—'}</td>
                  <td className="td"><StatusBadge status={a.status} /></td>
                  <td className="td"><PaymentBadge status={a.paymentStatus} /></td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      )}
      {open && <AppointmentDrawer a={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}

export function StaffAppointments() {
  return <div><PageHeader title="Danh sách lịch hẹn" subtitle="Lịch tại cơ sở phụ trách. Bấm vào một dòng để xem chi tiết và thao tác." /><AppointmentTable /></div>;
}

export function CheckIn() {
  const { checkIn } = useStore();
  const scope = useScopeBranches();
  const toast = useToast();
  const [branchId, setBranchId] = useState(scope[0]?.id ?? '');
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('ma') ?? '');
  const [roomId, setRoomId] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState<Appointment | null>(null);
  const submit = () => {
    setError(''); setDone(null);
    const r = checkIn(code, branchId, roomId || undefined);
    if (!r.ok) { setError(r.error); return; }
    setDone(r.data); setCode(''); toast('success', `Check-in thành công · STT ${r.data.queueNo}`);
  };
  return (
    <div className="max-w-2xl">
      <PageHeader title="Check-in bệnh nhân" subtitle="Nhập hoặc quét mã lịch hẹn trên phiếu hẹn" actions={<BranchSelect value={branchId} onChange={setBranchId} />} />
      <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="Mã lịch hẹn" hint="Ví dụ: DB261214-…  (Quét QR bằng camera: P1 – chưa có trong bản demo; máy quét dạng bàn phím vẫn dùng được ô này)"><input className="input text-lg font-semibold tracking-wide" autoFocus value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /></Field>
        <Field label="Phòng khám" hint="Để trống: dùng phòng theo ca làm việc của bác sĩ"><select className="input" value={roomId} onChange={(e) => setRoomId(e.target.value)}><option value="">Theo ca làm việc</option>{branchById(branchId)?.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
        {error && <Alert>{error}</Alert>}
        <button className="btn-primary w-full py-3" disabled={!code.trim()}>Check-in</button>
      </form>
      {done && (
        <div className="card mt-6 flex items-center gap-6 p-6">
          <div className="flex size-24 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary text-white"><span className="text-xs">Số thứ tự</span><span className="text-4xl font-bold">{done.queueNo}</span></div>
          <div className="text-sm"><p className="text-base font-semibold">{done.code}</p><p>{serviceById(done.serviceId).name}</p><p>{doctorLabel(doctorById(done.doctorId))} · {roomById(done.roomId)?.name}</p><p className="text-muted">Giờ hẹn {timePart(done.start)} · <PaymentBadge status={done.paymentStatus} /></p></div>
        </div>
      )}
    </div>
  );
}

export function CounterBooking() {
  const { patients, book } = useStore();
  const scope = useScopeBranches();
  const toast = useToast();
  const [branchId, setBranchId] = useState(scope[0]?.id ?? '');
  const [q, setQ] = useState('');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [serviceId, setServiceId] = useState('');
  const [doctorId, setDoctorId] = useState('auto');
  const [date, setDate] = useState(todayVN());
  const [start, setStart] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [created, setCreated] = useState<Appointment | null>(null);
  const found = q.length >= 3 ? patients.filter((p) => p.phone.includes(q) || p.code.toLowerCase().includes(q.toLowerCase()) || p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const submit = () => {
    if (!patient || !start) return;
    const r = book({ patientId: patient.id, branchId, serviceId, doctorId: doctorId === 'auto' ? null : doctorId, start, reason: reason || 'Đăng ký tại quầy', channel: 'COUNTER' });
    if (!r.ok) { setError(r.error); setStart(null); return; }
    setCreated(r.data); toast('success', `Đã tạo lịch ${r.data.code}`);
    setStart(null); setReason('');
  };
  return (
    <div>
      <PageHeader title="Đặt lịch tại quầy" subtitle="Dùng chung công suất khám với lịch đặt online" actions={<BranchSelect value={branchId} onChange={(v) => { setBranchId(v); setServiceId(''); }} />} />
      {created && <div className="mb-4"><Alert kind="success">Đã tạo lịch <b>{created.code}</b> lúc {timePart(created.start)} {fmtDate(created.start)} với {doctorLabel(doctorById(created.doctorId))}. <Link className="font-semibold underline" to={`/staff/check-in?ma=${created.code}`}>Check-in ngay</Link></Alert></div>}
      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="card h-fit p-5">
          <h2 className="font-semibold">1. Bệnh nhân</h2>
          {patient ? (
            <div className="mt-3 rounded-xl bg-primary-soft p-3 text-sm"><p className="font-semibold">{patient.name}</p><p>{patient.code} · {patient.phone} · {fmtDate(patient.dob)}</p><button className="mt-2 text-xs font-semibold text-primary underline" onClick={() => setPatient(null)}>Chọn bệnh nhân khác</button></div>
          ) : (
            <>
              <label className="relative mt-3 block"><span className="sr-only">Tìm bệnh nhân</span><Search className="absolute left-3 top-3 size-4 text-muted" /><input className="input pl-9" placeholder="SĐT, mã BN hoặc họ tên (≥3 ký tự)" value={q} onChange={(e) => setQ(e.target.value)} /></label>
              <div className="mt-2 space-y-1">{found.map((p) => <button key={p.id} onClick={() => setPatient(p)} className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-primary"><b>{p.name}</b><span className="block text-xs text-muted">{p.code} · {p.phone} · {fmtDate(p.dob)}</span></button>)}{q.length >= 3 && found.length === 0 && <p className="py-2 text-sm text-muted">Không tìm thấy bệnh nhân cũ.</p>}</div>
              <button className="btn-outline mt-3 w-full" onClick={() => setNewOpen(true)}><UserPlus className="size-4" />Tạo hồ sơ mới (khách vãng lai)</button>
            </>
          )}
          <h2 className="mt-6 font-semibold">2. Dịch vụ & bác sĩ</h2>
          <select className="input mt-3" aria-label="Dịch vụ" value={serviceId} onChange={(e) => { setServiceId(e.target.value); setDoctorId('auto'); setStart(null); }}>
            <option value="">— Chọn dịch vụ —</option>
            {CATEGORIES.map((c) => <optgroup key={c.id} label={c.name}>{SERVICES.filter((s) => s.categoryId === c.id && s.branchIds.includes(branchId)).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration}′ · {fmtMoney(s.price)}</option>)}</optgroup>)}
          </select>
          {serviceId && <select className="input mt-2" aria-label="Bác sĩ" value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setStart(null); }}><option value="auto">Không chỉ định (tự phân công)</option>{eligibleDoctors(branchId, serviceId).map((d) => <option key={d.id} value={d.id}>{doctorLabel(d)}</option>)}</select>}
          <input className="input mt-2" placeholder="Lý do khám" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">3. Khung giờ</h2>
          {!serviceId ? <EmptyState title="Chọn dịch vụ để xem giờ trống" /> : <SlotPicker branchId={branchId} serviceId={serviceId} doctorId={doctorId === 'auto' ? null : doctorId} patientId={patient?.id} channel="COUNTER" date={date} start={start} onDate={(d) => { setDate(d); setStart(null); }} onSlot={(s) => setStart(s.start)} days={14} />}
          {error && <div className="mt-3"><Alert>{error}</Alert></div>}
          <button className="btn-primary mt-4 w-full py-3" disabled={!patient || !start} onClick={submit}>Tạo lịch hẹn {start && `lúc ${timePart(start)}`}</button>
          {!patient && <p className="mt-2 text-center text-xs text-muted">Chọn bệnh nhân trước khi tạo lịch</p>}
        </div>
      </div>
      <PatientFormModal open={newOpen} onClose={() => setNewOpen(false)} ownerUserId={null} onSaved={(p) => setPatient(p)} />
    </div>
  );
}

export function Queue() {
  const { appointments, patients, user } = useStore();
  const scope = useScopeBranches();
  const [branchId, setBranchId] = useState(scope[0]?.id ?? '');
  const today = todayVN();
  const active: AppointmentStatus[] = ['CHECKED_IN', 'IN_PROGRESS'];
  const docs = DOCTORS.filter((d) => (user?.doctorId ? d.id === user.doctorId : d.branchIds.includes(branchId)));
  return (
    <div>
      <PageHeader title="Hàng đợi khám hôm nay" subtitle={fmtDate(today)} actions={!user?.doctorId && <BranchSelect value={branchId} onChange={setBranchId} />} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {docs.map((d) => {
          const q = appointments.filter((a) => a.doctorId === d.id && a.start.startsWith(today) && (user?.doctorId || a.branchId === branchId) && active.includes(a.status)).sort((a, b) => (a.queueNo ?? 0) - (b.queueNo ?? 0));
          const done = appointments.filter((a) => a.doctorId === d.id && a.start.startsWith(today) && a.status === 'COMPLETED').length;
          return (
            <div key={d.id} className="card p-5">
              <div className="flex justify-between"><p className="font-semibold">{doctorLabel(d)}</p><span className="text-xs text-muted">Đã khám {done}</span></div>
              {q.length === 0 ? <p className="mt-4 text-sm text-muted">Không có bệnh nhân đang chờ</p> : (
                <ul className="mt-3 space-y-2">{q.map((a) => (
                  <li key={a.id} className={`flex items-center gap-3 rounded-xl p-2 ${a.status === 'IN_PROGRESS' ? 'bg-primary-soft' : 'bg-slate-50'}`}>
                    <span className="flex size-10 items-center justify-center rounded-lg bg-white text-lg font-bold text-primary">{a.queueNo}</span>
                    <span className="flex-1 text-sm"><b>{patients.find((p) => p.id === a.patientId)?.name}</b><span className="block text-xs text-muted">{timePart(a.start)} · {roomById(a.roomId)?.code}</span></span>
                    <StatusBadge status={a.status} />
                  </li>
                ))}</ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
