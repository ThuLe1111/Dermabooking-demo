import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CalendarPlus, FlaskConical, LogOut, Menu, Phone, X } from 'lucide-react';
import { BRANCHES, ROLE_LABEL } from '../data/catalog';
import { useStore } from '../store';
import { fmtDateTime } from '../lib/time';

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="DermaBooking – Trang chủ">
      <svg viewBox="0 0 32 32" className="size-9" aria-hidden><rect width="32" height="32" rx="9" fill="#0F766E" /><path d="M10 9h6.5a7 7 0 0 1 0 14H10z" fill="none" stroke="#fff" strokeWidth="3" /><circle cx="16.5" cy="16" r="2" fill="#5EEAD4" /></svg>
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>Derma<span className="text-secondary">Booking</span></span>
    </Link>
  );
}

export function DemoBanner() {
  const { reset } = useStore();
  return (
    <div className="bg-amber-50 text-amber-900">
      <div className="container-page flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs">
        <span className="flex items-center gap-1.5"><FlaskConical className="size-3.5" /> <b>Bản demo giao diện</b> – dữ liệu giả lập lưu trên trình duyệt, chưa kết nối backend/CSDL thật.</span>
        <button className="font-semibold underline underline-offset-2" onClick={() => { if (confirm('Khôi phục toàn bộ dữ liệu demo ban đầu?')) reset(); }}>Đặt lại dữ liệu demo</button>
      </div>
    </div>
  );
}

export function NotificationBell() {
  const { notifications, user, markRead, markAllRead } = useStore();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  if (!user) return null;
  const mine = notifications.filter((n) => n.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = mine.filter((n) => !n.read).length;
  return (
    <div className="relative">
      <button className="btn-ghost relative px-2.5" onClick={() => setOpen(!open)} aria-label={`Thông báo, ${unread} chưa đọc`} aria-expanded={open}>
        <Bell className="size-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <span className="font-semibold">Thông báo</span>
            {unread > 0 && <button className="text-xs font-semibold text-primary" onClick={markAllRead}>Đánh dấu tất cả đã đọc</button>}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {mine.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">Chưa có thông báo</p>}
            {mine.slice(0, 20).map((n) => (
              <button key={n.id} className={`block w-full border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50 ${n.read ? '' : 'bg-teal-50/60'}`}
                onClick={() => { markRead(n.id); setOpen(false); if (n.link) nav(n.link); }}>
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="mt-0.5 text-xs text-muted">{n.body}</p>
                <p className="mt-1 text-[11px] text-slate-400">{fmtDateTime(n.createdAt)}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const NAV = [
  { to: '/gioi-thieu', label: 'Giới thiệu' },
  { to: '/co-so', label: 'Cơ sở' },
  { to: '/bac-si', label: 'Bác sĩ' },
  { to: '/dich-vu', label: 'Dịch vụ' },
  { to: '/bang-gia', label: 'Bảng giá' },
  { to: '/huong-dan', label: 'Hướng dẫn' },
];

export function portalHome(role?: string) {
  if (role === 'RECEPTIONIST' || role === 'DOCTOR') return '/staff';
  if (role === 'BRANCH_ADMIN' || role === 'SUPER_ADMIN') return '/admin';
  return '/tai-khoan';
}

export function PublicLayout() {
  const { user, logout } = useStore();
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Logo />
          <nav className="hidden items-center gap-1 whitespace-nowrap xl:flex" aria-label="Điều hướng chính">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'text-primary' : 'text-slate-600 hover:text-ink'}`}>{n.label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-1">
            <NotificationBell />
            {user ? (
              <>
                <Link to={portalHome(user.role)} className="btn-ghost hidden sm:inline-flex">{user.name.split(' ').slice(-2).join(' ')} · {ROLE_LABEL[user.role]}</Link>
                <button className="btn-ghost px-2.5" onClick={logout} aria-label="Đăng xuất"><LogOut className="size-4" /></button>
              </>
            ) : (
              <Link to={`/dang-nhap?next=${encodeURIComponent(loc.pathname + loc.search)}`} className="btn-ghost">Đăng nhập</Link>
            )}
            <Link to="/dat-lich" className="btn-primary hidden sm:inline-flex"><CalendarPlus className="size-4" />Đặt lịch khám</Link>
            <button className="btn-ghost px-2.5 xl:hidden" onClick={() => setMenu(!menu)} aria-label="Mở menu" aria-expanded={menu}>{menu ? <X className="size-5" /> : <Menu className="size-5" />}</button>
          </div>
        </div>
        {menu && (
          <nav className="border-t border-slate-200 bg-white xl:hidden" onClick={() => setMenu(false)}>
            <div className="container-page flex flex-col py-2">
              {NAV.map((n) => <NavLink key={n.to} to={n.to} className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-slate-50">{n.label}</NavLink>)}
              <Link to="/dat-lich" className="btn-primary mt-2">Đặt lịch khám</Link>
            </div>
          </nav>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-16 bg-slate-900 text-slate-300">
      <div className="container-page grid gap-8 py-12 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo light />
          <p className="mt-3 text-sm text-slate-400">Website đặt lịch khám chuyên khoa Da liễu của bệnh viện giả định có hai cơ sở. Sản phẩm đồ án – không phải cơ sở y tế thật.</p>
        </div>
        {BRANCHES.map((b) => (
          <div key={b.id}>
            <p className="font-semibold text-white">{b.shortName}</p>
            <p className="mt-2 text-sm">{b.address}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm"><Phone className="size-3.5" /> {b.hotline}</p>
          </div>
        ))}
        <div>
          <p className="font-semibold text-white">Liên kết</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link to="/bang-gia" className="hover:text-white">Bảng giá</Link></li>
            <li><Link to="/huong-dan" className="hover:text-white">Hướng dẫn đặt lịch</Link></li>
            <li><Link to="/dang-nhap" className="hover:text-white">Tài khoản demo</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">© 2026 DermaBooking · Đồ án Project 3 · Dữ liệu hoàn toàn giả lập</div>
    </footer>
  );
}

export interface SideItem { to: string; label: string; icon: ReactNode; end?: boolean }

export function PortalLayout({ items, title }: { items: SideItem[]; title: string }) {
  const { user, logout } = useStore();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const current = items.find((i) => (i.end ? loc.pathname === i.to : loc.pathname.startsWith(i.to)));
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <div className="flex flex-1">
        <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-200 bg-white transition lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex h-16 items-center border-b border-slate-100 px-5"><Logo /></div>
          <p className="px-5 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</p>
          <nav className="space-y-0.5 px-3" onClick={() => setOpen(false)}>
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-primary-soft text-primary-dark' : 'text-slate-600 hover:bg-slate-50 hover:text-ink'}`}>
                {i.icon}{i.label}
              </NavLink>
            ))}
          </nav>
          <div className="absolute inset-x-0 bottom-0 border-t border-slate-100 p-4 text-sm">
            <p className="font-semibold">{user?.name}</p>
            <p className="text-xs text-muted">{user && ROLE_LABEL[user.role]}</p>
            <div className="mt-3 flex gap-2">
              <Link to="/" className="btn-outline flex-1 px-2 py-1.5 text-xs">Website</Link>
              <button onClick={logout} className="btn-outline flex-1 px-2 py-1.5 text-xs"><LogOut className="size-3.5" />Đăng xuất</button>
            </div>
          </div>
        </aside>
        {open && <div className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden" onClick={() => setOpen(false)} />}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
            <div className="flex items-center gap-2 text-sm">
              <button className="btn-ghost px-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Mở menu"><Menu className="size-5" /></button>
              <nav aria-label="Breadcrumb" className="text-muted">{title} <span className="mx-1">/</span> <span className="font-semibold text-ink">{current?.label}</span></nav>
            </div>
            <NotificationBell />
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
        </div>
      </div>
    </div>
  );
}
