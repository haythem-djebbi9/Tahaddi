import { useMemo, useState } from 'react';
import { api } from '../api';

export function GamePlayer({ game, onFinish }: {
  game: any;
  onFinish?: (pts: number, result: { score: number; maxScore: number; percent: number; earnedPoints: number }) => void;
}) {
  const [answers, setAnswers] = useState<any>({});
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  // Shuffle match choices once per game, not on every render.
  const shuffledRights = useMemo(
    () => [...(game.content?.pairs || []).map((p: any) => p.right)].sort(() => Math.random() - 0.5),
    [game.id],
  );

  const submit = async (payload: any) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/games/${game.id}/submit`, { answers: payload });
      setResult(data);
      onFinish?.(data.earnedPoints, data);
    } finally { setBusy(false); }
  };

  if (result) {
    const good = result.percent >= 60;
    return (
      <div className="text-center py-6">
        <div className="text-6xl mb-2">{good ? '🎉' : '💪'}</div>
        <div className="text-2xl font-black text-brand-ink">{result.percent}%</div>
        <div className="text-slate-600 mt-1">{result.score}/{result.maxScore} إجابة صحيحة</div>
        <div className="chip bg-amber-100 text-amber-700 mt-3">⭐ +{result.earnedPoints} نقطة</div>
        <div className="mt-2">
          <button onClick={() => { setResult(null); setAnswers({}); }} className="btn-ghost text-sm">إعادة اللعب</button>
        </div>
      </div>
    );
  }

  // QUIZ
  if (game.type === 'QUIZ') {
    const qs = game.content?.questions || [];
    const allAnswered = qs.length > 0 && qs.every((_: any, i: number) => answers[i] !== undefined);
    return (
      <div className="space-y-4">
        {qs.map((q: any, i: number) => (
          <div key={i} className="bg-slate-50 rounded-2xl p-4">
            <div className="font-black text-brand-ink mb-2">{i + 1}. {q.q}</div>
            <div className="grid sm:grid-cols-2 gap-2">
              {q.options.map((opt: string, oi: number) => (
                <button key={oi} onClick={() => setAnswers((a: any) => ({ ...a, [i]: oi }))}
                  className={`text-right rounded-xl px-3 py-2 text-sm font-bold border-2 transition ${
                    answers[i] === oi ? 'border-brand-pink bg-pink-50' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}>
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button disabled={!allAnswered || busy} onClick={() => submit(answers)} className="btn-pink w-full disabled:opacity-40">
          {busy ? '…' : 'إرسال الإجابات'}
        </button>
      </div>
    );
  }

  // MATCH
  if (game.type === 'MATCH') {
    const pairs = game.content?.pairs || [];
    const rights = shuffledRights;
    const allAnswered = pairs.length > 0 && pairs.every((_: any, i: number) => answers[i]);
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-500">وصّل كل عنصر بما يناسبه:</p>
        {pairs.map((p: any, i: number) => (
          <div key={i} className="flex items-center gap-3">
            <span className="chip bg-brand-purple text-white min-w-[64px] justify-center">{p.left}</span>
            <span>←</span>
            <select className="input flex-1" value={answers[i] || ''} onChange={(e) => { const v = e.target.value; setAnswers((a: any) => ({ ...a, [i]: v })); }}>
              <option value="">اختر…</option>
              {rights.map((r: string, ri: number) => <option key={ri} value={r}>{r}</option>)}
            </select>
          </div>
        ))}
        <button disabled={!allAnswered || busy} onClick={() => submit(answers)} className="btn-pink w-full disabled:opacity-40">
          {busy ? '…' : 'تحقق'}
        </button>
      </div>
    );
  }

  // MEMORY / other — simple complete button
  return (
    <div className="text-center py-4">
      <p className="text-slate-500 mb-3">لعبة {game.title}</p>
      <button onClick={() => submit({ won: true })} className="btn-pink">أكملت اللعبة ✓</button>
    </div>
  );
}
