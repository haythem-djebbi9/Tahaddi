import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, PROGRAM_LABELS, PROGRAM_COLORS, PROGRAM_ICONS, TRACKS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { AiCourseStudio } from '../../components/AiStudio';
import { useAuth } from '../../auth';

/** Courses: a teacher sees his own, the admin sees every course of the platform (with its author). */
export default function TeacherDashboard() {
  const nav = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [params, setParams] = useSearchParams();
  const [courses, setCourses] = useState<any[] | null>(null);
  const [track, setTrack] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', program: 'INTELLIGENCE', ageMin: 4, ageMax: 8 });
  const [busy, setBusy] = useState(false);
  const ai = params.get('ai') === '1';
  const setAi = (on: boolean) => { const p = new URLSearchParams(params); if (on) p.set('ai', '1'); else p.delete('ai'); setParams(p, { replace: true }); };

  const load = () => api.get('/courses/mine').then((r) => setCourses(r.data)).catch(() => setCourses([]));
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const { data } = await api.post('/courses', form);
      nav(`/teacher/courses/${data.id}?tab=lessons`);
    } finally { setBusy(false); }
  };

  const del = async (c: any) => {
    if (!confirm(`حذف الدورة «${c.title}» نهائياً مع دروسها؟`)) return;
    await api.delete(`/courses/${c.id}`).catch((e) => alert(e?.response?.data?.message || 'تعذّر الحذف'));
    load();
  };

  const list = courses || [];
  const term = q.trim().toLowerCase();
  const progs = track ? (TRACKS.find((t) => t.key === track)?.programs as readonly string[]) : null;
  const shown = list.filter((c) =>
    (!progs || progs.includes(c.program)) &&
    (!status || (status === 'PUB' ? c.published : !c.published)) &&
    (!term || `${c.title} ${c.teacher?.fullName || ''}`.toLowerCase().includes(term)));

  return (
    <DashboardShell title={isAdmin ? 'الدورات' : 'دوراتي'} accent={isAdmin ? 'purple' : 'blue'}
      right={<div className="flex gap-2">
        <button onClick={() => setAi(true)} className="bg-white/20 text-white rounded-full px-4 py-1.5 text-sm font-black">✨ دورة بالذكاء الاصطناعي</button>
        <button onClick={() => setOpen(true)} className="bg-white text-brand-navy rounded-full px-4 py-1.5 text-sm font-black">+ دورة جديدة</button>
      </div>}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Stat label={isAdmin ? 'كل الدورات' : 'دوراتي'} value={list.length} emoji="📚" />
        <Stat label="منشورة" value={list.filter((c) => c.published).length} emoji="🌍" />
        <Stat label="مسودات" value={list.filter((c) => !c.published).length} emoji="📝" />
        <Stat label="الدروس" value={list.reduce((s, c) => s + (c.lessons?.length || 0), 0)} emoji="🎬" />
      </div>

      <div className="card mb-5 flex flex-wrap items-center gap-2">
        <input className="input flex-1 min-w-[200px]" placeholder={isAdmin ? '🔎 ابحث بعنوان الدورة أو اسم المعلم…' : '🔎 ابحث عن دورة…'} value={q} onChange={(e) => setQ(e.target.value)} />
        <FilterChip active={track === ''} onClick={() => setTrack('')}>كل البرامج</FilterChip>
        {TRACKS.map((t) => <FilterChip key={t.key} active={track === t.key} onClick={() => setTrack(t.key)}>{t.emoji} {t.label}</FilterChip>)}
        <span className="w-px h-6 bg-slate-200 mx-1" />
        <FilterChip active={status === ''} onClick={() => setStatus('')}>الكل</FilterChip>
        <FilterChip active={status === 'PUB'} onClick={() => setStatus('PUB')}>منشورة</FilterChip>
        <FilterChip active={status === 'DRAFT'} onClick={() => setStatus('DRAFT')}>مسودات</FilterChip>
      </div>

      {courses === null ? (
        <div className="card text-center text-slate-400 py-12">تحميل…</div>
      ) : list.length === 0 ? (
        <div className="card text-center py-12">
          <div className="text-5xl mb-2">🎬</div>
          <div className="font-black text-brand-ink">لا توجد دورات بعد</div>
          <p className="text-sm text-slate-500 mt-1">ابدأ بدورة يكتبها الذكاء الاصطناعي في دقيقة، ثم عدّلها كما تريد.</p>
          <div className="flex gap-2 justify-center mt-4">
            <button onClick={() => setAi(true)} className="btn-pink">✨ دورة بالذكاء الاصطناعي</button>
            <button onClick={() => setOpen(true)} className="btn-ghost">+ دورة فارغة</button>
          </div>
        </div>
      ) : shown.length === 0 ? (
        <div className="card text-center text-slate-400 py-10">لا نتائج لهذا البحث.</div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {shown.map((c) => (
            <div key={c.id} className="card flex flex-col">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className={`chip ${PROGRAM_COLORS[c.program] || 'bg-slate-100'}`}>{PROGRAM_ICONS[c.program]} {PROGRAM_LABELS[c.program] || c.program}</span>
                <div className="flex gap-1">
                  {c.visibility === 'GROUPS' && <span className="chip text-xs bg-sky-50 text-sky-700" title="لا يراها إلا تلاميذ مجموعات الشريك">🔒 مجموعات</span>}
                  <span className={`chip text-xs ${c.published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{c.published ? 'منشورة' : 'مسودة'}</span>
                </div>
              </div>
              <button onClick={() => nav(`/teacher/courses/${c.id}`)} className="text-right font-black text-brand-ink mt-3 hover:text-brand-blue">{c.title}</button>
              <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-3">
                {isAdmin && <span>👩‍🏫 {c.teacher?.fullName || '—'}{c.teacher?.role === 'PARTNER' ? ' (شريك)' : ''}</span>}
                <span>🎬 {c.lessons?.length || 0} دروس</span>
                <span>👶 {c.ageMin}-{c.ageMax} سنة</span>
              </div>
              <div className="flex gap-2 mt-auto pt-4">
                <button onClick={() => nav(`/teacher/courses/${c.id}`)} className="btn-blue text-sm flex-1">✏️ تحرير والدروس</button>
                {(isAdmin || c.teacherId === user?.id) && <button onClick={() => del(c)} className="btn-ghost text-red-500 text-sm" title="حذف">🗑️</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {ai && <AiCourseStudio onClose={() => setAi(false)} onCreated={(id) => nav(`/teacher/courses/${id}?tab=lessons`)} />}

      {open && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={create} className="card w-full max-w-lg space-y-4 max-h-[92vh] overflow-y-auto">
            <div>
              <h3 className="text-xl font-black text-brand-ink">دورة جديدة</h3>
              <p className="text-xs text-slate-500 mt-1">3 معلومات فقط — ثم تضيف الدروس والفيديو والألعاب.</p>
            </div>
            <div>
              <label className="label">عنوان الدورة *</label>
              <input className="input" placeholder="مثال: تعلم الحروف بالألعاب" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} autoFocus />
            </div>
            <div>
              <label className="label">ماذا سيتعلم الطفل؟</label>
              <textarea rows={2} className="input" placeholder="جملة أو جملتان" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <label className="label">البرنامج</label>
              <div className="space-y-2">
                {TRACKS.map((t) => (
                  <div key={t.key}>
                    <div className="text-[11px] font-black text-slate-400 mb-1">{t.emoji} {t.title}</div>
                    <div className="grid grid-cols-2 gap-2">
                      {t.programs.map((k) => (
                        <button key={k} type="button" onClick={() => setForm({ ...form, program: k })}
                          className={`rounded-2xl p-2 flex items-center gap-2 border-2 transition text-right ${form.program === k ? 'border-brand-blue bg-blue-50' : 'border-slate-100'}`}>
                          <span className="text-2xl">{PROGRAM_ICONS[k]}</span>
                          <span className="text-xs font-black text-brand-ink leading-tight">{PROGRAM_LABELS[k]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <label className="label">عمر الطفل</label>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
                <span>من</span><input type="number" min={3} max={18} className="input text-center" value={form.ageMin} onChange={(e) => setForm({ ...form, ageMin: +e.target.value })} />
                <span>إلى</span><input type="number" min={3} max={18} className="input text-center" value={form.ageMax} onChange={(e) => setForm({ ...form, ageMax: +e.target.value })} />
                <span>سنة</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button disabled={busy} className="btn-pink flex-1">{busy ? '…' : 'إنشاء ثم إضافة الدروس ←'}</button>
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
    <button type="button" onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-bold transition whitespace-nowrap ${active ? 'bg-brand-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
      {children}
    </button>
  );
}
