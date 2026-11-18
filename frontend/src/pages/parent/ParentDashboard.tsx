import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { ReviewForm } from '../public/Reviews';

export default function ParentDashboard() {
  const nav = useNavigate();
  const [children, setChildren] = useState<any[]>([]);
  const [mode, setMode] = useState<'none' | 'create' | 'link'>('none');
  const [created, setCreated] = useState<any>(null);
  const [linkCode, setLinkCode] = useState('');
  const [child, setChild] = useState({ fullName: '', age: 7, username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/parent/children').then((r) => setChildren(r.data));
  useEffect(() => { load(); }, []);

  const createChild = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const { data } = await api.post('/parent/children', child);
      setCreated(data.credentials);
      setChild({ fullName: '', age: 7, username: '', password: '' });
      load();
    } catch (e: any) { setErr(e?.response?.data?.message || 'خطأ'); }
    finally { setBusy(false); }
  };

  const link = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api.post('/parent/link', { code: linkCode });
      setLinkCode(''); setMode('none'); load();
    } catch (e: any) { setErr(e?.response?.data?.message || 'رمز غير صحيح'); }
    finally { setBusy(false); }
  };

  return (
    <DashboardShell title="مساحة ولي الأمر" accent="pink">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black text-brand-ink">أطفالي</h1>
        <div className="flex gap-2">
          <button onClick={() => { setMode('create'); setCreated(null); }} className="btn-pink text-sm">+ إضافة طفل</button>
          <button onClick={() => setMode('link')} className="btn-ghost text-sm">ربط بالرمز</button>
        </div>
      </div>

      {children.length === 0 ? (
        <div className="card text-center text-slate-400 py-12">لم تُضف أي طفل بعد. أضف طفلاً أو اربطه برمز الطالب.</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {children.map((c) => (
            <button key={c.id} onClick={() => nav(`/parent/children/${c.id}`)} className="card text-right hover:-translate-y-1 transition">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-pink-300 to-blue-300 grid place-items-center text-2xl">🧒</div>
                <div>
                  <div className="font-black text-brand-ink">{c.fullName}</div>
                  <div className="text-xs text-slate-500">{c.age} سنة • رمز {c.linkCode}</div>
                </div>
              </div>
              <div className="flex gap-2 mt-4 text-xs">
                <span className="chip bg-amber-100 text-amber-700">⭐ {c.points} نقطة</span>
                <span className="chip bg-blue-100 text-blue-700">المستوى {c.level}</span>
              </div>
              <div className="text-brand-pink font-bold text-sm mt-3">عرض التقرير ←</div>
            </button>
          ))}
        </div>
      )}

      {/* tools, consultations and reviews */}
      <h2 className="text-xl font-black text-brand-ink mt-10 mb-3">✨ أدوات دمدوم الذكية للأولياء</h2>
      <div className="grid md:grid-cols-3 gap-4">
        {[
          { to: '/programs/development', emoji: '🧩', title: 'نشاط تطوير في البيت', sub: 'نشاط 15 دقيقة للمهارات العقلية والذكية' },
          { to: '/programs/foundation', emoji: '📝', title: 'ورقة عمل للتأسيس', sub: 'حروف أو أعداد، جاهزة للطباعة' },
          { to: '/programs/education', emoji: '🎓', title: 'المساعد الدراسي', sub: 'يشرح درساً من المنهج بمثال وأسئلة' },
        ].map((t) => (
          <button key={t.to} onClick={() => nav(t.to)} className="card text-right bg-gradient-to-l from-violet-50 to-white hover:-translate-y-1 transition">
            <div className="text-3xl">{t.emoji}</div><div className="font-black text-brand-navy mt-1">{t.title}</div><div className="text-sm text-slate-500">{t.sub}</div>
          </button>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-4 mt-6">
        <div className="card bg-gradient-to-l from-pink-50 to-rose-50 flex flex-col">
          <div className="text-3xl">💬</div>
          <div className="font-black text-brand-navy mt-1">تحتاج استشارة تربوية؟</div>
          <p className="text-sm text-slate-600 flex-1">التركيز، القراءة، السلوك، التوجيه الدراسي… مختص يتصل بك، ونصائح أولية فورية من دمدوم.</p>
          <button onClick={() => nav('/consultations')} className="btn-pink mt-3 self-start text-sm">اطلب استشارة ←</button>
        </div>
        <div className="card">
          <div className="font-black text-brand-navy mb-2">⭐ قيّم تجربتك مع تحدي</div>
          <ReviewForm />
        </div>
      </div>

      {/* Create modal */}
      {mode === 'create' && (
        <Modal onClose={() => setMode('none')}>
          {created ? (
            <div className="space-y-3 text-center">
              <div className="text-4xl">🎉</div>
              <h3 className="text-xl font-black text-brand-ink">تم إنشاء حساب الطفل!</h3>
              <p className="text-sm text-slate-500">احفظ بيانات دخول الطفل:</p>
              <div className="bg-slate-50 rounded-2xl p-4 text-right space-y-1 text-sm">
                <div><b>اسم المستخدم:</b> <span className="font-mono text-brand-pink">{created.username}</span></div>
                <div><b>كلمة المرور:</b> <span className="font-mono text-brand-pink">{created.password}</span></div>
                <div><b>البريد (بديل للدخول):</b> {created.email}</div>
                <div><b>رمز الطالب:</b> {created.linkCode}</div>
              </div>
              <p className="text-xs text-slate-500">يسجّل طفلك الدخول باسم المستخدم وكلمة المرور أعلاه.</p>
              <button onClick={() => setMode('none')} className="btn-pink w-full">تم</button>
            </div>
          ) : (
            <form onSubmit={createChild} className="space-y-3">
              <h3 className="text-xl font-black text-brand-ink">إضافة طفل جديد</h3>
              {err && <div className="bg-red-50 text-red-600 rounded-xl p-2 text-sm">{err}</div>}
              <div><label className="label">اسم الطفل</label><input className="input" value={child.fullName} onChange={(e) => setChild({ ...child, fullName: e.target.value })} required /></div>
              <div><label className="label">العمر</label><input type="number" min={3} max={18} className="input" value={child.age} onChange={(e) => setChild({ ...child, age: +e.target.value })} /></div>
              <div>
                <label className="label">اسم مستخدم الطفل (للدخول)</label>
                <input className="input" placeholder="مثال: sami" value={child.username}
                  onChange={(e) => setChild({ ...child, username: e.target.value.replace(/\s/g, '') })} required minLength={3} />
                <p className="text-xs text-slate-400 mt-1">إن تركته فارغاً سنولّده من اسم الطفل.</p>
              </div>
              <div><label className="label">كلمة مرور الطفل</label><input className="input" placeholder="4 أحرف على الأقل" value={child.password} onChange={(e) => setChild({ ...child, password: e.target.value })} required minLength={4} /></div>
              <p className="text-xs text-slate-500 bg-blue-50 rounded-xl p-2">🔐 أنت تحدّد اسم المستخدم وكلمة المرور لطفلك — احفظهما لتسجيل دخوله.</p>
              <button disabled={busy} className="btn-pink w-full">{busy ? '…' : 'إنشاء حساب الطفل'}</button>
            </form>
          )}
        </Modal>
      )}

      {/* Link modal */}
      {mode === 'link' && (
        <Modal onClose={() => setMode('none')}>
          <form onSubmit={link} className="space-y-3">
            <h3 className="text-xl font-black text-brand-ink">ربط طالب موجود</h3>
            <p className="text-sm text-slate-500">أدخل رمز الطالب (مثال: TAH-1001)</p>
            {err && <div className="bg-red-50 text-red-600 rounded-xl p-2 text-sm">{err}</div>}
            <input className="input text-center font-black tracking-wider" value={linkCode} onChange={(e) => setLinkCode(e.target.value.toUpperCase())} placeholder="TAH-XXXX" required />
            <button disabled={busy} className="btn-pink w-full">{busy ? '…' : 'ربط الطالب'}</button>
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}

function Modal({ children, onClose }: { children: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={onClose}>
      <div className="card w-full max-w-md" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}
