import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, TRACKS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { useAuth } from '../../auth';

/** Admin home: what is waiting for me today, the key numbers, and the most frequent actions. */
export default function AdminDashboard() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [ov, setOv] = useState<any>(null);
  useEffect(() => { api.get('/admin/overview').then((r) => setOv(r.data)).catch(() => setOv({})); }, []);

  const todo = [
    { n: ov?.pendingRequests, to: '/admin/packages?tab=requests', emoji: '📥', text: 'طلب اشتراك في باقة', sub: 'اقبل الطلب لتُفتح الدورات للطفل.' },
    { n: ov?.testRequests, to: '/admin/tests?tab=requests', emoji: '📥', text: 'طلب اختبار تقييم مستوى', sub: 'أرسل للطفل اختباراً جاهزاً أو ملف PDF جديداً.' },
    { n: ov?.testsToGrade, to: '/admin/tests', emoji: '📝', text: 'إجابة اختبار تنتظر المراجعة', sub: 'راجع تصحيح الذكاء الاصطناعي ثم أرسل النتيجة للولي.' },
    { n: ov?.newOrders, to: '/admin/orders?status=NEW', emoji: '🧾', text: 'طلب كتب جديد', sub: 'اتصل بالعميل لتأكيد الطلب ثم تابع التوصيل.' },
    { n: ov?.pendingPartners, to: '/admin/partners?status=PENDING', emoji: '🤝', text: 'طلب شراكة', sub: 'راجع المؤسسة وحدّد نسبة تخفيض الكتب.' },
    { n: ov?.newConsultations, to: '/admin/community?tab=consultations', emoji: '💬', text: 'استشارة جديدة', sub: 'عيّن مختصاً وحدّد موعداً مع الولي.' },
    { n: ov?.pendingReviews, to: '/admin/community?tab=reviews', emoji: '⭐', text: 'رأي ولي بانتظار النشر', sub: 'انشر الآراء المناسبة لتظهر في الموقع.' },
  ].filter((a) => Number(a.n) > 0);

  const hour = new Date().getHours();
  const hello = hour < 12 ? 'صباح الخير' : hour < 18 ? 'مرحباً' : 'مساء الخير';
  const perTrack = TRACKS.map((t) => ({ ...t, n: t.programs.reduce((s, p) => s + Number(ov?.byProgram?.[p] || 0), 0) }));

  return (
    <DashboardShell title="الرئيسية" accent="purple">
      {/* greeting */}
      <div className="card bg-gradient-to-l from-violet-100 via-sky-50 to-pink-50 mb-6">
        <h1 className="text-2xl font-black text-brand-navy">{hello} {user?.fullName?.split(' ')[0]} 👋</h1>
        <p className="text-slate-600 mt-1">
          {new Date().toLocaleDateString('ar-TN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          {ov && (todo.length ? ` — لديك ${todo.reduce((s, a) => s + Number(a.n), 0)} مهمة تنتظرك.` : ' — لا شيء ينتظرك الآن ✨')}
        </p>
      </div>

      {/* to-do */}
      <h2 className="text-lg font-black text-brand-ink mb-3">📌 ما ينتظرك</h2>
      {!ov ? (
        <div className="card text-slate-400 mb-8">تحميل…</div>
      ) : todo.length === 0 ? (
        <div className="card mb-8 flex items-center gap-3 bg-green-50 border border-green-100">
          <span className="text-3xl">✅</span>
          <div><div className="font-black text-green-800">كل شيء تحت السيطرة</div><div className="text-sm text-green-700">ستظهر هنا الطلبات والاختبارات والاستشارات الجديدة فور وصولها، مع إشعار في الجرس 🔔.</div></div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-3 mb-8">
          {todo.map((a) => (
            <button key={a.to} onClick={() => nav(a.to)}
              className="card bg-gradient-to-l from-amber-50 to-pink-50 flex items-center gap-3 text-right hover:-translate-y-0.5 transition py-4">
              <div className="w-12 h-12 rounded-2xl bg-white grid place-items-center text-2xl shrink-0">{a.emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="font-black text-brand-navy"><span className="text-rose-500">{a.n}</span> {a.text}</div>
                <div className="text-sm text-slate-600">{a.sub}</div>
              </div>
              <span className="btn-pink text-sm shrink-0">افتح ←</span>
            </button>
          ))}
        </div>
      )}

      {/* quick actions */}
      <h2 className="text-lg font-black text-brand-ink mb-3">⚡ إجراءات سريعة</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-8">
        {[
          { to: '/admin/courses?ai=1', emoji: '✨', label: 'دورة بالذكاء الاصطناعي', sub: 'جاهزة في دقيقة' },
          { to: '/admin/tests', emoji: '📝', label: 'اختبار من ملف PDF', sub: 'في الموقع أو على ورقة' },
          { to: '/admin/packages', emoji: '📦', label: 'باقة جديدة', sub: 'سعر + دورات' },
          { to: '/admin/users?new=1', emoji: '👩‍🏫', label: 'حساب معلم', sub: 'أو مدير' },
          { to: '/admin/store', emoji: '📚', label: 'كتاب / منتج', sub: 'المتجر' },
          { to: '/admin/stats', emoji: '📊', label: 'لوحة القيادة', sub: 'كل المؤشرات' },
        ].map((x) => (
          <button key={x.to} onClick={() => nav(x.to)} className="card text-center hover:-translate-y-1 hover:shadow-card transition py-4">
            <div className="text-3xl">{x.emoji}</div>
            <div className="font-black text-brand-navy text-sm mt-1">{x.label}</div>
            <div className="text-[11px] text-slate-500">{x.sub}</div>
          </button>
        ))}
      </div>

      {/* key numbers */}
      <h2 className="text-lg font-black text-brand-ink mb-3">📈 بالأرقام</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-8">
        <Stat emoji="🧒" value={ov?.students} label="تلميذ" to="/admin/users?role=STUDENT" />
        <Stat emoji="👨‍👩‍👧" value={ov?.parents} label="ولي أمر" to="/admin/users?role=PARENT" />
        <Stat emoji="🤝" value={ov?.partners} label="شريك معتمد" to="/admin/partners" />
        <Stat emoji="🎬" value={ov?.published} label="دورة منشورة" to="/admin/courses" sub={ov?.drafts ? `+ ${ov.drafts} مسودة` : ''} />
        <Stat emoji="📦" value={ov?.packages} label="باقة" to="/admin/packages" />
        <Stat emoji="📚" value={ov?.products} label="كتاب ومنتج" to="/admin/store" />
      </div>

      {/* programs */}
      <h2 className="text-lg font-black text-brand-ink mb-3">🎓 برامجنا</h2>
      <div className="grid md:grid-cols-3 gap-4">
        {perTrack.map((t) => (
          <button key={t.key} onClick={() => nav('/admin/courses')} className={`rounded-3xl p-5 text-right shadow-soft transition hover:-translate-y-1 bg-gradient-to-l ${t.color}`}>
            <div className="text-3xl">{t.emoji}</div>
            <div className="text-lg font-black text-brand-ink mt-1">{t.title}</div>
            <div className="text-xs text-slate-600">{t.tagline}</div>
            <div className="mt-2 text-2xl font-black text-brand-navy">{ov ? t.n : '—'} <span className="text-sm font-bold">دورة</span></div>
          </button>
        ))}
      </div>
    </DashboardShell>
  );
}

function Stat({ emoji, value, label, to, sub }: { emoji: string; value: any; label: string; to: string; sub?: string }) {
  const nav = useNavigate();
  return (
    <button onClick={() => nav(to)} className="card text-center py-4 hover:-translate-y-0.5 transition">
      <div className="text-2xl">{emoji}</div>
      <div className="text-2xl font-black text-brand-ink">{value ?? '—'}</div>
      <div className="text-xs text-slate-500">{label}</div>
      {sub && <div className="text-[10px] text-slate-400">{sub}</div>}
    </button>
  );
}
