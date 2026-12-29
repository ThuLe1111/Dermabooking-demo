import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarOff, Trash2 } from 'lucide-react';
import { BRANCHES, CATEGORIES, DOCTORS, SERVICES, branchById, doctorById, doctorLabel, roomById, serviceById } from '../../data/catalog';
import type { Appointment, Settings } from '../../data/types';
import { useStore } from '../../store';
import { shiftsOn } from '../../lib/scheduling';
import { addDays, dowLabel, fmtDate, fmtDateTime, fmtMoney, todayVN, weekStart } from '../../lib/time';
import { Alert, EmptyState, Field, Modal, PageHeader, StatusBadge, useToast } from '../../components/ui';
import { AppointmentDrawer, AppointmentTable, BranchSelect, useScopeBranches } from '../staff/Reception';

const ReadOnlyNote = () => <Alert kind="info">Bản demo chỉ hiển thị dữ liệu danh mục. Thêm/sửa/xóa danh mục cần backend và CSDL thật nên chưa có nút thao tác.</Alert>;

export function AdminAppointments() {
  const { user } = useStore();
  return <div><PageHeader title="Quản lý lịch hẹn" subtitle={user?.role === 'SUPER_ADMIN' ? 'Toàn hệ thống' : 'Cơ sở phụ trách'} /><AppointmentTable allowAllBranches={user?.role === 'SUPER_ADMIN'} /></div>;
}

export function Schedules() {
  const { leaves, appointments, addLeave, removeLeave } = useStore();
  const scope = useScopeBranches();
  const toast = useToast();
  const [branchId, setBranchId] = useState(scope[0]?.id ?? '');
  const [week, setWeek] = useState(weekStart(todayVN()));
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [form, setForm] = useState({ doctorId: '', date: todayVN(), start: '08:00', end: '17:00', reason: '' });
  const [affected, setAffected] = useState<Appointment[] | null>(null);
  const [openAppt, setOpenAppt] = useState<string | null>(null);
  const [error, setError] = useState('');
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const doctors = DOCTORS.filter((d) => d.branchIds.includes(branchId));
  const submitLeave = () => {
    if (!form.doctorId || !form.reason.trim()) { setError('Chọn bác sĩ và nhập lý do nghỉ'); return; }
    const r = addLeave(form);
    if (!r.ok) { setError(r.error); return; }
    setLeaveOpen(false); setAffected(r.data); toast('success', `Đã ghi nhận lịch nghỉ · ${r.data.length} lịch hẹn bị ảnh hưởng`);
  };
  const live = (id: string) => appointments.find((a) => a.id === id)!;
  return (
    <div>
      <PageHeader title="Lịch làm việc bác sĩ" subtitle="Ca làm việc theo tuần tại cơ sở. Bác sĩ làm 2 cơ sở có khoảng đệm di chuyển giữa hai ca." actions={<><BranchSelect value={branchId} onChange={setBranchId} /><button className="btn-primary" onClick={() => { setError(''); setLeaveOpen(true); }}><CalendarOff className="size-4" />Ghi nhận nghỉ đột xuất</button></>} />
      <div className="mb-3 flex items-center gap-2"><button className="btn-outline px-3" onClick={() => setWeek(addDays(week, -7))}>‹ Tuần trước</button><span className="text-sm font-semibold">{fmtDate(days[0])} – {fmtDate(days[6])}</span><button className="btn-outline px-3" onClick={() => setWeek(addDays(week, 7))}>Tuần sau ›</button></div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px] table-fixed">
          <thead className="bg-slate-50"><tr><th className="th w-48">Bác sĩ</th>{days.map((d) => <th key={d} className={`th ${d === todayVN() ? 'text-primary' : ''}`}>{dowLabel(d)}<span className="block font-normal normal-case">{fmtDate(d).slice(0, 5)}</span></th>)}</tr></thead>
          <tbody>
            {doctors.map((doc) => (
              <tr key={doc.id} className="border-t border-slate-100 align-top">
                <td className="td"><p className="font-medium">{doc.name}</p><p className="text-xs text-muted">{doc.code}{doc.branchIds.length > 1 && ' · 2 cơ sở'}</p></td>
                {days.map((d) => {
                  const shifts = shiftsOn(d).filter((s) => s.doctorId === doc.id);
                  const lv = leaves.filter((l) => l.doctorId === doc.id && l.date === d);
                  return (
                    <td key={d} className="px-1.5 py-2">
                      {shifts.map((s) => <div key={s.id} className={`mb-1 rounded-md px-1.5 py-1 text-[11px] leading-tight ${s.branchId === branchId ? 'bg-teal-100 text-teal-900' : 'bg-slate-100 text-slate-500'}`}>{s.start}–{s.end}<br />{s.branchId === branchId ? roomById(s.roomId)?.code : branchById(s.branchId).shortName}</div>)}
                      {lv.map((l) => <div key={l.id} className="mb-1 flex items-center justify-between rounded-md bg-red-100 px-1.5 py-1 text-[11px] text-red-700">Nghỉ {l.start}–{l.end}<button aria-label="Xóa lịch nghỉ" onClick={() => removeLeave(l.id)}><Trash2 className="size-3" /></button></div>)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Màu xám: ca tại cơ sở khác. Lịch ca mẫu được sinh tự động trong bản demo; tạo/sửa/sao chép ca cần backend để kiểm tra xung đột trong CSDL.</p>

      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} title="Ghi nhận bác sĩ nghỉ đột xuất" footer={<><button className="btn-outline" onClick={() => setLeaveOpen(false)}>Hủy</button><button className="btn-danger" onClick={submitLeave}>Ghi nhận nghỉ</button></>}>
        {error && <div className="mb-3"><Alert>{error}</Alert></div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Bác sĩ"><select className="input" value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}><option value="">— Chọn —</option>{doctors.map((d) => <option key={d.id} value={d.id}>{doctorLabel(d)}</option>)}</select></Field></div>
          <Field label="Ngày"><input type="date" className="input" min={todayVN()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-2"><Field label="Từ"><input type="time" className="input" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field><Field label="Đến"><input type="time" className="input" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></Field></div>
          <div className="sm:col-span-2"><Field label="Lý do *"><input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field></div>
        </div>
        <p className="mt-3 text-xs text-muted">Khung giờ nghỉ bị khóa ngay. Lịch hẹn đã xác nhận vẫn được giữ cho đến khi nhân viên xử lý đổi bác sĩ/đổi giờ với xác nhận của bệnh nhân.</p>
      </Modal>

      <Modal wide open={affected !== null} onClose={() => setAffected(null)} title="Lịch hẹn bị ảnh hưởng">
        {affected?.length === 0 ? <EmptyState title="Không có lịch hẹn bị ảnh hưởng" /> : (
          <div className="space-y-2">
            <p className="text-sm text-muted">Bệnh nhân đã nhận thông báo. Bấm từng lịch để đổi bác sĩ/đổi giờ (cần xác nhận của bệnh nhân) hoặc hủy có lý do.</p>
            {affected?.map((a0) => { const a = live(a0.id); return (
              <button key={a.id} onClick={() => setOpenAppt(a.id)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-sm hover:border-primary">
                <span><b>{a.code}</b> · {fmtDateTime(a.start)} · {serviceById(a.serviceId).name}<span className="block text-xs text-muted">{doctorLabel(doctorById(a.doctorId))}</span></span><StatusBadge status={a.status} />
              </button>
            ); })}
          </div>
        )}
      </Modal>
      {openAppt && <AppointmentDrawer a={live(openAppt)} onClose={() => setOpenAppt(null)} />}
    </div>
  );
}

export function DoctorsAdmin() {
  const { user } = useStore();
  const scopeIds = useScopeBranches().map((b) => b.id);
  const list = DOCTORS.filter((d) => user?.role === 'SUPER_ADMIN' || d.branchIds.some((b) => scopeIds.includes(b)));
  return (
    <div className="space-y-4">
      <PageHeader title="Bác sĩ" subtitle={`${list.length} bác sĩ`} />
      <ReadOnlyNote />
      <div className="card overflow-x-auto"><table className="w-full min-w-[760px]"><thead className="bg-slate-50"><tr><th className="th">Mã</th><th className="th">Họ tên</th><th className="th">Chuyên môn</th><th className="th">Cơ sở</th><th className="th">Dịch vụ</th><th className="th">Trạng thái</th></tr></thead>
        <tbody>{list.map((d) => <tr key={d.id} className="border-t border-slate-100"><td className="td text-muted">{d.code}</td><td className="td font-medium"><Link className="hover:text-primary" to={`/bac-si/${d.code}`}>{doctorLabel(d)}</Link></td><td className="td">{d.specialties.join(', ')}</td><td className="td">{d.branchIds.map((b) => branchById(b).shortName).join(', ')}</td><td className="td">{d.serviceIds.length}</td><td className="td"><span className="chip bg-green-100 text-green-800">Hoạt động</span></td></tr>)}</tbody></table></div>
    </div>
  );
}

export function ServicesAdmin() {
  return (
    <div className="space-y-4">
      <PageHeader title="Dịch vụ & giá khám" subtitle="Giá và thời lượng chung toàn viện (do Super Admin quản lý)" />
      <ReadOnlyNote />
      <div className="card overflow-x-auto"><table className="w-full min-w-[760px]"><thead className="bg-slate-50"><tr><th className="th">Mã</th><th className="th">Dịch vụ</th><th className="th">Nhóm</th><th className="th">Thời lượng</th><th className="th text-right">Giá</th><th className="th">Cơ sở</th><th className="th">Bác sĩ</th></tr></thead>
        <tbody>{SERVICES.map((s) => <tr key={s.id} className="border-t border-slate-100"><td className="td text-muted">{s.code}</td><td className="td font-medium">{s.name}</td><td className="td">{CATEGORIES.find((c) => c.id === s.categoryId)!.name}</td><td className="td">{s.duration} phút</td><td className="td text-right">{fmtMoney(s.price)}</td><td className="td">{s.branchIds.map((b) => branchById(b).code).join(', ')}</td><td className="td">{DOCTORS.filter((d) => d.serviceIds.includes(s.id)).length}</td></tr>)}</tbody></table></div>
    </div>
  );
}

export function BranchesAdmin() {
  const scope = useScopeBranches();
  return (
    <div className="space-y-4">
      <PageHeader title="Cơ sở & phòng khám" />
      <ReadOnlyNote />
      <div className="grid gap-4 md:grid-cols-2">{BRANCHES.filter((b) => scope.some((s) => s.id === b.id)).map((b) => (
        <div key={b.id} className="card p-5 text-sm"><p className="text-base font-semibold">{b.name}</p><p className="text-muted">{b.address} · {b.hotline}</p>
          <p className="mt-3 font-medium">Phòng khám</p><ul className="mt-1 list-disc pl-5">{b.rooms.map((r) => <li key={r.id}>{r.code} – {r.name}</li>)}</ul>
          <p className="mt-3 font-medium">Ngày nghỉ</p><ul className="mt-1 list-disc pl-5">{b.holidays.map((h) => <li key={h.date}>{fmtDate(h.date)} – {h.name}</li>)}</ul></div>
      ))}</div>
    </div>
  );
}

const SETTING_LABELS: [keyof Settings, string, string][] = [
  ['advanceDays', 'Đặt lịch trước tối đa', 'ngày'], ['minLeadMinutes', 'Hạn đặt online trước giờ khám', 'phút'], ['patientChangeDeadlineMinutes', 'Hạn bệnh nhân tự đổi/hủy', 'phút'],
  ['holdMinutes', 'Giữ chỗ thanh toán online (P1)', 'phút'], ['slotStep', 'Bước thời gian bắt đầu khám', 'phút'], ['travelBufferMinutes', 'Khoảng đệm di chuyển giữa 2 cơ sở', 'phút'],
  ['noShowAfterMinutes', 'Ghi nhận không đến sau giờ hẹn', 'phút'], ['refundPercent', 'Hoàn tiền khi hủy hợp lệ', '%'],
];

export function SettingsPage() {
  const { settings, updateSettings, user } = useStore();
  const toast = useToast();
  const [f, setF] = useState(settings);
  const readOnly = user?.role !== 'SUPER_ADMIN';
  const save = () => {
    if (SETTING_LABELS.some(([k]) => !(Number(f[k]) > 0))) { toast('error', 'Các giá trị phải là số dương'); return; }
    if (![5, 10, 15, 20, 30].includes(Number(f.slotStep))) { toast('error', 'Bước thời gian chỉ nhận 5, 10, 15, 20 hoặc 30 phút'); return; }
    updateSettings(f); toast('success', 'Đã lưu cấu hình – áp dụng ngay cho việc tính khung giờ');
  };
  return (
    <div className="max-w-3xl">
      <PageHeader title="Cấu hình hệ thống" subtitle="Giá trị mặc định tạm thời theo BUSINESS_RULES, chỉnh được không cần sửa code" />
      {readOnly && <div className="mb-4"><Alert kind="info">Chỉ Quản trị bệnh viện được thay đổi cấu hình.</Alert></div>}
      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        {SETTING_LABELS.map(([k, label, unit]) => <Field key={k} label={label}><div className="flex items-center gap-2"><input type="number" disabled={readOnly} className="input" value={f[k] as number} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} /><span className="text-sm text-muted">{unit}</span></div></Field>)}
        <Field label="Nhắc lịch trước giờ khám"><input className="input" disabled value={f.reminderOffsets.map((m) => `${m / 60} giờ`).join(', ')} /></Field>
      </div>
      {!readOnly && <div className="mt-4 flex justify-end gap-2"><button className="btn-outline" onClick={() => setF(settings)}>Hoàn tác</button><button className="btn-primary" onClick={save}>Lưu cấu hình</button></div>}
    </div>
  );
}
