import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';
import { Mascot } from './Mascot';

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <Mascot size={44} />
      <div className="leading-tight">
        <div className="font-black text-brand-pink text-lg">TAHADDI</div>
        <div className="text-[11px] font-bold text-brand-blue -mt-1">Academy Kids</div>
      </div>
    </Link>
  );
}

const links = [
  { to: '/', label: 'الرئيسية' },
  { to: '/programs', label: 'برامجنا' },
  { to: '/store', label: 'المتجر' },
  { to: '/about', label: 'من نحن' },
  { to: '/contact', label: 'اتصل بنا' },
];

export function PublicLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-100">
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between gap-4">
          <Logo />
          <nav className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-full font-bold text-sm transition ${
                    isActive ? 'text-brand-pink' : 'text-slate-600 hover:text-brand-pink'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link to={homeFor(user.role)} className="btn-blue text-sm py-2 px-4">لوحتي</Link>
                <button onClick={() => { logout(); nav('/'); }} className="btn-ghost text-sm py-2 px-4">خروج</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost text-sm py-2 px-4">تسجيل الدخول</Link>
                <Link to="/register" className="btn-pink text-sm py-2 px-4">ابدأ رحلة طفلك</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-300 mt-10">
        <div className="mx-auto max-w-7xl px-4 py-12 grid md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Mascot size={40} />
              <div className="font-black text-white">TAHADDI</div>
            </div>
            <p className="text-sm text-slate-400">عالم من التعلم واللعب والإبداع والنمو لكل طفل.</p>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3">روابط سريعة</h4>
            <ul className="space-y-2 text-sm">
              {links.map((l) => <li key={l.to}><Link to={l.to} className="hover:text-brand-pink">{l.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3">المنصة</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-brand-pink">دخول التلميذ</Link></li>
              <li><Link to="/login" className="hover:text-brand-pink">دخول ولي الأمر</Link></li>
              <li><Link to="/login" className="hover:text-brand-pink">دخول المعلم</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3">تواصل معنا</h4>
            <p className="text-sm">info@tahaddikids.com</p>
            <p className="text-sm">20 993 843</p>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          جميع الحقوق محفوظة © 2025 Tahaddi Academy Kids
        </div>
      </footer>
    </div>
  );
}
