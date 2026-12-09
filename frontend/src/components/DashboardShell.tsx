import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { BrandLogo } from './BrandLogo';

type Item = { to: string; label: string; icon: string; badge?: string; def?: boolean };
type Group = { title?: string; items: Item[] };

// One menu per role: every section of the platform is one click away, everywhere.
const MENUS: Record<string, Group[]> = {
  ADMIN: [
    { items: [
      { to: '/admin', label: 'الرئيسية', icon: '🏠' },
      { to: '/admin/stats', label: 'لوحة القيادة', icon: '📊' },
      { to: '/admin/guide', label: 'دليل الإدارة', icon: '📘' },
    ] },
    { title: 'التعليم', items: [
      { to: '/admin/programs', label: 'البرامج', icon: '🎯' },
      { to: '/admin/courses', label: 'الدورات', icon: '🎬' },
      { to: '/admin/packages', label: 'الباقات والطلبات', icon: '📦', badge: 'pendingRequests' },
      { to: '/admin/tests', label: 'الاختبارات', icon: '📝', badge: 'testsBadge' },
    ] },
    { title: 'الأشخاص', items: [
      { to: '/admin/users', label: 'المستخدمون', icon: '👥' },
      { to: '/admin/partners', label: 'الشركاء', icon: '🤝', badge: 'pendingPartners' },
    ] },
    { title: 'المجتمع', items: [
      { to: '/admin/community?tab=consultations', label: 'الاستشارات', icon: '💬', badge: 'newConsultations', def: true },
      { to: '/admin/community?tab=reviews', label: 'آراء الأولياء', icon: '⭐', badge: 'pendingReviews' },
      { to: '/admin/community?tab=salons', label: 'الصالونات', icon: '🎪' },
    ] },
    { title: 'المتجر', items: [
      { to: '/admin/orders', label: 'طلبات الكتب', icon: '🧾', badge: 'newOrders' },
      { to: '/admin/store', label: 'الكتب والمنتجات', icon: '📚' },
    ] },
  ],
  TEACHER: [
    { items: [
      { to: '/teacher', label: 'دوراتي', icon: '🎬' },
      { to: '/teacher?ai=1', label: 'دورة بالذكاء الاصطناعي', icon: '✨' },
    ] },
  ],
  PARTNER: [
    { items: [
      { to: '/partner', label: 'نظرة عامة', icon: '🏠', def: true },
      { to: '/partner?tab=groups', label: 'مجموعاتي', icon: '👥' },
      { to: '/partner?tab=courses', label: 'دوراتي', icon: '🎬' },
      { to: '/partner?tab=books', label: 'الكتب والطلبات', icon: '📚' },
      { to: '/partner?tab=profile', label: 'ملفي', icon: '⚙️' },
    ] },
  ],
  PARENT: [
    { items: [
      { to: '/parent', label: 'أطفالي', icon: '👨‍👩‍👧' },
      { to: '/packages', label: 'الباقات', icon: '📦' },
      { to: '/consultations', label: 'الاستشارات', icon: '💬' },
      { to: '/store', label: 'المتجر', icon: '🛒' },
      { to: '/store/orders', label: 'طلباتي', icon: '🧾' },
    ] },
  ],
  STUDENT: [
    { items: [
      { to: '/learn', label: 'عالمي', icon: '🌍' },
      { to: '/learn/games', label: 'ألعابي الذكية', icon: '🎮' },
      { to: '/learn#tests', label: 'اختباراتي', icon: '📝' },
      { to: '/packages', label: 'الباقات', icon: '📦' },
    ] },
  ],
};

const ROLE_LABEL: Record<string, string> = { ADMIN: 'الإدارة', TEACHER: 'معلم', PARTNER: 'شريك', PARENT: 'ولي أمر', STUDENT: 'تلميذ' };

// admin counters for the menu badges: the last values are shown at once, then refreshed on every screen
let countsCache: any = null;

function useCounts(enabled: boolean) {
  const [counts, setCounts] = useState<any>(countsCache || {});
  useEffect(() => {
    if (!enabled) return;
    api.get('/admin/overview').then((r) => { countsCache = r.data; setCounts(r.data); }).catch(() => {});
  }, [enabled]);
  return counts;
}

function isActive(item: Item, pathname: string, search: string, hash: string) {
  const [path, query = ''] = item.to.split('?');
  const [cleanPath, itemHash] = path.split('#');
  const tab = new URLSearchParams(search).get('tab');
  const itemTab = new URLSearchParams(query).get('tab');
  if (itemHash) return pathname === cleanPath && hash === `#${itemHash}`;
  if (itemTab) return pathname === cleanPath && (tab === itemTab || (!tab && !!item.def));
  if (query.includes('ai=1')) return pathname === cleanPath && search.includes('ai=1');
  if (cleanPath === '/admin' || cleanPath === '/learn' || cleanPath === '/parent' || cleanPath === '/teacher' || cleanPath === '/partner') {
    return (pathname === cleanPath && !tab && !search.includes('ai=1') && !hash) || (cleanPath !== '/admin' && cleanPath !== '/learn' && pathname.startsWith(cleanPath + '/'));
  }
  return pathname === cleanPath || pathname.startsWith(cleanPath + '/');
}

function timeAgo(d: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 60) return 'الآن';
  if (s < 3600) return `منذ ${Math.round(s / 60)} د`;
  if (s < 86400) return `منذ ${Math.round(s / 3600)} س`;
  return new Date(d).toLocaleDateString('ar-TN');
}

/** The bell: what changed for me (pack approved, test corrected, order shipped…), with a link to it. */
function NotificationBell() {
  const nav = useNavigate();
  const [data, setData] = useState<{ unread: number; items: any[] }>({ unread: 0, items: [] });
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const load = () => api.get('/notifications').then((r) => setData(r.data)).catch(() => {});
  useEffect(() => { load(); const k = setInterval(load, 60000); return () => clearInterval(k); }, []);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const go = async (n: any) => {
    setOpen(false);
    if (!n.read) { await api.post(`/notifications/${n.id}/read`).catch(() => {}); load(); }
    if (n.link) nav(n.link);
  };
  const readAll = async () => { await api.post('/notifications/read-all').catch(() => {}); load(); };
  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen(!open)} aria-label="الإشعارات" className="relative w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 grid place-items-center text-lg">
        🔔{data.unread > 0 && <span className="absolute -top-1 -left-1 bg-amber-400 text-brand-navy text-[10px] font-black rounded-full min-w-[18px] h-[18px] px-1 grid place-items-center">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:top-full sm:mt-2 sm:left-0 sm:w-80 bg-white text-slate-700 rounded-2xl shadow-card border border-slate-100 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <span className="font-black text-brand-navy">الإشعارات</span>
            {data.unread > 0 && <button onClick={readAll} className="text-xs font-bold text-brand-blue">تعليم الكل كمقروء</button>}
          </div>
          <div className="max-h-96 overflow-auto scrollbar-thin">
            {data.items.length === 0 && <div className="p-6 text-center text-sm text-slate-400">لا إشعارات بعد 🌱</div>}
            {data.items.map((n) => (
              <button key={n.id} onClick={() => go(n)} className={`w-full text-right px-4 py-3 border-b border-slate-50 hover:bg-slate-50 ${n.read ? '' : 'bg-sky-50/60'}`}>
                <div className="flex items-start gap-2">
                  {!n.read && <span className="mt-1.5 w-2 h-2 rounded-full bg-brand-blue shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-black text-brand-ink">{n.title}</div>
                    {n.body && <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.body}</div>}
                    <div className="text-[10px] text-slate-400 mt-1">{timeAgo(n.createdAt)}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function DashboardShell({
  title, accent = 'pink', children, right,
}: { title: string; accent?: 'pink' | 'blue' | 'purple'; children: ReactNode; right?: ReactNode }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const bar = { pink: 'from-pink-500 to-rose-400', blue: 'from-blue-500 to-sky-400', purple: 'from-purple-500 to-fuchsia-400' }[accent];
  const groups = MENUS[user?.role || ''] || [];
  const counts = useCounts(user?.role === 'ADMIN');

  const NavItems = ({ compact }: { compact?: boolean }) => (
    <>
      {groups.map((g, gi) => (
        <div key={gi} className={compact ? 'contents' : 'mb-3'}>
          {g.title && !compact && <div className="px-3 pt-2 pb-1 text-[11px] font-black text-slate-400">{g.title}</div>}
          {g.items.map((it) => {
            const active = isActive(it, loc.pathname, loc.search, loc.hash);
            const n = it.badge ? Number(counts?.[it.badge] || 0) : 0;
            return (
              <Link key={it.to} to={it.to}
                className={compact
                  ? `shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-bold whitespace-nowrap ${active ? 'bg-brand-navy text-white' : 'bg-white text-slate-600 border border-slate-100'}`
                  : `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold transition ${active ? 'bg-brand-navy text-white shadow-soft' : 'text-slate-600 hover:bg-white hover:shadow-sm'}`}>
                <span className="text-base">{it.icon}</span>
                <span className="flex-1">{it.label}</span>
                {n > 0 && <span className={`text-[11px] font-black rounded-full min-w-[20px] h-5 px-1.5 grid place-items-center ${active ? 'bg-white text-brand-navy' : 'bg-rose-500 text-white'}`}>{n}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className={`bg-gradient-to-l ${bar} text-white sticky top-0 z-40 shadow-sm`}>
        <div className="mx-auto max-w-[1440px] px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" title="الموقع" className="bg-white rounded-xl px-2 py-1 shrink-0"><BrandLogo height={34} to={null} /></Link>
            <div className="font-black truncate hidden sm:block">{title}</div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2">{right}</div>
            {user && <NotificationBell />}
            <div className="hidden sm:flex flex-col items-end leading-tight mx-1">
              <span className="text-sm font-bold">{user?.fullName}</span>
              <span className="text-[10px] opacity-80">{ROLE_LABEL[user?.role || '']}</span>
            </div>
            <button onClick={() => { logout(); nav('/'); }} className="bg-white/20 hover:bg-white/30 rounded-full px-3 py-1.5 text-sm font-bold">خروج</button>
          </div>
        </div>
      </header>

      {/* phones: the menu becomes a scrollable bar under the header */}
      {groups.length > 0 && (
        <nav className="lg:hidden flex gap-2 overflow-x-auto px-4 py-3 bg-slate-50 border-b border-slate-100 scrollbar-soft sticky top-16 z-30" aria-label="القائمة">
          <NavItems compact />
          <Link to="/help" className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-bold bg-white text-slate-600 border border-slate-100">❓ الدليل</Link>
        </nav>
      )}

      <div className="mx-auto max-w-[1440px] flex">
        {groups.length > 0 && (
          <aside className="hidden lg:flex flex-col w-60 shrink-0 p-4 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto scrollbar-soft" aria-label="القائمة">
            <NavItems />
            <div className="mt-auto pt-3 border-t border-slate-200 space-y-1">
              <Link to="/help" className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-slate-500 hover:bg-white">❓ دليل الاستخدام</Link>
              <Link to="/" className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-slate-500 hover:bg-white">🌐 الموقع</Link>
            </div>
          </aside>
        )}
        <main className="flex-1 min-w-0 px-4 py-6">
          {right && <div className="md:hidden flex flex-wrap gap-2 mb-4 [&_button]:!bg-brand-navy [&_button]:!text-white [&_a]:!bg-brand-navy [&_a]:!text-white">{right}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
