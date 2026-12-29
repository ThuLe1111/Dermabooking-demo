import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarPlus, Clock, GraduationCap, MapPin, Search } from 'lucide-react';
import { BRANCHES, CATEGORIES, DOCTORS, SERVICES, branchById, doctorLabel, serviceById } from '../../data/catalog';
import { Avatar, EmptyState, PageHeader } from '../../components/ui';
import { fmtMoney } from '../../lib/time';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

export function DoctorList() {
  const [q, setQ] = useState('');
  const [branch, setBranch] = useState('');
  const [service, setService] = useState('');
  const list = useMemo(() => DOCTORS.filter((d) => d.active
    && (!q || norm(`${d.title} ${d.name} ${d.specialties.join(' ')}`).includes(norm(q)))
    && (!branch || d.branchIds.includes(branch))
    && (!service || d.serviceIds.includes(service))), [q, branch, service]);
  return (
    <div className="container-page py-10">
      <PageHeader title="Đội ngũ bác sĩ" subtitle="Tìm bác sĩ theo tên, chuyên môn, cơ sở hoặc dịch vụ" />
      <div className="card mb-6 grid gap-3 p-4 md:grid-cols-3">
        <label className="relative"><span className="sr-only">Tìm kiếm</span><Search className="absolute left-3 top-3 size-4 text-muted" /><input className="input pl-9" placeholder="Tên bác sĩ, chuyên môn…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="input" aria-label="Lọc theo cơ sở" value={branch} onChange={(e) => setBranch(e.target.value)}><option value="">Tất cả cơ sở</option>{BRANCHES.map((b) => <option key={b.id} value={b.id}>{b.shortName}</option>)}</select>
        <select className="input" aria-label="Lọc theo dịch vụ" value={service} onChange={(e) => setService(e.target.value)}><option value="">Tất cả dịch vụ</option>{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      {list.length === 0 ? <EmptyState title="Không tìm thấy bác sĩ phù hợp" hint="Thử bỏ bớt điều kiện lọc." /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d) => (
            <div key={d.id} className="card flex flex-col p-5">
              <div className="flex gap-4"><Avatar name={d.name} className="size-14 text-lg" /><div><p className="font-semibold">{doctorLabel(d)}</p><p className="text-sm text-muted">{d.specialties.join(' · ')}</p><p className="mt-1 text-xs text-primary">{d.years} năm kinh nghiệm</p></div></div>
              <p className="mt-4 flex items-start gap-1.5 text-sm text-muted"><MapPin className="mt-0.5 size-4 shrink-0" />{d.branchIds.map((b) => branchById(b).shortName).join(' · ')}</p>
              <div className="mt-auto flex gap-2 pt-4">
                <Link to={`/bac-si/${d.code}`} className="btn-outline flex-1">Hồ sơ</Link>
                <Link to={`/dat-lich?bacSi=${d.id}&coSo=${d.branchIds[0]}`} className="btn-primary flex-1">Đặt lịch</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DoctorDetail() {
  const { code } = useParams();
  const d = DOCTORS.find((x) => x.code === code);
  if (!d) return <div className="container-page py-10"><EmptyState title="Không tìm thấy bác sĩ" action={<Link className="btn-outline" to="/bac-si">Về danh sách</Link>} /></div>;
  return (
    <div className="container-page py-10">
      <div className="card flex flex-col gap-6 p-6 md:flex-row">
        <Avatar name={d.name} className="size-28 text-3xl" />
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{doctorLabel(d)}</h1>
          <p className="text-muted">{d.specialties.join(' · ')} · {d.years} năm kinh nghiệm</p>
          <p className="mt-4 text-sm leading-relaxed">{d.bio}</p>
          <h2 className="mt-5 flex items-center gap-2 font-semibold"><GraduationCap className="size-4 text-primary" />Quá trình đào tạo</h2>
          <ul className="mt-1 list-disc pl-5 text-sm text-muted">{d.education.map((e) => <li key={e}>{e}</li>)}</ul>
          <h2 className="mt-5 font-semibold">Nơi làm việc</h2>
          <div className="mt-2 flex flex-wrap gap-2">{d.branchIds.map((b) => <Link key={b} to={`/dat-lich?bacSi=${d.id}&coSo=${b}`} className="btn-outline"><CalendarPlus className="size-4" />Đặt lịch tại {branchById(b).shortName}</Link>)}</div>
          <h2 className="mt-5 font-semibold">Dịch vụ thực hiện</h2>
          <div className="mt-2 flex flex-wrap gap-2">{d.serviceIds.map((s) => <Link key={s} to={`/dich-vu/${serviceById(s).code}`} className="chip bg-slate-100 py-1 text-slate-700 hover:bg-primary-soft">{serviceById(s).name}</Link>)}</div>
        </div>
      </div>
    </div>
  );
}

export function ServiceList() {
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const list = SERVICES.filter((s) => s.active && (!cat || s.categoryId === cat) && (!q || norm(s.name + s.short).includes(norm(q))));
  return (
    <div className="container-page py-10">
      <PageHeader title="Dịch vụ khám" subtitle="Hai nhóm dịch vụ: khám bệnh lý da và da liễu thẩm mỹ" />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist">
          {[{ id: '', name: 'Tất cả' }, ...CATEGORIES].map((c) => <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)} className={`rounded-full px-4 py-2 text-sm font-semibold ${cat === c.id ? 'bg-primary text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{c.name}</button>)}
        </div>
        <label className="relative sm:w-72"><span className="sr-only">Tìm dịch vụ</span><Search className="absolute left-3 top-3 size-4 text-muted" /><input className="input pl-9" placeholder="Tìm dịch vụ…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      {list.length === 0 ? <EmptyState title="Không có dịch vụ phù hợp" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <div key={s.id} className="card flex flex-col p-5">
              <span className="chip w-fit bg-slate-100 text-slate-600">{CATEGORIES.find((c) => c.id === s.categoryId)!.name}</span>
              <p className="mt-3 font-semibold">{s.name}</p>
              <p className="mt-1 flex-1 text-sm text-muted">{s.short}</p>
              <div className="mt-4 flex items-center justify-between text-sm"><span className="font-semibold text-primary">{fmtMoney(s.price)}</span><span className="flex items-center gap-1 text-muted"><Clock className="size-3.5" />{s.duration} phút</span></div>
              <div className="mt-4 flex gap-2"><Link to={`/dich-vu/${s.code}`} className="btn-outline flex-1">Chi tiết</Link><Link to={`/dat-lich?dichVu=${s.id}&coSo=${s.branchIds[0]}`} className="btn-primary flex-1">Đặt lịch</Link></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ServiceDetail() {
  const { code } = useParams();
  const s = SERVICES.find((x) => x.code === code);
  if (!s) return <div className="container-page py-10"><EmptyState title="Không tìm thấy dịch vụ" action={<Link className="btn-outline" to="/dich-vu">Về danh sách</Link>} /></div>;
  const doctors = DOCTORS.filter((d) => d.serviceIds.includes(s.id));
  return (
    <div className="container-page grid gap-6 py-10 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <span className="chip bg-primary-soft text-primary-dark">{CATEGORIES.find((c) => c.id === s.categoryId)!.name} · {s.code}</span>
        <h1 className="mt-3 text-3xl font-bold">{s.name}</h1>
        <p className="mt-3 leading-relaxed text-slate-700">{s.description}</p>
        <h2 className="mt-8 text-lg font-semibold">Hướng dẫn trước khi khám</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{s.preparation.map((p) => <li key={p}>{p}</li>)}</ul>
        <h2 className="mt-8 text-lg font-semibold">Bác sĩ thực hiện</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">{doctors.map((d) => <Link key={d.id} to={`/bac-si/${d.code}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-primary"><Avatar name={d.name} className="size-10 text-sm" /><span className="text-sm font-medium">{doctorLabel(d)}</span></Link>)}</div>
      </div>
      <aside className="card h-fit p-6">
        <p className="text-sm text-muted">Giá khám</p>
        <p className="text-3xl font-bold text-primary">{fmtMoney(s.price)}</p>
        <p className="mt-2 flex items-center gap-1.5 text-sm"><Clock className="size-4 text-primary" />Thời lượng {s.duration} phút</p>
        <p className="mt-4 text-sm font-semibold">Cơ sở cung cấp</p>
        <div className="mt-2 space-y-2">{s.branchIds.map((b) => <Link key={b} to={`/dat-lich?dichVu=${s.id}&coSo=${b}`} className="btn-primary w-full">Đặt lịch tại {branchById(b).shortName}</Link>)}</div>
        <p className="mt-3 text-xs text-muted">Giá như nhau tại các cơ sở. Giá được chốt tại thời điểm đặt lịch.</p>
      </aside>
    </div>
  );
}

export function PriceList() {
  return (
    <div className="container-page py-10">
      <PageHeader title="Bảng giá khám" subtitle="Giá phí khám chuyên khoa, áp dụng như nhau tại hai cơ sở (VND)" />
      {CATEGORIES.map((c) => (
        <div key={c.id} className="card mb-6 overflow-x-auto">
          <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">{c.name}</h2>
          <table className="w-full min-w-[560px]">
            <thead className="bg-slate-50"><tr><th className="th">Mã</th><th className="th">Dịch vụ</th><th className="th">Thời lượng</th><th className="th">Cơ sở</th><th className="th text-right">Giá khám</th></tr></thead>
            <tbody>
              {SERVICES.filter((s) => s.categoryId === c.id).map((s) => (
                <tr key={s.id} className="border-t border-slate-100"><td className="td text-muted">{s.code}</td><td className="td font-medium"><Link to={`/dich-vu/${s.code}`} className="hover:text-primary">{s.name}</Link></td><td className="td">{s.duration} phút</td><td className="td text-muted">{s.branchIds.map((b) => branchById(b).shortName).join(', ')}</td><td className="td text-right font-semibold text-primary">{fmtMoney(s.price)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <p className="text-sm text-muted">Phí khám chưa bao gồm thủ thuật, xét nghiệm hoặc thuốc (nếu có chỉ định).</p>
    </div>
  );
}
