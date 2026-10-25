import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { GamePlayer } from '../../components/GamePlayer';
import { useAuth } from '../../auth';

export default function LessonView() {
  const { id } = useParams();
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [lesson, setLesson] = useState<any>(null);
  const [games, setGames] = useState<any[]>([]);
  const [activeGame, setActiveGame] = useState<any>(null);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState('');
  const startedAt = useRef(Date.now());

  useEffect(() => {
    api.get(`/courses/lessons/${id}`).then((r) => setLesson(r.data));
    api.get(`/games/lesson/${id}`).then((r) => setGames(r.data)).catch(() => {});
    startedAt.current = Date.now();
  }, [id]);

  if (!lesson) return <DashboardShell title="الدرس" accent="purple"><div className="card">تحميل…</div></DashboardShell>;

  const complete = async () => {
    const timeSpentSec = Math.round((Date.now() - startedAt.current) / 1000);
    const { data } = await api.post('/progress/complete', { lessonId: id, score: 100, timeSpentSec });
    setDone(true);
    if (data.awardedPoints) { setToast(`⭐ +${data.awardedPoints} نقطة!`); refresh(); }
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <DashboardShell title="الدرس" accent="purple"
      right={<button onClick={() => nav(`/learn/courses/${lesson.courseId}`)} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← الدورة</button>}>
      {toast && <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-brand-green text-white font-black rounded-full px-5 py-2 shadow-card z-50">{toast}</div>}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="card">
            <h1 className="text-2xl font-black text-brand-ink">{lesson.title}</h1>
            <div className="text-xs text-slate-500 mt-1">⏱️ {lesson.durationMin} دقيقة • ⭐ {lesson.points} نقطة</div>
            {lesson.videoUrl && (
              <div className="mt-4 aspect-video rounded-2xl overflow-hidden bg-black">
                <iframe src={lesson.videoUrl} className="w-full h-full" allowFullScreen title="video" />
              </div>
            )}
            <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-line">{lesson.content}</p>
          </div>

          {lesson.materials?.length > 0 && (
            <div className="card">
              <h3 className="font-black text-brand-ink mb-3">📄 ملفات الدرس</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {lesson.materials.map((m: any) => (
                  <a key={m.id} href={m.fileUrl} target="_blank" rel="noreferrer"
                    className="flex items-center gap-3 bg-slate-50 rounded-2xl p-3 hover:bg-slate-100 transition">
                    <span className="text-2xl">{m.type === 'PDF' ? '📕' : '🖼️'}</span>
                    <span className="font-bold text-sm text-slate-700 truncate">{m.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          <button onClick={complete} className={`btn w-full text-lg ${done ? 'bg-brand-green text-white' : 'btn-pink'}`}>
            {done ? '✓ أكملت الدرس!' : 'إنهاء الدرس والحصول على النقاط ←'}
          </button>
        </div>

        <div className="lg:col-span-1 space-y-4">
          <div className="card">
            <h3 className="font-black text-brand-ink mb-3">🎮 ألعاب الدرس</h3>
            {games.length === 0 ? (
              <div className="text-slate-400 text-sm">لا ألعاب لهذا الدرس بعد.</div>
            ) : (
              <div className="space-y-2">
                {games.map((g) => (
                  <button key={g.id} onClick={() => setActiveGame(g)}
                    className="w-full text-right bg-blue-50 hover:bg-blue-100 rounded-2xl p-3 font-bold text-brand-ink transition">
                    🎯 {g.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {activeGame && (
        <div className="fixed inset-0 bg-black/50 grid place-items-center z-50 p-4" onClick={() => setActiveGame(null)}>
          <div className="card w-full max-w-2xl max-h-[85vh] overflow-auto scrollbar-thin" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-black text-brand-ink">{activeGame.title}</h3>
              <button onClick={() => setActiveGame(null)} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
            </div>
            <GamePlayer game={activeGame} onFinish={() => refresh()} />
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
