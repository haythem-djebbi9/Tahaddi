import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, PROGRAM_LABELS, PROGRAM_COLORS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { useAuth } from '../../auth';
import { SubjectIcon, StatusBadge, colorOf } from '../../components/PackageUi';
import { picSet } from '../../pic';

export default function StudentHome() {
  const nav = useNavigate();
  const loc = useLocation();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [packs, setPacks] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [code, setCode] = useState('');
  const [joinMsg, setJoinMsg] = useState('');

  const load = () => api.get('/student/home').then((r) => setData(r.data));
  const loadGroups = () => api.get('/partners/student/groups').then((r) => setGroups(r.data)).catch(() => {});
  useEffect(() => { load(); loadGroups(); api.get('/assessments/mine').then((r) => setTests(r.data)).catch(() => {}); api.get('/packages/mine').then((r) => setPacks(r.data)).catch(() => {}); }, []);

  // menu link «اختباراتي» = /learn#tests
  useEffect(() => { if (data && loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }, [data, loc.hash]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault(); setJoinMsg('');
    try {
      const { data: r } = await api.post('/partners/student/join', { code });
      setJoinMsg(`✓ انضممت إلى «${r.group.name}» 🎉`); setCode(''); loadGroups(); load();
    } catch (e: any) { setJoinMsg('✗ ' + [].concat(e?.response?.data?.message || 'رمز غير صحيح').join(' • ')); }
  };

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
        <img loading="lazy" decoding="async" {...picSet('/assets/mascot/happy.jpg', '112px')} alt="دمدوم" className="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover ring-4 ring-white shadow-card game-pop" />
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

      {/* level tests */}
      <section id="tests" className="scroll-mt-24">
          <h2 className="text-xl font-black text-brand-ink mb-3">📝 اختباراتي</h2>
          {tests.length === 0 ? (
            <div className="card text-center text-slate-400 py-6 mb-8">لا اختبارات حالياً — ستظهر هنا عندما تضيفها الإدارة 📝</div>
          ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
            {tests.map((t) => (
              <button key={t.id} onClick={() => nav(`/learn/tests/${t.id}`)} disabled={!!t.attempt && !t.attempt.released}
                className="card text-right hover:-translate-y-1 transition disabled:hover:translate-y-0">
                <div className="flex flex-wrap gap-1 text-xs font-bold">
                  {t.forMe && <span className="chip bg-pink-100 text-brand-pink">🎁 أُرسل لك</span>}
                  <span className="text-brand-purple self-center">{t.subject} {t.grade && `• ${t.grade}`}</span>
                </div>
                <div className="font-black text-brand-navy mt-1">{t.title}</div>
                <div className="text-xs text-slate-500 mt-1">{t.mode === 'PAPER' ? '📄 على ورقة — ثم ترسل صورها' : `${t.questionsCount} سؤالاً`}{t.durationMin ? ` • ⏱️ ${t.durationMin} د` : ''}</div>
                <div className="mt-3 text-sm font-black">
                  {!t.attempt ? <span className="text-brand-pink">ابدأ الاختبار ←</span>
                    : !t.attempt.released ? <span className="text-amber-600">⏳ بانتظار التصحيح</span>
                    : <span className="text-emerald-700">✓ {t.attempt.grade20}/20 • {t.attempt.level} — شاهد التصحيح ←</span>}
                </div>
              </button>
            ))}
          </div>
          )}
      </section>

      {/* My groups (a partner teacher / kindergarten) */}
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h2 className="text-xl font-black text-brand-ink">👥 مجموعاتي</h2>
        <form onSubmit={join} className="flex gap-2">
          <input className="input py-2 w-36 text-center font-black tracking-wider" dir="ltr" placeholder="GRP-1234" value={code} onChange={(e) => setCode(e.target.value)} required />
          <button className="btn-blue text-sm py-2">انضم</button>
        </form>
      </div>
      {joinMsg && <div className={`rounded-xl p-3 text-sm font-bold mb-3 ${joinMsg.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{joinMsg}</div>}
      {groups.length === 0 ? (
        <div className="card text-center text-slate-500 py-5 mb-8 text-sm">أعطاك معلمك أو روضتك رمز مجموعة؟ اكتبه أعلاه لتجد دروسهم هنا.</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          {groups.map((g) => (
            <div key={g.id} className="rounded-3xl border border-blue-100 bg-blue-50/60 p-4">
              <div className="flex items-center gap-3">
                <div className="text-4xl">{g.emoji}</div>
                <div><div className="font-black text-brand-navy">{g.name}</div>
                  {g.partner && <div className="text-xs text-slate-500">🏫 {g.partner.organization} • {g.partner.teacher}</div>}</div>
              </div>
              <div className="mt-3 space-y-2">
                {g.courses.length === 0 && <div className="text-xs text-slate-400">لا دروس بعد في هذه المجموعة.</div>}
                {g.courses.map((c: any) => (
                  <button key={c.id} onClick={() => nav(`/learn/courses/${c.id}`)} className="w-full flex items-center justify-between bg-white rounded-2xl px-3 py-2.5 text-right hover:shadow-soft transition">
                    <span className="font-bold text-sm text-brand-ink">{c.title}</span>
                    <span className="text-xs font-black text-brand-blue">تعلّم ←</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* My packages */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-black text-brand-ink">📦 باقاتي</h2>
        <button onClick={() => nav('/packages')} className="text-sm font-bold text-brand-pink">تصفح كل الباقات ←</button>
      </div>
      {packs.length === 0 ? (
        <button onClick={() => nav('/packages')} className="w-full card text-center text-slate-500 py-6 mb-8 hover:-translate-y-0.5 transition">
          لا توجد باقات بعد — اختر باقة مادة (العربية، الرياضيات، الإيقاظ العلمي…) واطلبها، وتُفعَّل بعد موافقة الإدارة ←
        </button>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
          {packs.map((r: any) => {
            const c = colorOf(r.package?.subject?.color);
            const first = r.package?.courses?.[0];
            return (
              <div key={r.id} className={`rounded-3xl border ${c.border} ${c.bg} p-4 flex items-center gap-3`}>
                <div className="bg-white rounded-2xl p-1.5 shadow-sm"><SubjectIcon icon={r.package?.subject?.icon} size={40} /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-brand-navy text-sm truncate">{r.package?.title}</div>
                  <div className="text-xs text-slate-500">{r.package?.grade} • {r.package?.courseCount} دورة</div>
                  <div className="mt-1"><StatusBadge status={r.status} /></div>
                </div>
                {r.status === 'APPROVED' && first && (
                  <button onClick={() => nav(`/learn/courses/${first.id}`)} className="btn bg-brand-green text-white text-xs py-2 px-3">تعلّم ←</button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* My courses */}
      <h2 className="text-xl font-black text-brand-ink mb-3">دوراتي</h2>
      {data.myCourses.length === 0 ? (
        <div className="card text-slate-400 text-center py-8 mb-6">لم تسجّل في أي دورة بعد — اختر واحدة بالأسفل!</div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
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
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {data.recommended.map((c: any) => (
              <div key={c.id} className="card">
                <span className={`chip ${PROGRAM_COLORS[c.program]}`}>{PROGRAM_LABELS[c.program]}</span>
                <h3 className="font-black text-brand-ink mt-2">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.metaDescription || c.description}</p>
                {c.locked ? (
                  <button onClick={() => nav('/packages')} className="btn bg-amber-100 text-amber-700 w-full mt-3 text-sm">🔒 ضمن باقة — اطلبها ←</button>
                ) : (
                  <button onClick={() => enroll(c.id)} className="btn-pink w-full mt-3 text-sm">ابدأ الآن ←</button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </DashboardShell>
  );
}
