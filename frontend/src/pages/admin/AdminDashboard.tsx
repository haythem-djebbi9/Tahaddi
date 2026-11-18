import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, PROGRAM_LABELS, PROGRAM_COLORS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { AiCourseStudio } from '../../components/AiStudio';

const PROGRAMS = Object.keys(PROGRAM_LABELS);

export default function AdminDashboard() {
  const nav = useNavigate();
  const [ov, setOv] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>('');
  const [ai, setAi] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: '', program: 'INTELLIGENCE', ageMin: 4, ageMax: 8, level: 'المستوى الأول' });

  const load = () => {
    api.get('/admin/overview').then((r) => setOv(r.data)).catch(() => {});
    api.get('/courses/mine').then((r) => setCourses(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const { data } = await api.post('/courses', form);
      nav(`/teacher/courses/${data.id}`);
    } finally { setBusy(false); }
  };

  const del = async (id: string, title: string) => {
    if (!confirm(`حذف الدورة "${title}"؟`)) return;
    await api.delete(`/courses/${id}`); load();
  };

  const shown = filter ? courses.filter((c) => c.program === filter) : courses;

  return (
    <DashboardShell title="لوحة الإدارة" accent="purple"
      right={<div className="flex gap-2">
        <button onClick={() => setAi(true)} className="bg-white/20 text-white rounded-full px-4 py-1.5 text-sm font-black">✨ دورة بالذكاء الاصطناعي</button>
        <button onClick={() => setOpen(true)} className="bg-white text-brand-purple rounded-full px-4 py-1.5 text-sm font-black">+ دورة جديدة</button>
      </div>}>
      {ai && <AiCourseStudio onClose={() => setAi(false)} onCreated={(id) => nav(`/teacher/courses/${id}?tab=lessons`)} />}

      {/* everything that waits for the admin */}
      <div className="space-y-3 mb-6">
        {[
          { n: ov?.pendingPartners, to: '/admin/partners', emoji: '🤝', text: 'طلب شراكة بانتظار الاعتماد', sub: 'راجع المؤسسة وحدّد نسبة تخفيض الكتب.' },
          { n: ov?.newConsultations, to: '/admin/community?tab=consultations', emoji: '💬', text: 'استشارة جديدة', sub: 'عيّن مختصاً وحدّد موعداً مع الولي.' },
          { n: ov?.newOrders, to: '/admin/orders?status=NEW', emoji: '🧾', text: 'طلب كتب جديد بانتظار التأكيد', sub: 'اتصل بالعميل لتأكيد الطلب ثم حدّث حالته حتى التسليم.' },
          { n: ov?.pendingRequests, to: '/admin/packages?tab=requests', emoji: '📥', text: 'طلب اشتراك في باقة بانتظار موافقتك', sub: 'راجع الطلبات واقبلها لفتح الدورات للطلاب.' },
          { n: ov?.pendingReviews, to: '/admin/community?tab=reviews', emoji: '⭐', text: 'رأي ولي بانتظار النشر', sub: 'انشر الآراء المناسبة لتظهر في الموقع.' },
        ].filter((a) => a.n > 0).map((a) => (
          <button key={a.to} onClick={() => nav(a.to)}
            className="w-full card bg-gradient-to-l from-amber-50 to-pink-50 flex items-center justify-between text-right hover:-translate-y-0.5 transition py-4">
            <div><div className="font-black text-brand-navy">{a.emoji} {a.n} {a.text}</div><div className="text-sm text-slate-600">{a.sub}</div></div>
            <span className="btn-pink text-sm">افتح ←</span>
          </button>
        ))}
      </div>

      {/* admin sections */}
      <h2 className="text-lg font-black text-brand-ink mb-3">أقسام الإدارة</h2>
      <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-9 gap-3 mb-8">
        {[
          { to: '/admin/stats', emoji: '📊', label: 'لوحة القيادة BI', sub: 'كل المؤشرات والرسوم' },
          { to: '/admin/tests', emoji: '📝', label: 'الاختبارات', sub: 'PDF + تصحيح بالذكاء الاصطناعي' },
          { to: '/admin/partners', emoji: '🤝', label: 'الشركاء', sub: `${ov?.partners ?? 0} معتمد` },
          { to: '/admin/community?tab=consultations', emoji: '💬', label: 'الاستشارات', sub: `${ov?.newConsultations ?? 0} جديدة` },
          { to: '/admin/community?tab=reviews', emoji: '⭐', label: 'آراء الأولياء', sub: `${ov?.pendingReviews ?? 0} للمراجعة` },
          { to: '/admin/community?tab=salons', emoji: '🎪', label: 'الصالونات', sub: 'الفعاليات والمسجّلون' },
          { to: '/admin/orders', emoji: '🧾', label: 'طلبات الكتب', sub: `${ov?.newOrders ?? 0} جديدة` },
          { to: '/admin/store', emoji: '📚', label: 'الكتب والمتجر', sub: `${ov?.products ?? 0} منتج` },
          { to: '/admin/packages', emoji: '📦', label: 'الباقات والمواد', sub: `${ov?.packages ?? 0} باقة` },
        ].map((x) => (
          <button key={x.to} onClick={() => nav(x.to)} className="card text-center hover:-translate-y-1 hover:shadow-card transition py-4">
            <div className="text-3xl">{x.emoji}</div>
            <div className="font-black text-brand-navy text-sm mt-1">{x.label}</div>
            <div className="text-[11px] text-slate-500">{x.sub}</div>
          </button>
        ))}
      </div>

      {/* Overview */}
      <h2 className="text-lg font-black text-brand-ink mb-3">نظرة عامة</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-8">
        <Stat emoji="📚" value={ov?.courses} label="الدورات" />
        <Stat emoji="🌍" value={ov?.published} label="منشورة" />
        <Stat emoji="📝" value={ov?.drafts} label="مسودات" />
        <Stat emoji="🎬" value={ov?.lessons} label="الدروس" />
        <Stat emoji="🧒" value={ov?.students} label="الطلاب" />
        <Stat emoji="👨‍👩‍👧" value={ov?.parents} label="الأولياء" />
        <Stat emoji="📦" value={ov?.packages} label="الباقات" />
        <Stat emoji="🛒" value={ov?.products} label="منتجات المتجر" />
      </div>

      {/* Categories summary */}
      <h2 className="text-lg font-black text-brand-ink mb-3">فئات الدورات</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {PROGRAMS.map((p) => (
          <button key={p} onClick={() => setFilter(p)}
            className={`rounded-3xl p-5 text-right shadow-soft transition hover:-translate-y-1 ${PROGRAM_COLORS[p]}`}>
            <div className="text-sm font-bold opacity-80">فئة</div>
            <div className="text-lg font-black text-brand-ink">{PROGRAM_LABELS[p]}</div>
            <div className="mt-2 text-2xl font-black">{ov?.byProgram?.[p] ?? '—'} <span className="text-sm font-bold">دورة</span></div>
          </button>
        ))}
      </div>

      {/* Course management */}
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h2 className="text-lg font-black text-brand-ink">إدارة الدورات</h2>
        <div className="flex flex-wrap gap-2">
          <Chip active={filter === ''} onClick={() => setFilter('')}>الكل ({courses.length})</Chip>
          {PROGRAMS.map((p) => <Chip key={p} active={filter === p} onClick={() => setFilter(p)}>{PROGRAM_LABELS[p]}</Chip>)}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="card text-center text-slate-400 py-10">لا دورات في هذه الفئة.</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map((c) => (
            <div key={c.id} className="card flex flex-col">
              <div className="flex items-center justify-between">
                <span className={`chip ${PROGRAM_COLORS[c.program]}`}>{PROGRAM_LABELS[c.program]}</span>
                <span className={`chip text-xs ${c.published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                  {c.published ? 'منشورة' : 'مسودة'}
                </span>
              </div>
              <h3 className="font-black text-brand-ink mt-3">{c.title}</h3>
              <div className="text-xs text-slate-400 mt-1">👩‍🏫 {c.teacher?.fullName || '—'} • {c.lessons?.length || 0} دروس</div>
              <div className="flex gap-2 mt-3 text-xs">
                <span className="chip bg-blue-50 text-blue-700">SEO {c.seoScore}</span>
                <span className="chip bg-purple-50 text-purple-700">GEO {c.geoScore}</span>
                <span className="chip bg-slate-100">{c.ageMin}-{c.ageMax} سنة</span>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => nav(`/teacher/courses/${c.id}`)} className="btn-blue text-sm flex-1">تحرير وإدارة الدروس</button>
                <button onClick={() => del(c.id, c.title)} className="btn-ghost text-red-500 text-sm">حذف</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={create} className="card w-full max-w-md space-y-4">
            <h3 className="text-xl font-black text-brand-ink">➕ دورة جديدة</h3>
            <div>
              <label className="label">عنوان الدورة</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="مثال: تحدي القراءة - المستوى الأول" />
            </div>
            <div>
              <label className="label">الفئة (البرنامج)</label>
              <select className="input" value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })}>
                {PROGRAMS.map((p) => <option key={p} value={p}>{PROGRAM_LABELS[p]}</option>)}
              </select>
            </div>
            <div>
              <label className="label">المستوى</label>
              <input className="input" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">من عمر</label><input type="number" className="input" value={form.ageMin} onChange={(e) => setForm({ ...form, ageMin: +e.target.value })} /></div>
              <div><label className="label">إلى عمر</label><input type="number" className="input" value={form.ageMax} onChange={(e) => setForm({ ...form, ageMax: +e.target.value })} /></div>
            </div>
            <p className="text-xs text-slate-500 bg-blue-50 rounded-xl p-2">بعد الإنشاء ستنتقل لصفحة الدورة لإضافة الدروس (فيديو + PDF + اختبار ذكي) وضبط SEO/GEO.</p>
            <div className="flex gap-2">
              <button disabled={busy} className="btn-pink flex-1">{busy ? '…' : 'إنشاء ومتابعة ←'}</button>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost">إلغاء</button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

function Stat({ emoji, value, label }: { emoji: string; value: any; label: string }) {
  return (
    <div className="card text-center py-4">
      <div className="text-2xl">{emoji}</div>
      <div className="text-2xl font-black text-brand-ink">{value ?? '—'}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: any }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-bold transition ${active ? 'bg-brand-purple text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
      {children}
    </button>
  );
}
