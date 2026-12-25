import { useState } from 'react';
import { api } from '../api';
import { picSet } from '../pic';

const errMsg = (e: any) => [].concat(e?.response?.data?.message || 'تعذّر الاتصال، حاول مرة أخرى').join(' • ');

function ToolShell({ emoji, title, sub, children }: { emoji: string; title: string; sub: string; children: any }) {
  return (
    <div className="rounded-3xl border-2 border-violet-100 bg-gradient-to-b from-violet-50 to-white p-5 md:p-7 shadow-soft">
      <div className="flex items-center gap-3 mb-4">
        <img loading="lazy" decoding="async" {...picSet('/assets/mascot/happy.jpg', '56px')} alt="دمدوم" className="w-14 h-14 rounded-full object-cover ring-4 ring-white shadow" />
        <div>
          <div className="text-xs font-black text-brand-purple">✨ أداة ذكية بالذكاء الاصطناعي (Gemini)</div>
          <h3 className="text-xl md:text-2xl font-black text-brand-navy">{emoji} {title}</h3>
          <p className="text-sm text-slate-500">{sub}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

const AiBadge = ({ ai }: { ai?: boolean }) => (
  <span className={`chip text-[11px] ${ai ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-amber-700'}`}>{ai ? '✨ من صنع Gemini' : '📚 من بنك أنشطة تحدي'}</span>
);

// ---------------- التطوير: home activity for mental / smart skills ----------------
export function ActivityTool() {
  const [f, setF] = useState({ skill: 'BRAIN', age: 7, topic: '' });
  const [out, setOut] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [show, setShow] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setShow(false);
    try { setOut((await api.post('/programs/ai/activity', { ...f, topic: f.topic || undefined })).data); }
    catch (e: any) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <ToolShell emoji="🧩" title="مولّد أنشطة التطوير" sub="نشاط منزلي ممتع على مقاس طفلك، ينمّي المهارات العقلية أو الذكية في 15 دقيقة.">
      <form onSubmit={go} className="grid sm:grid-cols-4 gap-3 items-end">
        <div className="sm:col-span-1">
          <label className="label">المهارة</label>
          <select className="input" value={f.skill} onChange={(e) => setF({ ...f, skill: e.target.value })}>
            <option value="BRAIN">🧠 المهارات العقلية</option>
            <option value="INTELLIGENCE">💡 المهارات الذكية</option>
          </select>
        </div>
        <div><label className="label">عمر الطفل</label><input type="number" min={3} max={14} className="input" value={f.age} onChange={(e) => setF({ ...f, age: +e.target.value })} /></div>
        <div><label className="label">موضوع يحبه (اختياري)</label><input className="input" maxLength={60} placeholder="الفضاء، الحيوانات…" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} /></div>
        <button disabled={busy} className="btn-blue">{busy ? '✨ دمدوم يفكّر…' : '✨ اصنع نشاطاً'}</button>
      </form>
      {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mt-3">{err}</div>}
      {out && (
        <div className="mt-5 bg-white rounded-2xl border border-slate-100 p-5 game-pop">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h4 className="text-xl font-black text-brand-navy">{out.title}</h4>
            <div className="flex gap-2"><span className="chip bg-sky-50 text-sky-700 text-xs">⏱️ {out.duration}</span><AiBadge ai={out.ai} /></div>
          </div>
          <p className="text-slate-600 mt-1">🎯 {out.goal}</p>
          {out.materials?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{out.materials.map((m: string) => <span key={m} className="chip bg-slate-100 text-xs">🧺 {m}</span>)}</div>}
          <ol className="mt-4 space-y-2">
            {out.steps.map((s: string, i: number) => (
              <li key={i} className="flex gap-3"><span className="w-7 h-7 shrink-0 rounded-full bg-brand-blue text-white grid place-items-center text-sm font-black">{i + 1}</span><span className="text-slate-700 pt-0.5">{s}</span></li>
            ))}
          </ol>
          {out.challenge && (
            <div className="mt-4 rounded-2xl bg-amber-50 p-4">
              <div className="font-black text-amber-800">🏆 التحدي الأخير: {out.challenge.question}</div>
              <button onClick={() => setShow(!show)} className="text-sm font-bold text-amber-700 mt-1">{show ? `✔️ ${out.challenge.answer}` : '👀 اكشف الجواب'}</button>
            </div>
          )}
          {out.tip && <div className="mt-3 text-sm text-slate-500">💡 نصيحة للولي: {out.tip}</div>}
        </div>
      )}
    </ToolShell>
  );
}

// ---------------- التأسيسية: printable worksheet ----------------
function printSheet(ws: any) {
  const w = window.open('', '_blank');
  if (!w) return;
  const esc = (t: string) => String(t ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
  w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(ws.title)}</title>
<style>body{font-family:Tahoma,Arial,sans-serif;padding:28px;color:#1B2A6B}h1{font-size:26px;margin:0 0 6px}p{color:#555}
.ex{border:2px solid #e5e7eb;border-radius:14px;padding:14px 18px;margin:16px 0}.ex h2{font-size:18px;margin:0 0 10px;color:#E91E63}
.it{display:flex;justify-content:space-between;border-bottom:1px dashed #ddd;padding:10px 0;font-size:20px}.ans{width:120px;border-bottom:2px solid #999}
footer{margin-top:24px;font-size:12px;color:#999;text-align:center}</style></head><body>
<h1>${esc(ws.title)}</h1><p>${esc(ws.instructions || '')}</p><p>الاسم: ............................ التاريخ: ................</p>
${(ws.exercises || []).map((ex: any, i: number) => `<div class="ex"><h2>${i + 1}. ${esc(ex.title)}</h2>${(ex.items || []).map((it: any) => `<div class="it"><span>${esc(it.prompt)}</span><span class="ans"></span></div>`).join('')}</div>`).join('')}
<footer>أكاديمية تحدي للأطفال — ورقة عمل من برنامج التأسيس</footer><script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}

export function WorksheetTool() {
  const [f, setF] = useState({ kind: 'LETTERS', age: 5, focus: '' });
  const [out, setOut] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [answers, setAnswers] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setAnswers(false);
    try { setOut((await api.post('/programs/ai/worksheet', { ...f, focus: f.focus || undefined })).data); }
    catch (e: any) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <ToolShell emoji="📝" title="مولّد أوراق عمل التأسيس" sub="ورقة عمل جاهزة للطباعة في الحروف أو الأعداد، مع الإجابات للولي أو المعلم.">
      <form onSubmit={go} className="grid sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="label">النوع</label>
          <select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, focus: '' })}>
            <option value="LETTERS">🔤 الحروف والقراءة</option>
            <option value="NUMBERS">🔢 الأعداد والحساب</option>
          </select>
        </div>
        <div><label className="label">عمر الطفل</label><input type="number" min={3} max={10} className="input" value={f.age} onChange={(e) => setF({ ...f, age: +e.target.value })} /></div>
        <div><label className="label">{f.kind === 'LETTERS' ? 'حرف محدد (اختياري)' : 'مجال الأعداد (اختياري)'}</label>
          <input className="input" maxLength={40} placeholder={f.kind === 'LETTERS' ? 'مثال: ب' : 'مثال: من 1 إلى 20'} value={f.focus} onChange={(e) => setF({ ...f, focus: e.target.value })} /></div>
        <button disabled={busy} className="btn-pink">{busy ? '✨ دمدوم يكتب…' : '✨ اصنع ورقة عمل'}</button>
      </form>
      {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mt-3">{err}</div>}
      {out && (
        <div className="mt-5 bg-white rounded-2xl border border-slate-100 p-5 game-pop">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div><h4 className="text-xl font-black text-brand-navy">{out.title}</h4><p className="text-sm text-slate-500">{out.instructions}</p></div>
            <div className="flex gap-2 items-center"><AiBadge ai={out.ai} />
              <button onClick={() => printSheet(out)} className="btn-blue text-sm py-2">🖨️ طباعة</button>
              <button onClick={() => setAnswers(!answers)} className="btn-ghost text-sm py-2">{answers ? 'إخفاء الإجابات' : '🔑 الإجابات'}</button>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            {out.exercises.map((ex: any, i: number) => (
              <div key={i} className="rounded-2xl border-2 border-pink-100 p-4">
                <div className="font-black text-brand-pink mb-2">{i + 1}. {ex.title}</div>
                {(ex.items || []).map((it: any, k: number) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-dashed border-slate-200 py-2 text-lg">
                    <span className="font-bold text-brand-ink">{it.prompt}</span>
                    <span className={answers ? 'text-emerald-600 font-black' : 'text-transparent select-none'}>{it.answer}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          {out.tip && <div className="mt-3 text-sm text-slate-500">💡 {out.tip}</div>}
        </div>
      )}
    </ToolShell>
  );
}

// ---------------- التعليمية: study helper by grade and subject ----------------
const GRADES = ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة', 'السنة الخامسة', 'السنة السادسة'];
const SUBJECTS = ['العربية', 'الرياضيات', 'الإيقاظ العلمي', 'الفرنسية', 'الإنجليزية', 'التربية الإسلامية', 'التاريخ والجغرافيا'];

export function TutorTool() {
  const [f, setF] = useState({ grade: GRADES[2], subject: SUBJECTS[2], question: '' });
  const [out, setOut] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setOpen(null);
    try { setOut((await api.post('/programs/ai/tutor', f)).data); }
    catch (e: any) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <ToolShell emoji="🎓" title="المساعد الدراسي الذكي" sub="اكتب درساً أو سؤالاً من المنهج، فيشرحه دمدوم ببساطة مع مثال وأسئلة مراجعة.">
      <form onSubmit={go} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <div><label className="label">السنة</label><select className="input" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select></div>
          <div><label className="label">المادة</label><select className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}>{SUBJECTS.map((g) => <option key={g}>{g}</option>)}</select></div>
        </div>
        <div className="flex gap-2">
          <input className="input flex-1" required minLength={3} maxLength={300} placeholder="مثال: لماذا تحتاج النبتة إلى الشمس؟" value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} />
          <button disabled={busy} className="btn-pink">{busy ? '✨…' : '✨ اشرح لي'}</button>
        </div>
      </form>
      {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mt-3">{err}</div>}
      {out && (
        <div className="mt-5 bg-white rounded-2xl border border-slate-100 p-5 game-pop">
          <div className="flex items-start justify-between gap-2 flex-wrap"><h4 className="text-xl font-black text-brand-navy">{out.title}</h4><AiBadge ai={out.ai} /></div>
          <p className="text-slate-700 leading-loose mt-2">{out.explanation}</p>
          {out.example && <div className="mt-3 rounded-2xl bg-sky-50 p-4 text-sky-900">🌍 مثال: {out.example}</div>}
          <div className="mt-4 font-black text-brand-navy">✅ تحقق من فهمك</div>
          <div className="space-y-2 mt-2">
            {(out.check || []).map((c: any, i: number) => (
              <button key={i} onClick={() => setOpen(open === i ? null : i)} className="w-full text-right rounded-xl border border-slate-100 p-3 hover:bg-slate-50">
                <div className="font-bold text-brand-ink">{i + 1}. {c.q}</div>
                {open === i ? <div className="text-emerald-700 font-bold mt-1">✔️ {c.a}</div> : <div className="text-xs text-slate-400 mt-1">اضغط لرؤية الجواب</div>}
              </button>
            ))}
          </div>
          {out.tip && <div className="mt-3 text-sm text-slate-500">💡 {out.tip}</div>}
        </div>
      )}
    </ToolShell>
  );
}
