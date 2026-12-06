import { Component, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';
import { Mascot } from './Mascot';

/** Friendly page for unknown addresses (instead of silently sending people home). */
export function NotFound() {
  const { user } = useAuth();
  return (
    <div className="min-h-[70vh] grid place-items-center px-4 py-12 text-center">
      <div>
        <div className="flex justify-center"><Mascot size={110} /></div>
        <div className="text-6xl font-black text-brand-sky mt-2">404</div>
        <h1 className="text-2xl font-black text-brand-navy mt-1">هذه الصفحة غير موجودة</h1>
        <p className="text-slate-500 mt-1">ربما تغيّر الرابط أو كُتب بشكل خاطئ.</p>
        <div className="flex gap-2 justify-center mt-5 flex-wrap">
          {user && <Link to={homeFor(user.role)} className="btn-pink">فضائي</Link>}
          <Link to="/" className={user ? 'btn-ghost' : 'btn-pink'}>الصفحة الرئيسية</Link>
          <Link to="/help" className="btn-ghost">دليل الاستخدام</Link>
        </div>
      </div>
    </div>
  );
}

/** Last safety net: a crash in one screen shows a calm message instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) { console.error('Tahaddi UI error', err); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div dir="rtl" className="min-h-screen grid place-items-center px-4 text-center bg-slate-50">
        <div>
          <div className="text-6xl">🛠️</div>
          <h1 className="text-2xl font-black text-brand-navy mt-3">حدث خطأ غير متوقع</h1>
          <p className="text-slate-500 mt-1">أعد تحميل الصفحة، وإن تكرر الأمر أخبر إدارة تحدي.</p>
          <div className="flex gap-2 justify-center mt-5">
            <button onClick={() => window.location.reload()} className="btn-pink">إعادة التحميل</button>
            <a href="/" className="btn-ghost">الصفحة الرئيسية</a>
          </div>
        </div>
      </div>
    );
  }
}
