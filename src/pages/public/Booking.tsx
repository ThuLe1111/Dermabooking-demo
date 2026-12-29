import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Check, CircleCheck, Shuffle, UserPlus } from 'lucide-react';
import { BRANCHES, CATEGORIES, SERVICES, branchById, doctorById, doctorLabel, serviceById } from '../../data/catalog';
import { eligibleDoctors } from '../../lib/scheduling';
import { addDays, fmtDate, fmtDateLong, fmtMoney, timePart, todayVN } from '../../lib/time';
import { useStore } from '../../store';
import SlotPicker from '../../components/SlotPicker';
import Ticket from '../../components/Ticket';
import { Alert, Avatar, EmptyState, KV, useToast } from '../../components/ui';
import { PatientFormModal } from '../account/Profiles';

interface Draft { branchId: string; serviceId: string; doctorId: string | null; auto: boolean; date: string; start: string | null; slotDoctors: number; patientId: string; reason: string; parentId?: string }
const STEPS = ['Cơ sở', 'Dịch vụ', 'Bác sĩ', 'Ngày giờ', 'Hồ sơ', 'Xác nhận'];
const KEY = 'dermabooking-booking-draft';
const empty = (): Draft => ({ branchId: '', serviceId: '', doctorId: null, auto: false, date: todayVN(), start: null, slotDoctors: 0, patientId: '', reason: '' });

export default function Booking() {
  const [params] = useSearchParams();
  const { user, patients, appointments, book, settings } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = sessionStorage.getItem(KEY);
    const base = saved && !params.toString() ? { ...empty(), ...JSON.parse(saved) as Draft } : empty();
    const parent = params.get('taiKham') ? appointments.find((a) => a.id === params.get('taiKham')) : undefined;
    if (parent) {
      const fu = parent.record?.followUpDate;
      return { ...base, branchId: parent.branchId, serviceId: parent.serviceId, doctorId: parent.doctorId, auto: false, patientId: parent.patientId, parentId: parent.id, date: fu && fu > todayVN() ? fu : todayVN(), reason: `Tái khám theo hẹn (lịch ${parent.code})` };
    }
    return { ...base, branchId: params.get('coSo') ?? base.branchId, serviceId: params.get('dichVu') ?? base.serviceId, doctorId: params.get('bacSi') ?? base.doctorId };
  });
  const firstIncomplete = () => (!draft.branchId ? 0 : !draft.serviceId ? 1 : !draft.doctorId && !draft.auto ? 2 : !draft.start ? 3 : 4);
  const [step, setStep] = useState(firstIncomplete);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showNewPatient, setShowNewPatient] = useState(false);

  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify(draft)); }, [draft]);
  const set = (p: Partial<Draft>) => { setDraft((d) => ({ ...d, ...p })); setError(''); };

  const myPatients = patients.filter((p) => user && p.ownerUserId === user.id);
  const service = draft.serviceId ? serviceById(draft.serviceId) : null;
  const services = SERVICES.filter((s) => s.active && (!draft.branchId || s.branchIds.includes(draft.branchId)));
  const doctors = useMemo(() => (draft.branchId && draft.serviceId ? eligibleDoctors(draft.branchId, draft.serviceId) : []), [draft.branchId, draft.serviceId]);

  const canNext = [!!draft.branchId, !!draft.serviceId, !!draft.doctorId || draft.auto, !!draft.start, !!draft.patientId && draft.reason.trim().length >= 5, true][step];

  const submit = () => {
    if (!user || !draft.start) return;
    setSubmitting(true);
    const r = book({ patientId: draft.patientId, branchId: draft.branchId, serviceId: draft.serviceId, doctorId: draft.auto ? null : draft.doctorId, start: draft.start, reason: draft.reason.trim(), channel: 'ONLINE', parentId: draft.parentId });
    setSubmitting(false);
    if (!r.ok) {
      setError(r.error);
      if (/khung giờ|bác sĩ|ca làm việc|trùng/i.test(r.error)) { set({ start: null }); setStep(3); }
      toast('error', r.error);
      return;
    }
    sessionStorage.removeItem(KEY);
    nav(`/dat-lich/thanh-cong/${r.data.id}`);
  };

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold">Đặt lịch khám</h1>
      {draft.parentId && <p className="mt-1 text-sm text-primary">Đặt lịch tái khám – liên kết với lượt khám trước</p>}
      <ol className="mt-6 grid grid-cols-6 gap-1 sm:gap-2" aria-label="Các bước đặt lịch">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button disabled={i > step} onClick={() => setStep(i)} className="group w-full text-left disabled:cursor-default" aria-current={i === step ? 'step' : undefined}>
              <span className={`block h-1.5 rounded-full ${i <= step ? 'bg-primary' : 'bg-slate-200'}`} />
              <span className={`mt-2 hidden items-center gap-1 text-xs font-semibold sm:flex ${i === step ? 'text-primary' : i < step ? 'text-ink' : 'text-muted'}`}>{i < step && <Check className="size-3" />}{i + 1}. {s}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm font-semibold text-primary sm:hidden">Bước {step + 1}/6: {STEPS[step]}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="card p-5 sm:p-6">
          {error && <div className="mb-4"><Alert>{error}</Alert></div>}

          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {BRANCHES.filter((b) => b.active).map((b) => (
                <button key={b.id} onClick={() => { set({ branchId: b.id, serviceId: service && service.branchIds.includes(b.id) ? draft.serviceId : '', doctorId: null, auto: false, start: null }); setStep(1); }}
                  className={`rounded-2xl border p-5 text-left transition hover:border-primary ${draft.branchId === b.id ? 'border-primary ring-2 ring-primary/20' : 'border-slate-200'}`}>
                  <Building2 className="size-6 text-primary" /><p className="mt-2 font-semibold">{b.shortName}</p><p className="mt-1 text-sm text-muted">{b.address}</p>
                </button>
              ))}
            </div>
          )}

          {step === 1 && CATEGORIES.map((c) => (
            <div key={c.id} className="mb-5">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{c.name}</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {services.filter((s) => s.categoryId === c.id).map((s) => (
                  <button key={s.id} onClick={() => { set({ serviceId: s.id, doctorId: draft.doctorId && doctorById(draft.doctorId).serviceIds.includes(s.id) ? draft.doctorId : null, start: null }); setStep(2); }}
                    className={`rounded-xl border p-4 text-left transition hover:border-primary ${draft.serviceId === s.id ? 'border-primary ring-2 ring-primary/20' : 'border-slate-200'}`}>
                    <p className="font-semibold">{s.name}</p>
                    <p className="mt-1 text-sm text-muted">{s.duration} phút · <span className="font-semibold text-primary">{fmtMoney(s.price)}</span></p>
                  </button>
                ))}
              </div>
            </div>
          ))}

          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <button onClick={() => { set({ auto: true, doctorId: null, start: null }); setStep(3); }} className={`flex items-center gap-3 rounded-xl border p-4 text-left hover:border-primary sm:col-span-2 ${draft.auto ? 'border-primary ring-2 ring-primary/20' : 'border-slate-200'}`}>
                <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary"><Shuffle className="size-5" /></span>
                <span><span className="block font-semibold">Không chỉ định bác sĩ</span><span className="text-sm text-muted">Hệ thống tự phân công bác sĩ phù hợp, còn trống và ít lịch nhất trong ngày</span></span>
              </button>
              {doctors.length === 0 && <div className="sm:col-span-2"><EmptyState title="Chưa có bác sĩ thực hiện dịch vụ này tại cơ sở" /></div>}
              {doctors.map((d) => (
                <button key={d.id} onClick={() => { set({ doctorId: d.id, auto: false, start: null }); setStep(3); }} className={`flex items-center gap-3 rounded-xl border p-4 text-left hover:border-primary ${draft.doctorId === d.id && !draft.auto ? 'border-primary ring-2 ring-primary/20' : 'border-slate-200'}`}>
                  <Avatar name={d.name} /><span><span className="block font-semibold">{doctorLabel(d)}</span><span className="text-sm text-muted">{d.specialties.join(' · ')}</span></span>
                </button>
              ))}
            </div>
          )}

          {step === 3 && service && (
            <SlotPicker branchId={draft.branchId} serviceId={draft.serviceId} doctorId={draft.auto ? null : draft.doctorId} patientId={draft.patientId || undefined} channel="ONLINE"
              date={draft.date} start={draft.start} onDate={(date) => set({ date, start: null })} onSlot={(s) => { set({ start: s.start, slotDoctors: s.doctorIds.length }); setStep(4); }} />
          )}

          {step === 4 && (!user ? (
            <div className="text-center">
              <p className="font-semibold">Bạn cần đăng nhập để xác nhận đặt lịch</p>
              <p className="mt-1 text-sm text-muted">Thông tin đã chọn được giữ nguyên sau khi đăng nhập.</p>
              <Link to={`/dang-nhap?next=/dat-lich`} className="btn-primary mt-4">Đăng nhập</Link>
            </div>
          ) : user.role !== 'PATIENT' ? (
            <Alert kind="info">Tài khoản nhân viên đặt lịch tại quầy trong <Link className="font-semibold underline" to="/staff/dat-lich">Staff Portal</Link>.</Alert>
          ) : (
            <div>
              <h2 className="font-semibold">Ai sẽ đi khám?</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {myPatients.map((p) => (
                  <button key={p.id} disabled={!!draft.parentId && p.id !== draft.patientId} onClick={() => set({ patientId: p.id })} className={`rounded-xl border p-4 text-left hover:border-primary disabled:opacity-40 ${draft.patientId === p.id ? 'border-primary ring-2 ring-primary/20' : 'border-slate-200'}`}>
                    <p className="font-semibold">{p.name} <span className="chip ml-1 bg-slate-100 text-slate-600">{p.relation}</span></p>
                    <p className="text-sm text-muted">{p.code} · {fmtDate(p.dob)} · {p.gender}</p>
                  </button>
                ))}
                {!draft.parentId && <button onClick={() => setShowNewPatient(true)} className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 p-4 text-sm font-semibold text-primary hover:border-primary"><UserPlus className="size-4" />Thêm hồ sơ người thân</button>}
              </div>
              <label className="label mt-5" htmlFor="reason">Lý do khám / triệu chứng <span className="text-danger">*</span></label>
              <textarea id="reason" className="input min-h-28" maxLength={500} value={draft.reason} onChange={(e) => set({ reason: e.target.value })} placeholder="Ví dụ: nổi mụn viêm vùng má 2 tuần nay, ngứa nhẹ…" />
              <div className="mt-1 flex justify-between text-xs text-muted"><span>{draft.reason.trim().length < 5 ? 'Nhập ít nhất 5 ký tự' : ' '}</span><span>{draft.reason.length}/500</span></div>
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-muted">Tải ảnh triệu chứng (tối đa 5 ảnh, 5MB/ảnh) – <b>chưa có trong bản demo</b>, thuộc nhóm chức năng P1 cần lưu trữ file bảo mật ở backend.</div>
              <PatientFormModal open={showNewPatient} onClose={() => setShowNewPatient(false)} onSaved={(p) => set({ patientId: p.id })} />
            </div>
          ))}

          {step === 5 && service && draft.start && (
            <div>
              <h2 className="font-semibold">Kiểm tra thông tin</h2>
              <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
                <KV k="Bệnh nhân" v={patients.find((p) => p.id === draft.patientId)?.name} />
                <KV k="Cơ sở" v={branchById(draft.branchId).shortName} />
                <KV k="Dịch vụ" v={service.name} />
                <KV k="Bác sĩ" v={draft.auto ? 'Hệ thống tự phân công khi xác nhận' : doctorLabel(doctorById(draft.doctorId!))} />
                <KV k="Thời gian" v={`${timePart(draft.start)} · ${fmtDateLong(draft.start)}`} />
                <KV k="Thời lượng" v={`${service.duration} phút`} />
                <KV k="Phí khám" v={<span className="text-primary">{fmtMoney(service.price)}</span>} />
                <KV k="Lý do khám" v={draft.reason} />
              </div>
              <h2 className="mt-5 font-semibold">Hình thức thanh toán</h2>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-primary p-4 ring-2 ring-primary/20"><input type="radio" checked readOnly className="mt-1 accent-primary" /><span><span className="block font-semibold">Thanh toán tại bệnh viện</span><span className="text-sm text-muted">Lịch được xác nhận ngay</span></span></label>
                <label className="flex cursor-not-allowed items-start gap-3 rounded-xl border border-slate-200 p-4 opacity-60"><input type="radio" disabled className="mt-1" /><span><span className="block font-semibold">Thanh toán online (VNPay Sandbox)</span><span className="text-sm text-muted">Chưa triển khai – thuộc P1</span></span></label>
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-between gap-3 border-t border-slate-100 pt-5">
            <button className="btn-outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" />Quay lại</button>
            {step < 5 ? (
              <button className="btn-primary" disabled={!canNext || (step === 4 && user?.role !== 'PATIENT')} onClick={() => setStep(step + 1)}>Tiếp tục<ArrowRight className="size-4" /></button>
            ) : (
              <button className="btn-primary" disabled={submitting} onClick={submit}><CircleCheck className="size-4" />{submitting ? 'Đang xác nhận…' : 'Xác nhận đặt lịch'}</button>
            )}
          </div>
        </section>

        <aside className="card h-fit p-5 lg:sticky lg:top-24">
          <h2 className="font-semibold">Thông tin đã chọn</h2>
          <div className="mt-2 divide-y divide-slate-100">
            <KV k="Cơ sở" v={draft.branchId ? branchById(draft.branchId).shortName : '—'} />
            <KV k="Dịch vụ" v={service?.name ?? '—'} />
            <KV k="Bác sĩ" v={draft.auto ? 'Tự phân công' : draft.doctorId ? doctorLabel(doctorById(draft.doctorId)) : '—'} />
            <KV k="Ngày giờ" v={draft.start ? `${timePart(draft.start)} · ${fmtDate(draft.start)}` : '—'} />
            <KV k="Thời lượng" v={service ? `${service.duration} phút` : '—'} />
            <KV k="Chi phí" v={service ? <span className="text-primary">{fmtMoney(service.price)}</span> : '—'} />
          </div>
          {draft.auto && draft.start && <p className="mt-2 text-xs text-muted">{draft.slotDoctors} bác sĩ còn trống ở khung giờ này.</p>}
          <p className="mt-3 text-xs text-muted">Đặt trước tối đa đến {fmtDate(addDays(todayVN(), settings.advanceDays))}.</p>
        </aside>
      </div>
    </div>
  );
}

export function BookingSuccess() {
  const { id } = useParams();
  const { appointments, patients } = useStore();
  const a = appointments.find((x) => x.id === id);
  if (!a) return <div className="container-page py-10"><EmptyState title="Không tìm thấy lịch hẹn" /></div>;
  return (
    <div className="container-page max-w-3xl py-10">
      <div className="mb-6 text-center">
        <CircleCheck className="mx-auto size-14 text-success" />
        <h1 className="mt-3 text-2xl font-bold">Đặt lịch thành công</h1>
        <p className="mt-1 text-muted">Thông báo xác nhận đã được gửi vào Trung tâm thông báo của bạn.</p>
      </div>
      <Ticket appt={a} patient={patients.find((p) => p.id === a.patientId)} />
      <div className="mt-6 flex justify-center gap-3 print:hidden"><Link to="/tai-khoan" className="btn-primary">Quản lý lịch hẹn</Link><Link to="/" className="btn-outline">Về trang chủ</Link></div>
    </div>
  );
}
