import { useEffect, useState } from 'react';
import { Pencil, UserPlus } from 'lucide-react';
import type { Patient } from '../../data/types';
import { useStore } from '../../store';
import { Alert, EmptyState, Field, Modal, PageHeader, useToast } from '../../components/ui';
import { fmtDate, todayVN } from '../../lib/time';

type Form = Omit<Patient, 'id' | 'code'> & { id?: string };
const RELATIONS: Patient['relation'][] = ['Con', 'Bố', 'Mẹ', 'Vợ/Chồng', 'Khác'];

export function PatientFormModal({ open, onClose, onSaved, initial, ownerUserId }: { open: boolean; onClose: () => void; onSaved?: (p: Patient) => void; initial?: Patient; ownerUserId?: string | null }) {
  const { user, savePatient } = useStore();
  const toast = useToast();
  const owner = ownerUserId === undefined ? user?.id ?? null : ownerUserId;
  const blank: Form = { ownerUserId: owner, relation: owner ? 'Con' : 'Bản thân', name: '', dob: '', gender: 'Nữ', phone: '', address: '' };
  const [f, setF] = useState<Form>(initial ?? blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  useEffect(() => { if (open) { setF(initial ?? blank); setErrors({}); setError(''); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Nhập họ và tên';
    if (!f.dob) e.dob = 'Chọn ngày sinh'; else if (f.dob > todayVN()) e.dob = 'Ngày sinh không hợp lệ';
    if (!/^0\d{9}$/.test(f.phone)) e.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const save = () => {
    if (!validate()) return;
    const r = savePatient(f);
    if (!r.ok) { setError(r.error); return; }
    toast('success', initial ? 'Đã cập nhật hồ sơ' : `Đã tạo hồ sơ ${r.data.code}`);
    onSaved?.(r.data);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Cập nhật hồ sơ' : owner ? 'Thêm hồ sơ người thân' : 'Tạo hồ sơ bệnh nhân'} footer={<><button className="btn-outline" onClick={onClose}>Hủy</button><button className="btn-primary" onClick={save}>Lưu hồ sơ</button></>}>
      {error && <div className="mb-3"><Alert>{error}</Alert></div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Họ và tên *" error={errors.name}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field></div>
        <Field label="Ngày sinh *" error={errors.dob}><input type="date" className="input" value={f.dob} max={todayVN()} onChange={(e) => setF({ ...f, dob: e.target.value })} /></Field>
        <Field label="Giới tính"><select className="input" value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value as Patient['gender'] })}><option>Nữ</option><option>Nam</option></select></Field>
        <Field label="Số điện thoại *" error={errors.phone}><input className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></Field>
        {owner && f.relation !== 'Bản thân' && <Field label="Quan hệ với chủ tài khoản"><select className="input" value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value as Patient['relation'] })}>{RELATIONS.map((r) => <option key={r}>{r}</option>)}</select></Field>}
        <div className="sm:col-span-2"><Field label="Địa chỉ"><input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field></div>
      </div>
    </Modal>
  );
}

export default function Profiles() {
  const { user, patients } = useStore();
  const [edit, setEdit] = useState<Patient | undefined>();
  const [open, setOpen] = useState(false);
  const mine = patients.filter((p) => p.ownerUserId === user?.id);
  return (
    <div>
      <PageHeader title="Hồ sơ bệnh nhân" subtitle="Hồ sơ bản thân và người thân bạn được phép quản lý. Mã bệnh nhân dùng chung hai cơ sở." actions={<button className="btn-primary" onClick={() => { setEdit(undefined); setOpen(true); }}><UserPlus className="size-4" />Thêm người thân</button>} />
      {mine.length === 0 ? <EmptyState title="Chưa có hồ sơ" /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {mine.map((p) => (
            <div key={p.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div><p className="font-semibold">{p.name}</p><p className="text-sm text-muted">{p.code}</p></div>
                <span className="chip bg-primary-soft text-primary-dark">{p.relation}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm"><dt className="text-muted">Ngày sinh</dt><dd>{fmtDate(p.dob)}</dd><dt className="text-muted">Giới tính</dt><dd>{p.gender}</dd><dt className="text-muted">Điện thoại</dt><dd>{p.phone}</dd><dt className="text-muted">Địa chỉ</dt><dd>{p.address || '—'}</dd></dl>
              <button className="btn-outline mt-4" onClick={() => { setEdit(p); setOpen(true); }}><Pencil className="size-4" />Sửa</button>
            </div>
          ))}
        </div>
      )}
      <PatientFormModal open={open} onClose={() => setOpen(false)} initial={edit} />
    </div>
  );
}
