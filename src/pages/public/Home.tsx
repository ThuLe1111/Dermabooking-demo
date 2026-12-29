import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, CalendarCheck, ChevronDown, Clock, MapPin, Phone, ShieldCheck, Sparkles, Stethoscope, UserRoundCheck } from 'lucide-react';
import { BRANCHES, CATEGORIES, DOCTORS, SERVICES, doctorLabel } from '../../data/catalog';
import { Avatar } from '../../components/ui';
import { fmtMoney } from '../../lib/time';
import { hoursSummary } from './Branches';

const FAQ = [
  ['Tôi có cần đăng nhập để đặt lịch không?', 'Bạn có thể xem lịch trống mà không cần đăng nhập, nhưng phải đăng nhập trước khi xác nhận đặt lịch.'],
  ['Tôi có thể đặt lịch cho người thân?', 'Có. Một tài khoản quản lý được hồ sơ bản thân và nhiều hồ sơ người thân như con, bố mẹ.'],
  ['Tôi có thể đổi hoặc hủy lịch không?', 'Bạn tự đổi hoặc hủy được khi còn ít nhất 2 giờ trước giờ khám. Sau thời điểm đó vui lòng gọi hotline của cơ sở.'],
  ['Không chọn bác sĩ thì ai sẽ khám cho tôi?', 'Hệ thống tự phân công bác sĩ phù hợp với dịch vụ, còn trống lịch và ít lượt khám nhất trong ngày.'],
  ['Thanh toán như thế nào?', 'Bản hiện tại hỗ trợ thanh toán tại quầy khi đến khám. Thanh toán online qua cổng Sandbox đang được phát triển.'],
];

export default function Home() {
  const nav = useNavigate();
  const [q, setQ] = useState({ branchId: BRANCHES[0].id, serviceId: '' });
  const [faq, setFaq] = useState<number | null>(0);
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-50 via-white to-cyan-50">
        <div className="container-page grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <span className="chip bg-primary-soft text-primary-dark"><Sparkles className="size-3.5" />Chuyên khoa Da liễu · 2 cơ sở</span>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Đặt lịch khám Da liễu <span className="text-primary">nhanh, đúng bác sĩ, đúng giờ</span></h1>
            <p className="mt-4 max-w-xl text-lg text-muted">Chọn cơ sở, dịch vụ và khung giờ còn trống theo thời gian thực. Không phải xếp hàng chờ lấy số.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/dat-lich" className="btn-primary px-6 py-3 text-base">Đặt lịch khám <ArrowRight className="size-4" /></Link>
              <Link to="/bac-si" className="btn-outline px-6 py-3 text-base">Tìm bác sĩ</Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[[`${DOCTORS.length}`, 'Bác sĩ'], [`${SERVICES.length}`, 'Dịch vụ'], ['2', 'Cơ sở']].map(([n, l]) => (
                <div key={l}><dt className="text-sm text-muted">{l}</dt><dd className="text-2xl font-bold text-primary">{n}</dd></div>
              ))}
            </dl>
          </div>
          <form className="card p-6 shadow-lg" onSubmit={(e) => { e.preventDefault(); nav(`/dat-lich?coSo=${q.branchId}${q.serviceId ? `&dichVu=${q.serviceId}` : ''}`); }}>
            <h2 className="text-lg font-semibold">Đặt lịch nhanh</h2>
            <p className="mb-4 text-sm text-muted">Chọn cơ sở và dịch vụ để xem giờ khám còn trống</p>
            <label className="label" htmlFor="qb">Cơ sở khám</label>
            <select id="qb" className="input" value={q.branchId} onChange={(e) => setQ({ branchId: e.target.value, serviceId: '' })}>
              {BRANCHES.map((b) => <option key={b.id} value={b.id}>{b.shortName}</option>)}
            </select>
            <label className="label mt-4" htmlFor="qs">Dịch vụ</label>
            <select id="qs" className="input" value={q.serviceId} onChange={(e) => setQ({ ...q, serviceId: e.target.value })}>
              <option value="">— Chọn dịch vụ —</option>
              {CATEGORIES.map((c) => (
                <optgroup key={c.id} label={c.name}>
                  {SERVICES.filter((s) => s.categoryId === c.id && s.branchIds.includes(q.branchId)).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration} phút</option>)}
                </optgroup>
              ))}
            </select>
            <button className="btn-primary mt-5 w-full py-3">Xem lịch trống</button>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5 text-primary" />Lịch trống được kiểm tra lại ngay trước khi xác nhận</p>
          </form>
        </div>
      </section>

      <section className="container-page py-14">
        <SectionTitle title="Hai cơ sở khám" sub="Chọn cơ sở thuận tiện nhất – hồ sơ bệnh nhân dùng chung cả hai cơ sở" />
        <div className="grid gap-6 md:grid-cols-2">
          {BRANCHES.map((b, i) => (
            <Link key={b.id} to={`/co-so/${b.code}`} className="card group overflow-hidden transition hover:shadow-md">
              <div className={`h-32 bg-gradient-to-r ${i === 0 ? 'from-teal-600 to-cyan-500' : 'from-cyan-600 to-sky-500'} p-5 text-white`}>
                <Building2 className="size-8 opacity-80" />
                <p className="mt-3 text-xl font-semibold">{b.shortName}</p>
              </div>
              <div className="space-y-2 p-5 text-sm">
                <p className="flex gap-2"><MapPin className="size-4 shrink-0 text-primary" />{b.address}</p>
                <p className="flex gap-2"><Clock className="size-4 shrink-0 text-primary" />{hoursSummary(b)}</p>
                <p className="flex gap-2"><Phone className="size-4 shrink-0 text-primary" />{b.hotline}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page">
          <SectionTitle title="Dịch vụ nổi bật" sub="Mỗi dịch vụ có thời lượng khám riêng – hệ thống tính khung giờ chính xác theo thời lượng" link={{ to: '/dich-vu', label: 'Tất cả dịch vụ' }} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.filter((s) => s.featured).map((s) => (
              <Link key={s.id} to={`/dich-vu/${s.code}`} className="card p-5 transition hover:border-primary hover:shadow-md">
                <span className="chip bg-slate-100 text-slate-600">{CATEGORIES.find((c) => c.id === s.categoryId)!.name}</span>
                <p className="mt-3 font-semibold">{s.name}</p>
                <p className="mt-1 text-sm text-muted">{s.short}</p>
                <div className="mt-4 flex justify-between text-sm"><span className="font-semibold text-primary">{fmtMoney(s.price)}</span><span className="text-muted">{s.duration} phút</span></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <SectionTitle title="Đội ngũ bác sĩ" sub="Bác sĩ chuyên khoa Da liễu, có bác sĩ làm việc tại cả hai cơ sở" link={{ to: '/bac-si', label: 'Xem tất cả' }} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DOCTORS.filter((d) => d.featured).map((d) => (
            <Link key={d.id} to={`/bac-si/${d.code}`} className="card p-5 text-center transition hover:shadow-md">
              <Avatar name={d.name} className="mx-auto size-20 text-xl" />
              <p className="mt-3 font-semibold">{doctorLabel(d)}</p>
              <p className="text-sm text-muted">{d.specialties.join(' · ')}</p>
              <p className="mt-2 text-xs text-primary">{d.years} năm kinh nghiệm</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-primary py-14 text-white">
        <div className="container-page">
          <h2 className="text-2xl font-bold">Đặt lịch trong 4 bước</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-4">
            {[[Building2, 'Chọn cơ sở & dịch vụ'], [Stethoscope, 'Chọn bác sĩ hoặc để hệ thống phân công'], [CalendarCheck, 'Chọn ngày và giờ còn trống'], [UserRoundCheck, 'Xác nhận hồ sơ, nhận mã lịch hẹn']].map(([Icon, t], i) => {
              const I = Icon as typeof Building2;
              return (
                <div key={i} className="rounded-2xl bg-white/10 p-5">
                  <span className="text-sm font-semibold text-teal-200">Bước {i + 1}</span>
                  <I className="mt-2 size-7" />
                  <p className="mt-2 font-semibold">{t as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-page grid gap-10 py-14 lg:grid-cols-2">
        <div>
          <SectionTitle title="Vì sao chọn chúng tôi" />
          <ul className="space-y-4">
            {[['Đúng giờ', 'Khung giờ tính theo thời lượng từng dịch vụ, hạn chế chờ đợi.'], ['Hồ sơ liên thông', 'Một mã bệnh nhân dùng chung hai cơ sở, xem lại kết quả và lịch tái khám.'], ['Bảo mật dữ liệu y tế', 'Chỉ bác sĩ phụ trách được xem nội dung khám; quản trị viên không mặc nhiên có quyền.'], ['Nhắc lịch tự động', 'Nhắc trước 24 giờ và 2 giờ, nhắc lịch tái khám theo hẹn của bác sĩ.']].map(([t, d]) => (
              <li key={t} className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="font-semibold">{t}</p><p className="text-sm text-muted">{d}</p></div></li>
            ))}
          </ul>
        </div>
        <div>
          <SectionTitle title="Câu hỏi thường gặp" />
          <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {FAQ.map(([q2, a], i) => (
              <div key={q2}>
                <button className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold" aria-expanded={faq === i} onClick={() => setFaq(faq === i ? null : i)}>
                  {q2}<ChevronDown className={`size-4 shrink-0 transition ${faq === i ? 'rotate-180' : ''}`} />
                </button>
                {faq === i && <p className="px-5 pb-4 text-sm text-muted">{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function SectionTitle({ title, sub, link }: { title: string; sub?: string; link?: { to: string; label: string } }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div><h2 className="text-2xl font-bold tracking-tight">{title}</h2>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
      {link && <Link to={link.to} className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-primary sm:flex">{link.label}<ArrowRight className="size-4" /></Link>}
    </div>
  );
}
