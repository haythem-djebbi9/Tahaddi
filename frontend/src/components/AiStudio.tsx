import { useEffect, useState } from 'react';
import { api, PROGRAM_ICONS, PROGRAM_LABELS, TRACKS } from '../api';
import { picSet } from '../pic';

const errMsg = (e: any) => [].concat(e?.response?.data?.message || 'تعذّر التوليد').join(' • ');

/** «✨ دورة كاملة بالذكاء الاصطناعي»: Gemini writes the units, lessons and SEO, then a game per lesson. */
export function AiCourseStudio({ onClose, onCreated, partner }: { onClose: () => void; onCreated: (courseId: string) => void; partner?: boolean }) {
  const [f, setF] = useState({ program: 'BRAIN', topic: '', ageMin: 6, ageMax: 9, lessons: 4, publish: true });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const k = setInterval(() => setStep((s) => s + 1), 2500);
    return () => clearInterval(k);
  }, [busy]);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setStep(0);
    try { const { data } = await api.post('/studio/course', f, { timeout: 300000 }); onCreated(data.course.id); }
    catch (e: any) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const msgs = ['✨ دمدوم يخطط الوحدات…', '📝 يكتب شرح الدروس…', '🔍 يجهّز عنوان SEO والكلمات المفتاحية…', '🎮 يصنع لعبة لكل درس…', '🧩 يرتّب كل شيء في الدورة…'];
  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => !busy && onClose()}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={go} className="card w-full max-w-2xl space-y-3 max-h-[92vh] overflow-auto game-pop">
        <div className="flex items-center gap-3">
          <img loading="lazy" decoding="async" {...picSet('/assets/mascot/happy.jpg', '56px')} alt="" className="w-14 h-14 rounded-full object-cover ring-4 ring-violet-100" />
          <div><h3 className="text-xl font-black text-brand-navy">✨ دورة كاملة بالذكاء الاصطناعي</h3><p className="text-sm text-slate-500">يكتب Gemini الوحدات والدروس والشرح وحقول SEO، ثم يصنع لعبة لكل درس. تراجعها وتعدّلها بعد ذلك.</p></div>
        </div>
        {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
        <div className="grid sm:grid-cols-3 gap-2">
          {TRACKS.map((t) => (
            <div key={t.key} className="rounded-2xl border border-slate-100 p-2">
              <div className="text-xs font-black text-slate-500 mb-1">{t.emoji} {t.label}</div>
              {t.programs.map((p) => (
                <button type="button" key={p} onClick={() => setF({ ...f, program: p })}
                  className={`w-full text-right rounded-xl px-2 py-1.5 text-sm font-bold mb-1 ${f.program === p ? 'bg-violet-50 text-brand-purple ring-2 ring-brand-purple' : 'hover:bg-slate-50'}`}>{PROGRAM_ICONS[p]} {PROGRAM_LABELS[p]}</button>
              ))}
            </div>
          ))}
        </div>
        <div><label className="label">موضوع الدورة *</label><input className="input" required minLength={3} placeholder="مثال: ألغاز الذاكرة، حروف المدّ، الجمع حتى 100…" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} /></div>
        <div className="flex flex-wrap items-center gap-3 text-sm font-bold text-slate-600">
          <span>العمر من</span><input type="number" min={3} max={14} className="input w-20 py-2 text-center" value={f.ageMin} onChange={(e) => setF({ ...f, ageMin: +e.target.value })} />
          <span>إلى</span><input type="number" min={3} max={16} className="input w-20 py-2 text-center" value={f.ageMax} onChange={(e) => setF({ ...f, ageMax: +e.target.value })} />
          <span className="mr-4">عدد الدروس</span><input type="number" min={2} max={8} className="input w-20 py-2 text-center" value={f.lessons} onChange={(e) => setF({ ...f, lessons: +e.target.value })} />
          <label className="flex items-center gap-2 mr-auto"><input type="checkbox" checked={f.publish} onChange={(e) => setF({ ...f, publish: e.target.checked })} /> {partner ? 'مفعّلة لمجموعاتي' : 'نشر مباشرة'}</label>
        </div>
        {busy ? (
          <div className="rounded-2xl bg-violet-50 p-4 text-center font-bold text-brand-purple animate-pulse">{msgs[step % msgs.length]} <span className="text-xs text-slate-500 block mt-1">قد يستغرق 15 إلى 40 ثانية</span></div>
        ) : (
          <div className="flex gap-2"><button className="btn-pink flex-1">✨ ولّد الدورة</button><button type="button" onClick={onClose} className="btn-ghost">إلغاء</button></div>
        )}
      </form>
    </div>
  );
}

/** «التعليمية»: a pack for a subject + grade, with an AI course following the curriculum. */
export function AiPackStudio({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [grades, setGrades] = useState<string[]>([]);
  const [f, setF] = useState({ subjectId: '', grade: '', topic: '', lessons: 5 });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    api.get('/packages/subjects').then((r) => { setSubjects(r.data); setF((x) => ({ ...x, subjectId: x.subjectId || r.data[0]?.id || '' })); });
    api.get('/packages/grades').then((r) => { setGrades(r.data); setF((x) => ({ ...x, grade: x.grade || r.data[2] || r.data[0] || '' })); });
  }, []);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api.post('/studio/pack', { ...f, topic: f.topic || undefined }, { timeout: 300000 }); onCreated(); }
    catch (e: any) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => !busy && onClose()}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={go} className="card w-full max-w-lg space-y-3 game-pop">
        <h3 className="text-xl font-black text-brand-navy">✨ باقة تعليمية بالذكاء الاصطناعي</h3>
        <p className="text-sm text-slate-500">ينشئ Gemini دورة تتبع البرنامج الرسمي للمادة والسنة، مع ألعاب لكل درس، ثم يضعها في باقة جديدة منشورة.</p>
        {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">المادة</label><select className="input" value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div><label className="label">السنة</label><select className="input" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}>{grades.map((g) => <option key={g}>{g}</option>)}</select></div>
        </div>
        <div><label className="label">محور الدروس (اختياري)</label><input className="input" placeholder="مثال: الأعداد إلى 1000 والجمع بالاحتفاظ" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} /></div>
        {busy ? <div className="rounded-2xl bg-violet-50 p-4 text-center font-bold text-brand-purple animate-pulse">✨ Gemini يكتب دروس الباقة… (حتى دقيقة)</div>
          : <div className="flex gap-2"><button className="btn-pink flex-1">✨ أنشئ الباقة</button><button type="button" onClick={onClose} className="btn-ghost">إلغاء</button></div>}
      </form>
    </div>
  );
}
