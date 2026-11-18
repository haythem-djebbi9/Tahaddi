import { useState } from 'react';
import { GOVERNORATES } from '../../cart';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../../auth';
import { Mascot } from '../../components/Mascot';

const roles = [
  { key: 'PARENT', label: 'ولي أمر', emoji: '👨‍👩‍👧', desc: 'تابع تقدم طفلك' },
  { key: 'TEACHER', label: 'معلم', emoji: '👩‍🏫', desc: 'أنشئ الدورات والدروس' },
  { key: 'STUDENT', label: 'طالب', emoji: '🧒', desc: 'تعلم والعب' },
];

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [role, setRole] = useState('PARENT');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', age: 7, region: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const payload: any = { ...form, role };
      if (role !== 'STUDENT') delete payload.age;
      if (!payload.region) delete payload.region;
      const u = await register(payload);
      nav(homeFor(u.role));
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'تعذّر إنشاء الحساب');
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-[80vh] grid place-items-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="text-center mb-5">
          <div className="flex justify-center"><Mascot size={80} /></div>
          <h1 className="text-2xl font-black text-brand-ink mt-2">إنشاء حساب جديد</h1>
          <p className="text-slate-500 text-sm">ابدأ رحلة طفلك مع تحدي</p>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          {roles.map((r) => (
            <button key={r.key} onClick={() => setRole(r.key)}
              className={`rounded-2xl p-3 text-center border-2 transition ${
                role === r.key ? 'border-brand-pink bg-pink-50' : 'border-slate-200 bg-white'
              }`}>
              <div className="text-2xl">{r.emoji}</div>
              <div className="font-black text-sm text-brand-ink">{r.label}</div>
              <div className="text-[10px] text-slate-500">{r.desc}</div>
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="card space-y-4">
          {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
          <div>
            <label className="label">الاسم الكامل</label>
            <input className="input" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} required />
          </div>
          <div>
            <label className="label">البريد الإلكتروني</label>
            <input type="email" className="input" value={form.email} onChange={(e) => set('email', e.target.value)} required />
          </div>
          <div>
            <label className="label">كلمة المرور</label>
            <input type="password" className="input" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={4} />
          </div>
          {role !== 'STUDENT' && (
            <div>
              <label className="label">الولاية</label>
              <select className="input" value={form.region} onChange={(e) => set('region', e.target.value)} required={role === 'PARENT'}>
                <option value="">— اختر —</option>
                {GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
          )}
          {role === 'STUDENT' && (
            <div>
              <label className="label">عمر الطفل</label>
              <input type="number" min={3} max={18} className="input" value={form.age} onChange={(e) => set('age', +e.target.value)} />
            </div>
          )}
          <button disabled={busy} className="btn-pink w-full">{busy ? '…' : 'إنشاء الحساب ←'}</button>
          <p className="text-center text-sm text-slate-500">
            لديك حساب؟ <Link to="/login" className="text-brand-pink font-bold">تسجيل الدخول</Link>
            <br />معلم أو روضة أو مركز؟ <Link to="/partners" className="text-brand-blue font-bold">كن شريكاً</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
