import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, TRACKS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { pic } from '../../pic';

export const LEVEL_STYLE: Record<string, string> = {
  'ممتاز': 'bg-emerald-100 text-emerald-700', 'جيد': 'bg-sky-100 text-sky-700', 'متوسط': 'bg-amber-100 text-amber-700', 'يحتاج دعماً': 'bg-rose-100 text-rose-700',
};
const LEVELS = ['ممتاز', 'جيد', 'متوسط', 'يحتاج دعماً'];
const QTYPES: Record<string, string> = { MCQ: 'اختيار من متعدد', TF: 'صح / خطأ', SHORT: 'جواب قصير', OPEN: 'سؤال مفتوح' };
const STATUS: Record<string, string> = { SUBMITTED: '⏳ بانتظار التصحيح', GRADED: '✨ مصحّح — للمراجعة', REVIEWED: '✓ مراجَع' };
export const MODE_CHIP: Record<string, { label: string; cls: string }> = {
  PAPER: { label: '📄 ورقي — يجيب على ورقة ويرسل صورها', cls: 'bg-rose-50 text-rose-600' },
  ONLINE: { label: '💻 يُجاب عنه في الموقع', cls: 'bg-sky-50 text-sky-700' },
};
const date = (d: string) => new Date(d).toLocaleDateString('ar-TN');
/** title from a file name: "test-maths_3eme.pdf" -> "test maths 3eme" */
const titleOf = (name: string) => name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 100);
async function uploadPdf(file: File) {
  const fd = new FormData(); fd.append('file', file);
  const { data } = await api.post('/assessments/admin/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
  return data as { url: string; name: string };
}
const err = (e: any) => [].concat(e?.response?.data?.message || 'خطأ').join(' • ');

export default function AdminTests() {
  const { id } = useParams();
  return id ? <TestDetail id={id} /> : <TestsList />;
}

// ---------------- list + create ----------------
function TestsList() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'requests' ? 'requests' : 'tests';
  const [list, setList] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[] | null>(null);
  const [editing, setEditing] = useState<any>(null);
  const load = () => api.get('/assessments/admin/all').then((r) => setList(r.data));
  const loadRequests = () => api.get('/assessments/admin/requests').then((r) => setRequests(r.data)).catch(() => setRequests([]));
  useEffect(() => { load(); loadRequests(); }, []);
  const pending = (requests || []).filter((r) => r.status === 'PENDING').length;
  return (
    <DashboardShell title="الاختبارات وتقييم المستوى" accent="purple">
      {!editing && (
        <div className="flex gap-2 mb-5 flex-wrap">
          {[['tests', '📝 الاختبارات'], ['requests', `📥 طلبات الأولياء${pending ? ` (${pending})` : ''}`]].map(([k, l]) => (
            <button key={k} onClick={() => setParams(k === 'tests' ? {} : { tab: k })}
              className={`rounded-full px-4 py-2 text-sm font-black ${tab === k ? 'bg-brand-purple text-white' : 'bg-white text-slate-600 shadow-sm'}`}>{l}</button>
          ))}
        </div>
      )}
      {editing ? <TestEditor initial={editing} onClose={() => { setEditing(null); load(); }} />
      : tab === 'requests' ? <RequestsPanel requests={requests} tests={list} onChanged={() => { loadRequests(); load(); }} /> : (
        <>
          {pending > 0 && (
            <button onClick={() => setParams({ tab: 'requests' })} className="w-full card mb-4 bg-amber-50 border border-amber-200 text-right flex items-center gap-3">
              <span className="text-3xl">📥</span>
              <span className="flex-1"><b className="text-brand-navy">{pending} طلب اختبار مستوى من الأولياء</b><br /><span className="text-sm text-slate-600">أرسل لكل طفل اختباراً من القائمة أو ارفع ملف PDF جديداً.</span></span>
              <span className="btn-pink text-sm">عرض الطلبات ←</span>
            </button>
          )}
          <NewTest onDraft={(d) => setEditing(d)} />
          <h2 className="text-lg font-black text-brand-ink mt-8 mb-3">الاختبارات ({list.length})</h2>
          {list.length === 0 ? <div className="card text-center text-slate-400 py-10">لا اختبارات بعد — استورد ملف PDF أو اطلب من الذكاء الاصطناعي إنشاء اختبار.</div> : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {list.map((t) => (
                <div key={t.id} className="card flex flex-col">
                  <div className="flex items-center gap-2 flex-wrap text-xs font-bold">
                    <span className={`chip ${t.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{t.published ? '🌍 منشور' : '📝 مسودة'}</span>
                    {t.subject && <span className="chip bg-violet-50 text-brand-purple">{t.subject}</span>}
                    {t.grade && <span className="chip bg-sky-50 text-sky-700">{t.grade}</span>}
                    <span className={`chip ${MODE_CHIP[t.mode]?.cls}`}>{t.mode === 'PAPER' ? '📄 ورقي' : '💻 في الموقع'}</span>
                    <span className="chip bg-slate-50 text-slate-500">{t.audience === 'ASSIGNED' ? '🎯 لمن يُرسَل إليه' : '🌍 لكل الأعمار المناسبة'}</span>
                  </div>
                  <h3 className="font-black text-brand-navy mt-2">{t.title}</h3>
                  <div className="text-xs text-slate-500 mt-1">{t.mode === 'PAPER' ? 'ملف PDF • علامة من 20' : `${t.questionsCount} سؤالاً • ${t.maxScore} نقطة`} • 👧 {t.ageMin}-{t.ageMax} سنة{t.durationMin ? ` • ⏱️ ${t.durationMin} د` : ''}</div>
                  <div className="grid grid-cols-3 gap-2 mt-3 text-center text-xs flex-1 content-end">
                    <div className="bg-slate-50 rounded-xl py-1.5"><div className="font-black text-brand-ink text-lg">{t.attempts}</div>إجابة</div>
                    <div className="bg-slate-50 rounded-xl py-1.5"><div className="font-black text-brand-ink text-lg">{t.average ?? '–'}</div>المعدل /20</div>
                    <div className={`rounded-xl py-1.5 ${t.toReview ? 'bg-amber-50 text-amber-700' : 'bg-slate-50'}`}><div className="font-black text-lg">{t.toReview}</div>للمراجعة</div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => nav(`/admin/tests/${t.id}`)} className="btn-blue text-xs py-2 flex-1">النتائج والتصحيح ←</button>
                    <button onClick={() => setEditing(t)} className="btn-ghost text-xs py-2">تعديل</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}

function NewTest({ onDraft }: { onDraft: (d: any) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [topic, setTopic] = useState({ topic: '', subject: 'الرياضيات', grade: 'السنة الثالثة', age: 8, count: 8 });
  const fromPdf = async (file: File) => {
    setBusy('pdf'); setMsg('');
    try {
      const fd = new FormData(); fd.append('file', file); fd.append('hint', file.name);
      const { data } = await api.post('/assessments/admin/extract', fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 150000 });
      onDraft({ ...data, mode: 'ONLINE', audience: 'ASSIGNED', published: false, ageMin: 6, ageMax: 12, durationMin: 30, track: 'EDUCATION' });
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  const paperRef = useRef<HTMLInputElement>(null);
  const paper = async (file: File) => {
    setBusy('paper'); setMsg('');
    try {
      const up = await uploadPdf(file);
      onDraft({ mode: 'PAPER', audience: 'ASSIGNED', sourcePdf: up.url, title: titleOf(up.name), instructions: 'افتح الاختبار، أجب على ورقة بخط واضح، ثم صوّر كل صفحة وأرسلها.', answerKey: '', questions: [], published: false, ageMin: 5, ageMax: 12, durationMin: 45, track: 'EDUCATION' });
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  const fromAi = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy('ai'); setMsg('');
    try {
      const { data } = await api.post('/assessments/admin/generate', topic, { timeout: 120000 });
      onDraft({ ...data, mode: 'ONLINE', audience: 'ASSIGNED', subject: topic.subject, grade: topic.grade, ageMin: Math.max(4, topic.age - 1), ageMax: topic.age + 1, durationMin: 30, track: 'EDUCATION', published: false });
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
      <button onClick={() => paperRef.current?.click()} disabled={!!busy} className="card text-right bg-gradient-to-l from-amber-50 to-white border-2 border-dashed border-amber-300 hover:-translate-y-1 transition">
        <div className="text-4xl">🖨️</div>
        <div className="font-black text-brand-navy mt-1">{busy === 'paper' ? '… جارٍ الرفع' : 'اختبار ورقي من PDF'}</div>
        <div className="text-sm text-slate-500">يستلم الطفل الملف كما هو، يجيب على ورقة ويرسل صورها، ثم تصحّحه أنت أو الذكاء الاصطناعي بعلامة من 20.</div>
        <input ref={paperRef} type="file" hidden accept="application/pdf" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) paper(f); }} />
      </button>
      <button onClick={() => fileRef.current?.click()} disabled={!!busy} className="card text-right bg-gradient-to-l from-rose-50 to-white border-2 border-dashed border-rose-200 hover:-translate-y-1 transition">
        <div className="text-4xl">📄</div>
        <div className="font-black text-brand-navy mt-1">{busy === 'pdf' ? '✨ Gemini يقرأ الملف…' : 'PDF ← اختبار في الموقع'}</div>
        <div className="text-sm text-slate-500">يستخرج الذكاء الاصطناعي الأسئلة والإجابات، ويجيب الطفل في الموقع ويُصحَّح أغلبه آلياً.</div>
        <input ref={fileRef} type="file" hidden accept="application/pdf" onChange={(e) => e.target.files?.[0] && fromPdf(e.target.files[0])} />
      </button>
      <form onSubmit={fromAi} className="card bg-gradient-to-l from-violet-50 to-white space-y-2">
        <div className="font-black text-brand-navy">✨ اختبار من موضوع (Gemini)</div>
        <input className="input py-2" required placeholder="الموضوع، مثال: الكسور البسيطة" value={topic.topic} onChange={(e) => setTopic({ ...topic, topic: e.target.value })} />
        <div className="grid grid-cols-3 gap-2">
          <input className="input py-2" value={topic.subject} onChange={(e) => setTopic({ ...topic, subject: e.target.value })} />
          <input className="input py-2" value={topic.grade} onChange={(e) => setTopic({ ...topic, grade: e.target.value })} />
          <input type="number" min={4} max={14} className="input py-2" title="العمر" value={topic.age} onChange={(e) => setTopic({ ...topic, age: +e.target.value })} />
        </div>
        <button disabled={!!busy} className="btn-pink w-full text-sm">{busy === 'ai' ? '✨ يكتب الأسئلة…' : 'أنشئ الاختبار'}</button>
      </form>
      <button onClick={() => onDraft({ mode: 'ONLINE', audience: 'ASSIGNED', title: '', instructions: '', questions: [], published: false, ageMin: 6, ageMax: 12, durationMin: 0, track: '' })} disabled={!!busy}
        className="card text-right hover:-translate-y-1 transition">
        <div className="text-4xl">✍️</div><div className="font-black text-brand-navy mt-1">اختبار فارغ</div><div className="text-sm text-slate-500">اكتب الأسئلة بنفسك.</div>
      </button>
      {msg && <div className="md:col-span-2 xl:col-span-4 bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{msg}</div>}
    </div>
  );
}

// ---------------- question editor ----------------
function TestEditor({ initial, onClose }: { initial: any; onClose: () => void }) {
  const [t, setT] = useState<any>({ mode: 'ONLINE', audience: 'ALL', answerKey: '', ...initial, questions: initial.questions || [] });
  const [msg, setMsg] = useState('');
  const [uploading, setUploading] = useState(false);
  const paper = t.mode === 'PAPER';
  const replacePdf = async (file: File) => {
    setUploading(true); setMsg('');
    try { const up = await uploadPdf(file); setT((x: any) => ({ ...x, sourcePdf: up.url, title: x.title || titleOf(up.name) })); }
    catch (e: any) { setMsg(err(e)); } finally { setUploading(false); }
  };
  const set = (k: string, v: any) => setT((x: any) => ({ ...x, [k]: v }));
  const setQ = (i: number, patch: any) => setT((x: any) => ({ ...x, questions: x.questions.map((q: any, k: number) => (k === i ? { ...q, ...patch } : q)) }));
  const addQ = (type: string) => setT((x: any) => ({ ...x, questions: [...x.questions, { type, prompt: '', points: type === 'OPEN' ? 2 : 1, options: type === 'MCQ' ? ['', ''] : undefined, answerIndex: 0, answer: type === 'TF' ? 'true' : '' }] }));
  const total = t.questions.reduce((a: number, q: any) => a + (Number(q.points) || 0), 0);
  const save = async (publish?: boolean) => {
    setMsg('');
    const body = { ...t, published: publish ?? t.published };
    for (const k of ['id', 'createdAt', 'createdBy', 'attempts', 'average', 'toGrade', 'toReview', 'questionsCount', 'maxScore']) delete body[k];
    if (paper) body.questions = [];
    try { t.id ? await api.put(`/assessments/admin/${t.id}`, body) : await api.post('/assessments/admin', body); onClose(); }
    catch (e: any) { setMsg(err(e)); }
  };
  const remove = async () => { if (t.id && confirm('حذف الاختبار وكل إجابات التلاميذ؟')) { await api.delete(`/assessments/admin/${t.id}`); onClose(); } };
  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="flex items-center justify-between"><h2 className="text-xl font-black text-brand-navy">{t.id ? 'تعديل الاختبار' : 'اختبار جديد'}</h2>
          {t.sourcePdf && <a href={t.sourcePdf} target="_blank" rel="noreferrer" className="chip bg-rose-50 text-rose-600 text-xs">📄 الملف الأصلي</a>}</div>
        {msg && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{msg}</div>}
        <input className="input text-lg font-bold" placeholder="عنوان الاختبار" value={t.title} onChange={(e) => set('title', e.target.value)} />
        <textarea className="input" rows={2} placeholder="تعليمات للتلميذ" value={t.instructions} onChange={(e) => set('instructions', e.target.value)} />
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
          <select className="input" value={t.track} onChange={(e) => set('track', e.target.value)}><option value="">— المسار —</option>{TRACKS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
          <input className="input" placeholder="المادة" value={t.subject || ''} onChange={(e) => set('subject', e.target.value)} />
          <input className="input" placeholder="السنة" value={t.grade || ''} onChange={(e) => set('grade', e.target.value)} />
          <label className="flex items-center gap-1 text-xs font-bold">من<input type="number" className="input py-2" value={t.ageMin} onChange={(e) => set('ageMin', +e.target.value)} /></label>
          <label className="flex items-center gap-1 text-xs font-bold">إلى<input type="number" className="input py-2" value={t.ageMax} onChange={(e) => set('ageMax', +e.target.value)} /></label>
          <label className="flex items-center gap-1 text-xs font-bold">⏱️<input type="number" className="input py-2" value={t.durationMin} onChange={(e) => set('durationMin', +e.target.value)} />د</label>
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-50 p-3 space-y-1.5">
            <div className="label mb-0">كيف يجيب الطفل؟</div>
            {(['ONLINE', 'PAPER'] as const).map((m) => (
              <label key={m} className="flex items-center gap-2 text-sm font-bold"><input type="radio" checked={t.mode === m} disabled={!!t.id && t.attempts > 0} onChange={() => set('mode', m)} />{MODE_CHIP[m].label}</label>
            ))}
            {!!t.id && t.attempts > 0 && <div className="text-[11px] text-slate-400">لا يتغيّر النوع بعد أن أجاب الأطفال.</div>}
          </div>
          <div className="rounded-2xl bg-slate-50 p-3 space-y-1.5">
            <div className="label mb-0">لمن يظهر الاختبار؟</div>
            <label className="flex items-center gap-2 text-sm font-bold"><input type="radio" checked={t.audience === 'ASSIGNED'} onChange={() => set('audience', 'ASSIGNED')} />🎯 فقط للأطفال الذين أرسله لهم (طلبات الأولياء)</label>
            <label className="flex items-center gap-2 text-sm font-bold"><input type="radio" checked={t.audience !== 'ASSIGNED'} onChange={() => set('audience', 'ALL')} />🌍 لكل الأطفال في هذه الأعمار</label>
          </div>
        </div>
      </div>

      {paper && (
        <div className="card space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="text-4xl">📄</div>
            <div className="flex-1 min-w-[200px]">
              <div className="font-black text-brand-navy">ملف الاختبار</div>
              <div className="text-sm text-slate-500">{t.sourcePdf ? 'يفتحه الطفل ويطبعه أو يجيب على ورقة، ثم يرسل صور إجاباته.' : 'ارفع ملف PDF للاختبار.'}</div>
            </div>
            {t.sourcePdf && <a href={t.sourcePdf} target="_blank" rel="noreferrer" className="btn-ghost text-sm">👁️ فتح الملف</a>}
            <label className="btn-blue text-sm cursor-pointer">{uploading ? '… جارٍ الرفع' : t.sourcePdf ? '🔁 تغيير الملف' : '📤 رفع PDF'}
              <input type="file" hidden accept="application/pdf" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) replacePdf(f); }} /></label>
          </div>
          {t.sourcePdf && <iframe src={t.sourcePdf} title="الاختبار" className="w-full h-[420px] rounded-2xl border border-slate-100 bg-slate-50" />}
          <div>
            <label className="label">دليل التصحيح (اختياري — تراه أنت والذكاء الاصطناعي فقط)</label>
            <textarea className="input" rows={4} maxLength={4000} value={t.answerKey || ''} onChange={(e) => set('answerKey', e.target.value)}
              placeholder={'التمرين 1 (4 ن): 12 ، 15 ، 20 ، 7 — التمرين 2 (6 ن): … — إن تركته فارغاً يحدّد الذكاء الاصطناعي الإجابات بنفسه.'} />
          </div>
        </div>
      )}

      {!paper && t.questions.map((q: any, i: number) => (
        <div key={q.id || i} className="card space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-8 h-8 rounded-full bg-brand-purple text-white grid place-items-center font-black text-sm">{i + 1}</span>
            <select className="input w-auto py-1.5 text-sm" value={q.type} onChange={(e) => setQ(i, { type: e.target.value, options: e.target.value === 'MCQ' ? q.options || ['', ''] : undefined, answer: e.target.value === 'TF' ? 'true' : q.answer })}>
              {Object.entries(QTYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <label className="text-xs font-bold flex items-center gap-1 mr-auto">النقاط<input type="number" min={0.5} step={0.5} className="input w-20 py-1.5" value={q.points} onChange={(e) => setQ(i, { points: +e.target.value })} /></label>
            <button onClick={() => setT((x: any) => ({ ...x, questions: x.questions.filter((_: any, k: number) => k !== i) }))} className="text-red-400 text-sm">حذف</button>
          </div>
          <textarea className="input" rows={2} placeholder="نص السؤال" value={q.prompt} onChange={(e) => setQ(i, { prompt: e.target.value })} />
          {q.type === 'MCQ' && (
            <div className="space-y-1.5">
              {(q.options || []).map((o: string, k: number) => (
                <div key={k} className="flex items-center gap-2">
                  <input type="radio" checked={q.answerIndex === k} onChange={() => setQ(i, { answerIndex: k })} title="الإجابة الصحيحة" />
                  <input className="input py-1.5 flex-1" value={o} onChange={(e) => setQ(i, { options: q.options.map((x: string, j: number) => (j === k ? e.target.value : x)) })} />
                  {q.options.length > 2 && <button onClick={() => setQ(i, { options: q.options.filter((_: any, j: number) => j !== k), answerIndex: q.answerIndex >= k && q.answerIndex > 0 ? q.answerIndex - 1 : q.answerIndex })} className="text-slate-400">✕</button>}
                </div>
              ))}
              {q.options.length < 6 && <button onClick={() => setQ(i, { options: [...q.options, ''] })} className="text-xs font-bold text-brand-blue">+ خيار</button>}
              <div className="text-[11px] text-slate-400">🔘 اختر الإجابة الصحيحة</div>
            </div>
          )}
          {q.type === 'TF' && (
            <div className="flex gap-2">{[['true', '✅ صح'], ['false', '❌ خطأ']].map(([v, l]) => (
              <button key={v} onClick={() => setQ(i, { answer: v })} className={`px-4 py-1.5 rounded-full text-sm font-bold ${q.answer === v ? 'bg-brand-purple text-white' : 'bg-slate-100'}`}>{l}</button>
            ))}<span className="text-xs text-slate-400 self-center">← الإجابة الصحيحة</span></div>
          )}
          {(q.type === 'SHORT' || q.type === 'OPEN') && (
            <input className="input" placeholder={q.type === 'SHORT' ? 'الإجابة المتوقعة' : 'عناصر الإجابة النموذجية (يستعملها الذكاء الاصطناعي للتصحيح)'} value={q.answer || ''} onChange={(e) => setQ(i, { answer: e.target.value })} />
          )}
        </div>
      ))}

      {!paper && <div className="card flex flex-wrap items-center gap-2">
        <span className="font-bold text-sm">+ سؤال:</span>
        {Object.entries(QTYPES).map(([k, v]) => <button key={k} onClick={() => addQ(k)} className="chip bg-slate-100 text-sm">{v}</button>)}
        <span className="mr-auto text-sm text-slate-500">{t.questions.length} سؤالاً • {total} نقطة</span>
      </div>}
      <div className="sticky bottom-3 flex flex-wrap gap-2 bg-white/95 backdrop-blur rounded-2xl shadow-card p-3">
        <button onClick={() => save(true)} className="btn-pink">{t.audience === 'ASSIGNED' ? '✓ حفظ — جاهز للإرسال' : '🚀 حفظ ونشر'}</button>
        <button onClick={() => save(false)} className="btn-ghost">حفظ كمسودة</button>
        <button onClick={onClose} className="btn-ghost">إلغاء</button>
        {t.id && <button onClick={remove} className="text-red-400 text-sm font-bold mr-auto">🗑 حذف</button>}
      </div>
    </div>
  );
}

// ---------------- results & grading ----------------
function TestDetail({ id }: { id: string }) {
  const nav = useNavigate();
  const [d, setD] = useState<any>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const load = () => api.get(`/assessments/admin/${id}`).then((r) => setD(r.data));
  useEffect(() => { load(); }, [id]);
  if (!d) return <DashboardShell title="نتائج الاختبار" accent="purple"><div className="card">تحميل…</div></DashboardShell>;
  const t = d.assessment;
  const gradeAll = async () => {
    setBusy(true); setMsg('');
    try { const { data } = await api.post(`/assessments/admin/${id}/ai-grade-all`, {}, { timeout: 300000 }); setMsg(`✓ صُحّحت ${data.graded} من ${data.total} إجابة`); load(); }
    catch (e: any) { setMsg('✗ ' + err(e)); } finally { setBusy(false); }
  };
  const total = d.attempts.length;
  return (
    <DashboardShell title="نتائج الاختبار" accent="purple"
      right={<button onClick={() => nav('/admin/tests')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← الاختبارات</button>}>
      <div className="card mb-5 flex items-center gap-4 flex-wrap">
        <div className="flex-1 min-w-[220px]"><h1 className="text-2xl font-black text-brand-navy">{t.title}</h1>
          <div className="text-sm text-slate-500">{t.subject} {t.grade && `• ${t.grade}`} • {t.mode === 'PAPER' ? '📄 ورقي' : `${t.questions.length} سؤالاً`} • {total} إجابة</div></div>
        {t.sourcePdf && <a href={t.sourcePdf} target="_blank" rel="noreferrer" className="btn-ghost text-sm">📄 الملف</a>}
        <button onClick={() => setSending(true)} className="btn-blue">📨 إرسال إلى طفل</button>
        {d.attempts.some((a: any) => a.status === 'SUBMITTED') && <button onClick={gradeAll} disabled={busy} className="btn-pink">{busy ? '✨ Gemini يصحّح…' : '✨ صحّح كل الإجابات بالذكاء الاصطناعي'}</button>}
      </div>
      {msg && <div className={`rounded-xl p-3 text-sm font-bold mb-4 ${msg.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg}</div>}
      {d.waiting?.length > 0 && (
        <div className="card mb-5 bg-sky-50/60">
          <div className="font-black text-brand-navy mb-2">📨 أُرسل إلى {d.waiting.length} — لم يُجيبوا بعد</div>
          <div className="flex flex-wrap gap-2">{d.waiting.map((w: any) => (
            <span key={w.requestId} className="chip bg-white text-sm">🧒 {w.student.fullName} ({w.student.age} س) • {w.sentAt ? date(w.sentAt) : ''}</span>
          ))}</div>
        </div>
      )}

      <div className={`grid xl:grid-cols-3 gap-5 mb-5 ${t.mode === 'PAPER' && total === 0 ? 'hidden' : ''}`}>
        <div className="card">
          <h2 className="font-black text-brand-navy mb-3">🎯 توزيع المستويات</h2>
          {LEVELS.map((l) => {
            const n = d.levels[l] || 0;
            return (
              <div key={l} className="grid grid-cols-[90px_1fr_auto] items-center gap-2 text-sm mb-2" title={`${l}: ${n}`}>
                <span className={`chip text-xs justify-center ${LEVEL_STYLE[l]}`}>{l}</span>
                <div className="h-3 bg-slate-100 rounded-full"><div className="h-full rounded-full bg-sky-500" style={{ width: `${total ? (n / total) * 100 : 0}%`, minWidth: n ? 6 : 0 }} /></div>
                <span className="font-black w-6 text-left">{n}</span>
              </div>
            );
          })}
        </div>
        <div className={`card xl:col-span-2 ${t.mode === 'PAPER' ? 'hidden' : ''}`}>
          <h2 className="font-black text-brand-navy mb-3">📉 نسبة النجاح في كل سؤال <span className="text-xs text-slate-400 font-bold">— الأسئلة الضعيفة تحتاج مراجعة في القسم</span></h2>
          <div className="space-y-1.5 max-h-64 overflow-auto scrollbar-thin">
            {d.perQuestion.map((q: any, i: number) => (
              <div key={q.qid} className="grid grid-cols-[1fr_140px_auto] items-center gap-2 text-sm" title={`${q.prompt}: ${q.success ?? '—'}%`}>
                <span className="truncate text-slate-600">{i + 1}. {q.prompt}</span>
                <div className="h-3 bg-slate-100 rounded-full"><div className={`h-full rounded-full ${q.success !== null && q.success < 50 ? 'bg-rose-400' : 'bg-sky-500'}`} style={{ width: `${q.success ?? 0}%` }} /></div>
                <span className="font-black w-10 text-left tabular-nums">{q.success === null ? '—' : `${q.success}%`}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50"><tr className="text-slate-500 text-xs"><th className="text-right p-3">التلميذ</th><th>العمر</th><th>الولاية</th><th>النتيجة</th><th>/20</th><th>المستوى</th><th>الحالة</th><th>منشورة</th><th></th></tr></thead>
          <tbody>
            {d.attempts.length === 0 && <tr><td colSpan={9} className="text-center text-slate-400 p-8">لا إجابات بعد.</td></tr>}
            {d.attempts.map((a: any) => (
              <tr key={a.id} className="border-t border-slate-100">
                <td className="p-3 font-bold text-brand-ink">{a.student.fullName}</td><td className="text-center">{a.student.age}</td><td className="text-center text-xs">{a.student.region || '—'}</td>
                <td className="text-center tabular-nums">{t.mode === 'PAPER' ? `📷 ${a.answerFiles?.length || 0}` : `${a.score}/${a.maxScore}`}</td><td className="text-center font-black tabular-nums">{a.grade20 ?? '—'}</td>
                <td className="text-center">{a.level && <span className={`chip text-xs ${LEVEL_STYLE[a.level]}`}>{a.level}</span>}</td>
                <td className="text-center text-xs">{STATUS[a.status]}</td><td className="text-center">{a.released ? '✓' : '—'}</td>
                <td className="p-2"><button onClick={() => setOpen(a.id)} className="btn-blue text-xs py-1.5">فتح ←</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (t.mode === 'PAPER'
        ? <PaperReview test={t} attempt={d.attempts.find((a: any) => a.id === open)} onClose={() => setOpen(null)} onSaved={load} />
        : <AttemptReview test={t} attempt={d.attempts.find((a: any) => a.id === open)} onClose={() => setOpen(null)} onSaved={load} />)}
      {sending && <SendToChildren test={t} onClose={() => setSending(false)} onSent={(m) => { setSending(false); setMsg(m); load(); }} />}
    </DashboardShell>
  );
}

function AttemptReview({ test, attempt, onClose, onSaved }: { test: any; attempt: any; onClose: () => void; onSaved: () => void }) {
  const [a, setA] = useState<any>(attempt);
  const [points, setPoints] = useState<Record<string, number>>({});
  const [level, setLevel] = useState(attempt.level);
  const [note, setNote] = useState(attempt.reviewerNote || '');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const resOf = (qid: string) => a.results.find((r: any) => r.qid === qid) || {};
  const aiGrade = async () => {
    setBusy('ai'); setMsg('');
    try { const { data } = await api.post(`/assessments/admin/attempts/${a.id}/ai-grade`, {}, { timeout: 120000 }); setA({ ...a, ...data }); setLevel(data.level); onSaved(); }
    catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  const save = async (released: boolean) => {
    setBusy('save'); setMsg('');
    try { const { data } = await api.put(`/assessments/admin/attempts/${a.id}`, { points, level, reviewerNote: note, released }); setA({ ...a, ...data }); setPoints({}); onSaved(); if (released) onClose(); }
    catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  const fmt = (q: any, v: any) => (v === undefined || v === '' ? <i className="text-slate-400">(فارغة)</i> : q.type === 'MCQ' ? q.options?.[v] : q.type === 'TF' ? (String(v) === 'true' ? 'صح' : 'خطأ') : String(v));
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex justify-start" onClick={onClose}>
      <div className="bg-slate-50 w-full max-w-2xl h-full overflow-auto p-5 scrollbar-thin" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3"><h3 className="text-xl font-black text-brand-navy">إجابة {a.student.fullName}</h3><button onClick={onClose} className="text-slate-400 text-2xl">✕</button></div>
        <div className="card mb-3 flex items-center gap-3 flex-wrap">
          <div className="text-3xl font-black text-brand-purple tabular-nums">{a.grade20 ?? '—'}<span className="text-base text-slate-400">/20</span></div>
          <div className="text-sm text-slate-500">{a.score}/{a.maxScore} نقطة • ⏱️ {Math.round(a.timeSpentSec / 60)} د</div>
          <button onClick={aiGrade} disabled={!!busy} className="btn-pink text-sm mr-auto">{busy === 'ai' ? '✨ يصحّح…' : '✨ تصحيح بالذكاء الاصطناعي'}</button>
        </div>
        {a.aiSummary && <div className="card mb-3 bg-violet-50 text-sm"><b className="text-brand-purple">✨ رأي Gemini:</b> {a.aiSummary}</div>}
        {msg && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mb-3">{msg}</div>}
        <div className="space-y-2">
          {test.questions.map((q: any, i: number) => {
            const r = resOf(q.id);
            const val = points[q.id] ?? r.points;
            return (
              <div key={q.id} className={`card py-3 border-r-4 ${r.points === null ? 'border-amber-400' : val >= q.points ? 'border-emerald-400' : val > 0 ? 'border-sky-400' : 'border-rose-400'}`}>
                <div className="text-sm font-bold text-brand-ink">{i + 1}. {q.prompt} <span className="text-xs text-slate-400">({QTYPES[q.type]})</span></div>
                <div className="text-sm mt-1">✍️ <b>{fmt(q, a.answers[q.id])}</b></div>
                <div className="text-xs text-slate-500">✔️ النموذجية: {q.type === 'MCQ' ? q.options?.[q.answerIndex] : q.type === 'TF' ? (q.answer === 'true' ? 'صح' : 'خطأ') : q.answer || '—'}</div>
                {r.feedback && <div className="text-xs text-brand-purple mt-1">{r.by === 'AI' ? '✨' : '💬'} {r.feedback}</div>}
                <div className="flex items-center gap-2 mt-2 text-xs">
                  <input type="number" min={0} max={q.points} step={0.5} className="input w-20 py-1" value={val ?? ''} placeholder="؟" onChange={(e) => setPoints({ ...points, [q.id]: +e.target.value })} />
                  <span>/ {q.points}</span>
                  <span className="text-slate-400">{({ AUTO: 'تلقائي', AI: 'الذكاء الاصطناعي', ADMIN: 'الإدارة', PENDING: 'بانتظار التصحيح' } as any)[r.by]}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="card mt-3 space-y-2 md:sticky md:bottom-0">
          <div className="flex items-center gap-2 flex-wrap"><span className="font-bold text-sm">المستوى:</span>
            {LEVELS.map((l) => <button key={l} onClick={() => setLevel(l)} className={`chip text-xs ${level === l ? LEVEL_STYLE[l] + ' ring-2 ring-offset-1 ring-current' : 'bg-slate-100'}`}>{l}</button>)}</div>
          <textarea className="input" rows={2} placeholder="ملاحظة للتلميذ والولي" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2">
            <button onClick={() => save(true)} disabled={!!busy} className="btn bg-brand-green text-white flex-1">✓ اعتماد ونشر النتيجة</button>
            <button onClick={() => save(false)} disabled={!!busy} className="btn-ghost">حفظ دون نشر</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------- paper test correction ----------------
function PaperReview({ test, attempt, onClose, onSaved }: { test: any; attempt: any; onClose: () => void; onSaved: () => void }) {
  const [a, setA] = useState<any>(attempt);
  const [grade, setGrade] = useState<string>(attempt.grade20 ?? '');
  const [level, setLevel] = useState(attempt.level);
  const [note, setNote] = useState(attempt.reviewerNote || '');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const aiGrade = async () => {
    setBusy('ai'); setMsg('');
    try {
      const { data } = await api.post(`/assessments/admin/attempts/${a.id}/ai-grade`, {}, { timeout: 180000 });
      setA({ ...a, ...data }); setGrade(data.grade20 ?? ''); setLevel(data.level); onSaved();
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  const save = async (released: boolean) => {
    setBusy('save'); setMsg('');
    try {
      const { data } = await api.put(`/assessments/admin/attempts/${a.id}`, { grade20: grade === '' ? null : Number(grade), level, reviewerNote: note, released });
      setA({ ...a, ...data }); onSaved(); if (released) onClose();
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  const isPdf = (f: string) => /\.pdf$/i.test(f);
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex justify-start" onClick={onClose}>
      <div className="bg-slate-50 w-full max-w-3xl h-full overflow-auto p-5 scrollbar-thin" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3"><h3 className="text-xl font-black text-brand-navy">ورقة {a.student.fullName} <span className="text-sm text-slate-400">({a.student.age} سنوات)</span></h3><button onClick={onClose} className="text-slate-400 text-2xl">✕</button></div>
        <div className="card mb-3 flex items-center gap-3 flex-wrap">
          <div className="text-3xl font-black text-brand-purple tabular-nums">{a.grade20 ?? '—'}<span className="text-base text-slate-400">/20</span></div>
          {a.level && <span className={`chip text-xs ${LEVEL_STYLE[a.level]}`}>{a.level}</span>}
          <div className="text-xs text-slate-500">{STATUS[a.status]}{a.released ? ' • ✓ منشورة' : ''}</div>
          <a href={test.sourcePdf} target="_blank" rel="noreferrer" className="btn-ghost text-sm mr-auto">📄 نص الاختبار</a>
          <button onClick={aiGrade} disabled={!!busy} className="btn-pink text-sm">{busy === 'ai' ? '✨ يقرأ الورقة ويصحّح…' : '✨ تصحيح بالذكاء الاصطناعي'}</button>
        </div>
        {msg && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mb-3">{msg}</div>}
        {a.aiSummary && <div className="card mb-3 bg-violet-50 text-sm whitespace-pre-line leading-relaxed"><b className="text-brand-purple">✨ اقتراح الذكاء الاصطناعي:</b>{'\n'}{a.aiSummary}</div>}
        {test.answerKey && <details className="card mb-3 text-sm"><summary className="font-black text-brand-navy cursor-pointer">🔑 دليل التصحيح</summary><div className="whitespace-pre-line text-slate-600 mt-2">{test.answerKey}</div></details>}

        <div className="font-black text-brand-navy mb-2">📷 ورقة الإجابة ({a.answerFiles?.length || 0})</div>
        <div className="space-y-3">
          {(a.answerFiles || []).map((f: string, i: number) => isPdf(f)
            ? <a key={f} href={f} target="_blank" rel="noreferrer" className="card flex items-center gap-2 font-bold text-brand-blue">📄 الصفحة {i + 1} (PDF) — فتح ↗</a>
            : <a key={f} href={f} target="_blank" rel="noreferrer" className="block"><img loading="lazy" decoding="async" src={pic(f)} alt={`الصفحة ${i + 1}`} className="w-full rounded-2xl border border-slate-200 bg-white" /></a>)}
        </div>

        <div className="card mt-3 space-y-3 md:sticky md:bottom-0">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="font-black text-sm">العلامة</label>
            <input type="number" min={0} max={20} step={0.5} className="input w-24 py-2 text-lg font-black text-center" value={grade} placeholder="؟" onChange={(e) => setGrade(e.target.value)} />
            <span className="font-black text-slate-400">/ 20</span>
            <span className="text-xs text-slate-400">صحّح بنفسك، أو استعمل الذكاء الاصطناعي ثم عدّل العلامة إن لزم.</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap"><span className="font-bold text-sm">المستوى:</span>
            {LEVELS.map((l) => <button key={l} onClick={() => setLevel(l)} className={`chip text-xs ${level === l ? LEVEL_STYLE[l] + ' ring-2 ring-offset-1 ring-current' : 'bg-slate-100'}`}>{l}</button>)}
            <span className="text-[11px] text-slate-400">(يُحسب من العلامة، ويمكنك تغييره)</span></div>
          <textarea className="input" rows={2} placeholder="ملاحظة للطفل والولي (نقاط القوة، ما يحتاج تقوية…)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2">
            <button onClick={() => save(true)} disabled={!!busy || grade === ''} className="btn bg-brand-green text-white flex-1 disabled:opacity-50">✓ اعتماد وإرسال النتيجة للولي</button>
            <button onClick={() => save(false)} disabled={!!busy} className="btn-ghost">حفظ دون نشر</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------- sending tests to children ----------------
function SendToChildren({ test, onClose, onSent }: { test: any; onClose: () => void; onSent: (msg: string) => void }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  const [picked, setPicked] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    const k = setTimeout(() => api.get('/admin/users', { params: { role: 'STUDENT', q: q || undefined } }).then((r) => setFound(r.data.items)).catch(() => {}), 250);
    return () => clearTimeout(k);
  }, [q]);
  const toggle = (u: any) => setPicked((p) => (p.some((x) => x.id === u.id) ? p.filter((x) => x.id !== u.id) : [...p, u]));
  const send = async () => {
    setBusy(true); setMsg('');
    try {
      const { data } = await api.post(`/assessments/admin/${test.id}/send`, { studentIds: picked.map((p) => p.id), adminNote: note || undefined });
      onSent(`✓ أُرسل الاختبار إلى: ${data.sent.join('، ') || '—'}${data.skipped.length ? ` • سبق إرساله إلى: ${data.skipped.join('، ')}` : ''}`);
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 bg-black/40 z-50 grid place-items-center p-4" onClick={onClose}>
      <div className="card w-full max-w-lg max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h3 className="text-xl font-black text-brand-navy">📨 إرسال «{test.title}»</h3><button onClick={onClose} className="text-slate-400 text-2xl">✕</button></div>
        <p className="text-sm text-slate-500 mb-3">يظهر الاختبار في فضاء الطفل، ويصله هو ووليّه إشعار. إن كان للطفل طلب اختبار مفتوح يُعتبر مُجاباً.</p>
        <input className="input" autoFocus placeholder="🔍 اسم الطفل أو اسم المستخدم" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex-1 overflow-auto my-3 space-y-1 min-h-[120px] scrollbar-thin">
          {found.map((u) => {
            const on = picked.some((x) => x.id === u.id);
            const fits = u.age && u.age >= test.ageMin && u.age <= test.ageMax;
            return (
              <label key={u.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 cursor-pointer ${on ? 'bg-violet-50' : 'hover:bg-slate-50'}`}>
                <input type="checkbox" checked={on} onChange={() => toggle(u)} />
                <span className="flex-1"><b className="text-brand-ink">{u.fullName}</b> <span className="text-xs text-slate-400" dir="ltr">@{u.username || u.email}</span>
                  <span className="block text-xs text-slate-500">{u.age ? `${u.age} سنوات` : 'العمر غير محدد'}{u.parents ? ` • الولي: ${u.parents}` : ''}</span></span>
                {fits && <span className="chip text-[11px] bg-emerald-50 text-emerald-700">العمر مناسب</span>}
              </label>
            );
          })}
          {found.length === 0 && <div className="text-center text-slate-400 text-sm py-6">لا أطفال بهذا الاسم.</div>}
        </div>
        <input className="input" placeholder="رسالة للولي (اختياري)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={600} />
        {msg && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mt-2">{msg}</div>}
        <button onClick={send} disabled={busy || picked.length === 0} className="btn-pink mt-3 disabled:opacity-50">{busy ? '…' : `📨 إرسال إلى ${picked.length || ''} ${picked.length > 1 ? 'أطفال' : 'طفل'}`}</button>
      </div>
    </div>
  );
}

// ---------------- parents' requests ----------------
const REQ_STATE: Record<string, { label: string; cls: string }> = {
  PENDING: { label: '⏳ بانتظار إرسال اختبار', cls: 'bg-amber-100 text-amber-700' },
  WAITING_CHILD: { label: '📨 أُرسل — ينتظر إجابة الطفل', cls: 'bg-sky-100 text-sky-700' },
  TO_GRADE: { label: '✍️ أجاب الطفل — للتصحيح', cls: 'bg-violet-100 text-violet-700' },
  RESULT: { label: '✓ النتيجة أُرسلت', cls: 'bg-emerald-100 text-emerald-700' },
  DECLINED: { label: '✗ مرفوض', cls: 'bg-slate-100 text-slate-500' },
};

function RequestsPanel({ requests, tests, onChanged }: { requests: any[] | null; tests: any[]; onChanged: () => void }) {
  const nav = useNavigate();
  const [answering, setAnswering] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState<'open' | 'all'>('open');
  const decline = async (r: any) => {
    const why = prompt(`سبب رفض طلب ${r.student?.fullName} (يصل إلى الولي):`, 'سنتصل بك لتحديد موعد الاختبار في المركز.');
    if (why === null) return;
    try { await api.post(`/assessments/admin/requests/${r.id}/decline`, { adminNote: why }); setMsg('✓ أُعلم الولي'); onChanged(); }
    catch (e: any) { setMsg(err(e)); }
  };
  if (requests === null) return <div className="card">تحميل…</div>;
  const list = show === 'open' ? requests.filter((r) => r.state !== 'RESULT' && r.state !== 'DECLINED') : requests;
  return (
    <div>
      <div className="card mb-4 bg-gradient-to-l from-violet-50 to-sky-50 text-sm text-slate-600 flex gap-3 items-start">
        <span className="text-3xl">📥</span>
        <div><b className="text-brand-navy text-base">كيف يعمل؟</b><br />
          1. الولي يطلب اختبار مستوى لطفله من فضائه. 2. ترسل له اختباراً جاهزاً أو ترفع ملف PDF جديداً. 3. يجيب الطفل (في الموقع أو على ورقة يرسل صورها).
          4. تصحّحه أنت أو الذكاء الاصطناعي، ثم ترسل العلامة من 20 والمستوى إلى الولي.</div>
      </div>
      <div className="flex gap-2 mb-3">
        {([['open', 'قيد المتابعة'], ['all', 'الكل']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setShow(k)} className={`chip text-sm ${show === k ? 'bg-brand-navy text-white' : 'bg-white'}`}>{l}</button>
        ))}
      </div>
      {msg && <div className={`rounded-xl p-3 text-sm font-bold mb-3 ${msg.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg}</div>}
      {list.length === 0 ? (
        <div className="card text-center py-10 text-slate-400">{show === 'open' ? 'لا طلبات تنتظر — ستظهر هنا طلبات الأولياء ✨' : 'لا طلبات بعد.'}</div>
      ) : (
        <div className="space-y-3">
          {list.map((r) => (
            <div key={r.id} className="card flex flex-wrap items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-200 to-blue-200 grid place-items-center text-2xl shrink-0">🧒</div>
              <div className="flex-1 min-w-[220px]">
                <div className="font-black text-brand-navy">{r.student?.fullName} <span className="text-sm text-slate-400 font-bold">• {r.student?.age} سنوات</span></div>
                <div className="text-xs text-slate-500">{r.byParent ? `👤 ${r.parent?.fullName || 'الولي'}${r.parent?.phone ? ` • 📞 ${r.parent.phone}` : ''}` : '📨 أرسلته الإدارة مباشرة'} • {date(r.createdAt)}</div>
                {r.note && <div className="text-sm text-slate-700 mt-1">💬 {r.note}</div>}
                {r.assessment && <div className="text-xs text-slate-500 mt-1">📝 {r.assessment.title} {r.assessment.mode === 'PAPER' ? '(ورقي)' : '(في الموقع)'}</div>}
                {r.adminNote && <div className="text-xs text-slate-400 mt-0.5">ردّك: {r.adminNote}</div>}
              </div>
              <span className={`chip text-xs ${REQ_STATE[r.state]?.cls}`}>{REQ_STATE[r.state]?.label}{r.result?.released ? ` • ${r.result.grade20}/20` : ''}</span>
              {r.status === 'PENDING' && (
                <div className="flex gap-2">
                  <button onClick={() => setAnswering(r)} className="btn-pink text-sm">📨 إرسال اختبار</button>
                  <button onClick={() => decline(r)} className="btn-ghost text-sm">رفض</button>
                </div>
              )}
              {r.state === 'TO_GRADE' && r.assessment && <button onClick={() => nav(`/admin/tests/${r.assessment.id}`)} className="btn-blue text-sm">✍️ صحّح ←</button>}
            </div>
          ))}
        </div>
      )}
      {answering && <AnswerRequest request={answering} tests={tests} onClose={() => setAnswering(null)} onDone={(m) => { setAnswering(null); setMsg(m); onChanged(); }} />}
    </div>
  );
}

/** Answer a parent's request: pick a ready test, or drop a new PDF that becomes a paper test for this child. */
function AnswerRequest({ request, tests, onClose, onDone }: { request: any; tests: any[]; onClose: () => void; onDone: (msg: string) => void }) {
  const age = request.student?.age || 0;
  const usable = tests.filter((t) => t.mode === 'PAPER' ? !!t.sourcePdf : t.questionsCount > 0)
    .sort((a, b) => Number(age >= b.ageMin && age <= b.ageMax) - Number(age >= a.ageMin && age <= a.ageMax));
  const [way, setWay] = useState<'pick' | 'pdf'>(usable.length ? 'pick' : 'pdf');
  const [pick, setPick] = useState(usable[0]?.id || '');
  const [pdf, setPdf] = useState<{ url: string; name: string } | null>(null);
  const [title, setTitle] = useState('');
  const [answerKey, setAnswerKey] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const upload = async (f: File) => {
    setBusy('up'); setMsg('');
    try { const up = await uploadPdf(f); setPdf(up); if (!title) setTitle(`تقييم المستوى — ${titleOf(up.name)}`); }
    catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  const send = async () => {
    setBusy('send'); setMsg('');
    try {
      let id = pick;
      if (way === 'pdf') {
        if (!pdf) { setMsg('ارفع ملف PDF للاختبار'); setBusy(''); return; }
        const { data } = await api.post('/assessments/admin', {
          title: title || titleOf(pdf.name), mode: 'PAPER', audience: 'ASSIGNED', sourcePdf: pdf.url, answerKey, questions: [], published: true,
          instructions: 'افتح الاختبار، أجب على ورقة بخط واضح، ثم صوّر كل صفحة وأرسلها.', ageMin: Math.max(3, age - 1), ageMax: Math.max(age + 1, 5), durationMin: 45, track: 'EDUCATION',
        });
        id = data.id;
      }
      await api.post(`/assessments/admin/requests/${request.id}/send`, { assessmentId: id, adminNote: note || undefined });
      onDone(`✓ وصل الاختبار إلى ${request.student?.fullName}، وأُعلم الولي.`);
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  return (
    <div className="fixed inset-0 bg-black/40 z-50 grid place-items-center p-4 overflow-auto" onClick={onClose}>
      <div className="card w-full max-w-xl my-6 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h3 className="text-xl font-black text-brand-navy">📨 اختبار لـ {request.student?.fullName} ({age} سنوات)</h3><button onClick={onClose} className="text-slate-400 text-2xl">✕</button></div>
        {request.note && <div className="rounded-xl bg-slate-50 p-3 text-sm">💬 الولي: {request.note}</div>}
        <div className="grid grid-cols-2 gap-2">
          {([['pick', '📚 اختبار جاهز'], ['pdf', '📤 رفع PDF جديد']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setWay(k)} className={`rounded-2xl py-3 font-black border-2 ${way === k ? 'border-brand-purple bg-violet-50 text-brand-purple' : 'border-slate-100'}`}>{l}</button>
          ))}
        </div>
        {way === 'pick' ? (
          usable.length === 0 ? <div className="text-sm text-slate-400 text-center py-4">لا اختبارات جاهزة بعد — ارفع ملف PDF.</div> : (
            <div className="space-y-1.5 max-h-72 overflow-auto scrollbar-thin">
              {usable.map((t) => {
                const fits = age >= t.ageMin && age <= t.ageMax;
                return (
                  <label key={t.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 cursor-pointer border ${pick === t.id ? 'border-brand-purple bg-violet-50' : 'border-slate-100'}`}>
                    <input type="radio" checked={pick === t.id} onChange={() => setPick(t.id)} />
                    <span className="flex-1 min-w-0"><b className="text-brand-ink">{t.title}</b>
                      <span className="block text-xs text-slate-500">{t.mode === 'PAPER' ? '📄 ورقي' : `💻 ${t.questionsCount} سؤالاً`} • 👧 {t.ageMin}-{t.ageMax} سنة{t.subject ? ` • ${t.subject}` : ''}</span>
                      {fits && <span className="chip text-[11px] bg-emerald-50 text-emerald-700 mt-1">مناسب لعمره</span>}</span>
                  </label>
                );
              })}
            </div>
          )
        ) : (
          <div className="space-y-2">
            <label className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50 p-4 cursor-pointer">
              <span className="text-3xl">{pdf ? '✅' : '📄'}</span>
              <span className="flex-1 text-sm"><b className="text-brand-navy">{busy === 'up' ? '… جارٍ الرفع' : pdf ? pdf.name : 'اختر ملف PDF للاختبار'}</b><br />
                <span className="text-slate-500">يستلمه الطفل كما هو، يجيب على ورقة ويرسل صورها.</span></span>
              <input type="file" hidden accept="application/pdf" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
            </label>
            <input className="input" placeholder="عنوان الاختبار" value={title} onChange={(e) => setTitle(e.target.value)} />
            <textarea className="input" rows={3} placeholder="دليل التصحيح (اختياري — للذكاء الاصطناعي ولك فقط)" value={answerKey} onChange={(e) => setAnswerKey(e.target.value)} />
          </div>
        )}
        <input className="input" placeholder="رسالة للولي (اختياري)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={600} />
        {msg && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{msg}</div>}
        <button onClick={send} disabled={!!busy || (way === 'pick' ? !pick : !pdf)} className="btn-pink w-full disabled:opacity-50">{busy === 'send' ? '…' : '📨 أرسل الاختبار للطفل'}</button>
      </div>
    </div>
  );
}
