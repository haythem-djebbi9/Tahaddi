import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, PROGRAM_LABELS, PROGRAM_COLORS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { useAuth } from '../../auth';

export default function StudentHome() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);

  const load = () => api.get('/student/home').then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const enroll = async (courseId: string) => {
    await api.post('/student/enroll', { courseId });
    nav(`/learn/courses/${courseId}`);
  };

  if (!data) return <DashboardShell title="عالمي" accent="purple"><div className="card">تحميل…</div></DashboardShell>;
  const s = data.summary;

  return (
    <DashboardShell title="عالمي" accent="purple"
      right={<span className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-black">⭐ {s.points}</span>}>
      {/* Hero greeting */}
      <div className="card bg-gradient-to-l from-purple-100 to-pink-100 flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-brand-ink">مرحباً {user?.fullName}! 👋</h1>
          <p className="text-slate-600 mt-1">لنبدأ رحلتنا الممتعة اليوم</p>
          <div className="flex gap-2 mt-3 text-sm">
            <span className="chip bg-white text-amber-600">⭐ {s.points} نقطة</span>
            <span className="chip bg-white text-purple-600">🏅 المستوى {s.level}</span>
            <span className="chip bg-white text-pink-600">🎖️ {s.badges} أوسمة</span>
          </div>
        </div>
        <div className="text-6xl">🚀</div>
      </div>

      {/* AI games banner */}
      <button onClick={() => nav('/learn/games')}
        className="w-full text-right card bg-gradient-to-l from-brand-purple to-brand-pink text-white mb-6 flex items-center justify-between hover:-translate-y-0.5 transition">
        <div>
          <div className="text-xl font-black">🤖 ألعابي الذكية</div>
          <div className="text-sm opacity-90 mt-1">اختر موضوعاً وسيصنع لك الذكاء الاصطناعي لعبة ممتعة مناسبة لعمرك!</div>
        </div>
        <div className="text-4xl">🎮</div>
      </button>

      {/* My courses */}
      <h2 className="text-xl font-black text-brand-ink mb-3">دوراتي</h2>
      {data.myCourses.length === 0 ? (
        <div className="card text-slate-400 text-center py-8 mb-6">لم تسجّل في أي دورة بعد — اختر واحدة بالأسفل!</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {data.myCourses.map((c: any) => (
            <button key={c.id} onClick={() => nav(`/learn/courses/${c.id}`)} className="card text-right hover:-translate-y-1 transition">
              <span className={`chip ${PROGRAM_COLORS[c.program]}`}>{PROGRAM_LABELS[c.program]}</span>
              <h3 className="font-black text-brand-ink mt-2">{c.title}</h3>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden mt-3">
                <div className="h-full bg-gradient-to-l from-brand-purple to-brand-pink" style={{ width: `${c.percent}%` }} />
              </div>
              <div className="text-xs text-slate-500 mt-1">{c.percent}% مكتمل — تابع ←</div>
            </button>
          ))}
        </div>
      )}

      {/* Recommended */}
      {data.recommended.length > 0 && (
        <>
          <h2 className="text-xl font-black text-brand-ink mb-3">اكتشف دورات جديدة</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.recommended.map((c: any) => (
              <div key={c.id} className="card">
                <span className={`chip ${PROGRAM_COLORS[c.program]}`}>{PROGRAM_LABELS[c.program]}</span>
                <h3 className="font-black text-brand-ink mt-2">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.metaDescription || c.description}</p>
                <button onClick={() => enroll(c.id)} className="btn-pink w-full mt-3 text-sm">ابدأ الآن ←</button>
              </div>
            ))}
          </div>
        </>
      )}
    </DashboardShell>
  );
}
