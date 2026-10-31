import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, PROGRAM_LABELS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { SeoPanel } from '../../components/SeoPanel';

export default function CourseEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const [course, setCourse] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const [subjects, setSubjects] = useState<any[]>([]);
  const load = () => api.get(`/courses/${id}`).then((r) => setCourse(r.data));
  useEffect(() => { load(); }, [id]);
  useEffect(() => { api.get('/packages/subjects').then((r) => setSubjects(r.data)).catch(() => {}); }, []);

  if (!course) return <DashboardShell title="تحرير الدورة" accent="blue"><div className="card">تحميل…</div></DashboardShell>;

  const set = (k: string, v: any) => setCourse((c: any) => ({ ...c, [k]: v }));

  const save = async () => {
    setSaving(true); setMsg('');
    try {
      const payload = {
        title: course.title, slug: course.slug, description: course.description,
        program: course.program, ageMin: course.ageMin, ageMax: course.ageMax, level: course.level, subjectId: course.subjectId || undefined,
        metaTitle: course.metaTitle, metaDescription: course.metaDescription,
        keywords: course.keywords || [], published: course.published,
      };
      const { data } = await api.put(`/courses/${id}`, payload);
      setCourse(data);
      setMsg('✓ تم الحفظ وتحديث تحليل SEO/GEO');
      setTimeout(() => setMsg(''), 2500);
    } finally { setSaving(false); }
  };

  const seoInput = {
    title: course.title, slug: course.slug, description: course.description,
    metaTitle: course.metaTitle, metaDescription: course.metaDescription,
    keywords: course.keywords || [],
    content: (course.lessons || []).map((l: any) => `${l.title}. ${l.content}`).join('\n'),
  };

  return (
    <DashboardShell title="تحرير الدورة" accent="blue"
      right={<button onClick={() => nav('/teacher')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← الدورات</button>}>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-black text-brand-ink">{course.title}</h1>
          <div className="text-sm text-slate-500">{PROGRAM_LABELS[course.program]} • SEO {course.seoScore} • GEO {course.geoScore} • {course.lessons?.length || 0} دروس</div>
        </div>
        <div className="flex gap-2 text-sm">
          <a href="#lessons" className="px-4 py-2 rounded-full font-bold bg-brand-blue text-white">↓ إدارة الدروس ({course.lessons?.length || 0})</a>
        </div>
      </div>

      {/* ===== 1) معلومات الدورة + SEO ===== */}
      <h2 className="text-lg font-black text-brand-ink mb-3">① معلومات الدورة و SEO</h2>
      <div className="grid lg:grid-cols-3 gap-6 mb-10">
          <div className="lg:col-span-2 card space-y-4">
            {msg && <div className="bg-green-50 text-green-700 rounded-xl p-3 text-sm font-bold">{msg}</div>}
            <Field label="عنوان الدورة"><input className="input" value={course.title} onChange={(e) => set('title', e.target.value)} /></Field>
            <Field label="الرابط (slug)"><input className="input" value={course.slug} onChange={(e) => set('slug', e.target.value)} /></Field>
            <Field label="الوصف"><textarea rows={4} className="input" value={course.description} onChange={(e) => set('description', e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="البرنامج">
                <select className="input" value={course.program} onChange={(e) => set('program', e.target.value)}>
                  {Object.entries(PROGRAM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="المستوى"><input className="input" value={course.level} onChange={(e) => set('level', e.target.value)} /></Field>
              <Field label="المادة الدراسية (للباقات)">
                <select className="input" value={course.subjectId || ''} onChange={(e) => set('subjectId', e.target.value)}>
                  <option value="">— بدون مادة —</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="من عمر"><input type="number" className="input" value={course.ageMin} onChange={(e) => set('ageMin', +e.target.value)} /></Field>
              <Field label="إلى عمر"><input type="number" className="input" value={course.ageMax} onChange={(e) => set('ageMax', +e.target.value)} /></Field>
            </div>
            <div className="border-t pt-4">
              <div className="font-black text-brand-ink mb-2">حقول SEO / GEO</div>
              <Field label="عنوان SEO (metaTitle)"><input className="input" value={course.metaTitle || ''} onChange={(e) => set('metaTitle', e.target.value)} /></Field>
              <Field label="وصف الميتا"><textarea rows={2} className="input" value={course.metaDescription || ''} onChange={(e) => set('metaDescription', e.target.value)} /></Field>
              <Field label="الكلمات المفتاحية (افصل بينها بفاصلة)">
                <input className="input" value={(course.keywords || []).join('، ')}
                  onChange={(e) => set('keywords', e.target.value.split(/[،,]/).map((s: string) => s.trim()).filter(Boolean))} />
              </Field>
            </div>
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <input type="checkbox" checked={course.published} onChange={(e) => set('published', e.target.checked)} />
              نشر الدورة (تظهر للجمهور والطلاب)
            </label>
            <button onClick={save} disabled={saving} className="btn-pink">{saving ? 'يحفظ…' : 'حفظ الدورة'}</button>
          </div>
          <div className="lg:col-span-1">
            <SeoPanel input={seoInput} onApplyAI={(ai) => {
              if (ai.metaTitle) set('metaTitle', ai.metaTitle);
              if (ai.metaDescription) set('metaDescription', ai.metaDescription);
              if (ai.keywords) set('keywords', ai.keywords);
            }} />
          </div>
        </div>

      {/* ===== 2) الدروس: فيديو + PDF + اختبار ===== */}
      <div id="lessons" className="border-t pt-6">
        <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
          <h2 className="text-lg font-black text-brand-ink">② الدروس (فيديو + PDF + اختبار)</h2>
          <span className="text-xs text-slate-400">أضف درساً من النموذج، ثم ارفع PDF وولّد اختباراً ذكياً داخل كل درس.</span>
        </div>
        <LessonsManager course={course} reload={load} />
      </div>
    </DashboardShell>
  );
}

function Field({ label, children }: { label: string; children: any }) {
  return <div><label className="label">{label}</label>{children}</div>;
}

function LessonsManager({ course, reload }: { course: any; reload: () => void }) {
  const lessons = [...(course.lessons || [])].sort((a: any, b: any) => a.order - b.order);
  const lastSection = lessons.length ? lessons[lessons.length - 1].section || '' : '';
  const sectionNames: string[] = Array.from(new Set(lessons.map((l: any) => l.section).filter(Boolean)));
  const blank = { title: '', content: '', videoUrl: '', durationMin: 10, points: 15, section: lastSection };
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const addLesson = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.post(`/courses/${course.id}/lessons`, form);
      setForm({ ...blank, section: form.section });
      reload();
    } finally { setBusy(false); }
  };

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
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={addLesson} className="card space-y-3 h-fit lg:sticky lg:top-4">
        <h3 className="font-black text-brand-ink">+ درس جديد</h3>
        <div>
          <label className="label">📂 الوحدة / الفصل</label>
          <input className="input" list="section-names" placeholder="مثال: الوحدة الأولى: الحروف" value={form.section} onChange={(e) => set('section', e.target.value)} />
          <datalist id="section-names">{sectionNames.map((s) => <option key={s} value={s} />)}</datalist>
          <p className="text-[11px] text-slate-400 mt-1">الدروس تُجمّع حسب الوحدة في صفحة الطالب.</p>
        </div>
        <input className="input" placeholder="عنوان الدرس" value={form.title} onChange={(e) => set('title', e.target.value)} required />
        <textarea className="input" rows={4} placeholder="شرح الدرس (يُستخدم أيضاً لتوليد الاختبار الذكي وتحليل GEO)" value={form.content} onChange={(e) => set('content', e.target.value)} />
        <div>
          <label className="label">🎬 رابط الفيديو (YouTube أو Vimeo — الرابط العادي يكفي)</label>
          <input className="input" placeholder="https://www.youtube.com/watch?v=..." value={form.videoUrl} onChange={(e) => set('videoUrl', e.target.value)} />
          <p className="text-[11px] text-slate-400 mt-1">أو ارفع ملف فيديو (MP4) من بطاقة الدرس بعد إضافته.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">المدة (دقيقة)</label><input type="number" className="input" value={form.durationMin} onChange={(e) => set('durationMin', +e.target.value)} /></div>
          <div><label className="label">النقاط</label><input type="number" className="input" value={form.points} onChange={(e) => set('points', +e.target.value)} /></div>
        </div>
        <button disabled={busy} className="btn-blue w-full">{busy ? '…' : 'إضافة الدرس'}</button>
        <p className="text-xs text-slate-400">بعد الإضافة: ارفع ملفات PDF وولّد اختباراً ذكياً داخل بطاقة الدرس.</p>
      </form>

      <div className="lg:col-span-2 space-y-4">
        {lessons.length === 0 && <div className="card text-slate-400 text-center py-8">لا دروس بعد.</div>}
        {lessons.map((l: any, i: number) => (
          <div key={l.id}>
            {(i === 0 || (lessons[i - 1].section || '') !== (l.section || '')) && (
              <div className="text-sm font-black text-brand-purple mb-2 mt-2">📂 {l.section || 'دروس بدون وحدة'}</div>
            )}
            <LessonCard lesson={l} index={i} reload={reload}
              onUp={i > 0 ? () => move(i, -1) : undefined}
              onDown={i < lessons.length - 1 ? () => move(i, 1) : undefined} />
          </div>
        ))}
      </div>
    </div>
  );
}

function LessonCard({ lesson, index, reload, onUp, onDown }: {
  lesson: any; index: number; reload: () => void; onUp?: () => void; onDown?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [videoPct, setVideoPct] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [games, setGames] = useState<any[]>([]);
  const [genBusy, setGenBusy] = useState('');
  const [video, setVideo] = useState(lesson.videoUrl || '');
  const [videoSaved, setVideoSaved] = useState(false);
  const [preview, setPreview] = useState<any>(null);

  const loadGames = () => api.get(`/games/lesson/${lesson.id}`).then((r) => setGames(r.data));
  useEffect(() => { loadGames(); }, [lesson.id]);

  const saveVideo = async () => {
    await api.put(`/courses/lessons/${lesson.id}`, { videoUrl: video });
    setVideoSaved(true); setTimeout(() => setVideoSaved(false), 2000); reload();
  };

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

  const genGame = async (type: string) => {
    setGenBusy(type);
    try {
      await api.post(`/games/generate/lesson/${lesson.id}`, { type, count: 5 });
      loadGames();
    } finally { setGenBusy(''); }
  };

  const delMaterial = async (mid: string) => { await api.delete(`/courses/materials/${mid}`); reload(); };
  const delGame = async (gid: string) => { await api.delete(`/games/${gid}`); loadGames(); };
  const delLesson = async () => { if (confirm('حذف الدرس؟')) { await api.delete(`/courses/lessons/${lesson.id}`); reload(); } };

  return (
    <div className="card space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-brand-blue text-white grid place-items-center font-black">{index + 1}</div>
          <div>
            <h4 className="font-black text-brand-ink">{lesson.title}</h4>
            <p className="text-sm text-slate-500 line-clamp-2">{lesson.content}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] text-slate-400 ml-1">⏱️ {lesson.durationMin}د • ⭐ {lesson.points}</span>
          <button onClick={onUp} disabled={!onUp} title="تحريك لأعلى" className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-30">↑</button>
          <button onClick={onDown} disabled={!onDown} title="تحريك لأسفل" className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-30">↓</button>
          <button onClick={delLesson} className="text-red-400 hover:text-red-600 text-sm mr-1">حذف</button>
        </div>
      </div>

      {/* Video */}
      <div className="bg-rose-50 rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="font-bold text-sm text-slate-600">🎬 الفيديو</div>
          <button onClick={() => videoRef.current?.click()} disabled={videoPct !== null} className="btn-ghost text-xs py-1.5 px-3">
            {videoPct !== null ? `يرفع… ${videoPct}%` : '⬆ رفع ملف فيديو (MP4)'}
          </button>
          <input ref={videoRef} type="file" hidden accept="video/mp4,video/webm,video/*"
            onChange={(e) => e.target.files?.[0] && uploadVideo(e.target.files[0])} />
        </div>
        <div className="flex gap-2">
          <input className="input py-2 text-sm flex-1" placeholder="أو الصق رابط YouTube / Vimeo" value={video} onChange={(e) => setVideo(e.target.value)} />
          <button onClick={saveVideo} className="btn-pink text-xs py-2 px-3">{videoSaved ? '✓' : 'حفظ'}</button>
        </div>
        {lesson.videoUrl && <div className="text-xs text-brand-green mt-1">✓ يوجد فيديو مرتبط بالدرس</div>}
      </div>

      {/* Materials */}
      <div className="bg-slate-50 rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="font-bold text-sm text-slate-600">📄 ملفات PDF / صور</div>
          <button onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost text-xs py-1.5 px-3">
            {uploading ? 'يرفع…' : '+ رفع ملف'}
          </button>
          <input ref={fileRef} type="file" hidden accept=".pdf,image/*"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </div>
        <div className="flex flex-wrap gap-2">
          {(lesson.materials || []).length === 0 && <span className="text-xs text-slate-400">لا ملفات</span>}
          {(lesson.materials || []).map((m: any) => (
            <div key={m.id} className="chip bg-white border border-slate-200 text-xs gap-2">
              <a href={m.fileUrl} target="_blank" rel="noreferrer" className="hover:text-brand-pink">
                {m.type === 'PDF' ? '📕' : '🖼️'} {m.title.slice(0, 22)}
              </a>
              <button onClick={() => delMaterial(m.id)} className="text-red-400">✕</button>
            </div>
          ))}
        </div>
      </div>

      {/* Quiz (AI) */}
      <div className="bg-blue-50 rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <div className="font-bold text-sm text-slate-600">🎯 الاختبار الذكي (Gemini)</div>
          <div className="flex gap-1">
            <button onClick={() => genGame('QUIZ')} disabled={!!genBusy} className="btn-blue text-xs py-1.5 px-3">
              {genBusy === 'QUIZ' ? '✨ يولّد…' : '✨ توليد اختبار'}
            </button>
            <button onClick={() => genGame('MATCH')} disabled={!!genBusy} className="btn-ghost text-xs py-1.5 px-3">
              {genBusy === 'MATCH' ? '✨…' : '+ توصيل'}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {games.length === 0 && <span className="text-xs text-slate-400">لا يوجد اختبار بعد — ولّد واحداً من محتوى الدرس.</span>}
          {games.map((g) => (
            <div key={g.id} className="chip bg-white border border-slate-200 text-xs gap-2">
              <button onClick={() => setPreview(g)} className="hover:text-brand-blue">
                {g.type === 'QUIZ' ? '🎯' : '🔗'} {g.title.slice(0, 24)}
                {g.type === 'QUIZ' && g.content?.questions ? ` (${g.content.questions.length})` : ''}
                {g.content?._fallback && <span className="text-amber-500" title="نموذج افتراضي — أضف مفتاح Gemini"> ⚠︎</span>}
              </button>
              <button onClick={() => delGame(g.id)} className="text-red-400">✕</button>
            </div>
          ))}
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setPreview(null)}>
          <div className="card w-full max-w-lg max-h-[80vh] overflow-auto scrollbar-thin" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-black text-brand-ink">معاينة: {preview.title}</h3>
              <button onClick={() => setPreview(null)} className="text-slate-400 text-xl">✕</button>
            </div>
            {preview.type === 'QUIZ' && (preview.content?.questions || []).map((q: any, i: number) => (
              <div key={i} className="bg-slate-50 rounded-xl p-3 mb-2 text-sm">
                <div className="font-bold text-brand-ink">{i + 1}. {q.q}</div>
                <ul className="mt-1 space-y-0.5">
                  {q.options.map((o: string, oi: number) => (
                    <li key={oi} className={oi === q.answerIndex ? 'text-brand-green font-bold' : 'text-slate-600'}>
                      {oi === q.answerIndex ? '✓' : '○'} {o}
                    </li>
                  ))}
                </ul>
                {q.explain && <div className="text-xs text-slate-400 mt-1">💡 {q.explain}</div>}
              </div>
            ))}
            {preview.type === 'MATCH' && (preview.content?.pairs || []).map((p: any, i: number) => (
              <div key={i} className="chip bg-slate-50 w-full justify-between text-sm mb-1"><span>{p.left}</span><span>← {p.right}</span></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
