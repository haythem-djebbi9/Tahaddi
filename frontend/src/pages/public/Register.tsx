import { useState } from 'react';
import { GOVERNORATES } from '../../cart';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth';
import { Mascot } from '../../components/Mascot';

/**
 * Families sign up here (one parent account), then create a simple login for each child from their space.
 * Teachers, kindergartens and centers apply as partners; staff accounts are created by the admin.
 */
export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', region: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const payload: any = { ...form, role: 'PARENT' };
      if (!payload.phone) delete payload.phone;
      await register(payload);
      nav('/parent?welcome=1');
    } catch (e: any) {
      const m = e?.response?.data?.message;
      setErr(Array.isArray(m) ? m.join(' — ') : m || 'تعذّر إنشاء الحساب');
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-[80vh] grid place-items-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="text-center mb-5">
          <div className="flex justify-center"><Mascot size={80} /></div>
          <h1 className="text-2xl font-black text-brand-ink mt-2">حساب العائلة</h1>
          <p className="text-slate-500 text-sm">حساب واحد لولي الأمر، ثم تضيف أطفالك في خطوة واحدة.</p>
        </div>

        <ol className="grid grid-cols-3 gap-2 mb-4 text-center">
          {[['1', '👨‍👩‍👧', 'أنشئ حسابك'], ['2', '🧒', 'أضف أطفالك'], ['3', '🚀', 'يبدأ الطفل التعلّم']].map(([n, e, t]) => (
            <li key={n} className="rounded-2xl bg-white border border-slate-100 p-3">
              <div className="text-2xl">{e}</div>
              <div className="text-xs font-black text-brand-navy mt-1">{n}. {t}</div>
            </li>
          ))}
        </ol>

        <form onSubmit={submit} className="card space-y-4">
          {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
          <div>
            <label className="label">الاسم الكامل (ولي الأمر)</label>
            <input className="input" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} required minLength={3} autoComplete="name" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">البريد الإلكتروني</label>
              <input type="email" dir="ltr" className="input" value={form.email} onChange={(e) => set('email', e.target.value)} required autoComplete="email" />
            </div>
            <div>
              <label className="label">الهاتف</label>
              <input type="tel" dir="ltr" className="input" placeholder="اختياري" value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">كلمة المرور</label>
              <input type="password" className="input" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={6} autoComplete="new-password" placeholder="6 أحرف على الأقل" />
            </div>
            <div>
              <label className="label">الولاية</label>
              <select className="input" value={form.region} onChange={(e) => set('region', e.target.value)} required>
                <option value="">— اختر —</option>
                {GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
          </div>
          <button disabled={busy} className="btn-pink w-full">{busy ? '…' : 'إنشاء الحساب ←'}</button>
          <p className="text-center text-sm text-slate-500">لديك حساب؟ <Link to="/login" className="text-brand-pink font-bold">تسجيل الدخول</Link></p>
        </form>

        <div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">
          <div className="card bg-purple-50 py-3">
            <div className="font-black text-brand-navy">🧒 أنا طفل</div>
            <div className="text-slate-600 text-xs mt-1">اطلب من والديك إنشاء حسابك، ثم ادخل من <Link to="/login" className="font-bold text-brand-purple">صفحة الدخول</Link> باسم المستخدم.</div>
          </div>
          <div className="card bg-sky-50 py-3">
            <div className="font-black text-brand-navy">👩‍🏫 معلم أو روضة أو مركز؟</div>
            <div className="text-slate-600 text-xs mt-1">أنشئ مجموعاتك ودوراتك واحصل على تخفيض الكتب: <Link to="/partners" className="font-bold text-brand-blue">كن شريكاً</Link></div>
          </div>
        </div>
      </div>
    </div>
  );
}
