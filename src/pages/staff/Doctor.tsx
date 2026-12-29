import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CircleCheck, Play, Save, Stethoscope } from 'lucide-react';
import { branchById, doctorById, doctorLabel, roomById, serviceById } from '../../data/catalog';
import type { MedicalRecord } from '../../data/types';
import { useStore } from '../../store';
import { shiftsOn } from '../../lib/scheduling';
import { addDays, fmtDate, fmtDateLong, timePart, todayVN } from '../../lib/time';
import { Alert, EmptyState, Field, Modal, PageHeader, StatusBadge, useToast } from '../../components/ui';

function ageOf(dob: string) { return Number(todayVN().slice(0, 4)) - Number(dob.slice(0, 4)); }

export function DoctorToday() {
  const { appointments, patients, user, startExam } = useStore();
  const toast = useToast();
  const today = todayVN();
  const mine = appointments.filter((a) => a.doctorId === user?.doctorId && a.start.startsWith(today) && a.status !== 'CANCELLED').sort((a, b) => a.start.localeCompare(b.start));
  return (
    <div>
      <PageHeader title="Bệnh nhân hôm nay" subtitle={`${fmtDateLong(today)} · ${mine.length} lịch hẹn`} />
      {mine.length === 0 ? <EmptyState title="Hôm nay bạn chưa có lịch khám" /> : (
        <div className="card divide-y divide-slate-100">
          {mine.map((a) => { const p = patients.find((x) => x.id === a.patientId)!; return (
            <div key={a.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="w-16 text-center"><p className="text-lg font-bold">{timePart(a.start)}</p><p className="text-xs text-muted">{a.duration}′</p></div>
              <div className="min-w-0 flex-1"><p className="font-semibold">{a.queueNo && <span className="mr-2 rounded bg-primary px-1.5 text-white">#{a.queueNo}</span>}{p.name} <span className="text-sm font-normal text-muted">· {p.gender}, {ageOf(p.dob)} tuổi</span></p><p className="text-sm text-muted">{serviceById(a.serviceId).name} · {branchById(a.branchId).shortName} · {roomById(a.roomId)?.code}</p><p className="text-sm">Lý do: {a.reason}</p></div>
              <StatusBadge status={a.status} />
              {a.status === 'CHECKED_IN' && <button className="btn-primary" onClick={() => { const r = startExam(a.id); if (r.ok) toast('success', 'Đã bắt đầu khám'); else toast('error', r.error); }}><Play className="size-4" />Bắt đầu khám</button>}
              {a.status === 'IN_PROGRESS' && <Link to={`/staff/kham/${a.id}`} className="btn-primary"><Stethoscope className="size-4" />Ghi kết quả</Link>}
              {a.status === 'COMPLETED' && <Link to={`/staff/kham/${a.id}`} className="btn-outline">Xem</Link>}
              {a.status === 'CONFIRMED' && <span className="text-xs text-muted">Chờ check-in</span>}
            </div>
          ); })}
        </div>
      )}
    </div>
  );
}

export function Examination() {
  const { id } = useParams();
  const { appointments, patients, user, saveRecord, complete } = useStore();
  const toast = useToast();
  const a = appointments.find((x) => x.id === id);
  const [rec, setRec] = useState<MedicalRecord>(a?.record ?? { findings: '', assessment: '', care: '', advice: '', followUpDate: '' });
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  if (!a || a.doctorId !== user?.doctorId) return <EmptyState title="Không có quyền truy cập" hint="Chỉ bác sĩ được phân công mới xem và ghi kết quả lượt khám này." />;
  const p = patients.find((x) => x.id === a.patientId)!;
  // Bác sĩ chỉ xem lịch sử của bệnh nhân đang được phân công cho mình (BR11.04)
  const history = appointments.filter((x) => x.patientId === p.id && x.id !== a.id && x.status === 'COMPLETED').sort((x, y) => y.start.localeCompare(x.start));
  const readOnly = a.status !== 'IN_PROGRESS';
  const set = (k: keyof MedicalRecord, v: string) => setRec({ ...rec, [k]: v });
  return (
    <div>
      <PageHeader title={`Khám bệnh · ${p.name}`} subtitle={`${a.code} · ${serviceById(a.serviceId).name} · ${timePart(a.start)} ${fmtDate(a.start)}`} actions={<StatusBadge status={a.status} />} />
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <div className="card p-5 text-sm"><p className="font-semibold">{p.name}</p><p className="text-muted">{p.code} · {p.gender} · {ageOf(p.dob)} tuổi</p><p className="mt-3 font-medium">Lý do khám</p><p>{a.reason}</p><p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-muted">Ảnh triệu chứng: chưa có trong bản demo (P1).</p></div>
          <div className="card p-5">
            <p className="font-semibold">Lịch sử khám ({history.length})</p>
            {history.length === 0 ? <p className="mt-2 text-sm text-muted">Lần khám đầu tiên</p> : history.slice(0, 5).map((h) => (
              <div key={h.id} className="mt-3 border-t border-slate-100 pt-3 text-sm"><p className="font-medium">{fmtDate(h.start)} · {serviceById(h.serviceId).name}</p><p className="text-xs text-muted">{doctorLabel(doctorById(h.doctorId))}</p>{h.record && <p className="mt-1">{h.record.assessment}</p>}</div>
            ))}
          </div>
        </aside>
        <div className="card p-5 sm:p-6">
          <h2 className="font-semibold">Tóm tắt kết quả khám</h2>
          {readOnly && a.status === 'COMPLETED' && <div className="mt-3"><Alert kind="success">Đã hoàn thành và công bố cho bệnh nhân. Nội dung không sửa đè.</Alert></div>}
          {error && <div className="mt-3"><Alert>{error}</Alert></div>}
          <div className="mt-4 space-y-4">
            <Field label="Ghi nhận tình trạng da *"><textarea disabled={readOnly} className="input min-h-24" value={rec.findings} onChange={(e) => set('findings', e.target.value)} /></Field>
            <Field label="Nhận định của bác sĩ *"><textarea disabled={readOnly} className="input min-h-20" value={rec.assessment} onChange={(e) => set('assessment', e.target.value)} /></Field>
            <Field label="Hướng dẫn chăm sóc"><textarea disabled={readOnly} className="input min-h-20" value={rec.care} onChange={(e) => set('care', e.target.value)} /></Field>
            <Field label="Khuyến nghị theo dõi"><input disabled={readOnly} className="input" value={rec.advice} onChange={(e) => set('advice', e.target.value)} /></Field>
            <Field label="Ngày tái khám dự kiến" hint="Không giữ suất khám – bệnh nhân sẽ được nhắc để tự đặt lịch"><input disabled={readOnly} type="date" min={addDays(todayVN(), 1)} className="input w-auto" value={rec.followUpDate ?? ''} onChange={(e) => set('followUpDate', e.target.value)} /></Field>
          </div>
          {!readOnly && (
            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <button className="btn-outline" onClick={() => { const r = saveRecord(a.id, rec); if (r.ok) toast('success', 'Đã lưu nháp'); else setError(r.error); }}><Save className="size-4" />Lưu nháp</button>
              <button className="btn-primary" onClick={() => setConfirm(true)}><CircleCheck className="size-4" />Hoàn thành lượt khám</button>
            </div>
          )}
        </div>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Hoàn thành lượt khám?" footer={<><button className="btn-outline" onClick={() => setConfirm(false)}>Quay lại</button><button className="btn-primary" onClick={() => { const r = complete(a.id, { ...rec, followUpDate: rec.followUpDate || undefined }); setConfirm(false); if (r.ok) toast('success', 'Đã hoàn thành và công bố kết quả'); else setError(r.error); }}>Xác nhận hoàn thành</button></>}>
        <p className="text-sm">Kết quả sẽ được công bố cho bệnh nhân và không thể sửa đè.{rec.followUpDate && ` Bệnh nhân sẽ nhận nhắc tái khám ngày ${fmtDate(rec.followUpDate)}.`}</p>
      </Modal>
    </div>
  );
}

export function MySchedule() {
  const { user, leaves } = useStore();
  const days = Array.from({ length: 14 }, (_, i) => addDays(todayVN(), i));
  return (
    <div>
      <PageHeader title="Lịch làm việc" subtitle="14 ngày tới, theo từng cơ sở" />
      <div className="card divide-y divide-slate-100">
        {days.map((d) => {
          const shifts = shiftsOn(d).filter((s) => s.doctorId === user?.doctorId);
          const leave = leaves.filter((l) => l.doctorId === user?.doctorId && l.date === d);
          return (
            <div key={d} className="flex flex-wrap items-center gap-3 p-4">
              <p className="w-40 font-medium">{fmtDateLong(d)}</p>
              {shifts.length === 0 ? <span className="text-sm text-muted">Nghỉ</span> : shifts.map((s) => <span key={s.id} className={`chip py-1 ${s.branchId === 'b1' ? 'bg-teal-100 text-teal-800' : 'bg-sky-100 text-sky-800'}`}>{s.start}–{s.end} · {branchById(s.branchId).shortName} · {roomById(s.roomId)?.code}</span>)}
              {leave.map((l) => <span key={l.id} className="chip bg-red-100 py-1 text-red-700">Nghỉ {l.start}–{l.end}: {l.reason}</span>)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StaffHome() {
  const { user, appointments } = useStore();
  const today = todayVN();
  const scope = user?.doctorId ? appointments.filter((a) => a.doctorId === user.doctorId) : appointments.filter((a) => user?.branchIds.includes(a.branchId));
  const t = scope.filter((a) => a.start.startsWith(today));
  const count = (s: string[]) => t.filter((a) => s.includes(a.status)).length;
  const cards = [['Lịch hôm nay', t.filter((a) => a.status !== 'CANCELLED').length], ['Chờ check-in', count(['CONFIRMED'])], ['Đang chờ / đang khám', count(['CHECKED_IN', 'IN_PROGRESS'])], ['Đã hoàn thành', count(['COMPLETED'])]] as const;
  const links = user?.role === 'DOCTOR'
    ? [['/staff/kham', 'Bệnh nhân hôm nay'], ['/staff/lich-lam-viec', 'Lịch làm việc'], ['/staff/hang-doi', 'Hàng đợi']]
    : [['/staff/check-in', 'Check-in'], ['/staff/dat-lich', 'Đặt lịch tại quầy'], ['/staff/lich-hen', 'Danh sách lịch hẹn'], ['/staff/hang-doi', 'Hàng đợi']];
  return (
    <div>
      <PageHeader title={`Xin chào, ${user?.name}`} subtitle={fmtDateLong(today)} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([k, v]) => <div key={k} className="card p-5"><p className="text-sm text-muted">{k}</p><p className="mt-1 text-3xl font-bold text-primary">{v}</p></div>)}</div>
      <h2 className="mb-3 mt-8 font-semibold">Thao tác nhanh</h2>
      <div className="flex flex-wrap gap-3">{links.map(([to, l]) => <Link key={to} to={to} className="btn-outline">{l}</Link>)}</div>
    </div>
  );
}
