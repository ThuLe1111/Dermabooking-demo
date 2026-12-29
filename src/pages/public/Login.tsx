import { useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { ROLE_LABEL, USERS } from '../../data/catalog';
import { useStore } from '../../store';
import { Alert } from '../../components/ui';
import { portalHome } from '../../components/layouts';

export default function Login() {
  const { login } = useStore();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next');
  return (
    <div className="container-page flex justify-center py-12">
      <div className="card w-full max-w-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3"><div className="rounded-xl bg-primary-soft p-3 text-primary"><KeyRound className="size-6" /></div><div><h1 className="text-2xl font-bold">Đăng nhập</h1><p className="text-sm text-muted">Chọn một tài khoản demo theo vai trò</p></div></div>
        <div className="mt-5"><Alert kind="info">Bản demo chưa có backend nên không kiểm tra mật khẩu. Ở hệ thống thật, đăng nhập dùng email/mật khẩu (BCrypt) và JWT có refresh token.</Alert></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {USERS.map((u) => (
            <button key={u.id} className="rounded-xl border border-slate-200 p-4 text-left transition hover:border-primary hover:bg-teal-50/50 focus-visible:outline-2 focus-visible:outline-primary"
              onClick={() => { login(u.id); nav(next && (u.role === 'PATIENT') ? next : portalHome(u.role)); }}>
              <span className="chip bg-primary-soft text-primary-dark">{ROLE_LABEL[u.role]}</span>
              <p className="mt-2 font-semibold">{u.name}</p>
              <p className="text-xs text-muted">{u.email}</p>
              <p className="mt-1 text-xs text-slate-500">{u.note}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
