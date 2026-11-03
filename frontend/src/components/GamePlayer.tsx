import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';

type Result = { score: number; maxScore: number; percent: number; earnedPoints: number };

export const GAME_TYPES = [
  { key: 'QUIZ', label: 'اختبار', emoji: '🎯', desc: 'اختر الإجابة الصحيحة' },
  { key: 'TRUEFALSE', label: 'صح أم خطأ', emoji: '✅', desc: 'هل الجملة صحيحة؟' },
  { key: 'MATCH', label: 'توصيل', emoji: '🔗', desc: 'صِل كل عنصر بما يناسبه' },
  { key: 'MEMORY', label: 'ذاكرة', emoji: '🧠', desc: 'اقلب البطاقات وجد الأزواج' },
  { key: 'ORDER', label: 'ترتيب', emoji: '🔢', desc: 'رتّب العناصر بالترتيب الصحيح' },
  { key: 'WORD', label: 'كوّن الكلمة', emoji: '🔤', desc: 'رتّب الحروف لتكوين الكلمة' },
] as const;
export const gameMeta = (t: string) => GAME_TYPES.find((g) => g.key === t) || GAME_TYPES[0];

// ---------- small helpers: shuffle, sounds, read-aloud ----------
function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  // never hand back the solution already in order
  if (r.length > 1 && r.every((x, i) => x === a[i])) [r[0], r[1]] = [r[1], r[0]];
  return r;
}

let audio: AudioContext | null = null;
function beep(ok: boolean) {
  try {
    audio = audio || new (window.AudioContext || (window as any).webkitAudioContext)();
    const notes = ok ? [660, 880] : [220];
    notes.forEach((f, i) => {
      const o = audio!.createOscillator(); const g = audio!.createGain();
      o.type = ok ? 'sine' : 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.08, audio!.currentTime + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, audio!.currentTime + i * 0.12 + 0.25);
      o.connect(g); g.connect(audio!.destination);
      o.start(audio!.currentTime + i * 0.12); o.stop(audio!.currentTime + i * 0.12 + 0.3);
    });
  } catch { /* sound is optional */ }
}

function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ar-SA'; u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

function SpeakBtn({ text }: { text: string }) {
  if (!('speechSynthesis' in window)) return null;
  return (
    <button type="button" onClick={() => speak(text)} title="اقرأ لي"
      className="shrink-0 w-9 h-9 rounded-full bg-white shadow-soft grid place-items-center hover:scale-110 transition">🔊</button>
  );
}

const PRAISE = ['أحسنت! 🌟', 'رائع! 🎉', 'ممتاز! 👏', 'عبقري! 🧠', 'برافو! ⭐'];
const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

function Progress({ done, total, score }: { done: number; total: number; score: number }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full bg-gradient-to-l from-brand-pink to-amber-400 transition-all duration-500" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
      <span className="text-xs font-black text-slate-500">{done}/{total}</span>
      <span className="chip bg-amber-100 text-amber-700 text-xs">⭐ {score}</span>
    </div>
  );
}

function Feedback({ ok, text, onNext, last }: { ok: boolean; text?: string; onNext: () => void; last: boolean }) {
  return (
    <div className={`game-pop mt-4 rounded-2xl p-4 flex items-center gap-3 ${ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
      <div className="text-3xl">{ok ? '🎉' : '💡'}</div>
      <div className="flex-1">
        <div className="font-black">{ok ? praise() : 'لا بأس، نتعلّم من الخطأ!'}</div>
        {text && <div className="text-sm mt-0.5">{text}</div>}
      </div>
      <button onClick={onNext} className="btn-pink text-sm px-5">{last ? 'النتيجة ←' : 'التالي ←'}</button>
    </div>
  );
}

// ---------- main player ----------
export function GamePlayer({ game, onFinish, preview }: {
  game: any;
  onFinish?: (pts: number, result: Result) => void;
  /** teacher preview: play locally, nothing is saved */
  preview?: boolean;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0); // remounts the game on "play again"
  const [busy, setBusy] = useState(false);

  const finish = async (answers: any, local: { score: number; total: number }) => {
    if (preview) {
      const percent = local.total ? Math.round((local.score / local.total) * 100) : 0;
      setResult({ score: local.score, maxScore: local.total, percent, earnedPoints: 0 });
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post(`/games/${game.id}/submit`, { answers });
      setResult(data);
      onFinish?.(data.earnedPoints, data);
    } catch {
      const percent = local.total ? Math.round((local.score / local.total) * 100) : 0;
      setResult({ score: local.score, maxScore: local.total, percent, earnedPoints: 0 });
    } finally { setBusy(false); }
  };

  if (result) return <EndScreen result={result} preview={preview} onAgain={() => { setResult(null); setRound((r) => r + 1); }} />;
  if (busy) return <div className="text-center py-10 text-slate-500 animate-pulse">⏳ نحسب نتيجتك…</div>;

  const props = { content: game.content || {}, finish };
  const body: Record<string, ReactNode> = {
    QUIZ: <Quiz key={round} {...props} />,
    TRUEFALSE: <TrueFalse key={round} {...props} />,
    MATCH: <Match key={round} {...props} />,
    MEMORY: <Memory key={round} {...props} />,
    ORDER: <Order key={round} {...props} />,
    WORD: <Word key={round} {...props} />,
  };
  return (
    <div>
      <div className="flex items-center gap-2 mb-3 text-sm font-bold text-slate-500">
        <span className="text-xl">{gameMeta(game.type).emoji}</span> {gameMeta(game.type).desc}
        {preview && <span className="chip bg-blue-50 text-brand-blue text-[11px] mr-auto">معاينة — لا تُحفظ النتيجة</span>}
      </div>
      {body[game.type] || body.QUIZ}
    </div>
  );
}

type GameProps = { content: any; finish: (answers: any, local: { score: number; total: number }) => void };

function EndScreen({ result, onAgain, preview }: { result: Result; onAgain: () => void; preview?: boolean }) {
  const stars = result.percent >= 90 ? 3 : result.percent >= 60 ? 2 : result.percent > 0 ? 1 : 0;
  useEffect(() => { if (stars >= 2) beep(true); }, []);
  return (
    <div className="relative overflow-hidden text-center py-8">
      {stars >= 2 && Array.from({ length: 28 }).map((_, i) => (
        <span key={i} className="game-confetti text-xl" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.15}s` }}>
          {['🎉', '⭐', '🎈', '✨', '🌟'][i % 5]}
        </span>
      ))}
      <div className="text-6xl mb-2 game-pop">{stars >= 2 ? '🏆' : '💪'}</div>
      <div className="text-4xl tracking-widest game-pop">{'★'.repeat(stars)}<span className="text-slate-200">{'★'.repeat(3 - stars)}</span></div>
      <div className="text-3xl font-black text-brand-ink mt-2">{result.percent}%</div>
      <div className="text-slate-600 mt-1">{result.score} من {result.maxScore} صحيحة من أول محاولة</div>
      <div className="font-black text-brand-pink mt-2">{stars === 3 ? 'أداء مذهل! أنت بطل حقيقي 🦸' : stars === 2 ? 'عمل رائع! استمر هكذا 👏' : 'محاولة جميلة! جرّب مرة أخرى لتحصل على نجوم أكثر'}</div>
      {!preview && <div className="chip bg-amber-100 text-amber-700 mt-3">⭐ +{result.earnedPoints} نقطة</div>}
      <div className="mt-4"><button onClick={onAgain} className="btn-ghost text-sm">🔁 العب مرة أخرى</button></div>
    </div>
  );
}

// ---------- QUIZ: one question at a time with instant feedback ----------
function Quiz({ content, finish }: GameProps) {
  const qs: any[] = content.questions || [];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const score = Object.entries(answers).filter(([k, v]) => qs[+k]?.answerIndex === v).length;
  if (!qs.length) return <Empty />;
  const q = qs[i];
  const pick = (oi: number) => {
    if (picked !== null) return;
    setPicked(oi); setAnswers((a) => ({ ...a, [i]: oi })); beep(oi === q.answerIndex);
  };
  const next = () => {
    if (i + 1 >= qs.length) return finish({ ...answers }, { score, total: qs.length });
    setI(i + 1); setPicked(null);
  };
  return (
    <div>
      <Progress done={i + (picked !== null ? 1 : 0)} total={qs.length} score={score} />
      <div key={i} className="game-pop bg-gradient-to-l from-violet-50 to-pink-50 rounded-3xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex-1 text-lg md:text-xl font-black text-brand-ink leading-relaxed">{q.q}</div>
          <SpeakBtn text={`${q.q}. ${q.options.join('، ')}`} />
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          {q.options.map((opt: string, oi: number) => {
            const state = picked === null ? '' : oi === q.answerIndex ? 'right' : oi === picked ? 'wrong' : 'dim';
            return (
              <button key={oi} onClick={() => pick(oi)} disabled={picked !== null}
                className={`rounded-2xl px-4 py-3 text-right font-bold border-2 transition text-base ${
                  state === 'right' ? 'border-emerald-400 bg-emerald-50 text-emerald-800 game-pop'
                  : state === 'wrong' ? 'border-rose-400 bg-rose-50 text-rose-700 game-shake'
                  : state === 'dim' ? 'border-slate-100 bg-white opacity-50'
                  : 'border-slate-200 bg-white hover:border-brand-pink hover:-translate-y-0.5'}`}>
                <span className="inline-grid place-items-center w-7 h-7 rounded-full bg-slate-100 text-xs ml-2">{['أ', 'ب', 'ج', 'د', 'هـ'][oi]}</span>
                {opt} {state === 'right' && '✓'}{state === 'wrong' && '✗'}
              </button>
            );
          })}
        </div>
      </div>
      {picked !== null && <Feedback ok={picked === q.answerIndex} text={q.explain} onNext={next} last={i + 1 >= qs.length} />}
    </div>
  );
}

// ---------- TRUE / FALSE ----------
function TrueFalse({ content, finish }: GameProps) {
  const st: any[] = content.statements || [];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const score = Object.entries(answers).filter(([k, v]) => st[+k]?.answer === v).length;
  if (!st.length) return <Empty />;
  const x = st[i];
  const pick = (v: boolean) => {
    if (picked !== null) return;
    setPicked(v); setAnswers((a) => ({ ...a, [i]: v })); beep(v === x.answer);
  };
  const next = () => {
    if (i + 1 >= st.length) return finish({ ...answers }, { score, total: st.length });
    setI(i + 1); setPicked(null);
  };
  return (
    <div>
      <Progress done={i + (picked !== null ? 1 : 0)} total={st.length} score={score} />
      <div key={i} className="game-pop bg-gradient-to-l from-sky-50 to-emerald-50 rounded-3xl p-6 text-center">
        <div className="flex items-start gap-3 justify-center">
          <div className="text-xl md:text-2xl font-black text-brand-ink leading-relaxed">{x.s}</div>
          <SpeakBtn text={x.s} />
        </div>
        <div className="grid grid-cols-2 gap-4 mt-6 max-w-md mx-auto">
          {[true, false].map((v) => {
            const chosen = picked === v; const right = picked !== null && v === x.answer;
            return (
              <button key={String(v)} onClick={() => pick(v)} disabled={picked !== null}
                className={`rounded-3xl py-5 text-2xl font-black border-4 transition ${
                  right ? 'border-emerald-400 bg-emerald-50 game-pop' : chosen ? 'border-rose-400 bg-rose-50 game-shake'
                  : picked !== null ? 'opacity-40 border-slate-100 bg-white'
                  : v ? 'border-emerald-200 bg-white hover:bg-emerald-50 hover:-translate-y-1' : 'border-rose-200 bg-white hover:bg-rose-50 hover:-translate-y-1'}`}>
                {v ? '✅ صح' : '❌ خطأ'}
              </button>
            );
          })}
        </div>
      </div>
      {picked !== null && <Feedback ok={picked === x.answer} text={x.explain} onNext={next} last={i + 1 >= st.length} />}
    </div>
  );
}

// ---------- MATCH: tap an item, then its partner ----------
function Match({ content, finish }: GameProps) {
  const pairs: any[] = content.pairs || [];
  const rights = useMemo(() => shuffle(pairs.map((p) => p.right)), []);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<Record<number, boolean>>({});
  const [first, setFirst] = useState<Record<number, string>>({}); // first try per item = what gets graded
  const [bad, setBad] = useState<string | null>(null);
  const score = pairs.filter((p, i) => first[i] === p.right).length;
  if (!pairs.length) return <Empty />;
  const tapRight = (r: string) => {
    if (sel === null || Object.values(done).length === pairs.length) return;
    const nextFirst = first[sel] === undefined ? { ...first, [sel]: r } : first;
    setFirst(nextFirst);
    if (pairs[sel].right === r) {
      beep(true);
      const d = { ...done, [sel]: true }; setDone(d); setSel(null);
      if (Object.keys(d).length === pairs.length) {
        const s = pairs.filter((p, i) => nextFirst[i] === p.right).length;
        setTimeout(() => finish(nextFirst, { score: s, total: pairs.length }), 700);
      }
    } else {
      beep(false); setBad(r); setTimeout(() => setBad(null), 450);
    }
  };
  const doneRights = new Set(Object.keys(done).map((k) => pairs[+k].right));
  return (
    <div>
      <Progress done={Object.keys(done).length} total={pairs.length} score={score} />
      <p className="text-sm text-slate-500 mb-3">١) اضغط على عنصر من اليمين، ٢) ثم اضغط على ما يناسبه من اليسار.</p>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          {pairs.map((p, i) => (
            <button key={i} onClick={() => !done[i] && setSel(i)} disabled={done[i]}
              className={`w-full rounded-2xl px-4 py-3 font-black text-lg border-2 transition ${
                done[i] ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : sel === i ? 'border-brand-pink bg-pink-50 scale-[1.03] shadow-soft' : 'border-slate-200 bg-white hover:border-brand-pink'}`}>
              {p.left} {done[i] && '✓'}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {rights.map((r) => (
            <button key={r} onClick={() => tapRight(r)} disabled={doneRights.has(r)}
              className={`w-full rounded-2xl px-4 py-3 font-bold border-2 transition ${
                doneRights.has(r) ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : bad === r ? 'border-rose-400 bg-rose-50 game-shake'
                : sel !== null ? 'border-sky-300 bg-sky-50 hover:bg-sky-100' : 'border-slate-200 bg-white'}`}>
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- MEMORY: flip two cards, find the matching pair ----------
function Memory({ content, finish }: GameProps) {
  const pairs: any[] = (content.pairs || (content.cards || []).map((c: string) => ({ left: c, right: c }))).slice(0, 6);
  const cards = useMemo(() => shuffle(pairs.flatMap((p, i) => [{ id: `${i}a`, pair: i, text: p.left }, { id: `${i}b`, pair: i, text: p.right }])), []);
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [misses, setMisses] = useState(0);
  const lock = useRef(false);
  if (!pairs.length) return <Empty />;
  const flip = (c: any) => {
    if (lock.current || open.includes(c.id) || found.has(c.pair)) return;
    const o = [...open, c.id];
    setOpen(o);
    if (o.length < 2) return;
    lock.current = true;
    const [a, b] = o.map((id) => cards.find((x) => x.id === id)!);
    if (a.pair === b.pair) {
      beep(true);
      const f = new Set(found); f.add(a.pair); setFound(f); setOpen([]); lock.current = false;
      if (f.size === pairs.length) {
        const total = pairs.length;
        // a little forgiveness: one free miss per pair before stars drop
        setTimeout(() => finish({ score: Math.max(0, total - Math.max(0, misses - total)), total }, { score: Math.max(0, total - Math.max(0, misses - total)), total }), 600);
      }
    } else {
      beep(false); setMisses((m) => m + 1);
      setTimeout(() => { setOpen([]); lock.current = false; }, 900);
    }
  };
  return (
    <div>
      <Progress done={found.size} total={pairs.length} score={found.size} />
      <p className="text-sm text-slate-500 mb-3">اقلب بطاقتين، وابحث عن الصورة وكلمتها. المحاولات الخاطئة: {misses}</p>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {cards.map((c) => {
          const isOpen = open.includes(c.id) || found.has(c.pair);
          return (
            <button key={c.id} onClick={() => flip(c)} className={`flip-card h-24 ${isOpen ? 'open' : ''}`} aria-label="بطاقة">
              <div className="flip-inner">
                <div className="flip-face bg-gradient-to-br from-brand-pink to-violet-500 text-white text-3xl shadow-soft">؟</div>
                <div className={`flip-face flip-back border-2 font-black ${found.has(c.pair) ? 'border-emerald-300 bg-emerald-50' : 'border-sky-200 bg-white'} ${[...c.text].length <= 2 ? 'text-4xl' : 'text-lg'}`}>{c.text}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- ORDER: tap the items in the right order ----------
function Order({ content, finish }: GameProps) {
  const items: string[] = content.items || [];
  const pool = useMemo(() => shuffle(items.map((t, i) => ({ t, i }))), []);
  const [placed, setPlaced] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [bad, setBad] = useState<number | null>(null);
  if (!items.length) return <Empty />;
  const tap = (i: number) => {
    if (placed.includes(i)) return;
    if (i === placed.length) {
      beep(true);
      const p = [...placed, i]; setPlaced(p);
      if (p.length === items.length) {
        const s = Math.max(0, items.length - misses);
        setTimeout(() => finish({ score: s, total: items.length }, { score: s, total: items.length }), 700);
      }
    } else {
      beep(false); setMisses((m) => m + 1); setBad(i); setTimeout(() => setBad(null), 450);
    }
  };
  return (
    <div>
      <Progress done={placed.length} total={items.length} score={Math.max(0, placed.length - misses)} />
      <div className="flex items-center gap-2 mb-3">
        <div className="font-black text-brand-ink text-lg flex-1">{content.instruction || 'رتّب العناصر بالترتيب الصحيح'}</div>
        <SpeakBtn text={content.instruction || ''} />
      </div>
      <div className="rounded-3xl bg-slate-50 p-3 min-h-[72px] flex flex-wrap gap-2 mb-4">
        {placed.length === 0 && <span className="text-slate-400 text-sm m-auto">اضغط على العنصر الأول ↓</span>}
        {placed.map((i, k) => (
          <span key={i} className="game-pop chip bg-emerald-100 text-emerald-800 text-base py-2">
            <b className="w-6 h-6 rounded-full bg-emerald-500 text-white grid place-items-center text-xs">{k + 1}</b> {items[i]}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        {pool.map(({ t, i }) => (
          <button key={i} onClick={() => tap(i)} disabled={placed.includes(i)}
            className={`rounded-2xl px-4 py-3 font-bold border-2 transition ${
              placed.includes(i) ? 'opacity-20 border-slate-100' : bad === i ? 'border-rose-400 bg-rose-50 game-shake' : 'border-slate-200 bg-white hover:border-brand-pink hover:-translate-y-0.5'}`}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- WORD: build the word letter by letter ----------
function Word({ content, finish }: GameProps) {
  const words: any[] = content.words || [];
  const [i, setI] = useState(0);
  const [built, setBuilt] = useState<number[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const [missed, setMissed] = useState(false);
  const [score, setScore] = useState(0);
  const w = words[i];
  const letters: string[] = w ? Array.from(w.word) : [];
  const tiles = useMemo(() => shuffle(letters.map((l, k) => ({ l, k }))), [i]);
  if (!words.length) return <Empty />;
  const complete = built.length === letters.length;
  const tap = (k: number) => {
    if (complete || built.includes(k)) return;
    // any tile with the right letter counts (words can repeat letters)
    if (letters[k] === letters[built.length]) {
      const b = [...built, k]; setBuilt(b);
      if (b.length === letters.length) { beep(true); if (!missed) setScore((s) => s + 1); }
    } else {
      beep(false); setMissed(true); setBad(k); setTimeout(() => setBad(null), 450);
    }
  };
  const next = () => {
    if (i + 1 >= words.length) return finish({ score, total: words.length }, { score, total: words.length });
    setI(i + 1); setBuilt([]); setMissed(false);
  };
  return (
    <div>
      <Progress done={i + (complete ? 1 : 0)} total={words.length} score={score} />
      <div key={i} className="game-pop rounded-3xl bg-gradient-to-l from-amber-50 to-pink-50 p-5 text-center">
        <div className="text-6xl">{w.emoji || '🔤'}</div>
        <div className="flex items-center justify-center gap-2 mt-2">
          <div className="font-bold text-slate-600">{w.hint}</div>
          <SpeakBtn text={complete ? w.word : w.hint || ''} />
        </div>
        <div className="flex justify-center gap-2 mt-4" dir="rtl">
          {letters.map((_, k) => (
            <span key={k} className={`w-12 h-14 rounded-xl border-2 grid place-items-center text-2xl font-black ${built[k] !== undefined ? 'border-emerald-300 bg-white text-brand-ink game-pop' : 'border-dashed border-slate-300 bg-white/60'}`}>
              {built[k] !== undefined ? letters[k] : ''}
            </span>
          ))}
        </div>
        {complete && <div className="mt-3 text-3xl font-black text-emerald-600 game-pop">{w.word}</div>}
        {!complete && (
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            {tiles.map(({ l, k }) => (
              <button key={k} onClick={() => tap(k)} disabled={built.includes(k)}
                className={`w-12 h-12 rounded-xl text-xl font-black shadow-soft transition ${
                  built.includes(k) ? 'opacity-20 bg-slate-100' : bad === k ? 'bg-rose-100 game-shake' : 'bg-white hover:bg-pink-50 hover:-translate-y-0.5'}`}>
                {l}
              </button>
            ))}
          </div>
        )}
      </div>
      {complete && <Feedback ok={!missed} text={missed ? `الكلمة هي: ${w.word}` : undefined} onNext={next} last={i + 1 >= words.length} />}
    </div>
  );
}

function Empty() {
  return <div className="text-center text-slate-400 py-8">هذه اللعبة فارغة — جرّب لعبة أخرى.</div>;
}
