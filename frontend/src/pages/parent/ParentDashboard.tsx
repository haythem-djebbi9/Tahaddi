import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { ReviewForm } from '../public/Reviews';
import { useAuth } from '../../auth';

export default function ParentDashboard() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [children, setChildren] = useState<any[] | null>(null);
  const [pwdFor, setPwdFor] = useState<any>(null);
  const [mode, setMode] = useState<'none' | 'create' | 'link'>('none');
  const [created, setCreated] = useState<any>(null);
  const [linkCode, setLinkCode] = useState('');
  const [child, setChild] = useState({ fullName: '', age: 7, username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/parent/children').then((r) => setChildren(r.data)).catch(() => setChildren([]));
  useEffect(() => { load(); }, []);

  const createChild = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const { data } = await api.post('/parent/children', child);
      setCreated({ ...data.credentials, id: data.child?.id, name: data.child?.fullName });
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

      {params.get('welcome') && (
        <div className="card mb-5 bg-gradient-to-l from-pink-50 to-sky-50 border border-pink-100">
          <div className="text-xl font-black text-brand-navy">مرحباً بك في عائلة تحدي يا {user?.fullName?.split(' ')[0]} 🎉</div>
          <p className="text-sm text-slate-600 mt-1">الخطوة التالية: أضف طفلك وأعطه اسم مستخدم وكلمة مرور ليدخل إلى عالمه، ثم اطلب له اختبار تقييم المستوى وباقة لتُفتح دوراته.</p>
        </div>
      )}

      {children === null ? (
        <div className="card text-center text-slate-400 py-12">تحميل…</div>
      ) : children.length === 0 ? (
        <div className="card text-center py-10">
          <div className="text-5xl">🧒</div>
          <div className="font-black text-brand-ink text-lg mt-2">أضف طفلك الأول</div>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">تنشئ له حساباً بسيطاً (اسم مستخدم + كلمة مرور) يدخل به من أي جهاز، وتتابع أنت تقدّمه ونتائجه من هنا.</p>
          <div className="flex gap-2 justify-center mt-4">
            <button onClick={() => { setMode('create'); setCreated(null); }} className="btn-pink">+ إضافة طفل</button>
            <button onClick={() => setMode('link')} className="btn-ghost">لديه حساب؟ اربطه بالرمز</button>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {children.map((c) => (
            <div key={c.id} className="card text-right hover:-translate-y-1 transition cursor-pointer" onClick={() => nav(`/parent/children/${c.id}`)}>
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
              <div className="text-xs text-slate-500 mt-3" dir="auto">🔐 يدخل باسم المستخدم: <b className="font-mono text-brand-navy">{c.username || c.email}</b></div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                <span className="text-brand-pink font-bold text-sm">عرض التقرير ←</span>
                <button onClick={(e) => { e.stopPropagation(); setPwdFor({ id: c.id, name: c.fullName, password: '', done: null, err: '' }); }} className="text-xs font-bold text-slate-500 hover:text-brand-navy">🔑 كلمة مرور جديدة</button>
              </div>
            </div>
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

      {pwdFor && (
        <Modal onClose={() => setPwdFor(null)}>
          {pwdFor.done ? (
            <div className="space-y-3 text-center">
              <div className="text-4xl">🔑</div>
              <h3 className="text-xl font-black text-brand-ink">تم تغيير كلمة المرور</h3>
              <div className="bg-slate-50 rounded-2xl p-4 text-right space-y-1 text-sm">
                <div><b>اسم المستخدم:</b> <span className="font-mono text-brand-pink">{pwdFor.done.username}</span></div>
                <div><b>كلمة المرور الجديدة:</b> <span className="font-mono text-brand-pink">{pwdFor.done.password}</span></div>
              </div>
              <button onClick={() => setPwdFor(null)} className="btn-pink w-full">تم</button>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={async (e) => {
              e.preventDefault();
              try { const { data } = await api.post(`/parent/children/${pwdFor.id}/password`, { password: pwdFor.password }); setPwdFor({ ...pwdFor, done: data }); }
              catch (er: any) { setPwdFor({ ...pwdFor, err: er?.response?.data?.message || 'تعذّر التغيير' }); }
            }}>
              <h3 className="text-xl font-black text-brand-ink">كلمة مرور جديدة لـ {pwdFor.name}</h3>
              {pwdFor.err && <div className="bg-red-50 text-red-600 rounded-xl p-2 text-sm">{pwdFor.err}</div>}
              <input className="input" autoFocus minLength={4} required placeholder="4 أحرف على الأقل" value={pwdFor.password} onChange={(e) => setPwdFor({ ...pwdFor, password: e.target.value })} />
              <button className="btn-pink w-full">حفظ</button>
            </form>
          )}
        </Modal>
      )}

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
              {created.id && (
                <button onClick={() => nav(`/parent/children/${created.id}?ask=test`)} className="w-full rounded-2xl bg-violet-50 border border-violet-100 p-3 text-right">
                  <b className="text-brand-purple">📝 الخطوة التالية: اطلب اختبار تقييم المستوى</b>
                  <span className="block text-xs text-slate-500">لتعرف مستوى طفلك وتختار له الدورات والباقة المناسبة.</span>
                </button>
              )}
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
