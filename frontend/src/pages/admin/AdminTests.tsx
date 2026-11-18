import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, TRACKS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';

export const LEVEL_STYLE: Record<string, string> = {
  'ممتاز': 'bg-emerald-100 text-emerald-700', 'جيد': 'bg-sky-100 text-sky-700', 'متوسط': 'bg-amber-100 text-amber-700', 'يحتاج دعماً': 'bg-rose-100 text-rose-700',
};
const LEVELS = ['ممتاز', 'جيد', 'متوسط', 'يحتاج دعماً'];
const QTYPES: Record<string, string> = { MCQ: 'اختيار من متعدد', TF: 'صح / خطأ', SHORT: 'جواب قصير', OPEN: 'سؤال مفتوح' };
const STATUS: Record<string, string> = { SUBMITTED: '⏳ بانتظار التصحيح', GRADED: '✨ مصحّح — للمراجعة', REVIEWED: '✓ مراجَع' };
const err = (e: any) => [].concat(e?.response?.data?.message || 'خطأ').join(' • ');

export default function AdminTests() {
  const { id } = useParams();
  return id ? <TestDetail id={id} /> : <TestsList />;
}

// ---------------- list + create ----------------
function TestsList() {
  const nav = useNavigate();
  const [list, setList] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const load = () => api.get('/assessments/admin/all').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);
  return (
    <DashboardShell title="الاختبارات وتقييم المستوى" accent="purple"
      right={<button onClick={() => nav('/admin')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← لوحة الإدارة</button>}>
      {editing ? <TestEditor initial={editing} onClose={() => { setEditing(null); load(); }} /> : (
        <>
          <NewTest onDraft={(d) => setEditing(d)} />
          <h2 className="text-lg font-black text-brand-ink mt-8 mb-3">الاختبارات ({list.length})</h2>
          {list.length === 0 ? <div className="card text-center text-slate-400 py-10">لا اختبارات بعد — استورد ملف PDF أو اطلب من الذكاء الاصطناعي إنشاء اختبار.</div> : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {list.map((t) => (
                <div key={t.id} className="card flex flex-col">
                  <div className="flex items-center gap-2 flex-wrap text-xs font-bold">
                    <span className={`chip ${t.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{t.published ? '🌍 منشور' : '📝 مسودة'}</span>
                    {t.subject && <span className="chip bg-violet-50 text-brand-purple">{t.subject}</span>}
                    {t.grade && <span className="chip bg-sky-50 text-sky-700">{t.grade}</span>}
                    {t.sourcePdf && <span className="chip bg-rose-50 text-rose-600">📄 PDF</span>}
                  </div>
                  <h3 className="font-black text-brand-navy mt-2">{t.title}</h3>
                  <div className="text-xs text-slate-500 mt-1">{t.questionsCount} سؤالاً • {t.maxScore} نقطة • 👧 {t.ageMin}-{t.ageMax} سنة{t.durationMin ? ` • ⏱️ ${t.durationMin} د` : ''}</div>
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
      onDraft({ ...data, published: false, ageMin: 6, ageMax: 12, durationMin: 30, track: 'EDUCATION' });
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  const fromAi = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy('ai'); setMsg('');
    try {
      const { data } = await api.post('/assessments/admin/generate', topic, { timeout: 120000 });
      onDraft({ ...data, subject: topic.subject, grade: topic.grade, ageMin: Math.max(4, topic.age - 1), ageMax: topic.age + 1, durationMin: 30, track: 'EDUCATION', published: false });
    } catch (e: any) { setMsg(err(e)); } finally { setBusy(''); }
  };
  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <button onClick={() => fileRef.current?.click()} disabled={!!busy} className="card text-right bg-gradient-to-l from-rose-50 to-white border-2 border-dashed border-rose-200 hover:-translate-y-1 transition">
        <div className="text-4xl">📄</div>
        <div className="font-black text-brand-navy mt-1">{busy === 'pdf' ? '✨ Gemini يقرأ الملف…' : 'استيراد اختبار من ملف PDF'}</div>
        <div className="text-sm text-slate-500">يستخرج الذكاء الاصطناعي الأسئلة وأنواعها والإجابات والنقاط، ثم تراجعها قبل النشر.</div>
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
      <button onClick={() => onDraft({ title: '', instructions: '', questions: [], published: false, ageMin: 6, ageMax: 12, durationMin: 0, track: '' })} disabled={!!busy}
        className="card text-right hover:-translate-y-1 transition">
        <div className="text-4xl">✍️</div><div className="font-black text-brand-navy mt-1">اختبار فارغ</div><div className="text-sm text-slate-500">اكتب الأسئلة بنفسك.</div>
      </button>
      {msg && <div className="lg:col-span-3 bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{msg}</div>}
    </div>
  );
}

// ---------------- question editor ----------------
function TestEditor({ initial, onClose }: { initial: any; onClose: () => void }) {
  const [t, setT] = useState<any>({ ...initial, questions: initial.questions || [] });
  const [msg, setMsg] = useState('');
  const set = (k: string, v: any) => setT((x: any) => ({ ...x, [k]: v }));
  const setQ = (i: number, patch: any) => setT((x: any) => ({ ...x, questions: x.questions.map((q: any, k: number) => (k === i ? { ...q, ...patch } : q)) }));
  const addQ = (type: string) => setT((x: any) => ({ ...x, questions: [...x.questions, { type, prompt: '', points: type === 'OPEN' ? 2 : 1, options: type === 'MCQ' ? ['', ''] : undefined, answerIndex: 0, answer: type === 'TF' ? 'true' : '' }] }));
  const total = t.questions.reduce((a: number, q: any) => a + (Number(q.points) || 0), 0);
  const save = async (publish?: boolean) => {
    setMsg('');
    const body = { ...t, published: publish ?? t.published };
    for (const k of ['id', 'createdAt', 'createdBy', 'attempts', 'average', 'toGrade', 'toReview', 'questionsCount', 'maxScore']) delete body[k];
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
      </div>

      {t.questions.map((q: any, i: number) => (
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

      <div className="card flex flex-wrap items-center gap-2">
        <span className="font-bold text-sm">+ سؤال:</span>
        {Object.entries(QTYPES).map(([k, v]) => <button key={k} onClick={() => addQ(k)} className="chip bg-slate-100 text-sm">{v}</button>)}
        <span className="mr-auto text-sm text-slate-500">{t.questions.length} سؤالاً • {total} نقطة</span>
      </div>
      <div className="sticky bottom-3 flex flex-wrap gap-2 bg-white/95 backdrop-blur rounded-2xl shadow-card p-3">
        <button onClick={() => save(true)} className="btn-pink">🚀 حفظ ونشر</button>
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
          <div className="text-sm text-slate-500">{t.subject} {t.grade && `• ${t.grade}`} • {t.questions.length} سؤالاً • {total} إجابة</div></div>
        {d.attempts.some((a: any) => a.status === 'SUBMITTED') && <button onClick={gradeAll} disabled={busy} className="btn-pink">{busy ? '✨ Gemini يصحّح…' : '✨ صحّح كل الإجابات بالذكاء الاصطناعي'}</button>}
      </div>
      {msg && <div className={`rounded-xl p-3 text-sm font-bold mb-4 ${msg.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg}</div>}

      <div className="grid lg:grid-cols-3 gap-5 mb-5">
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
        <div className="card lg:col-span-2">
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
                <td className="text-center tabular-nums">{a.score}/{a.maxScore}</td><td className="text-center font-black tabular-nums">{a.grade20 ?? '—'}</td>
                <td className="text-center">{a.level && <span className={`chip text-xs ${LEVEL_STYLE[a.level]}`}>{a.level}</span>}</td>
                <td className="text-center text-xs">{STATUS[a.status]}</td><td className="text-center">{a.released ? '✓' : '—'}</td>
                <td className="p-2"><button onClick={() => setOpen(a.id)} className="btn-blue text-xs py-1.5">فتح ←</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && <AttemptReview test={t} attempt={d.attempts.find((a: any) => a.id === open)} onClose={() => setOpen(null)} onSaved={load} />}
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
        <div className="card mt-3 space-y-2 sticky bottom-0">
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
