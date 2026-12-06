import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { api, PROGRAM_ICONS, PROGRAM_LABELS, TRACKS } from '../../api';
import { useAuth } from '../../auth';
import { DashboardShell } from '../../components/DashboardShell';
import { SeoPanel } from '../../components/SeoPanel';
import { GamePlayer, GAME_TYPES, gameMeta } from '../../components/GamePlayer';

const LEVELS = ['المستوى الأول', 'المستوى الثاني', 'المستوى الثالث', 'مبتدئ', 'متوسط', 'متقدم'];
const TABS = [
  { key: 'info', label: '① المعلومات' },
  { key: 'lessons', label: '② الدروس' },
  { key: 'publish', label: '③ SEO والنشر' },
];

export default function CourseEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const isPartner = user?.role === 'PARTNER';
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'info';
  const setTab = (t: string) => setParams({ tab: t }, { replace: true });

  const [course, setCourse] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [gameCount, setGameCount] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => {
    api.get(`/courses/${id}`).then((r) => { setCourse(r.data); setDirty(false); });
    api.get(`/games/course/${id}`).then((r) => setGameCount(r.data.length)).catch(() => {});
  };
  useEffect(() => { load(); }, [id]);
  useEffect(() => { api.get('/packages/subjects').then((r) => setSubjects(r.data)).catch(() => {}); }, []);

  if (!course) return <DashboardShell title="تحرير الدورة" accent="blue"><div className="card">تحميل…</div></DashboardShell>;

  const set = (k: string, v: any) => { setCourse((c: any) => ({ ...c, [k]: v })); setDirty(true); };
  const lessons = course.lessons || [];

  const save = async (extra: any = {}) => {
    setSaving(true); setMsg('');
    try {
      const payload = {
        title: course.title, slug: course.slug, description: course.description,
        program: course.program, ageMin: course.ageMin, ageMax: course.ageMax, level: course.level, subjectId: course.subjectId || undefined,
        metaTitle: course.metaTitle, metaDescription: course.metaDescription,
        keywords: course.keywords || [], published: course.published, ...extra,
      };
      const { data } = await api.put(`/courses/${id}`, payload);
      setCourse((c: any) => ({ ...c, ...data, lessons: c.lessons }));
      setDirty(false);
      setMsg('✓ تم الحفظ');
      setTimeout(() => setMsg(''), 2500);
    } catch (e: any) {
      setMsg('✗ ' + ([].concat(e?.response?.data?.message || 'تعذّر الحفظ').join('، ')));
    } finally { setSaving(false); }
  };

  // what is still missing before the course is ready for students
  const steps = [
    { label: 'العنوان والوصف', ok: course.title?.length >= 3 && (course.description || '').length >= 20, tab: 'info' },
    { label: 'درس واحد على الأقل', ok: lessons.length > 0, tab: 'lessons' },
    { label: 'فيديو أو PDF', ok: lessons.some((l: any) => l.videoUrl || l.materials?.length), tab: 'lessons' },
    { label: 'اختبار أو لعبة', ok: gameCount > 0, tab: 'lessons' },
    { label: 'SEO 60+', ok: course.seoScore >= 60, tab: 'publish' },
    { label: 'منشورة', ok: course.published, tab: 'publish' },
  ];
  const doneCount = steps.filter((s) => s.ok).length;

  const seoInput = {
    title: course.title, slug: course.slug, description: course.description,
    metaTitle: course.metaTitle, metaDescription: course.metaDescription,
    keywords: course.keywords || [],
    content: lessons.map((l: any) => `${l.title}. ${l.content}`).join('\n'),
  };

  const SaveBar = ({ label = 'حفظ التغييرات' }: { label?: string }) => (
    <div className="sticky bottom-3 z-20 mt-5 flex items-center gap-3 rounded-2xl bg-white/95 backdrop-blur border border-slate-100 shadow-card px-4 py-3">
      <button onClick={() => save()} disabled={saving || !dirty} className="btn-pink disabled:opacity-40">{saving ? 'يحفظ…' : label}</button>
      <span className={`text-sm font-bold ${msg.startsWith('✗') ? 'text-red-500' : 'text-brand-green'}`}>{msg || (dirty ? '● تغييرات غير محفوظة' : 'كل التغييرات محفوظة')}</span>
    </div>
  );

  return (
    <DashboardShell title="تحرير الدورة" accent="blue"
      right={<button onClick={() => nav(isPartner ? '/partner?tab=courses' : user?.role === 'ADMIN' ? '/admin/courses' : '/teacher')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← الدورات</button>}>
      {/* header + readiness checklist */}
      <div className="card mb-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-black text-brand-ink">{course.title}</h1>
            <div className="text-sm text-slate-500 mt-0.5">
              {PROGRAM_ICONS[course.program]} {PROGRAM_LABELS[course.program]} • {lessons.length} دروس • {gameCount} ألعاب
              <span className={`chip mr-2 text-xs ${course.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{course.published ? '🌍 منشورة' : '📝 مسودة'}</span>
            </div>
          </div>
          <div className="text-left">
            <div className="text-xs text-slate-500 font-bold">جاهزية الدورة</div>
            <div className="text-2xl font-black text-brand-blue">{doneCount}/{steps.length}</div>
          </div>
        </div>
        <div className="h-2 rounded-full bg-slate-100 mt-3 overflow-hidden">
          <div className="h-full bg-gradient-to-l from-brand-blue to-emerald-400 transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {steps.map((s) => (
            <button key={s.label} onClick={() => setTab(s.tab)}
              className={`chip text-xs ${s.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'}`}>
              {s.ok ? '✓' : '○'} {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* tabs */}
      <div className="flex gap-2 mb-5 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 rounded-full font-black text-sm whitespace-nowrap transition ${tab === t.key ? 'bg-brand-blue text-white shadow-soft' : 'bg-white text-slate-600 hover:bg-blue-50'}`}>
            {t.label}{t.key === 'lessons' ? ` (${lessons.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'info' && (
        <div className="card max-w-3xl space-y-5">
          <Field label="عنوان الدورة *" hint="اسم واضح يفهمه الولي والطفل، مثال: تعلم الحروف بالألعاب">
            <input className="input text-lg font-bold" value={course.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <Field label="وصف الدورة *" hint={`ماذا سيتعلم الطفل؟ (${(course.description || '').length} حرفاً — 20 على الأقل)`}>
            <textarea rows={4} className="input" value={course.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <Field label="المسار والبرنامج">
            <div className="grid sm:grid-cols-3 gap-3">
              {TRACKS.map((t) => (
                <div key={t.key} className="rounded-2xl border border-slate-100 p-2">
                  <div className="text-xs font-black text-slate-500 mb-1.5">{t.emoji} {t.label}</div>
                  {t.programs.map((k) => (
                    <button key={k} type="button" onClick={() => set('program', k)}
                      className={`w-full rounded-xl p-2 mb-1 text-right border-2 transition flex items-center gap-2 ${course.program === k ? 'border-brand-blue bg-blue-50' : 'border-transparent hover:bg-slate-50'}`}>
                      <span className="text-2xl">{PROGRAM_ICONS[k]}</span>
                      <span className="text-sm font-black text-brand-ink">{PROGRAM_LABELS[k]}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </Field>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="عمر الطفل">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
                <span>من</span><input type="number" min={3} max={18} className="input text-center" value={course.ageMin} onChange={(e) => set('ageMin', +e.target.value)} />
                <span>إلى</span><input type="number" min={3} max={18} className="input text-center" value={course.ageMax} onChange={(e) => set('ageMax', +e.target.value)} />
              </div>
            </Field>
            <Field label="المستوى">
              <input className="input" list="levels" value={course.level || ''} onChange={(e) => set('level', e.target.value)} />
              <datalist id="levels">{LEVELS.map((l) => <option key={l} value={l} />)}</datalist>
            </Field>
            <Field label="المادة (للباقات)" hint="اختياري">
              <select className="input" value={course.subjectId || ''} onChange={(e) => set('subjectId', e.target.value)}>
                <option value="">— بدون مادة —</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          </div>
          <SaveBar />
          {!dirty && <button onClick={() => setTab('lessons')} className="btn-blue">التالي: الدروس ←</button>}
        </div>
      )}

      {tab === 'lessons' && <LessonsManager course={course} reload={load} />}

      {tab === 'publish' && (
        <div className="grid xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-5">
            <div className={`card flex items-center gap-4 ${course.published ? 'bg-emerald-50' : 'bg-amber-50'}`}>
              <div className="text-4xl">{course.published ? '🌍' : '📝'}</div>
              <div className="flex-1">
                <div className="font-black text-brand-ink">{course.published ? 'الدورة منشورة' : 'الدورة مسودة'}</div>
                <div className="text-sm text-slate-600">{isPartner ? (course.published ? '🔒 يراها تلاميذ المجموعات التي تربطها بها فقط.' : 'لا يراها أحد حتى تفعّلها.') : course.published ? 'يراها الجمهور والطلاب.' : 'لا يراها أحد غيرك حتى تنشرها.'}</div>
              </div>
              <button onClick={() => { set('published', !course.published); save({ published: !course.published }); }} disabled={saving}
                className={course.published ? 'btn-ghost' : 'btn-pink'}>{course.published ? 'إلغاء النشر' : '🚀 نشر الدورة'}</button>
            </div>
            <div className="card space-y-4">
              <div>
                <div className="font-black text-brand-ink">ظهور الدورة في Google والذكاء الاصطناعي</div>
                <p className="text-xs text-slate-500">املأ هذه الحقول أو اضغط «اقتراح بالذكاء الاصطناعي» في اللوحة الجانبية.</p>
              </div>
              <Field label="عنوان SEO" hint={`${(course.metaTitle || '').length}/60 حرفاً`}>
                <input className="input" value={course.metaTitle || ''} onChange={(e) => set('metaTitle', e.target.value)} />
              </Field>
              <Field label="وصف الميتا" hint={`${(course.metaDescription || '').length}/160 حرفاً`}>
                <textarea rows={2} className="input" value={course.metaDescription || ''} onChange={(e) => set('metaDescription', e.target.value)} />
              </Field>
              <Field label="الكلمات المفتاحية" hint="افصل بينها بفاصلة">
                <input className="input" value={(course.keywords || []).join('، ')}
                  onChange={(e) => set('keywords', e.target.value.split(/[،,]/).map((s: string) => s.trim()).filter(Boolean))} />
              </Field>
              <details className="text-sm">
                <summary className="cursor-pointer font-bold text-slate-500">إعدادات متقدمة</summary>
                <div className="mt-3"><Field label="الرابط (slug)"><input className="input" dir="ltr" value={course.slug} onChange={(e) => set('slug', e.target.value)} /></Field></div>
              </details>
            </div>
            <SaveBar label="حفظ وتحديث التحليل" />
          </div>
          <SeoPanel input={seoInput} onApplyAI={(ai) => {
            if (ai.metaTitle) set('metaTitle', ai.metaTitle);
            if (ai.metaDescription) set('metaDescription', ai.metaDescription);
            if (ai.keywords) set('keywords', ai.keywords);
          }} />
        </div>
      )}
    </DashboardShell>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: any }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2"><label className="label">{label}</label>{hint && <span className="text-[11px] text-slate-400">{hint}</span>}</div>
      {children}
    </div>
  );
}

// ---------------- Lessons ----------------
function LessonsManager({ course, reload }: { course: any; reload: () => void }) {
  const lessons = [...(course.lessons || [])].sort((a: any, b: any) => a.order - b.order);
  const sectionNames: string[] = Array.from(new Set(lessons.map((l: any) => l.section).filter(Boolean)));
  const lastSection = lessons.length ? lessons[lessons.length - 1].section || '' : '';
  const [adding, setAdding] = useState(lessons.length === 0);
  const [openId, setOpenId] = useState<string | null>(null);

  // Reorder by swapping with the neighbour, then renumber 0..n-1.
  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= lessons.length) return;
    const arr = [...lessons];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    await Promise.all(arr.map((l: any, k: number) => (l.order !== k ? api.put(`/courses/lessons/${l.id}`, { order: k }) : null)));
    reload();
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <p className="text-sm text-slate-500">كل درس = شرح + فيديو + ملفات PDF + ألعاب واختبارات. اضغط على الدرس لفتحه.</p>
        {!adding && <button onClick={() => setAdding(true)} className="btn-blue">+ درس جديد</button>}
      </div>

      {adding && (
        <NewLesson course={course} sections={sectionNames} defaultSection={lastSection}
          onCancel={lessons.length ? () => setAdding(false) : undefined}
          onAdded={(lessonId) => { setAdding(false); setOpenId(lessonId); reload(); }} />
      )}

      <div className="space-y-3">
        {lessons.map((l: any, i: number) => (
          <div key={l.id}>
            {(i === 0 || (lessons[i - 1].section || '') !== (l.section || '')) && (
              <div className="text-sm font-black text-brand-purple mb-2 mt-4">📂 {l.section || 'دروس بدون وحدة'}</div>
            )}
            <LessonCard lesson={l} index={i} sections={sectionNames} reload={reload}
              open={openId === l.id} onToggle={() => setOpenId(openId === l.id ? null : l.id)}
              onUp={i > 0 ? () => move(i, -1) : undefined}
              onDown={i < lessons.length - 1 ? () => move(i, 1) : undefined} />
          </div>
        ))}
      </div>
    </div>
  );
}

function NewLesson({ course, sections, defaultSection, onAdded, onCancel }: {
  course: any; sections: string[]; defaultSection: string; onAdded: (id: string) => void; onCancel?: () => void;
}) {
  const [form, setForm] = useState({ title: '', content: '', videoUrl: '', section: defaultSection, durationMin: 10, points: 15 });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const { data } = await api.post(`/courses/${course.id}/lessons`, form);
      onAdded(data.id);
    } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card mb-5 border-2 border-blue-100 space-y-3 game-pop">
      <div className="flex items-center justify-between">
        <h3 className="font-black text-brand-ink text-lg">+ درس جديد</h3>
        {onCancel && <button type="button" onClick={onCancel} className="text-slate-400 text-sm">إلغاء</button>}
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="label">عنوان الدرس *</label><input className="input" placeholder="مثال: حرف الألف" value={form.title} onChange={(e) => set('title', e.target.value)} required minLength={2} autoFocus /></div>
        <div>
          <label className="label">الوحدة (اختياري)</label>
          <input className="input" list="section-names" placeholder="مثال: الوحدة الأولى" value={form.section} onChange={(e) => set('section', e.target.value)} />
          <datalist id="section-names">{sections.map((s) => <option key={s} value={s} />)}</datalist>
        </div>
      </div>
      <div><label className="label">شرح الدرس</label><textarea className="input" rows={3} placeholder="اكتب الشرح — يستعمله الذكاء الاصطناعي لصنع الاختبارات والألعاب" value={form.content} onChange={(e) => set('content', e.target.value)} /></div>
      <div><label className="label">🎬 رابط فيديو (اختياري)</label><input className="input" dir="ltr" placeholder="https://www.youtube.com/watch?v=..." value={form.videoUrl} onChange={(e) => set('videoUrl', e.target.value)} /></div>
      <details className="text-sm">
        <summary className="cursor-pointer font-bold text-slate-500">خيارات إضافية (المدة والنقاط)</summary>
        <div className="grid grid-cols-2 gap-3 mt-2">
          <div><label className="label">المدة (دقيقة)</label><input type="number" className="input" value={form.durationMin} onChange={(e) => set('durationMin', +e.target.value)} /></div>
          <div><label className="label">النقاط</label><input type="number" className="input" value={form.points} onChange={(e) => set('points', +e.target.value)} /></div>
        </div>
      </details>
      <button disabled={busy} className="btn-blue w-full">{busy ? '…' : 'إضافة الدرس ثم إضافة الملفات والألعاب ←'}</button>
    </form>
  );
}

function LessonCard({ lesson, index, sections, reload, open, onToggle, onUp, onDown }: {
  lesson: any; index: number; sections: string[]; reload: () => void; open: boolean; onToggle: () => void; onUp?: () => void; onDown?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [videoPct, setVideoPct] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [games, setGames] = useState<any[]>([]);
  const [genType, setGenType] = useState('QUIZ');
  const [genBusy, setGenBusy] = useState(false);
  const [video, setVideo] = useState(lesson.videoUrl || '');
  const [edit, setEdit] = useState({ title: lesson.title, section: lesson.section || '', content: lesson.content || '', durationMin: lesson.durationMin, points: lesson.points });
  const [saved, setSaved] = useState('');
  const [preview, setPreview] = useState<any>(null);

  const loadGames = () => api.get(`/games/lesson/${lesson.id}`).then((r) => setGames(r.data));
  useEffect(() => { loadGames(); }, [lesson.id]);
  useEffect(() => { setVideo(lesson.videoUrl || ''); }, [lesson.videoUrl]);

  const flash = (t: string) => { setSaved(t); setTimeout(() => setSaved(''), 2000); };
  const saveLesson = async () => { await api.put(`/courses/lessons/${lesson.id}`, edit); flash('✓ حُفظ الدرس'); reload(); };
  const saveVideo = async () => { await api.put(`/courses/lessons/${lesson.id}`, { videoUrl: video }); flash('✓ حُفظ الفيديو'); reload(); };

  const uploadVideo = async (file: File) => {
    setVideoPct(0);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post(`/courses/lessons/${lesson.id}/video`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => e.total && setVideoPct(Math.round((e.loaded / e.total) * 100)),
      });
      setVideo(data.videoUrl || '');
      reload();
    } catch (e: any) {
      alert(e?.response?.data?.message || 'تعذّر رفع الفيديو');
    } finally { setVideoPct(null); }
  };

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', file.name);
      await api.post(`/courses/lessons/${lesson.id}/materials`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      reload();
    } finally { setUploading(false); }
  };

  const genGame = async () => {
    setGenBusy(true);
    try {
      const { data } = await api.post(`/games/generate/lesson/${lesson.id}`, { type: genType, count: 5 });
      await loadGames();
      setPreview(data);
    } finally { setGenBusy(false); }
  };

  const delMaterial = async (mid: string) => { await api.delete(`/courses/materials/${mid}`); reload(); };
  const delGame = async (gid: string) => { if (confirm('حذف هذه اللعبة؟')) { await api.delete(`/games/${gid}`); loadGames(); } };
  const delLesson = async () => { if (confirm('حذف الدرس وكل ملفاته وألعابه؟')) { await api.delete(`/courses/lessons/${lesson.id}`); reload(); } };
  const nFiles = (lesson.materials || []).length;

  return (
    <div className={`card p-0 overflow-hidden transition ${open ? 'ring-2 ring-blue-100' : ''}`}>
      {/* collapsed row */}
      <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-slate-50" onClick={onToggle}>
        <div className="w-9 h-9 rounded-full bg-brand-blue text-white grid place-items-center font-black shrink-0">{index + 1}</div>
        <div className="flex-1 min-w-0">
          <div className="font-black text-brand-ink truncate">{lesson.title}</div>
          <div className="flex flex-wrap gap-1.5 mt-1 text-[11px] font-bold">
            <span className={`chip py-0.5 ${lesson.videoUrl ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-400'}`}>🎬 {lesson.videoUrl ? 'فيديو' : 'بدون فيديو'}</span>
            <span className={`chip py-0.5 ${nFiles ? 'bg-slate-100 text-slate-700' : 'bg-slate-100 text-slate-400'}`}>📄 {nFiles} ملف</span>
            <span className={`chip py-0.5 ${games.length ? 'bg-blue-50 text-brand-blue' : 'bg-amber-50 text-amber-600'}`}>🎮 {games.length ? `${games.length} لعبة` : 'لا ألعاب'}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button onClick={onUp} disabled={!onUp} title="تحريك لأعلى" className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-30">↑</button>
          <button onClick={onDown} disabled={!onDown} title="تحريك لأسفل" className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-30">↓</button>
        </div>
        <span className="text-slate-400 text-lg w-5 text-center">{open ? '▴' : '▾'}</span>
      </div>

      {open && (
        <div className="border-t border-slate-100 p-4 space-y-4 bg-slate-50/40">
          {saved && <div className="bg-green-50 text-green-700 rounded-xl px-3 py-2 text-sm font-bold">{saved}</div>}

          {/* 1. text */}
          <Block title="📝 الشرح">
            <div className="grid sm:grid-cols-2 gap-2">
              <input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="عنوان الدرس" />
              <input className="input" list={`sec-${lesson.id}`} value={edit.section} onChange={(e) => setEdit({ ...edit, section: e.target.value })} placeholder="الوحدة" />
              <datalist id={`sec-${lesson.id}`}>{sections.map((s) => <option key={s} value={s} />)}</datalist>
            </div>
            <textarea className="input mt-2" rows={3} value={edit.content} onChange={(e) => setEdit({ ...edit, content: e.target.value })} placeholder="شرح الدرس" />
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <label className="text-xs text-slate-500">⏱️</label><input type="number" className="input w-20 py-1.5" value={edit.durationMin} onChange={(e) => setEdit({ ...edit, durationMin: +e.target.value })} /><span className="text-xs text-slate-500">دقيقة</span>
              <label className="text-xs text-slate-500 mr-2">⭐</label><input type="number" className="input w-20 py-1.5" value={edit.points} onChange={(e) => setEdit({ ...edit, points: +e.target.value })} /><span className="text-xs text-slate-500">نقطة</span>
              <button onClick={saveLesson} className="btn-blue text-xs py-2 px-4 mr-auto">حفظ الشرح</button>
            </div>
          </Block>

          {/* 2. video */}
          <Block title="🎬 الفيديو" action={
            <>
              <button onClick={() => videoRef.current?.click()} disabled={videoPct !== null} className="btn-ghost text-xs py-1.5 px-3">
                {videoPct !== null ? `يرفع… ${videoPct}%` : '⬆ رفع MP4'}
              </button>
              <input ref={videoRef} type="file" hidden accept="video/mp4,video/webm,video/*" onChange={(e) => e.target.files?.[0] && uploadVideo(e.target.files[0])} />
            </>
          }>
            <div className="flex gap-2">
              <input className="input py-2 text-sm flex-1" dir="ltr" placeholder="أو الصق رابط YouTube / Vimeo" value={video} onChange={(e) => setVideo(e.target.value)} />
              <button onClick={saveVideo} className="btn-pink text-xs py-2 px-4">حفظ</button>
            </div>
          </Block>

          {/* 3. files */}
          <Block title="📄 ملفات PDF / صور" action={
            <>
              <button onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost text-xs py-1.5 px-3">{uploading ? 'يرفع…' : '+ رفع ملف'}</button>
              <input ref={fileRef} type="file" hidden accept=".pdf,image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </>
          }>
            <div className="flex flex-wrap gap-2">
              {nFiles === 0 && <span className="text-xs text-slate-400">لا ملفات بعد</span>}
              {(lesson.materials || []).map((m: any) => (
                <div key={m.id} className="chip bg-white border border-slate-200 text-xs gap-2">
                  <a href={m.fileUrl} target="_blank" rel="noreferrer" className="hover:text-brand-pink">{m.type === 'PDF' ? '📕' : '🖼️'} {m.title.slice(0, 26)}</a>
                  <button onClick={() => delMaterial(m.id)} className="text-red-400">✕</button>
                </div>
              ))}
            </div>
          </Block>

          {/* 4. games */}
          <Block title="🎮 الألعاب والاختبارات (Gemini)">
            <div className="flex flex-wrap gap-2 mb-3">
              {GAME_TYPES.map((g) => (
                <button key={g.key} onClick={() => setGenType(g.key)}
                  className={`chip text-xs border ${genType === g.key ? 'bg-blue-50 border-brand-blue text-brand-blue' : 'bg-white border-slate-200 text-slate-600'}`}>
                  {g.emoji} {g.label}
                </button>
              ))}
              <button onClick={genGame} disabled={genBusy} className="btn-blue text-xs py-1.5 px-4 mr-auto">{genBusy ? '✨ يولّد…' : `✨ توليد ${gameMeta(genType).label}`}</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {games.length === 0 && <span className="text-xs text-slate-400">لا ألعاب بعد — اختر نوعاً ثم اضغط «توليد»، يصنعها الذكاء الاصطناعي من شرح الدرس.</span>}
              {games.map((g) => (
                <div key={g.id} className="chip bg-white border border-slate-200 text-xs gap-2">
                  <button onClick={() => setPreview(g)} className="hover:text-brand-blue" title="جرّب اللعبة">
                    {gameMeta(g.type).emoji} {g.title.slice(0, 28)} ▶
                    {g.content?._fallback && <span className="text-amber-500" title="محتوى احتياطي (الذكاء الاصطناعي غير متاح)"> ⚠︎</span>}
                  </button>
                  <button onClick={() => delGame(g.id)} className="text-red-400">✕</button>
                </div>
              ))}
            </div>
          </Block>

          <div className="flex justify-end"><button onClick={delLesson} className="text-red-400 hover:text-red-600 text-sm font-bold">🗑 حذف الدرس</button></div>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setPreview(null)}>
          <div className="card w-full max-w-2xl max-h-[88vh] overflow-auto scrollbar-thin" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-black text-brand-ink">{gameMeta(preview.type).emoji} {preview.title}</h3>
              <button onClick={() => setPreview(null)} className="text-slate-400 text-xl">✕</button>
            </div>
            <GamePlayer key={preview.id} game={preview} preview />
          </div>
        </div>
      )}
    </div>
  );
}

function Block({ title, action, children }: { title: string; action?: any; children: any }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-3">
      <div className="flex items-center justify-between mb-2 gap-2"><div className="font-black text-sm text-slate-700">{title}</div><div className="flex gap-1">{action}</div></div>
      {children}
    </div>
  );
}
