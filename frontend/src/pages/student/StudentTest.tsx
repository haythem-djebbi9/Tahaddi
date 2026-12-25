import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { LEVEL_STYLE } from '../admin/AdminTests';
import { pic, picSet } from '../../pic';

export default function StudentTest() {
  const { id } = useParams();
  const nav = useNavigate();
  const [mode, setMode] = useState<'loading' | 'take' | 'sent' | 'result' | 'error'>('loading');
  const [t, setT] = useState<any>(null);
  const [res, setRes] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [err, setErr] = useState('');
  const [left, setLeft] = useState<number | null>(null);
  const started = useRef(Date.now());

  useEffect(() => {
    api.get(`/assessments/${id}/result`).then((r) => { setRes(r.data); setMode('result'); })
      .catch(() => api.get(`/assessments/${id}/take`).then((r) => {
        setT(r.data); setMode('take'); started.current = Date.now();
        if (r.data.durationMin && r.data.mode !== 'PAPER') setLeft(r.data.durationMin * 60);
      }).catch((e) => { setErr([].concat(e?.response?.data?.message || 'الاختبار غير متاح').join(' • ')); setMode(e?.response?.status === 400 ? 'sent' : 'error'); }));
  }, [id]);

  // countdown: sends automatically when time is up
  useEffect(() => {
    if (left === null || mode !== 'take') return;
    if (left <= 0) { submit(true); return; }
    const k = setTimeout(() => setLeft((s) => (s === null ? s : s - 1)), 1000);
    return () => clearTimeout(k);
  }, [left, mode]);

  const submit = async (auto = false) => {
    if (!auto && t.questions.some((q: any) => answers[q.id] === undefined || answers[q.id] === '') && !confirm('بعض الأسئلة بلا إجابة. هل تريد الإرسال؟')) return;
    try { await api.post(`/assessments/${id}/submit`, { answers, timeSpentSec: Math.round((Date.now() - started.current) / 1000) }); setMode('sent'); }
    catch (e: any) { setErr([].concat(e?.response?.data?.message || 'تعذّر الإرسال').join(' • ')); }
  };
  const done = t ? t.questions.filter((q: any) => answers[q.id] !== undefined && answers[q.id] !== '').length : 0;

  return (
    <DashboardShell title="اختبار" accent="purple"
      right={<button onClick={() => nav('/learn')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← عالمي</button>}>
      {mode === 'loading' && <div className="card">تحميل…</div>}
      {mode === 'error' && <div className="card text-center text-slate-500 py-10">{err}</div>}
      {mode === 'sent' && (
        <div className="card text-center py-12 max-w-xl mx-auto">
          <img loading="lazy" decoding="async" {...picSet('/assets/mascot/happy.jpg', '112px')} alt="" className="w-24 h-24 rounded-full object-cover mx-auto ring-4 ring-pink-100" />
          <h1 className="text-2xl font-black text-brand-navy mt-3">أحسنت! أرسلت إجاباتك 🎉</h1>
          <p className="text-slate-600 mt-1">سيصحّح المعلم اختبارك، وتظهر نتيجتك ومستواك هنا وفي حساب وليّك.</p>
          <button onClick={() => nav('/learn')} className="btn-pink mt-5">العودة إلى عالمي</button>
        </div>
      )}

      {mode === 'take' && t?.mode === 'PAPER' && <PaperTest t={t} started={started.current} onSent={() => setMode('sent')} />}

      {mode === 'take' && t && t.mode !== 'PAPER' && (
        <div className="max-w-3xl mx-auto">
          <div className="card mb-4 sticky top-2 z-10">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex-1"><h1 className="text-xl font-black text-brand-navy">{t.title}</h1>{t.instructions && <p className="text-sm text-slate-500">{t.instructions}</p>}</div>
              {left !== null && <div className={`chip text-base font-black tabular-nums ${left < 60 ? 'bg-rose-100 text-rose-700' : 'bg-sky-100 text-sky-700'}`}>⏱️ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div>}
            </div>
            <div className="h-2 bg-slate-100 rounded-full mt-3"><div className="h-full rounded-full bg-gradient-to-l from-brand-pink to-amber-400 transition-all" style={{ width: `${(done / t.questions.length) * 100}%` }} /></div>
            <div className="text-xs text-slate-500 mt-1">{done} / {t.questions.length} أجبت</div>
          </div>
          <div className="space-y-4">
            {t.questions.map((q: any, i: number) => (
              <div key={q.id} className="card">
                <div className="flex items-start gap-3">
                  <span className="w-8 h-8 shrink-0 rounded-full bg-brand-purple text-white grid place-items-center font-black text-sm">{i + 1}</span>
                  <div className="flex-1 font-bold text-brand-ink text-lg leading-relaxed">{q.prompt} <span className="text-xs text-slate-400">({q.points} ن)</span></div>
                </div>
                <div className="mt-3 mr-11">
                  {q.type === 'MCQ' && <div className="grid sm:grid-cols-2 gap-2">{q.options.map((o: string, k: number) => (
                    <button key={k} onClick={() => setAnswers({ ...answers, [q.id]: k })} className={`rounded-2xl px-4 py-3 text-right font-bold border-2 transition ${answers[q.id] === k ? 'border-brand-pink bg-pink-50' : 'border-slate-200 bg-white hover:border-pink-200'}`}>{o}</button>
                  ))}</div>}
                  {q.type === 'TF' && <div className="flex gap-3">{[['true', '✅ صح'], ['false', '❌ خطأ']].map(([v, l]) => (
                    <button key={v} onClick={() => setAnswers({ ...answers, [q.id]: v })} className={`flex-1 rounded-2xl py-3 font-black border-2 ${answers[q.id] === v ? 'border-brand-pink bg-pink-50' : 'border-slate-200 bg-white'}`}>{l}</button>
                  ))}</div>}
                  {q.type === 'SHORT' && <input className="input" maxLength={200} placeholder="اكتب جوابك" value={answers[q.id] || ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />}
                  {q.type === 'OPEN' && <textarea className="input" rows={3} maxLength={1500} placeholder="اكتب جوابك واشرح" value={answers[q.id] || ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />}
                </div>
              </div>
            ))}
          </div>
          {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mt-4">{err}</div>}
          <button onClick={() => submit()} className="btn-pink w-full text-lg mt-5">✓ أرسل إجاباتي</button>
        </div>
      )}

      {mode === 'result' && res && (
        <div className="max-w-3xl mx-auto">
          <div className="card text-center mb-4">
            <h1 className="text-xl font-black text-brand-navy">{res.title}</h1>
            <div className="text-5xl font-black text-brand-purple mt-2 tabular-nums">{res.grade20}<span className="text-xl text-slate-400">/20</span></div>
            <span className={`chip mt-2 ${LEVEL_STYLE[res.level] || ''}`}>المستوى: {res.level}</span>
            {res.reviewerNote && <p className="text-slate-700 mt-3">💬 {res.reviewerNote}</p>}
            {res.aiSummary && <p className="text-sm text-slate-500 mt-2 whitespace-pre-line text-right">✨ {res.aiSummary}</p>}
          </div>
          {res.mode === 'PAPER' && res.answerFiles?.length > 0 && (
            <div className="card">
              <div className="font-black text-brand-navy mb-2">📷 ورقتي</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{res.answerFiles.map((f: string, i: number) => (
                <a key={f} href={f} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden border border-slate-100 bg-slate-50">
                  {/\.pdf$/i.test(f) ? <div className="h-32 grid place-items-center font-bold text-brand-blue">📄 الصفحة {i + 1}</div> : <img loading="lazy" decoding="async" src={pic(f)} alt="" className="w-full h-32 object-cover" />}
                </a>
              ))}</div>
            </div>
          )}
          <div className="space-y-2">
            {res.items.map((it: any, i: number) => (
              <div key={i} className={`card py-3 border-r-4 ${it.result?.points >= it.result?.max ? 'border-emerald-400' : it.result?.points > 0 ? 'border-sky-400' : 'border-rose-400'}`}>
                <div className="font-bold text-brand-ink">{i + 1}. {it.prompt}</div>
                <div className="text-sm mt-1">جوابك: <b>{it.type === 'MCQ' ? it.options?.[it.yourAnswer] ?? '—' : it.type === 'TF' ? (it.yourAnswer === undefined ? '—' : String(it.yourAnswer) === 'true' ? 'صح' : 'خطأ') : it.yourAnswer || '—'}</b> • {it.result?.points}/{it.result?.max}</div>
                {!(it.result?.points >= it.result?.max) && it.correct && <div className="text-sm text-emerald-700">✔️ الصحيح: {it.correct}</div>}
                {it.result?.feedback && <div className="text-xs text-brand-purple mt-1">{it.result.feedback}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: any }) {
  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-3"><span className="w-9 h-9 rounded-full bg-brand-pink text-white grid place-items-center font-black">{n}</span><h2 className="text-lg font-black text-brand-navy">{title}</h2></div>
      {children}
    </div>
  );
}

/** Paper test: 1. open the PDF  2. answer on paper  3. take photos and send them. */
function PaperTest({ t, started, onSent }: { t: any; started: number; onSent: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const previews = useMemo(() => files.map((f) => (f.type.startsWith('image/') ? URL.createObjectURL(f) : '')), [files]);
  useEffect(() => () => previews.forEach((u) => u && URL.revokeObjectURL(u)), [previews]);
  const add = (list: FileList | null) => {
    setErr('');
    const picked = Array.from(list || []);
    const bad = picked.find((f) => f.size > 10 * 1024 * 1024);
    if (bad) { setErr(`الصورة «${bad.name}» كبيرة جداً (أكثر من 10 ميغابايت)`); return; }
    setFiles((x) => [...x, ...picked].slice(0, 8));
  };
  const send = async () => {
    if (!files.length) { setErr('صوّر ورقة إجابتك أولاً 📷'); return; }
    if (!confirm(`إرسال ${files.length} ${files.length > 1 ? 'صور' : 'صورة'}؟ لن تستطيع تغييرها بعد الإرسال.`)) return;
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      fd.append('timeSpentSec', String(Math.round((Date.now() - started) / 1000)));
      await api.post(`/assessments/${t.id}/submit-paper`, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 });
      onSent();
    } catch (e: any) { setErr([].concat(e?.response?.data?.message || 'تعذّر الإرسال، حاول مرة أخرى').join(' • ')); }
    finally { setBusy(false); }
  };
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="card bg-gradient-to-l from-violet-50 to-pink-50">
        <h1 className="text-2xl font-black text-brand-navy">{t.title}</h1>
        {t.instructions && <p className="text-slate-600 mt-1">{t.instructions}</p>}
        {t.durationMin > 0 && <div className="chip bg-white mt-2 text-sm">⏱️ الوقت المقترح: {t.durationMin} دقيقة</div>}
      </div>
      <Step n={1} title="افتح الاختبار">
        <div className="flex flex-wrap gap-2 mb-3">
          <a href={t.sourcePdf} target="_blank" rel="noreferrer" className="btn-blue">📄 فتح الاختبار</a>
          <a href={t.sourcePdf} download className="btn-ghost">⬇️ تحميل للطباعة</a>
        </div>
        <iframe src={t.sourcePdf} title={t.title} className="w-full h-[480px] rounded-2xl border border-slate-100 bg-slate-50 hidden sm:block" />
      </Step>
      <Step n={2} title="أجب على ورقة">
        <p className="text-slate-600">اكتب اسمك، ثم أجب عن كل الأسئلة بخط واضح على الورقة المطبوعة أو على ورقة بيضاء (اكتب رقم كل تمرين). ✏️</p>
      </Step>
      <Step n={3} title="صوّر أوراقك وأرسلها">
        <p className="text-sm text-slate-500 mb-3">صوّر كل صفحة في مكان مضيء، من فوق، وتأكّد أن الكتابة واضحة. حتى 8 صور.</p>
        <div className="flex flex-wrap gap-2">
          <label className="btn-pink cursor-pointer">📷 صوّر صفحة<input type="file" hidden accept="image/*" capture="environment" onChange={(e) => { add(e.target.files); e.target.value = ''; }} /></label>
          <label className="btn-ghost cursor-pointer">🖼️ اختر صوراً أو PDF<input type="file" hidden multiple accept="image/*,application/pdf" onChange={(e) => { add(e.target.files); e.target.value = ''; }} /></label>
        </div>
        {files.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
            {files.map((f, i) => (
              <div key={i} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                {previews[i] ? <img loading="lazy" decoding="async" src={pic(previews[i])} alt="" className="w-full h-28 object-cover" /> : <div className="h-28 grid place-items-center text-sm font-bold text-brand-blue">📄 {f.name.slice(0, 18)}</div>}
                <span className="absolute top-1 right-1 chip bg-white/90 text-xs">ص {i + 1}</span>
                <button type="button" onClick={() => setFiles((x) => x.filter((_, k) => k !== i))} className="absolute top-1 left-1 w-7 h-7 rounded-full bg-white/90 text-red-500 font-black" aria-label="حذف">✕</button>
              </div>
            ))}
          </div>
        )}
        {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mt-3">{err}</div>}
        <button onClick={send} disabled={busy} className="btn-pink w-full text-lg mt-4">{busy ? '… جارٍ الإرسال' : `✓ أرسل ورقتي${files.length ? ` (${files.length})` : ''}`}</button>
      </Step>
    </div>
  );
}
