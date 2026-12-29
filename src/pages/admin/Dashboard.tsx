import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BRANCHES, DOCTORS, SERVICES, branchById } from '../../data/catalog';
import type { AppointmentStatus } from '../../data/types';
import { STATUS_LABEL, useStore } from '../../store';
import { addDays, fmtDate, fmtMoney, todayVN } from '../../lib/time';
import { shiftsOn } from '../../lib/scheduling';
import { EmptyState, PageHeader } from '../../components/ui';
import { BranchSelect, useScopeBranches } from '../staff/Reception';

const STATUS_COLOR: Record<AppointmentStatus, string> = { PENDING_PAYMENT: '#D97706', CONFIRMED: '#0EA5A4', CHECKED_IN: '#7C3AED', IN_PROGRESS: '#0F766E', COMPLETED: '#16A34A', CANCELLED: '#94A3B8', EXPIRED: '#CBD5E1', NO_SHOW: '#DC2626' };
const BRANCH_COLOR = ['#0F766E', '#0EA5A4'];

export default function Dashboard() {
  const { appointments, user } = useStore();
  const scope = useScopeBranches();
  const isSuper = user?.role === 'SUPER_ADMIN';
  const [branchId, setBranchId] = useState(isSuper ? '' : scope[0]?.id ?? '');
  const [days, setDays] = useState(30);
  const [doctorId, setDoctorId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const today = todayVN();
  const from = addDays(today, -days + 1);
  const scopeIds = scope.map((b) => b.id);

  const rows = useMemo(() => appointments.filter((a) => scopeIds.includes(a.branchId) && (!branchId || a.branchId === branchId) && (!doctorId || a.doctorId === doctorId) && (!serviceId || a.serviceId === serviceId) && a.start.slice(0, 10) >= from && a.start.slice(0, 10) <= today), [appointments, branchId, doctorId, serviceId, from, today, scopeIds]);
  const by = (s: AppointmentStatus) => rows.filter((a) => a.status === s).length;
  const completed = by('COMPLETED');
  const cancelled = by('CANCELLED');
  const finished = rows.filter((a) => ['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(a.status)).length;
  // Doanh thu: giao dịch đã thanh toán (trừ khoản hoàn – bản demo chưa có hoàn tiền thực)
  const revenue = rows.filter((a) => a.paymentStatus === 'PAID').reduce((s, a) => s + a.price, 0);
  const todayCount = appointments.filter((a) => scopeIds.includes(a.branchId) && (!branchId || a.branchId === branchId) && a.start.startsWith(today) && a.status !== 'CANCELLED').length;

  const kpis: [string, string | number][] = [
    ['Tổng lượt đặt', rows.length], ['Lịch hôm nay', todayCount], ['Đã xác nhận', by('CONFIRMED')], ['Đã check-in', by('CHECKED_IN') + by('IN_PROGRESS')],
    ['Hoàn thành', completed], ['Đã hủy', cancelled], ['Không đến', by('NO_SHOW')], ['Doanh thu phí khám', fmtMoney(revenue)],
    ['Tỷ lệ hoàn thành', finished ? `${Math.round((completed / finished) * 100)}%` : '—'], ['Tỷ lệ hủy', rows.length ? `${Math.round((cancelled / rows.length) * 100)}%` : '—'],
  ];

  const trend = Array.from({ length: days }, (_, i) => addDays(from, i)).map((d) => {
    const item: Record<string, string | number> = { date: fmtDate(d).slice(0, 5) };
    (branchId ? [branchById(branchId)] : scope).forEach((b) => { item[b.shortName] = rows.filter((a) => a.branchId === b.id && a.start.startsWith(d)).length; });
    return item;
  });
  const statusData = (Object.keys(STATUS_LABEL) as AppointmentStatus[]).map((s) => ({ name: STATUS_LABEL[s], value: by(s), color: STATUS_COLOR[s] })).filter((x) => x.value > 0);
  const compare = BRANCHES.map((b) => {
    const r = appointments.filter((a) => a.branchId === b.id && a.start.slice(0, 10) >= from && a.start.slice(0, 10) <= today);
    return { name: b.shortName, 'Lượt khám hoàn thành': r.filter((a) => a.status === 'COMPLETED').length, 'Doanh thu (triệu đ)': Math.round(r.filter((a) => a.paymentStatus === 'PAID').reduce((s, a) => s + a.price, 0) / 100000) / 10 };
  });
  const top = SERVICES.map((s) => ({ name: s.name.replace('Tư vấn ', '').replace('Khám ', ''), value: rows.filter((a) => a.serviceId === s.id && a.status !== 'CANCELLED').length })).sort((a, b) => b.value - a.value).slice(0, 6);
  const byDoctor = DOCTORS.map((d) => ({ name: d.name.split(' ').slice(-2).join(' '), value: rows.filter((a) => a.doctorId === d.id && a.status === 'COMPLETED').length })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  const followUp = rows.filter((a) => a.parentId).length;
  // Công suất: phút đã đặt / phút làm việc của ca trong khoảng thời gian
  let capacity = 0;
  for (let i = 0; i < days; i++) shiftsOn(addDays(from, i)).filter((s) => (!branchId ? scopeIds.includes(s.branchId) : s.branchId === branchId) && (!doctorId || s.doctorId === doctorId)).forEach((s) => { capacity += (Number(s.end.slice(0, 2)) * 60 + Number(s.end.slice(3))) - (Number(s.start.slice(0, 2)) * 60 + Number(s.start.slice(3))); });
  const used = rows.filter((a) => ['COMPLETED', 'CHECKED_IN', 'IN_PROGRESS', 'CONFIRMED', 'NO_SHOW'].includes(a.status)).reduce((s, a) => s + a.duration, 0);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`${isSuper ? 'Toàn bệnh viện' : 'Cơ sở phụ trách'} · ${fmtDate(from)} – ${fmtDate(today)}`} />
      <div className="card mb-6 flex flex-wrap items-center gap-3 p-4">
        <BranchSelect value={branchId} onChange={setBranchId} allowAll={isSuper} />
        <select className="input w-auto" aria-label="Khoảng thời gian" value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>7 ngày</option><option value={14}>14 ngày</option><option value={30}>30 ngày</option></select>
        <select className="input w-auto" aria-label="Bác sĩ" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}><option value="">Tất cả bác sĩ</option>{DOCTORS.filter((d) => d.branchIds.some((b) => scopeIds.includes(b))).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <select className="input w-auto" aria-label="Dịch vụ" value={serviceId} onChange={(e) => setServiceId(e.target.value)}><option value="">Tất cả dịch vụ</option>{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {kpis.map(([k, v]) => <div key={k} className="card p-4"><p className="text-xs text-muted">{k}</p><p className="mt-1 break-words text-lg font-bold text-ink sm:text-xl">{v}</p></div>)}
      </div>
      {rows.length === 0 ? <div className="mt-6"><EmptyState title="Không có dữ liệu trong khoảng lọc" /></div> : (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <Chart title="Lượt đặt khám theo ngày">
            <LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" /><XAxis dataKey="date" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Legend />
              {(branchId ? [branchById(branchId)] : scope).map((b, i) => <Line key={b.id} type="monotone" dataKey={b.shortName} stroke={BRANCH_COLOR[i % 2]} strokeWidth={2} dot={false} />)}
            </LineChart>
          </Chart>
          <Chart title="Phân bố trạng thái lịch hẹn">
            <PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>{statusData.map((d) => <Cell key={d.name} fill={d.color} />)}</Pie><Tooltip /><Legend /></PieChart>
          </Chart>
          {isSuper && <Chart title="So sánh hai cơ sở (lượt hoàn thành, doanh thu)">
            <BarChart data={compare}><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={11} /><Tooltip /><Legend /><Bar dataKey="Lượt khám hoàn thành" fill="#0F766E" radius={[6, 6, 0, 0]} /><Bar dataKey="Doanh thu (triệu đ)" fill="#5EEAD4" radius={[6, 6, 0, 0]} /></BarChart>
          </Chart>}
          <Chart title="Top dịch vụ được đặt nhiều">
            <BarChart data={top} layout="vertical" margin={{ left: 40 }}><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" /><XAxis type="number" allowDecimals={false} fontSize={11} /><YAxis type="category" dataKey="name" fontSize={11} width={120} /><Tooltip /><Bar dataKey="value" name="Lượt đặt" fill="#0EA5A4" radius={[0, 6, 6, 0]} /></BarChart>
          </Chart>
          <Chart title="Lượt khám hoàn thành theo bác sĩ">
            <BarChart data={byDoctor}><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" /><XAxis dataKey="name" fontSize={10} interval={0} angle={-20} textAnchor="end" height={50} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="value" name="Hoàn thành" fill="#0F766E" radius={[6, 6, 0, 0]} /></BarChart>
          </Chart>
          <div className="card grid grid-cols-2 gap-4 p-5">
            <div><p className="text-sm text-muted">Tỷ lệ tái khám</p><p className="text-3xl font-bold text-primary">{rows.length ? `${((followUp / rows.length) * 100).toFixed(1)}%` : '—'}</p><p className="text-xs text-muted">{followUp} lịch tái khám / {rows.length} lượt đặt</p></div>
            <div><p className="text-sm text-muted">Công suất sử dụng</p><p className="text-3xl font-bold text-primary">{capacity ? `${Math.round((used / capacity) * 100)}%` : '—'}</p><p className="text-xs text-muted">{Math.round(used / 60)} giờ đặt / {Math.round(capacity / 60)} giờ ca làm việc</p></div>
            <p className="col-span-2 text-xs text-muted">Doanh thu chỉ tính lịch đã thanh toán; lượt hoàn thành chỉ tính trạng thái COMPLETED (BR14).</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Chart({ title, children }: { title: string; children: React.ReactElement }) {
  return <div className="card p-5"><h2 className="mb-4 font-semibold">{title}</h2><div className="h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></div>;
}

