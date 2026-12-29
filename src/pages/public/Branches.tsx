import { Link, useParams } from 'react-router-dom';
import { Building2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { BRANCHES, DOCTORS, SERVICES, doctorLabel } from '../../data/catalog';
import type { Branch } from '../../data/types';
import { EmptyState, PageHeader } from '../../components/ui';
import { dowName, fmtDate, fmtMoney } from '../../lib/time';

export function hoursSummary(b: Branch) {
  const wd = b.workingHours[1]?.[0];
  const sat = b.workingHours[6]?.[0];
  const sun = b.workingHours[0]?.[0];
  return `T2–T6: ${wd?.join('–')} · T7: ${sat ? sat.join('–') : 'nghỉ'} · CN: ${sun ? sun.join('–') : 'nghỉ'}`;
}

export function BranchList() {
  return (
    <div className="container-page py-10">
      <PageHeader title="Hệ thống cơ sở" subtitle="Bệnh viện giả định có hai cơ sở; hồ sơ bệnh nhân dùng chung" />
      <div className="grid gap-6 md:grid-cols-2">
        {BRANCHES.map((b) => (
          <div key={b.id} className="card p-6">
            <div className="flex items-center gap-3"><div className="rounded-xl bg-primary-soft p-3 text-primary"><Building2 className="size-6" /></div><h2 className="text-lg font-semibold">{b.shortName}</h2></div>
            <p className="mt-3 text-sm text-muted">{b.description}</p>
            <div className="mt-4 space-y-2 text-sm">
              <p className="flex gap-2"><MapPin className="size-4 text-primary" />{b.address}</p>
              <p className="flex gap-2"><Clock className="size-4 text-primary" />{hoursSummary(b)}</p>
              <p className="flex gap-2"><Phone className="size-4 text-primary" />{b.hotline}</p>
            </div>
            <div className="mt-5 flex gap-2">
              <Link to={`/co-so/${b.code}`} className="btn-outline">Chi tiết</Link>
              <Link to={`/dat-lich?coSo=${b.id}`} className="btn-primary">Đặt lịch tại cơ sở này</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BranchDetail() {
  const { code } = useParams();
  const b = BRANCHES.find((x) => x.code === code);
  if (!b) return <div className="container-page py-10"><EmptyState title="Không tìm thấy cơ sở" action={<Link to="/co-so" className="btn-outline">Về danh sách</Link>} /></div>;
  const doctors = DOCTORS.filter((d) => d.branchIds.includes(b.id));
  const services = SERVICES.filter((s) => s.branchIds.includes(b.id));
  return (
    <div className="container-page py-10">
      <PageHeader title={b.name} subtitle={b.description} actions={<Link to={`/dat-lich?coSo=${b.id}`} className="btn-primary">Đặt lịch tại cơ sở này</Link>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-1">
          <h2 className="font-semibold">Thông tin liên hệ</h2>
          <div className="mt-3 space-y-2 text-sm">
            <p className="flex gap-2"><MapPin className="size-4 text-primary" />{b.address}</p>
            <p className="flex gap-2"><Phone className="size-4 text-primary" />{b.hotline}</p>
            <p className="flex gap-2"><Mail className="size-4 text-primary" />{b.email}</p>
          </div>
          <h2 className="mt-6 font-semibold">Giờ hoạt động</h2>
          <table className="mt-2 w-full text-sm"><tbody>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => <tr key={d} className="border-b border-slate-100"><td className="py-1.5 text-muted">{dowName(d)}</td><td className="py-1.5 text-right font-medium">{b.workingHours[d]?.map((r) => r.join('–')).join(', ') ?? 'Nghỉ'}</td></tr>)}
          </tbody></table>
          <h2 className="mt-6 font-semibold">Ngày nghỉ lễ</h2>
          <ul className="mt-2 text-sm">{b.holidays.map((h) => <li key={h.date}>{fmtDate(h.date)} – {h.name}</li>)}</ul>
          <h2 className="mt-6 font-semibold">Phòng khám</h2>
          <p className="mt-1 text-sm text-muted">{b.rooms.map((r) => r.name).join(', ')}</p>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <h2 className="font-semibold">Bác sĩ làm việc tại cơ sở ({doctors.length})</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {doctors.map((d) => <Link key={d.id} to={`/bac-si/${d.code}`} className="rounded-xl border border-slate-200 px-4 py-3 text-sm hover:border-primary"><p className="font-semibold">{doctorLabel(d)}</p><p className="text-muted">{d.specialties.join(' · ')}{d.branchIds.length > 1 && ' · Làm cả 2 cơ sở'}</p></Link>)}
            </div>
          </div>
          <div className="card p-6">
            <h2 className="font-semibold">Dịch vụ cung cấp ({services.length})</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {services.map((s) => <Link key={s.id} to={`/dich-vu/${s.code}`} className="flex justify-between py-2.5 text-sm hover:text-primary"><span>{s.name}</span><span className="text-muted">{s.duration} phút · {fmtMoney(s.price)}</span></Link>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
