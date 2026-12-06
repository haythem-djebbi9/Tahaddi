import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../../auth';
import { Mascot } from '../../components/Mascot';

// Demo accounts are only offered in development or in a demo build (VITE_DEMO=1), never in production.
const SHOW_DEMO = import.meta.env.DEV || import.meta.env.VITE_DEMO === '1';
const demos = [
  { role: '🛡️ المدير', email: 'admin@tahaddi.kids', pass: 'admin123' },
  { role: '👨‍👩‍👧 ولي أمر', email: 'parent@tahaddi.kids', pass: 'parent123' },
  { role: '🧒 تلميذ', email: 'student@tahaddi.kids', pass: 'student123' },
  { role: '🤝 شريك', email: 'partner@tahaddi.kids', pass: 'partner123' },
  { role: '👩‍🏫 معلم', email: 'teacher@tahaddi.kids', pass: 'teacher123' },
];

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const u = await login(email.trim(), password);
      const back = loc.state?.from;
      nav(typeof back === 'string' && back.startsWith('/') && back !== '/login' ? back : homeFor(u.role));
    } catch (e: any) {
      const status = e?.response?.status;
      setErr(status === 401 ? e?.response?.data?.message || 'المعرّف أو كلمة المرور غير صحيحة' : e?.response ? e.response.data?.message || 'تعذّر تسجيل الدخول' : 'لا يوجد اتصال بالخادم، حاول بعد قليل');
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-[80vh] grid place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-5">
          <div className="flex justify-center"><Mascot size={80} /></div>
          <h1 className="text-2xl font-black text-brand-ink mt-2">تسجيل الدخول</h1>
          <p className="text-slate-500 text-sm">للأولياء والأطفال والشركاء وفريق تحدي</p>
        </div>
        <form onSubmit={submit} className="card space-y-4">
          {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
          <div>
            <label className="label">البريد الإلكتروني أو اسم المستخدم</label>
            <input className="input" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username"
              placeholder="email@…  /  اسم الطفل" />
          </div>
          <div>
            <label className="label">كلمة المرور</label>
            <div className="relative">
              <input type={show ? 'text' : 'password'} className="input pl-12" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
              <button type="button" onClick={() => setShow(!show)} className="absolute left-3 top-1/2 -translate-y-1/2 text-lg" aria-label="إظهار كلمة المرور">{show ? '🙈' : '👁️'}</button>
            </div>
          </div>
          <button disabled={busy} className="btn-pink w-full">{busy ? '…' : 'دخول'}</button>
          <p className="text-center text-xs text-slate-500">نسيت كلمة المرور؟ تواصل مع إدارة تحدي وسنرسل لك كلمة جديدة. الأطفال: يعيدها لكم الولي من فضائه.</p>
          <p className="text-center text-sm text-slate-500 border-t border-slate-100 pt-3">
            ليس لديك حساب؟ <Link to="/register" className="text-brand-pink font-bold">حساب عائلة جديد</Link>
            {' • '}<Link to="/partners" className="text-brand-blue font-bold">كن شريكاً</Link>
          </p>
        </form>

        {SHOW_DEMO && (
          <div className="mt-5 card bg-slate-50">
            <div className="text-xs font-bold text-slate-500 mb-2">حسابات تجريبية (اضغط لتعبئة):</div>
            <div className="flex flex-wrap gap-2">
              {demos.map((d) => (
                <button key={d.email} type="button" onClick={() => { setEmail(d.email); setPassword(d.pass); }}
                  className="chip bg-white border border-slate-200 hover:border-brand-pink text-xs">
                  {d.role}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
