import { useEffect, useState } from 'react';
import { api, PROGRAM_LABELS, PROGRAM_ICONS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { PROGRAM_THEMES, ProgramCard, ProgramsCarousel, ShowcaseProgram, programHref, themeOf } from '../../components/ProgramsCarousel';
import { picSet } from '../../pic';

// pictures already on the site, for admins who have no image at hand
const GALLERY = [
  '/assets/prog-brain.jpg', '/assets/prog-reading.jpg', '/assets/prog-intelligence.jpg', '/assets/heroes/journey-l.jpg',
  '/assets/heroes/teachers.jpg', '/assets/heroes/intelligence.jpg', '/assets/heroes/programs.jpg', '/assets/heroes/about-r.jpg',
  '/assets/heroes/store-l.jpg', '/assets/heroes/contact-l.jpg', '/assets/heroes/faq-r.jpg', '/assets/heroes/parents.jpg',
];

const EMPTY = {
  title: '', label: 'برنامج', description: '', details: '', image: '/assets/heroes/programs.jpg', color: 'blue', courseProgram: '',
  link: '', buttonLabel: 'اكتشف البرنامج', ages: '', points: [] as string[], published: true,
};

/** «برامجنا» on the home page: the admin creates the cards, orders them and hides them; visitors scroll through them. */
export default function AdminPrograms() {
  const [list, setList] = useState<ShowcaseProgram[] | null>(null);
  const [edit, setEdit] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const load = () => api.get('/showcase/admin/programs').then((r) => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);

  const move = async (i: number, d: -1 | 1) => {
    if (!list) return;
    const ids = list.map((p) => p.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    const { data } = await api.post('/showcase/admin/programs/reorder', { ids });
    setList(data);
  };
  const toggle = async (p: ShowcaseProgram) => { await api.put(`/showcase/admin/programs/${p.id}`, { published: !p.published }); load(); };
  const remove = async (p: ShowcaseProgram) => {
    if (!confirm(`حذف برنامج «${p.title}» من الموقع؟ (الدورات نفسها لا تُحذف)`)) return;
    await api.delete(`/showcase/admin/programs/${p.id}`);
    setMsg(`🗑️ حُذف «${p.title}»`); load();
  };

  const shown = (list || []).filter((p) => p.published);
  return (
    <DashboardShell title="البرامج" accent="purple"
      right={<button onClick={() => setEdit({ ...EMPTY })} className="bg-white text-brand-purple rounded-full px-4 py-1.5 text-sm font-black">+ برنامج جديد</button>}>
      <div className="card mb-5 bg-gradient-to-l from-violet-50 to-sky-50 flex items-start gap-3">
        <span className="text-3xl">🎯</span>
        <div className="text-sm text-slate-600">
          <div className="font-black text-brand-navy text-base">برامج الصفحة الرئيسية</div>
          هذه البطاقات تظهر في الصفحة الرئيسية وفي صفحة «برامجنا» بالترتيب نفسه، ويمرّرها الزائر يميناً ويساراً ليراها كلها.
          لكل برنامج صفحته التلقائية التي تعرض دورات الفئة التي تربطه بها.
        </div>
      </div>
      {msg && <div className="mb-4 rounded-xl bg-emerald-50 text-emerald-700 p-3 text-sm font-bold">{msg}</div>}

      <div className="card p-0 overflow-hidden mb-8">
        {list === null && <div className="p-8 text-center text-slate-400">تحميل…</div>}
        {list?.length === 0 && (
          <div className="p-10 text-center">
            <div className="text-5xl">🎯</div>
            <div className="font-black text-brand-navy mt-2">لا برامج بعد</div>
            <button onClick={() => setEdit({ ...EMPTY })} className="btn-pink mt-4">+ أنشئ أول برنامج</button>
          </div>
        )}
        {list?.map((p, i) => {
          const t = themeOf(p.color);
          return (
            <div key={p.id} className={`flex items-center gap-3 px-4 py-3 border-b border-slate-50 ${p.published ? '' : 'opacity-60'}`}>
              <div className="flex flex-col gap-1">
                <button disabled={i === 0} onClick={() => move(i, -1)} className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-xs" aria-label="إلى الأعلى">▲</button>
                <button disabled={i === list.length - 1} onClick={() => move(i, 1)} className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-xs" aria-label="إلى الأسفل">▼</button>
              </div>
              <span className="w-6 text-center font-black text-slate-400">{i + 1}</span>
              {p.image ? <img loading="lazy" decoding="async" {...picSet(p.image, '120px')} alt="" className="w-20 h-14 object-cover object-top rounded-xl shrink-0" /> : <div className="w-20 h-14 rounded-xl bg-slate-100 grid place-items-center text-2xl">🎯</div>}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`font-black ${t.title}`}>{p.label} {p.title}</span>
                  <span className={`chip text-[11px] ${p.published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{p.published ? 'ظاهر' : 'مخفي'}</span>
                </div>
                <div className="text-xs text-slate-500 truncate">{p.description}</div>
                <div className="text-[11px] text-slate-400 mt-0.5" dir="auto">
                  {p.courseProgram ? `${PROGRAM_ICONS[p.courseProgram] || ''} ${PROGRAM_LABELS[p.courseProgram]} • ${p.courses} دورة منشورة` : 'بلا دورات مرتبطة'} • 🔗 {programHref(p)}
                </div>
              </div>
              <div className="flex gap-1 shrink-0 flex-wrap justify-end">
                <button onClick={() => setEdit({ ...p, courseProgram: p.courseProgram || '', points: p.points || [] })} className="btn-ghost text-sm">✏️ تعديل</button>
                <button onClick={() => toggle(p)} className="btn-ghost text-sm">{p.published ? '🙈 إخفاء' : '👁️ إظهار'}</button>
                <a href={programHref(p)} target="_blank" rel="noreferrer" className="btn-ghost text-sm" title="فتح صفحة البرنامج">↗</a>
                <button onClick={() => remove(p)} className="btn-ghost text-sm text-red-500" title="حذف">🗑️</button>
              </div>
            </div>
          );
        })}
      </div>

      {shown.length > 0 && (
        <div className="card">
          <div className="font-black text-brand-navy mb-1">👀 هكذا تظهر في الصفحة الرئيسية</div>
          <p className="text-xs text-slate-500 mb-4">مرّر البطاقات أو استعمل الأسهم — {shown.length} برامج ظاهرة.</p>
          <ProgramsCarousel title="" items={shown} preview />
        </div>
      )}

      {edit && <Editor value={edit} onClose={() => setEdit(null)} onSaved={(m) => { setEdit(null); setMsg(m); load(); }} />}
    </DashboardShell>
  );
}

function Editor({ value, onClose, onSaved }: { value: any; onClose: () => void; onSaved: (msg: string) => void }) {
  const [f, setF] = useState<any>({ ...value, pointsText: (value.points || []).join('\n') });
  const [customLink, setCustomLink] = useState(!!value.link);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }));
  const points = (f.pointsText as string).split('\n').map((x) => x.trim()).filter(Boolean);

  const upload = async (file: File) => {
    setUploading(true); setErr('');
    try {
      const fd = new FormData(); fd.append('file', file);
      const { data } = await api.post('/products/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      set('image', data.url);
    } catch (e: any) { setErr(e?.response?.data?.message || 'تعذّر رفع الصورة'); }
    finally { setUploading(false); }
  };

  const ai = async () => {
    if ((f.title || '').trim().length < 2) { setErr('اكتب عنوان البرنامج أولاً'); return; }
    setAiBusy(true); setErr(''); setNote('');
    try {
      const { data } = await api.post('/showcase/admin/ai', { title: f.title.trim(), ages: f.ages || undefined }, { timeout: 60000 });
      setF((x: any) => ({ ...x, description: data.description, details: data.details, pointsText: data.points.join('\n') }));
      setNote(data.ai ? '✨ كتب الذكاء الاصطناعي النصوص — راجعها وعدّلها كما تريد.' : 'نص مقترح جاهز (الذكاء الاصطناعي غير متاح الآن) — عدّله كما تريد.');
    } catch { setErr('تعذّر توليد النص، حاول بعد قليل'); }
    finally { setAiBusy(false); }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const body = {
      title: f.title, label: f.label, description: f.description, details: f.details, image: f.image, color: f.color,
      courseProgram: f.courseProgram || '', link: customLink ? f.link : '', buttonLabel: f.buttonLabel, ages: f.ages, points, published: !!f.published,
    };
    try {
      if (f.id) await api.put(`/showcase/admin/programs/${f.id}`, body);
      else await api.post('/showcase/admin/programs', body);
      onSaved(f.id ? `✓ حُفظ «${f.title}»` : `🎉 أُضيف «${f.title}» إلى الصفحة الرئيسية`);
    } catch (e: any) {
      const m = e?.response?.data?.message;
      setErr(Array.isArray(m) ? m.join(' — ') : m || 'تعذّر الحفظ');
    } finally { setBusy(false); }
  };

  const preview: ShowcaseProgram = { ...f, points, courses: 0, id: f.id || 'preview', slug: f.slug || 'new' };
  return (
    <div className="fixed inset-0 bg-black/40 z-50 overflow-y-auto p-4" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="card max-w-5xl mx-auto my-6 grid lg:grid-cols-[1fr_340px] gap-6">
        <div className="space-y-4 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-brand-ink">{f.id ? 'تعديل البرنامج' : 'برنامج جديد'}</h3>
            <button type="button" onClick={onClose} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 font-black">✕</button>
          </div>

          <div className="grid sm:grid-cols-[120px_1fr] gap-3">
            <div><label className="label">السطر الصغير</label><input className="input" value={f.label} onChange={(e) => set('label', e.target.value)} placeholder="برنامج" /></div>
            <div><label className="label">عنوان البرنامج *</label><input className="input" required minLength={2} maxLength={80} autoFocus value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="مثال: تحدي الدماغ" /></div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="label">الوصف القصير (على البطاقة) *</label>
              <button type="button" onClick={ai} disabled={aiBusy} className="text-xs font-black text-brand-purple hover:underline disabled:opacity-50">{aiBusy ? '… يكتب' : '✨ اكتب النصوص بالذكاء الاصطناعي'}</button>
            </div>
            <textarea className="input" rows={2} required maxLength={400} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="جملة أو جملتان تشرحان البرنامج للأولياء" />
            {note && <div className="text-xs text-brand-purple font-bold mt-1">{note}</div>}
          </div>

          <div>
            <label className="label">الصورة</label>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
              {GALLERY.map((g) => (
                <button type="button" key={g} onClick={() => set('image', g)}
                  className={`shrink-0 rounded-xl overflow-hidden border-2 ${f.image === g ? 'border-brand-blue' : 'border-transparent'}`}>
                  <img loading="lazy" decoding="async" {...picSet(g, '140px')} alt="" className="w-24 h-16 object-cover object-top" />
                </button>
              ))}
            </div>
            <label className="btn-ghost text-sm mt-1 inline-flex cursor-pointer">
              {uploading ? '… جارٍ الرفع' : '📤 رفع صورة من جهازك'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </label>
          </div>

          <div>
            <label className="label">اللون</label>
            <div className="flex gap-2 flex-wrap">
              {Object.entries(PROGRAM_THEMES).map(([k, t]) => (
                <button type="button" key={k} onClick={() => set('color', k)}
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold border-2 ${f.color === k ? 'border-brand-navy' : 'border-slate-100'}`}>
                  <span className={`w-4 h-4 rounded-full ${t.dot}`} />{t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">دورات البرنامج (تظهر في صفحته)</label>
              <select className="input" value={f.courseProgram} onChange={(e) => set('courseProgram', e.target.value)}>
                <option value="">— بلا دورات —</option>
                {Object.entries(PROGRAM_LABELS).map(([k, v]) => <option key={k} value={k}>{PROGRAM_ICONS[k]} {v}</option>)}
              </select>
            </div>
            <div><label className="label">الأعمار</label><input className="input" value={f.ages} onChange={(e) => set('ages', e.target.value)} placeholder="مثال: 6 - 12 سنة" /></div>
          </div>

          <div>
            <label className="label">ماذا يتعلم الطفل؟ (نقطة في كل سطر)</label>
            <textarea className="input" rows={4} value={f.pointsText} onChange={(e) => set('pointsText', e.target.value)} placeholder={'تقوية الذاكرة\nحل المشكلات'} />
          </div>
          <div>
            <label className="label">تفاصيل لصفحة البرنامج</label>
            <textarea className="input" rows={3} maxLength={4000} value={f.details} onChange={(e) => set('details', e.target.value)} placeholder="فقرة تشرح البرنامج بالتفصيل (اختياري)" />
          </div>

          <div className="rounded-2xl bg-slate-50 p-3 space-y-2">
            <div className="label mb-0">الزر يفتح</div>
            <label className="flex items-center gap-2 text-sm font-bold"><input type="radio" checked={!customLink} onChange={() => setCustomLink(false)} /> صفحة البرنامج التلقائية (موصى به)</label>
            <label className="flex items-center gap-2 text-sm font-bold"><input type="radio" checked={customLink} onChange={() => setCustomLink(true)} /> رابطاً آخر</label>
            {customLink && <input className="input" dir="ltr" value={f.link} onChange={(e) => set('link', e.target.value)} placeholder="/programs/brain  أو  https://…" />}
            <div className="grid sm:grid-cols-2 gap-2">
              <div><label className="label">نص الزر</label><input className="input" value={f.buttonLabel} onChange={(e) => set('buttonLabel', e.target.value)} /></div>
              <label className="flex items-center gap-2 text-sm font-bold sm:pt-6"><input type="checkbox" checked={!!f.published} onChange={(e) => set('published', e.target.checked)} /> ظاهر في الموقع</label>
            </div>
          </div>

          {err && <div className="rounded-xl bg-red-50 text-red-600 p-3 text-sm font-bold">{err}</div>}
          <div className="flex gap-2">
            <button disabled={busy} className="btn-pink flex-1">{busy ? '…' : f.id ? 'حفظ التعديلات' : 'إضافة البرنامج'}</button>
            <button type="button" onClick={onClose} className="btn-ghost">إلغاء</button>
          </div>
        </div>

        <div className="lg:sticky lg:top-4 self-start">
          <div className="text-xs font-black text-slate-400 mb-2">المعاينة</div>
          <ProgramCard p={preview} preview />
        </div>
      </form>
    </div>
  );
}
