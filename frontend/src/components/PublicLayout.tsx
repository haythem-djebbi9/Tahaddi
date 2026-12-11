import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';
import { useCart } from '../cart';
import { BrandLogo } from './BrandLogo';

type Item = { to: string; label: string; desc?: string };
type Entry = { label: string; to?: string; items?: Item[] };

// Grouped navigation (template-style: few clear entries, the rest in dropdowns).
const NAV: Entry[] = [
  { label: 'الرئيسية', to: '/' },
  { label: 'برامجنا', items: [
    { to: '/programs', label: 'كل البرامج', desc: 'المسارات الثلاثة في لمحة' },
    { to: '/programs/development', label: '🚀 التطوير', desc: 'المهارات العقلية والمهارات الذكية' },
    { to: '/programs/foundation', label: '🌱 التأسيسية', desc: 'تأسيس القراءة والكتابة والحساب' },
    { to: '/programs/education', label: '🎒 التعليمية', desc: 'المنظومة الدراسية للابتدائي' },
  ] },
  { label: 'الباقات', to: '/packages' },
  { label: 'المنصة', items: [
    { to: '/platform', label: 'المنصة التعليمية', desc: 'ماذا يجد طفلك داخل المنصة' },
    { to: '/student-journey', label: 'رحلة التلميذ', desc: 'كيف يتعلم طفلك خطوة بخطوة' },
  ] },
  { label: 'للأولياء', items: [
    { to: '/for-parents', label: 'فضاء الأولياء', desc: 'تابع تقدّم طفلك خطوة بخطوة' },
    { to: '/consultations', label: '💬 الاستشارات', desc: 'مختصون + نصائح فورية من دمدوم' },
    { to: '/reviews', label: '⭐ آراء الأولياء', desc: 'تجارب العائلات مع تحدي' },
  ] },
  { label: 'للمعلمين', items: [
    { to: '/for-teachers', label: 'فضاء المعلمين', desc: 'أدوات ذكية للتدريس' },
    { to: '/partners', label: '🤝 كن شريكاً', desc: 'مجموعاتك ودوراتك وتخفيض الكتب' },
  ] },
  { label: 'المتجر', to: '/store' },
  { label: 'عن تحدي', items: [
    { to: '/about', label: 'من نحن', desc: 'قصتنا ورؤيتنا وقيمنا' },
    { to: '/salons', label: '🎪 الصالونات والفعاليات', desc: 'ورشات ومعارض قريبة منك' },
    { to: '/regions', label: '🗺️ تحدي في ولايتك', desc: 'الشركاء والفعاليات في الولايات'  },
    { to: '/help', label: '❓ دليل الاستخدام', desc: 'خطوات بسيطة لكل مستخدم' },
    { to: '/faq', label: 'الأسئلة الشائعة', desc: 'إجابات واضحة لكل استفساراتك' },
    { to: '/contact', label: 'اتصل بنا', desc: 'نحن هنا لمساعدتك' },
  ] },
];

// violet menu bar: white links, pink for the current page
const topCls = (active: boolean) =>
  `relative px-3 2xl:px-4 py-2.5 font-black text-[16px] 2xl:text-[17px] whitespace-nowrap transition ${
    active ? 'text-white after:absolute after:inset-x-3 after:-bottom-1 after:h-[3px] after:rounded-full after:bg-brand-pink' : 'text-white/85 hover:text-brand-pink'
  }`;

function Dropdown({ entry, active }: { entry: Entry; active: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className={topCls(active)} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {entry.label} <span className="text-[10px] opacity-60">▾</span>
      </button>
      {open && (
        <div className="absolute top-full right-0 pt-2 z-50">
          <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-2 w-72">
            {entry.items!.map((it) => (
              <Link key={it.to} to={it.to} onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-2.5 hover:bg-pink-50 group">
                <div className="font-black text-[15px] text-brand-navy group-hover:text-brand-pink">{it.label}</div>
                {it.desc && <div className="text-[13px] text-slate-500 mt-0.5">{it.desc}</div>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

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
  const cart = useCart();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // New page -> start at the top and close the mobile menu.
  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [pathname]);

  const isActive = (e: Entry) =>
    e.to ? (e.to === '/' ? pathname === '/' : pathname.startsWith(e.to)) : !!e.items?.some((i) => pathname === i.to || (i.to !== '/programs' && pathname.startsWith(i.to)));

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="sticky top-0 z-40 bg-[#4c1d95] bg-gradient-to-l from-[#4c1d95] to-[#6d28d9] border-b border-white/10 shadow-[0_6px_20px_-10px_rgba(46,16,101,0.7)]">
        <div className="mx-auto max-w-[1440px] px-4 h-[76px] md:h-[88px] flex items-center justify-between gap-3">
          <BrandLogo height={62} variant="white" className="md:!h-[72px]" />
          <nav className="hidden xl:flex items-center">
            {NAV.map((e) => e.items
              ? <Dropdown key={e.label} entry={e} active={isActive(e)} />
              : <NavLink key={e.to} to={e.to!} end={e.to === '/'} className={() => topCls(isActive(e))}>{e.label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/store/cart" aria-label="السلة" className="relative w-11 h-11 rounded-full bg-white/10 grid place-items-center text-lg hover:bg-white/20">
              🛒{cart.count > 0 && <span className="absolute -top-1 -left-1 bg-brand-pink text-white text-[10px] font-black rounded-full min-w-[18px] h-[18px] px-1 grid place-items-center">{cart.count}</span>}
            </Link>
            {user ? (
              <>
                <Link to={homeFor(user.role)} className="btn-pink text-[15px] py-2.5 px-5">لوحتي</Link>
                <button onClick={() => { logout(); nav('/'); }} className="text-[15px] font-bold text-white/80 hover:text-brand-pink px-2 hidden sm:inline">خروج</button>
              </>
            ) : (
              <>
                <Link to="/register" className="btn-pink text-[15px] py-2.5 px-5 hidden sm:inline-flex">ابدأ رحلة طفلك الآن</Link>
                <Link to="/login" className="flex items-center gap-1.5 text-[15px] font-bold text-white px-1">
                  <span className="w-10 h-10 rounded-full bg-brand-blue text-white grid place-items-center">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4 0-9 2-9 6v2h18v-2c0-4-5-6-9-6z" /></svg>
                  </span>
                  <span className="hidden md:inline">تسجيل الدخول</span>
                </Link>
              </>
            )}
            <button onClick={() => setOpen(!open)} aria-label="القائمة"
              className="xl:hidden w-11 h-11 rounded-full bg-white/10 text-white text-xl grid place-items-center">{open ? '✕' : '☰'}</button>
          </div>
        </div>
        {/* Mobile menu */}
        {open && (
          <div className="xl:hidden border-t border-white/10 bg-[#4c1d95] px-4 py-4 max-h-[75vh] overflow-auto">
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
              {NAV.map((e) => e.items ? (
                <div key={e.label} className="py-2">
                  <div className="text-xs font-black text-brand-pink mb-1">{e.label}</div>
                  {e.items.map((it) => (
                    <Link key={it.to} to={it.to} className={`block rounded-xl px-3 py-2.5 text-[16px] font-bold ${pathname === it.to ? 'bg-white/10 text-brand-pink' : 'text-white'}`}>{it.label}</Link>
                  ))}
                </div>
              ) : (
                <Link key={e.to} to={e.to!} className={`block rounded-xl px-3 py-2.5 text-[17px] font-black ${isActive(e) ? 'bg-white/10 text-brand-pink' : 'text-white'}`}>{e.label}</Link>
              ))}
            </div>
            {!user && <Link to="/register" className="btn-pink w-full mt-4 sm:hidden">ابدأ رحلة طفلك الآن</Link>}
          </div>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="bg-[#0E1A40] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 grid md:grid-cols-5 gap-8">
          <div className="md:col-span-1">
            <div className="mb-3"><BrandLogo height={72} to={null} variant="white" /></div>
            <p className="text-sm text-slate-400">عالم من التعلم واللعب والإبداع والنمو لكل طفل.</p>
            <Social />
          </div>
          <FooterCol title="روابط سريعة" links={[['/', 'الرئيسية'], ['/programs', 'برامجنا'], ['/platform', 'المنصة التعليمية'], ['/store', 'المتجر']]} />
          <FooterCol title="للأولياء" links={[['/register', 'حساب العائلة'], ['/help', 'دليل الاستخدام'], ['/store/orders', 'تتبّع طلبي'], ['/consultations', 'الاستشارات']]} />
          <FooterCol title="للمعلمين والمراكز" links={[['/partners', 'كن شريكاً'], ['/for-teachers', 'أدوات التدريس'], ['/programs', 'برامجنا']]} />
          <FooterCol title="من نحن" links={[['/about', 'قصتنا ورؤيتنا'], ['/reviews', 'آراء الأولياء'], ['/salons', 'الصالونات'], ['/contact', 'اتصل بنا']]} />
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto max-w-7xl px-4 py-4 flex flex-col md:flex-row gap-2 justify-between text-xs text-slate-400">
            <span>جميع الحقوق محفوظة © {new Date().getFullYear()} Tahaddi Academy Kids</span>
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
