import type { ReactNode } from 'react';
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Building2, CalendarDays, CalendarPlus, ClipboardList, LayoutDashboard, ListOrdered, QrCode, Settings, Stethoscope, Users, Sparkles } from 'lucide-react';
import type { Role } from './data/types';
import { useStore } from './store';
import { PortalLayout, PublicLayout, type SideItem } from './components/layouts';
import { EmptyState } from './components/ui';
import Home from './pages/public/Home';
import { BranchDetail, BranchList } from './pages/public/Branches';
import { DoctorDetail, DoctorList, PriceList, ServiceDetail, ServiceList } from './pages/public/Catalog';
import { About, Guide } from './pages/public/Info';
import Login from './pages/public/Login';
import Booking, { BookingSuccess } from './pages/public/Booking';
import MyAppointments, { AppointmentDetail, FollowUps, NotificationsPage, Payments, Results } from './pages/account/Appointments';
import Profiles from './pages/account/Profiles';
import { CheckIn, CounterBooking, Queue, StaffAppointments } from './pages/staff/Reception';
import { DoctorToday, Examination, MySchedule, StaffHome } from './pages/staff/Doctor';
import Dashboard from './pages/admin/Dashboard';
import { AdminAppointments, BranchesAdmin, DoctorsAdmin, Schedules, ServicesAdmin, SettingsPage } from './pages/admin/Manage';

function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useStore();
  const loc = useLocation();
  if (!user) return <Navigate to={`/dang-nhap?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (!roles.includes(user.role)) return <div className="container-page py-16"><EmptyState title="Bạn không có quyền truy cập trang này" hint="Trang này dành cho vai trò khác. Hãy đăng nhập bằng tài khoản phù hợp." action={<Link to="/dang-nhap" className="btn-outline">Đổi tài khoản</Link>} /></div>;
  return <>{children}</>;
}

const ACCOUNT_TABS = [['/tai-khoan', 'Lịch hẹn', true], ['/tai-khoan/ho-so', 'Hồ sơ'], ['/tai-khoan/ket-qua', 'Kết quả khám'], ['/tai-khoan/tai-kham', 'Tái khám'], ['/tai-khoan/thanh-toan', 'Thanh toán'], ['/tai-khoan/thong-bao', 'Thông báo']] as const;

function AccountLayout() {
  return (
    <div className="container-page py-8">
      <nav className="-mx-1 mb-6 flex gap-1 overflow-x-auto px-1 pb-1" aria-label="Tài khoản">
        {ACCOUNT_TABS.map(([to, label, end]) => <NavLink key={to} to={to} end={!!end} className={({ isActive }) => `shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${isActive ? 'bg-primary text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-ink'}`}>{label}</NavLink>)}
      </nav>
      <Outlet />
    </div>
  );
}

function StaffLayout() {
  const { user } = useStore();
  const i = (I: typeof Users) => <I className="size-4" />;
  const items: SideItem[] = user?.role === 'DOCTOR'
    ? [{ to: '/staff', label: 'Tổng quan', icon: i(LayoutDashboard), end: true }, { to: '/staff/kham', label: 'Bệnh nhân hôm nay', icon: i(Stethoscope) }, { to: '/staff/lich-lam-viec', label: 'Lịch làm việc', icon: i(CalendarDays) }, { to: '/staff/hang-doi', label: 'Hàng đợi', icon: i(ListOrdered) }]
    : [{ to: '/staff', label: 'Tổng quan', icon: i(LayoutDashboard), end: true }, { to: '/staff/lich-hen', label: 'Lịch hẹn', icon: i(ClipboardList) }, { to: '/staff/check-in', label: 'Check-in', icon: i(QrCode) }, { to: '/staff/dat-lich', label: 'Đặt lịch tại quầy', icon: i(CalendarPlus) }, { to: '/staff/hang-doi', label: 'Hàng đợi', icon: i(ListOrdered) }];
  return <PortalLayout title="Staff Portal" items={items} />;
}

function AdminLayout() {
  const i = (I: typeof Users) => <I className="size-4" />;
  const items: SideItem[] = [
    { to: '/admin', label: 'Dashboard', icon: i(LayoutDashboard), end: true }, { to: '/admin/lich-hen', label: 'Lịch hẹn', icon: i(ClipboardList) },
    { to: '/admin/lich-lam-viec', label: 'Lịch làm việc', icon: i(CalendarDays) }, { to: '/admin/bac-si', label: 'Bác sĩ', icon: i(Stethoscope) },
    { to: '/admin/dich-vu', label: 'Dịch vụ & giá', icon: i(Sparkles) }, { to: '/admin/co-so', label: 'Cơ sở & phòng', icon: i(Building2) },
    { to: '/admin/cau-hinh', label: 'Cấu hình', icon: i(Settings) },
  ];
  return <PortalLayout title="Admin Portal" items={items} />;
}

export default function App() {
  const STAFF: Role[] = ['RECEPTIONIST', 'DOCTOR'];
  const ADMIN: Role[] = ['BRANCH_ADMIN', 'SUPER_ADMIN'];
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="gioi-thieu" element={<About />} />
          <Route path="huong-dan" element={<Guide />} />
          <Route path="co-so" element={<BranchList />} />
          <Route path="co-so/:code" element={<BranchDetail />} />
          <Route path="bac-si" element={<DoctorList />} />
          <Route path="bac-si/:code" element={<DoctorDetail />} />
          <Route path="dich-vu" element={<ServiceList />} />
          <Route path="dich-vu/:code" element={<ServiceDetail />} />
          <Route path="bang-gia" element={<PriceList />} />
          <Route path="dang-nhap" element={<Login />} />
          <Route path="dat-lich" element={<Booking />} />
          <Route path="dat-lich/thanh-cong/:id" element={<RequireRole roles={['PATIENT']}><BookingSuccess /></RequireRole>} />
          <Route path="tai-khoan" element={<RequireRole roles={['PATIENT']}><AccountLayout /></RequireRole>}>
            <Route index element={<MyAppointments />} />
            <Route path="lich-hen/:id" element={<AppointmentDetail />} />
            <Route path="ho-so" element={<Profiles />} />
            <Route path="ket-qua" element={<Results />} />
            <Route path="tai-kham" element={<FollowUps />} />
            <Route path="thanh-toan" element={<Payments />} />
            <Route path="thong-bao" element={<NotificationsPage />} />
          </Route>
          <Route path="*" element={<div className="container-page py-16"><EmptyState title="Không tìm thấy trang" action={<Link to="/" className="btn-outline">Về trang chủ</Link>} /></div>} />
        </Route>
        <Route path="staff" element={<RequireRole roles={STAFF}><StaffLayout /></RequireRole>}>
          <Route index element={<StaffHome />} />
          <Route path="lich-hen" element={<RequireRole roles={['RECEPTIONIST']}><StaffAppointments /></RequireRole>} />
          <Route path="check-in" element={<RequireRole roles={['RECEPTIONIST']}><CheckIn /></RequireRole>} />
          <Route path="dat-lich" element={<RequireRole roles={['RECEPTIONIST']}><CounterBooking /></RequireRole>} />
          <Route path="hang-doi" element={<Queue />} />
          <Route path="kham" element={<RequireRole roles={['DOCTOR']}><DoctorToday /></RequireRole>} />
          <Route path="kham/:id" element={<RequireRole roles={['DOCTOR']}><Examination /></RequireRole>} />
          <Route path="lich-lam-viec" element={<RequireRole roles={['DOCTOR']}><MySchedule /></RequireRole>} />
        </Route>
        <Route path="admin" element={<RequireRole roles={ADMIN}><AdminLayout /></RequireRole>}>
          <Route index element={<Dashboard />} />
          <Route path="lich-hen" element={<AdminAppointments />} />
          <Route path="lich-lam-viec" element={<Schedules />} />
          <Route path="bac-si" element={<DoctorsAdmin />} />
          <Route path="dich-vu" element={<ServicesAdmin />} />
          <Route path="co-so" element={<BranchesAdmin />} />
          <Route path="cau-hinh" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
