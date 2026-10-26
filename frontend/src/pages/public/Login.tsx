import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../../auth';
import { Mascot } from '../../components/Mascot';

const demos = [
  { role: 'معلم', email: 'teacher@tahaddi.kids', pass: 'teacher123' },
  { role: 'ولي أمر', email: 'parent@tahaddi.kids', pass: 'parent123' },
  { role: 'طالب', email: 'student@tahaddi.kids', pass: 'student123' },
];

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const u = await login(email, password);
      nav(homeFor(u.role));
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'تعذّر تسجيل الدخول');
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-[80vh] grid place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-5">
          <div className="flex justify-center"><Mascot size={80} /></div>
          <h1 className="text-2xl font-black text-brand-ink mt-2">تسجيل الدخول</h1>
        </div>
        <form onSubmit={submit} className="card space-y-4">
          {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
          <div>
            <label className="label">البريد الإلكتروني أو اسم المستخدم</label>
            <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} required
              placeholder="email@... أو اسم المستخدم للطفل" />
          </div>
          <div>
            <label className="label">كلمة المرور</label>
            <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button disabled={busy} className="btn-pink w-full">{busy ? '…' : 'دخول'}</button>
          <p className="text-center text-sm text-slate-500">
            ليس لديك حساب؟ <Link to="/register" className="text-brand-pink font-bold">أنشئ حساباً</Link>
          </p>
        </form>

        <div className="mt-5 card bg-slate-50">
          <div className="text-xs font-bold text-slate-500 mb-2">حسابات تجريبية (اضغط لتعبئة):</div>
          <div className="flex flex-wrap gap-2">
            {demos.map((d) => (
              <button key={d.email} onClick={() => { setEmail(d.email); setPassword(d.pass); }}
                className="chip bg-white border border-slate-200 hover:border-brand-pink text-xs">
                {d.role}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
