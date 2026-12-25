import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';
import { picSet } from '../pic';

type Result = { score: number; maxScore: number; percent: number; earnedPoints: number };

export const GAME_TYPES = [
  { key: 'QUIZ', label: 'اختبار', emoji: '🎯', desc: 'اختر الإجابة الصحيحة' },
  { key: 'TRUEFALSE', label: 'صح أم خطأ', emoji: '✅', desc: 'هل الجملة صحيحة؟' },
  { key: 'MATCH', label: 'توصيل', emoji: '🔗', desc: 'صِل كل عنصر بما يناسبه' },
  { key: 'MEMORY', label: 'ذاكرة', emoji: '🧠', desc: 'اقلب البطاقات وجد الأزواج' },
  { key: 'ORDER', label: 'ترتيب', emoji: '🔢', desc: 'رتّب العناصر بالترتيب الصحيح' },
  { key: 'WORD', label: 'كوّن الكلمة', emoji: '🔤', desc: 'رتّب الحروف لتكوين الكلمة' },
  { key: 'STORY', label: 'قصة تفاعلية', emoji: '📖', desc: 'اقرأ القصة واختر ما يحدث' },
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

// Damdoom, the brain mascot, reacts to what the child does.
type Mood = 'idle' | 'ok' | 'bad' | 'hint';
const FACE: Record<Mood, string> = { idle: '/assets/mascot/happy.jpg', ok: '/assets/mascot/happy.jpg', bad: '/assets/mascot/read.jpg', hint: '/assets/mascot/call.jpg' };
const CHEER = ['أنت رائع! استمر 🌟', 'إجابة ذكية! 🧠', 'هكذا يفعل الأبطال! 🦸', 'ممتاز، أنا فخور بك! 💗'];
const COMFORT = ['لا بأس، كل الأبطال يخطئون أحياناً 💪', 'جرّب مرة أخرى، أنت تقترب! 🤔', 'الخطأ يعلّمنا شيئاً جديداً 📚'];
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];

function Buddy({ mood, text }: { mood: Mood; text: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <img loading="lazy" decoding="async" key={mood + text} {...picSet(FACE[mood], '120px')} alt="دمدوم"
        className={`w-16 h-16 md:w-20 md:h-20 rounded-full object-cover ring-4 shadow-soft shrink-0 ${mood === 'ok' ? 'ring-emerald-300 game-pop' : mood === 'bad' ? 'ring-amber-300 game-shake' : mood === 'hint' ? 'ring-sky-300 game-pop' : 'ring-pink-200'}`} />
      <div key={text} className="relative game-pop bg-white border-2 border-slate-100 rounded-2xl rounded-tr-none px-4 py-2.5 shadow-soft text-sm md:text-base font-bold text-brand-ink flex-1">
        {text}
      </div>
    </div>
  );
}

function HintBtn({ gameId, index, onHint, preview }: { gameId: string; index: number; onHint: (t: string) => void; preview?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState<number | null>(null);
  const ask = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/games/${gameId}/hint`, { index });
      onHint(data.hint); setUsed(index);
    } catch { onHint('فكّر جيداً واقرأ السؤال مرة أخرى 🤔'); setUsed(index); }
    finally { setBusy(false); }
  };
  void preview;
  return (
    <button type="button" onClick={ask} disabled={busy || used === index}
      className="chip bg-sky-50 text-sky-700 text-xs border border-sky-200 hover:bg-sky-100 disabled:opacity-40">
      {busy ? '✨ دمدوم يفكّر…' : used === index ? '💡 استعملت المساعدة' : '💡 ساعدني يا دمدوم'}
    </button>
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
  const [mood, setMood] = useState<Mood>('idle');
  const [say, setSay] = useState(`هيا نلعب! ${gameMeta(game.type).desc} 😊`);
  const react = (kind: 'ok' | 'bad' | 'hint', text?: string) => {
    setMood(kind);
    setSay(text || (kind === 'ok' ? pick(CHEER) : kind === 'bad' ? pick(COMFORT) : ''));
  };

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

  if (result) return <EndScreen result={result} preview={preview} onAgain={() => { setResult(null); setRound((r) => r + 1); setMood('idle'); setSay('هيا نحاول من جديد! 🚀'); }} />;
  if (busy) return <div className="text-center py-10 text-slate-500 animate-pulse">⏳ نحسب نتيجتك…</div>;

  const props = { content: game.content || {}, finish, react, gameId: game.id, preview };
  const body: Record<string, ReactNode> = {
    QUIZ: <Quiz key={round} {...props} />,
    TRUEFALSE: <TrueFalse key={round} {...props} />,
    MATCH: <Match key={round} {...props} />,
    MEMORY: <Memory key={round} {...props} />,
    ORDER: <Order key={round} {...props} />,
    WORD: <Word key={round} {...props} />,
    STORY: <Story key={round} {...props} />,
  };
  return (
    <div>
      <div className="flex items-center gap-2 mb-3 text-sm font-bold text-slate-500">
        <span className="text-xl">{gameMeta(game.type).emoji}</span> {gameMeta(game.type).desc}
        {preview && <span className="chip bg-blue-50 text-brand-blue text-[11px] mr-auto">معاينة — لا تُحفظ النتيجة</span>}
      </div>
      <Buddy mood={mood} text={say} />
      {body[game.type] || body.QUIZ}
    </div>
  );
}

type GameProps = {
  content: any;
  finish: (answers: any, local: { score: number; total: number }) => void;
  react: (kind: 'ok' | 'bad' | 'hint', text?: string) => void;
  gameId: string;
  preview?: boolean;
};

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
function Quiz({ content, finish, react, gameId, preview }: GameProps) {
  const qs: any[] = content.questions || [];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const score = Object.entries(answers).filter(([k, v]) => qs[+k]?.answerIndex === v).length;
  if (!qs.length) return <Empty />;
  const q = qs[i];
  const pick = (oi: number) => {
    if (picked !== null) return;
    setPicked(oi); setAnswers((a) => ({ ...a, [i]: oi })); beep(oi === q.answerIndex); react(oi === q.answerIndex ? 'ok' : 'bad');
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
        {picked === null && <div className="mt-2"><HintBtn gameId={gameId} index={i} preview={preview} onHint={(t) => react('hint', t)} /></div>}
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
function TrueFalse({ content, finish, react, gameId, preview }: GameProps) {
  const st: any[] = content.statements || [];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const score = Object.entries(answers).filter(([k, v]) => st[+k]?.answer === v).length;
  if (!st.length) return <Empty />;
  const x = st[i];
  const pick = (v: boolean) => {
    if (picked !== null) return;
    setPicked(v); setAnswers((a) => ({ ...a, [i]: v })); beep(v === x.answer); react(v === x.answer ? 'ok' : 'bad');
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
        {picked === null && <div className="mt-3"><HintBtn gameId={gameId} index={i} preview={preview} onHint={(t) => react('hint', t)} /></div>}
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
function Match({ content, finish, react }: GameProps) {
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
      beep(true); react('ok');
      const d = { ...done, [sel]: true }; setDone(d); setSel(null);
      if (Object.keys(d).length === pairs.length) {
        const s = pairs.filter((p, i) => nextFirst[i] === p.right).length;
        setTimeout(() => finish(nextFirst, { score: s, total: pairs.length }), 700);
      }
    } else {
      beep(false); react('bad'); setBad(r); setTimeout(() => setBad(null), 450);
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
function Memory({ content, finish, react }: GameProps) {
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
      beep(true); react('ok', `وجدت الزوج: ${pairs[a.pair].left} = ${pairs[a.pair].right} 🎉`);
      const f = new Set(found); f.add(a.pair); setFound(f); setOpen([]); lock.current = false;
      if (f.size === pairs.length) {
        const total = pairs.length;
        // a little forgiveness: one free miss per pair before stars drop
        setTimeout(() => finish({ score: Math.max(0, total - Math.max(0, misses - total)), total }, { score: Math.max(0, total - Math.max(0, misses - total)), total }), 600);
      }
    } else {
      beep(false); react('bad', 'ليسا متشابهين… تذكّر مكانهما! 🧠'); setMisses((m) => m + 1);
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
function Order({ content, finish, react }: GameProps) {
  const items: string[] = content.items || [];
  const pool = useMemo(() => shuffle(items.map((t, i) => ({ t, i }))), []);
  const [placed, setPlaced] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [bad, setBad] = useState<number | null>(null);
  const [glow, setGlow] = useState<number | null>(null);
  if (!items.length) return <Empty />;
  const help = () => { setGlow(placed.length); setMisses((m) => m + 1); react('hint', `التالي هو العنصر الذي يلمع ✨`); };
  const tap = (i: number) => {
    if (placed.includes(i)) return;
    if (i === placed.length) {
      beep(true); react('ok'); setGlow(null);
      const p = [...placed, i]; setPlaced(p);
      if (p.length === items.length) {
        const s = Math.max(0, items.length - misses);
        setTimeout(() => finish({ score: s, total: items.length }, { score: s, total: items.length }), 700);
      }
    } else {
      beep(false); react('bad'); setMisses((m) => m + 1); setBad(i); setTimeout(() => setBad(null), 450);
    }
  };
  return (
    <div>
      <Progress done={placed.length} total={items.length} score={Math.max(0, placed.length - misses)} />
      {placed.length < items.length && <div className="mb-2"><button onClick={help} className="chip bg-sky-50 text-sky-700 text-xs border border-sky-200">💡 ساعدني يا دمدوم</button></div>}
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
              placed.includes(i) ? 'opacity-20 border-slate-100' : bad === i ? 'border-rose-400 bg-rose-50 game-shake' : glow === i ? 'border-sky-400 bg-sky-50 ring-4 ring-sky-200 animate-pulse' : 'border-slate-200 bg-white hover:border-brand-pink hover:-translate-y-0.5'}`}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- WORD: build the word letter by letter ----------
function Word({ content, finish, react }: GameProps) {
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
      if (b.length === letters.length) { beep(true); react('ok', missed ? `الكلمة هي «${w.word}» 👍` : undefined); if (!missed) setScore((s) => s + 1); }
    } else {
      beep(false); react('bad', 'هذا ليس الحرف التالي، جرّب حرفاً آخر 🔤'); setMissed(true); setBad(k); setTimeout(() => setBad(null), 450);
    }
  };
  const help = () => {
    const k = tiles.find(({ l, k }) => !built.includes(k) && l === letters[built.length])?.k;
    if (k === undefined) return;
    setMissed(true); react('hint', `الحرف التالي هو «${letters[built.length]}» ✨`);
    const b = [...built, k]; setBuilt(b);
    if (b.length === letters.length) beep(true);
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
        {!complete && <div className="mt-3"><button onClick={help} className="chip bg-sky-50 text-sky-700 text-xs border border-sky-200">💡 ساعدني بحرف</button></div>}
        {!complete && (
          <div className="flex flex-wrap justify-center gap-2 mt-4">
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

// ---------- STORY: an AI-written story, one scene at a time, with a choice in each scene ----------
function Story({ content, finish, react, gameId, preview }: GameProps) {
  const scenes: any[] = content.scenes || [];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [ending, setEnding] = useState(false);
  const score = Object.entries(answers).filter(([k, v]) => scenes[+k]?.answerIndex === v).length;
  if (!scenes.length) return <Empty />;
  const sc = scenes[i];
  const pickOpt = (oi: number) => {
    if (picked !== null) return;
    setPicked(oi); setAnswers((a) => ({ ...a, [i]: oi })); beep(oi === sc.answerIndex); react(oi === sc.answerIndex ? 'ok' : 'bad');
  };
  const next = () => {
    if (i + 1 >= scenes.length) { if (content.moral) { setEnding(true); react('ok', content.moral); } else finish({ ...answers }, { score, total: scenes.length }); return; }
    setI(i + 1); setPicked(null);
  };
  if (ending) {
    return (
      <div className="game-pop rounded-3xl bg-gradient-to-b from-amber-50 to-pink-50 p-6 text-center">
        <div className="text-6xl">🌈</div>
        <div className="text-sm font-bold text-slate-500 mt-2">العبرة من القصة</div>
        <div className="text-xl font-black text-brand-ink mt-1 leading-relaxed">{content.moral}</div>
        <div className="flex justify-center gap-2 mt-4">
          <SpeakBtn text={content.moral} />
          <button onClick={() => finish({ ...answers }, { score, total: scenes.length })} className="btn-pink">النتيجة ←</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <Progress done={i + (picked !== null ? 1 : 0)} total={scenes.length} score={score} />
      {i === 0 && content.title && <div className="text-center font-black text-brand-purple text-lg mb-2">📖 {content.title}</div>}
      <div key={i} className="game-pop rounded-3xl overflow-hidden border-2 border-amber-100">
        <div className="bg-gradient-to-b from-sky-100 to-amber-50 p-5 flex items-center gap-4">
          <div className="text-6xl md:text-7xl shrink-0 drop-shadow">{sc.emoji}</div>
          <p className="text-lg md:text-xl leading-loose text-brand-ink font-bold flex-1">{sc.text}</p>
          <SpeakBtn text={`${sc.text}. ${sc.question}`} />
        </div>
        <div className="p-5 bg-white">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="font-black text-brand-navy flex-1">🤔 {sc.question}</div>
            {picked === null && <HintBtn gameId={gameId} index={i} preview={preview} onHint={(t) => react('hint', t)} />}
          </div>
          <div className="grid sm:grid-cols-3 gap-2 mt-3">
            {sc.options.map((opt: string, oi: number) => {
              const state = picked === null ? '' : oi === sc.answerIndex ? 'right' : oi === picked ? 'wrong' : 'dim';
              return (
                <button key={oi} onClick={() => pickOpt(oi)} disabled={picked !== null}
                  className={`rounded-2xl px-3 py-3 font-bold border-2 transition ${
                    state === 'right' ? 'border-emerald-400 bg-emerald-50 text-emerald-800 game-pop' : state === 'wrong' ? 'border-rose-400 bg-rose-50 text-rose-700 game-shake'
                    : state === 'dim' ? 'opacity-40 border-slate-100' : 'border-slate-200 bg-white hover:border-brand-pink hover:-translate-y-0.5'}`}>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {picked !== null && <Feedback ok={picked === sc.answerIndex} text={sc.explain} onNext={next} last={i + 1 >= scenes.length && !content.moral} />}
    </div>
  );
}

function Empty() {
  return <div className="text-center text-slate-400 py-8">هذه اللعبة فارغة — جرّب لعبة أخرى.</div>;
}
