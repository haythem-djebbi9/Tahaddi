import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, PROGRAM_LABELS, PROGRAM_COLORS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';

const PROGRAMS = Object.keys(PROGRAM_LABELS);

export default function AdminDashboard() {
  const nav = useNavigate();
  const [ov, setOv] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>('');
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
        <button onClick={() => nav('/admin/packages')} className="bg-white/20 text-white rounded-full px-4 py-1.5 text-sm font-black">📦 الباقات والمواد</button>
        <button onClick={() => nav('/admin/store')} className="bg-white/20 text-white rounded-full px-4 py-1.5 text-sm font-black">📚 الكتب</button>
        <button onClick={() => nav('/admin/orders')} className="bg-white/20 text-white rounded-full px-4 py-1.5 text-sm font-black">🧾 الطلبات{ov?.newOrders ? ` (${ov.newOrders})` : ''}</button>
        <button onClick={() => setOpen(true)} className="bg-white text-brand-purple rounded-full px-4 py-1.5 text-sm font-black">+ دورة جديدة</button>
      </div>}>

      {ov?.newOrders > 0 && (
        <button onClick={() => nav('/admin/orders?status=NEW')}
          className="w-full card mb-4 bg-gradient-to-l from-emerald-100 to-sky-100 flex items-center justify-between text-right hover:-translate-y-0.5 transition">
          <div>
            <div className="text-lg font-black text-brand-navy">🧾 {ov.newOrders} طلب كتب جديد بانتظار التأكيد</div>
            <div className="text-sm text-slate-600">اتصل بالعميل لتأكيد الطلب ثم حدّث حالته حتى التسليم.</div>
          </div>
          <span className="btn-pink text-sm">إدارة الطلبات ←</span>
        </button>
      )}

      {ov?.pendingRequests > 0 && (
        <button onClick={() => nav('/admin/packages?tab=requests')}
          className="w-full card mb-6 bg-gradient-to-l from-amber-100 to-pink-100 flex items-center justify-between text-right hover:-translate-y-0.5 transition">
          <div>
            <div className="text-lg font-black text-brand-navy">📥 {ov.pendingRequests} طلب اشتراك في باقة بانتظار موافقتك</div>
            <div className="text-sm text-slate-600">راجع الطلبات واقبلها لفتح الدورات للطلاب.</div>
          </div>
          <span className="btn-pink text-sm">مراجعة الطلبات ←</span>
        </button>
      )}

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
