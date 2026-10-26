import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { GamePlayer } from '../../components/GamePlayer';
import { useAuth } from '../../auth';

const themes = [
  { key: 'الحروف والكلمات', emoji: '🔤', color: 'from-pink-100 to-pink-50' },
  { key: 'الأرقام والحساب', emoji: '🔢', color: 'from-blue-100 to-blue-50' },
  { key: 'الحيوانات والطبيعة', emoji: '🦁', color: 'from-green-100 to-green-50' },
  { key: 'الألوان والأشكال', emoji: '🎨', color: 'from-amber-100 to-amber-50' },
  { key: 'العلوم الممتعة', emoji: '🔬', color: 'from-purple-100 to-purple-50' },
  { key: 'جسم الإنسان', emoji: '🫀', color: 'from-rose-100 to-rose-50' },
  { key: 'الفواكه والخضار', emoji: '🍎', color: 'from-lime-100 to-lime-50' },
  { key: 'الفضاء والكواكب', emoji: '🚀', color: 'from-sky-100 to-sky-50' },
  { key: 'القيم والأخلاق', emoji: '💗', color: 'from-fuchsia-100 to-fuchsia-50' },
];

export default function StudentGames() {
  const nav = useNavigate();
  const { user, refresh } = useAuth();
  const [busy, setBusy] = useState('');
  const [game, setGame] = useState<any>(null);
  const [theme, setTheme] = useState('');
  const [err, setErr] = useState('');

  const generate = async (t: string, type = 'QUIZ') => {
    setBusy(t); setErr(''); setGame(null); setTheme(t);
    try {
      const { data } = await api.post('/games/kids', { theme: t, type, count: 5 });
      setGame(data);
    } catch {
      setErr('تعذّر إنشاء اللعبة الآن، حاول مرة أخرى.');
    } finally { setBusy(''); }
  };

  return (
    <DashboardShell title="ألعابي الذكية" accent="purple"
      right={<button onClick={() => nav('/learn')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← عالمي</button>}>
      <div className="card bg-gradient-to-l from-purple-100 to-pink-100 mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-brand-ink">ألعاب ذكية من صنع الذكاء الاصطناعي 🤖</h1>
          <p className="text-slate-600 mt-1">اختر موضوعاً وسيصنع لك دمدوم لعبة ممتعة مناسبة لعمرك ({user?.age || 7} سنوات)!</p>
        </div>
        <div className="text-5xl">🎮</div>
      </div>

      {!game && (
        <>
          <h2 className="text-lg font-black text-brand-ink mb-3">اختر موضوع اللعبة</h2>
          {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mb-3">{err}</div>}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {themes.map((t) => (
              <button key={t.key} onClick={() => generate(t.key)} disabled={!!busy}
                className={`rounded-3xl p-6 text-center bg-gradient-to-b ${t.color} shadow-soft hover:-translate-y-1 transition disabled:opacity-60`}>
                <div className="text-5xl mb-2">{t.emoji}</div>
                <div className="font-black text-brand-ink">{t.key}</div>
                <div className="mt-2 text-xs font-bold text-brand-pink">
                  {busy === t.key ? '✨ دمدوم يصنع اللعبة…' : 'العب الآن ←'}
                </div>
              </button>
            ))}
          </div>
          {busy && <div className="text-center text-slate-500 mt-6 animate-pulse">✨ يتم إنشاء لعبة مناسبة لعمرك… قد يستغرق لحظات</div>}
        </>
      )}

      {game && (
        <div className="card max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xl font-black text-brand-ink">🎯 {theme}</h3>
            <button onClick={() => setGame(null)} className="btn-ghost text-sm py-1.5">← ألعاب أخرى</button>
          </div>
          <GamePlayer game={game} onFinish={() => refresh()} />
          <div className="text-center mt-4">
            <button onClick={() => generate(theme)} className="btn-blue text-sm">✨ لعبة جديدة بنفس الموضوع</button>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
