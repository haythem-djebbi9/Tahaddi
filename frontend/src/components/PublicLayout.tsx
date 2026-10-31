import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';
import { BrandLogo } from './BrandLogo';

function Logo() {
  return <BrandLogo height={48} />;
}

const programLinks = [
  { to: '/programs', label: 'نظرة عامة على البرامج' },
  { to: '/programs/intelligence', label: 'تنمية الذكاء والتركيز' },
  { to: '/programs/reading', label: 'تحدي القراءة' },
  { to: '/programs/brain', label: 'تحدي الدماغ' },
];

const mainLinks = [
  { to: '/', label: 'الرئيسية' },
  { to: '/packages', label: 'الباقات' },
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
  `px-2.5 py-2 font-bold text-[13px] whitespace-nowrap transition border-b-2 ${
    isActive ? 'text-brand-navy border-brand-navy' : 'text-slate-600 border-transparent hover:text-brand-pink'
  }`;

const SOCIAL: [string, string][] = [
  ['Facebook', 'M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12z'],
  ['Instagram', 'M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM21.9 8c-.1-1.6-.4-3-1.6-4.2S17.7 2.2 16 2.1C14.4 2 9.6 2 8 2.1c-1.6.1-3 .4-4.2 1.6S2.2 6.3 2.1 8C2 9.6 2 14.4 2.1 16c.1 1.6.4 3 1.6 4.2s2.6 1.5 4.2 1.6c1.6.1 6.4.1 8 0 1.6-.1 3-.4 4.2-1.6s1.5-2.6 1.6-4.2c.1-1.6.1-6.4.2-8z'],
  ['YouTube', 'M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3-5.8 3z'],
  ['TikTok', 'M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.4a2.9 2.9 0 1 1-2-2.7V9.2a6.3 6.3 0 1 0 5.4 6.2V8.6a8.2 8.2 0 0 0 4.8 1.5V6.7z'],
];

function Social() {
  return (
    <div className="flex gap-3 mt-4">
      {SOCIAL.map(([name, d]) => (
        <a key={name} href="#" aria-label={name} className="w-8 h-8 rounded-full bg-white/10 hover:bg-brand-pink grid place-items-center transition">
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white"><path d={d} /></svg>
        </a>
      ))}
    </div>
  );
}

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
                <Link to={homeFor(user.role)} className="btn-pink text-sm py-2 px-4">لوحتي</Link>
                <button onClick={() => { logout(); nav('/'); }} className="text-sm font-bold text-slate-600 hover:text-brand-pink px-2 hidden sm:inline">خروج</button>
              </>
            ) : (
              <>
                <Link to="/register" className="btn-pink text-sm py-2 px-4 hidden sm:inline-flex">ابدأ رحلة طفلك الآن</Link>
                <Link to="/login" className="flex items-center gap-1.5 text-sm font-bold text-brand-navy px-2">
                  <span className="w-8 h-8 rounded-full bg-brand-blue text-white grid place-items-center">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4 0-9 2-9 6v2h18v-2c0-4-5-6-9-6z" /></svg>
                  </span>
                  <span className="hidden md:inline">تسجيل الدخول</span>
                </Link>
              </>
            )}
            <Link to="/store" aria-label="بحث" className="w-8 h-8 rounded-full bg-brand-blue text-white hidden md:grid place-items-center">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="white" strokeWidth="2.5"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </Link>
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

      <footer className="bg-[#0E1A40] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 grid md:grid-cols-5 gap-8">
          <div className="md:col-span-1">
            <div className="mb-3 bg-white rounded-2xl p-2 inline-block"><BrandLogo height={48} to={null} /></div>
            <p className="text-sm text-slate-400">عالم من التعلم واللعب والإبداع والنمو لكل طفل.</p>
            <Social />
          </div>
          <FooterCol title="روابط سريعة" links={[['/', 'الرئيسية'], ['/programs', 'برامجنا'], ['/platform', 'المنصة التعليمية'], ['/store', 'المتجر']]} />
          <FooterCol title="للأولياء" links={[['/for-parents', 'مزايا المنصة'], ['/faq', 'الأسئلة الشائعة'], ['/contact', 'تواصل معنا']]} />
          <FooterCol title="للمعلمين" links={[['/for-teachers', 'انضم كمعلم'], ['/for-teachers', 'أدوات التدريس'], ['/programs', 'الدورات']]} />
          <FooterCol title="من نحن" links={[['/about', 'قصتنا'], ['/about', 'رؤيتنا'], ['/contact', 'اتصل بنا']]} />
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto max-w-7xl px-4 py-4 flex flex-col md:flex-row gap-2 justify-between text-xs text-slate-400">
            <span>جميع الحقوق محفوظة © 2025 Tahaddi Academy Kids</span>
            <span className="flex gap-3"><Link to="/faq" className="hover:text-white">سياسة الخصوصية</Link>|<Link to="/faq" className="hover:text-white">الشروط والأحكام</Link></span>
          </div>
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
