import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, PROGRAM_LABELS, PROGRAM_COLORS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { useAuth } from '../../auth';

export default function TeacherDashboard() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', program: 'INTELLIGENCE', ageMin: 4, ageMax: 8 });
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/courses/mine').then((r) => setCourses(r.data));
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const { data } = await api.post('/courses', form);
      nav(`/teacher/courses/${data.id}`);
    } finally { setBusy(false); }
  };

  const avg = (k: string) => courses.length ? Math.round(courses.reduce((s, c) => s + (c[k] || 0), 0) / courses.length) : 0;

  return (
    <DashboardShell title="لوحة المعلم" accent="blue"
      right={<div className="flex gap-2">
        {user?.role === 'ADMIN' && <button onClick={() => nav('/admin/store')} className="bg-white/20 text-white rounded-full px-4 py-1.5 text-sm font-black">🛒 إدارة المتجر</button>}
        <button onClick={() => setOpen(true)} className="bg-white text-brand-blue rounded-full px-4 py-1.5 text-sm font-black">+ دورة جديدة</button>
      </div>}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Stat label="دوراتي" value={courses.length} emoji="📚" />
        <Stat label="منشورة" value={courses.filter((c) => c.published).length} emoji="🌍" />
        <Stat label="متوسط SEO" value={avg('seoScore')} emoji="🔍" />
        <Stat label="متوسط GEO" value={avg('geoScore')} emoji="🤖" />
      </div>

      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="text-xl font-black text-brand-ink">الدورات حسب الفئة</h2>
        <div className="flex flex-wrap gap-2">
          <FilterChip active={filter === ''} onClick={() => setFilter('')}>الكل ({courses.length})</FilterChip>
          {Object.keys(PROGRAM_LABELS).map((p) => (
            <FilterChip key={p} active={filter === p} onClick={() => setFilter(p)}>
              {PROGRAM_LABELS[p]} ({courses.filter((c) => c.program === p).length})
            </FilterChip>
          ))}
        </div>
      </div>
      {courses.length === 0 ? (
        <div className="card text-center text-slate-400 py-12">لا توجد دورات بعد. أنشئ دورتك الأولى بالزر أعلى الصفحة!</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(filter ? courses.filter((c) => c.program === filter) : courses).map((c) => (
            <button key={c.id} onClick={() => nav(`/teacher/courses/${c.id}`)} className="card text-right hover:-translate-y-1 transition">
              <div className="flex items-center justify-between">
                <span className={`chip ${PROGRAM_COLORS[c.program]}`}>{PROGRAM_LABELS[c.program]}</span>
                <span className={`chip text-xs ${c.published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                  {c.published ? 'منشورة' : 'مسودة'}
                </span>
              </div>
              <h3 className="font-black text-brand-ink mt-3">{c.title}</h3>
              <div className="flex gap-2 mt-3 text-xs">
                <span className="chip bg-blue-50 text-blue-700">SEO {c.seoScore}</span>
                <span className="chip bg-purple-50 text-purple-700">GEO {c.geoScore}</span>
                <span className="chip bg-slate-100">{c.ageMin}-{c.ageMax} سنة</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={create} className="card w-full max-w-md space-y-4">
            <h3 className="text-xl font-black text-brand-ink">دورة جديدة</h3>
            <div>
              <label className="label">عنوان الدورة</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div>
              <label className="label">البرنامج</label>
              <select className="input" value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })}>
                {Object.entries(PROGRAM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">من عمر</label><input type="number" className="input" value={form.ageMin} onChange={(e) => setForm({ ...form, ageMin: +e.target.value })} /></div>
              <div><label className="label">إلى عمر</label><input type="number" className="input" value={form.ageMax} onChange={(e) => setForm({ ...form, ageMax: +e.target.value })} /></div>
            </div>
            <div className="flex gap-2">
              <button disabled={busy} className="btn-pink flex-1">{busy ? '…' : 'إنشاء ومتابعة'}</button>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost">إلغاء</button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

function Stat({ label, value, emoji }: { label: string; value: number; emoji: string }) {
  return (
    <div className="card text-center">
      <div className="text-2xl">{emoji}</div>
      <div className="text-2xl font-black text-brand-ink">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: any }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-bold transition ${active ? 'bg-brand-blue text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
      {children}
    </button>
  );
}
