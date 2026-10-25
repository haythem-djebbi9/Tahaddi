import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';
import { Mascot } from './Mascot';

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 shrink-0">
      <Mascot size={42} />
      <div className="leading-tight">
        <div className="font-black text-brand-pink text-base">TAHADDI</div>
        <div className="text-[10px] font-bold text-brand-blue -mt-1">Academy Kids</div>
      </div>
    </Link>
  );
}

const programLinks = [
  { to: '/programs', label: 'نظرة عامة على البرامج' },
  { to: '/programs/intelligence', label: 'تنمية الذكاء والتركيز' },
  { to: '/programs/reading', label: 'تحدي القراءة' },
  { to: '/programs/brain', label: 'تحدي الدماغ' },
];

const mainLinks = [
  { to: '/', label: 'الرئيسية' },
  { to: '/platform', label: 'المنصة التعليمية' },
  { to: '/student-journey', label: 'رحلة التلميذ' },
  { to: '/for-parents', label: 'للأولياء' },
  { to: '/for-teachers', label: 'للمعلمين' },
  { to: '/store', label: 'المتجر' },
  { to: '/about', label: 'من نحن' },
  { to: '/faq', label: 'الأسئلة الشائعة' },
  { to: '/contact', label: 'اتصل بنا' },
];

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded-full font-bold text-sm whitespace-nowrap transition ${
    isActive ? 'text-brand-pink' : 'text-slate-600 hover:text-brand-pink'
  }`;

export function PublicLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [progOpen, setProgOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-100">
        <div className="mx-auto max-w-[1400px] px-4 h-16 flex items-center justify-between gap-2">
          <Logo />
          <nav className="hidden lg:flex items-center gap-0.5">
            <NavLink to="/" end className={linkCls}>الرئيسية</NavLink>
            {/* Programs dropdown */}
            <div className="relative" onMouseEnter={() => setProgOpen(true)} onMouseLeave={() => setProgOpen(false)}>
              <button className="px-3 py-2 rounded-full font-bold text-sm text-slate-600 hover:text-brand-pink">برامجنا ▾</button>
              {progOpen && (
                <div className="absolute top-full right-0 bg-white rounded-2xl shadow-card border border-slate-100 py-2 w-56">
                  {programLinks.map((l) => (
                    <Link key={l.to} to={l.to} className="block px-4 py-2 text-sm font-bold text-slate-600 hover:bg-pink-50 hover:text-brand-pink">{l.label}</Link>
                  ))}
                </div>
              )}
            </div>
            {mainLinks.slice(1).map((l) => <NavLink key={l.to} to={l.to} className={linkCls}>{l.label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <>
                <Link to={homeFor(user.role)} className="btn-blue text-sm py-2 px-4">لوحتي</Link>
                <button onClick={() => { logout(); nav('/'); }} className="btn-ghost text-sm py-2 px-3 hidden sm:inline-flex">خروج</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost text-sm py-2 px-3 hidden sm:inline-flex">دخول</Link>
                <Link to="/register" className="btn-pink text-sm py-2 px-4">ابدأ الآن</Link>
              </>
            )}
            <button onClick={() => setOpen(!open)} className="lg:hidden text-2xl px-2">☰</button>
          </div>
        </div>
        {/* Mobile menu */}
        {open && (
          <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-3 flex flex-col gap-1 max-h-[70vh] overflow-auto">
            <NavLink to="/" end className={linkCls} onClick={() => setOpen(false)}>الرئيسية</NavLink>
            {programLinks.map((l) => <NavLink key={l.to} to={l.to} className={linkCls} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
            {mainLinks.slice(1).map((l) => <NavLink key={l.to} to={l.to} className={linkCls} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
          </div>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="bg-slate-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 grid md:grid-cols-5 gap-8">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-3"><Mascot size={40} /><div className="font-black text-white">TAHADDI</div></div>
            <p className="text-sm text-slate-400">عالم من التعلم واللعب والإبداع والنمو لكل طفل.</p>
            <div className="flex gap-3 mt-3 text-lg">
              <span>📘</span><span>📷</span><span>▶️</span><span>🎵</span>
            </div>
          </div>
          <FooterCol title="روابط سريعة" links={[['/', 'الرئيسية'], ['/programs', 'برامجنا'], ['/platform', 'المنصة التعليمية'], ['/store', 'المتجر']]} />
          <FooterCol title="للأولياء" links={[['/for-parents', 'مزايا المنصة'], ['/faq', 'الأسئلة الشائعة'], ['/contact', 'تواصل معنا']]} />
          <FooterCol title="للمعلمين" links={[['/for-teachers', 'انضم كمعلم'], ['/for-teachers', 'أدوات التدريس'], ['/programs', 'الدورات']]} />
          <FooterCol title="من نحن" links={[['/about', 'قصتنا'], ['/about', 'رؤيتنا'], ['/contact', 'اتصل بنا']]} />
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          جميع الحقوق محفوظة © 2025 Tahaddi Academy Kids
        </div>
      </footer>
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h4 className="font-bold text-white mb-3">{title}</h4>
      <ul className="space-y-2 text-sm">
        {links.map(([to, label], i) => <li key={i}><Link to={to} className="hover:text-brand-pink">{label}</Link></li>)}
      </ul>
    </div>
  );
}
