import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { GamePlayer, GAME_TYPES, gameMeta } from '../../components/GamePlayer';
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

const IDEAS = ['الديناصورات', 'البحر وأسماكه', 'وسائل النقل', 'المهن', 'الفصول الأربعة', 'الطقس'];

export default function StudentGames() {
  const nav = useNavigate();
  const { user, refresh } = useAuth();
  const [type, setType] = useState('RANDOM');
  const [level, setLevel] = useState('normal');
  const [recent, setRecent] = useState<any[]>([]);
  const loadRecent = () => api.get('/games/my/recent').then((r) => setRecent(r.data)).catch(() => {});
  useEffect(() => { loadRecent(); }, []);
  const [busy, setBusy] = useState('');
  const [game, setGame] = useState<any>(null);
  const [theme, setTheme] = useState('');
  const [custom, setCustom] = useState('');
  const [err, setErr] = useState('');

  const generate = async (t: string, ty = type) => {
    if (!t.trim()) return;
    setBusy(t); setErr(''); setGame(null); setTheme(t);
    try {
      const { data } = await api.post('/games/kids', { theme: t, type: ty, count: 5, level });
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
          <p className="text-slate-600 mt-1">اختر نوع اللعبة والموضوع، وسيصنع لك دمدوم لعبة جديدة مناسبة لعمرك ({user?.age || 7} سنوات)!</p>
        </div>
        <img src="/assets/mascot/call.jpg" alt="دمدوم" className="w-20 h-20 md:w-24 md:h-24 rounded-full object-cover ring-4 ring-white shadow-card" />
      </div>

      {!game && (
        <>
          {recent.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-black text-brand-ink">🏅 آخر ألعابي</h2>
                <span className="chip bg-amber-100 text-amber-700 text-xs">⭐ {recent.reduce((s, r) => s + (r.percent >= 90 ? 3 : r.percent >= 60 ? 2 : r.percent > 0 ? 1 : 0), 0)} نجمة</span>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
                {recent.map((r) => (
                  <div key={r.id} className="shrink-0 w-40 rounded-2xl bg-white border border-slate-100 shadow-sm p-3 text-center">
                    <div className="text-2xl">{gameMeta(r.type).emoji}</div>
                    <div className="text-xs font-bold text-brand-ink truncate mt-1">{r.title}</div>
                    <div className="text-amber-400 tracking-widest">{'★'.repeat(r.percent >= 90 ? 3 : r.percent >= 60 ? 2 : r.percent > 0 ? 1 : 0)}<span className="text-slate-200">{'★'.repeat(3 - (r.percent >= 90 ? 3 : r.percent >= 60 ? 2 : r.percent > 0 ? 1 : 0))}</span></div>
                    <div className="text-[11px] text-slate-400">{r.percent}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* step 1: game type */}
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <h2 className="text-lg font-black text-brand-ink">① اختر نوع اللعبة</h2>
            <div className="flex items-center gap-1 bg-white rounded-full p-1 shadow-sm">
              {[['easy', '🐣 سهل'], ['normal', '🙂 عادي'], ['hard', '🔥 تحدٍّ']].map(([k, v]) => (
                <button key={k} onClick={() => setLevel(k)} className={`px-3 py-1 rounded-full text-sm font-bold transition ${level === k ? 'bg-brand-pink text-white' : 'text-slate-600'}`}>{v}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3 mb-7">
            {[{ key: 'RANDOM', label: 'مفاجأة', emoji: '🎲', desc: 'نوع عشوائي' }, ...GAME_TYPES].map((g) => (
              <button key={g.key} onClick={() => setType(g.key)}
                className={`rounded-2xl p-3 text-center border-2 transition ${type === g.key ? 'border-brand-pink bg-pink-50 shadow-soft -translate-y-0.5' : 'border-slate-100 bg-white hover:border-pink-200'}`}>
                <div className="text-3xl">{g.emoji}</div>
                <div className="font-black text-brand-ink text-sm mt-1">{g.label}</div>
                <div className="text-[11px] text-slate-500 leading-tight mt-0.5 hidden md:block">{g.desc}</div>
              </button>
            ))}
          </div>

          {/* step 2: topic */}
          <h2 className="text-lg font-black text-brand-ink mb-3">② اختر الموضوع</h2>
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

          {/* or any topic the child likes */}
          <div className="card mt-6 bg-gradient-to-l from-sky-50 to-violet-50">
            <h3 className="font-black text-brand-ink">✍️ أو اكتب موضوعاً تحبه</h3>
            <p className="text-sm text-slate-500 mt-1">الذكاء الاصطناعي يصنع لك لعبة عن أي موضوع تعليمي!</p>
            <form onSubmit={(e) => { e.preventDefault(); generate(custom); }} className="flex gap-2 mt-3">
              <input className="input flex-1" maxLength={40} placeholder="مثال: الديناصورات" value={custom} onChange={(e) => setCustom(e.target.value)} />
              <button disabled={!!busy || !custom.trim()} className="btn-pink disabled:opacity-50">{busy === custom && custom ? '✨…' : 'اصنع لعبتي'}</button>
            </form>
            <div className="flex flex-wrap gap-2 mt-3">
              {IDEAS.map((x) => <button key={x} onClick={() => { setCustom(x); generate(x); }} disabled={!!busy} className="chip bg-white text-xs hover:bg-pink-50">{x}</button>)}
            </div>
          </div>
          {busy && <div className="text-center text-slate-500 mt-6 animate-pulse">✨ يتم إنشاء لعبة مناسبة لعمرك… قد يستغرق لحظات</div>}
        </>
      )}

      {game && (
        <div className="card max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3 gap-2">
            <h3 className="text-xl font-black text-brand-ink">{gameMeta(game.type).emoji} {gameMeta(game.type).label} — {theme}</h3>
            <button onClick={() => setGame(null)} className="btn-ghost text-sm py-1.5">← ألعاب أخرى</button>
          </div>
          <GamePlayer key={game.id} game={game} onFinish={() => { refresh(); loadRecent(); }} />
          <div className="text-center mt-4 flex flex-wrap gap-2 justify-center">
            <button onClick={() => generate(theme)} disabled={!!busy} className="btn-blue text-sm">{busy ? '✨…' : '✨ لعبة جديدة بنفس الموضوع'}</button>
            <button onClick={() => generate(theme, 'RANDOM')} disabled={!!busy} className="btn-ghost text-sm">🎲 نوع آخر مفاجئ</button>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
