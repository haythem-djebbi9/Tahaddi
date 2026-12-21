import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, PROGRAM_LABELS } from '../../api';
import { BrandLogo } from '../../components/BrandLogo';
import { GamePlayer, gameMeta } from '../../components/GamePlayer';
import { useAuth } from '../../auth';
import { toVideoSource, isPdf, isImage } from '../../media';
import { pic } from '../../pic';

type Tab = 'about' | 'files' | 'quiz';
type Prog = Record<string, { completed: boolean; score: number }>;

const DEFAULT_SECTION = 'دروس الدورة';
const sectionOf = (l: any) => (l.section || '').trim() || DEFAULT_SECTION;

export default function CoursePlayer() {
  const { id } = useParams();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, refresh } = useAuth();

  const [course, setCourse] = useState<any>(null);
  const [prog, setProg] = useState<Prog>({});
  const [progLoaded, setProgLoaded] = useState(false);
  const [quizLessons, setQuizLessons] = useState<Set<string>>(new Set());
  const [games, setGames] = useState<any[]>([]);
  const [activeGame, setActiveGame] = useState<any>(null);
  const [tab, setTab] = useState<Tab>('about');
  const [pdf, setPdf] = useState<any>(null);
  const [watched, setWatched] = useState(0);
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const startedAt = useRef(Date.now());
  const autoDone = useRef(false);

  // Load course + progress. Opening a course enrolls the child (idempotent),
  // so progress tracking and "دوراتي" always stay in sync.
  useEffect(() => {
    api.post('/student/enroll', { courseId: id }).catch(() => {});
    api.get(`/courses/${id}`).then((r) => setCourse(r.data));
    api.get(`/progress/course/${id}`)
      .then((r) => setProg(r.data))
      .catch(() => {})
      .finally(() => setProgLoaded(true));
    api.get(`/games/course/${id}`)
      .then((r) => setQuizLessons(new Set(r.data.map((g: any) => g.lessonId).filter(Boolean))))
      .catch(() => {});
  }, [id]);

  const lessons = useMemo(
    () => [...(course?.lessons || [])].sort((a, b) => a.order - b.order),
    [course],
  );

  // Without an explicit lesson, resume at the first unfinished one.
  useEffect(() => {
    if (!course || !progLoaded || params.get('lesson') || !lessons.length) return;
    const resume = lessons.find((l) => !prog[l.id]?.completed) || lessons[0];
    setParams({ lesson: resume.id }, { replace: true });
  }, [course, progLoaded, lessons]);

  const lessonId = params.get('lesson') || lessons[0]?.id;
  const idx = Math.max(0, lessons.findIndex((l) => l.id === lessonId));
  const lesson = lessons[idx];

  const sections = useMemo(() => {
    const map = new Map<string, any[]>();
    lessons.forEach((l) => {
      const k = sectionOf(l);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(l);
    });
    return [...map.entries()];
  }, [lessons]);

  // Reset per-lesson state whenever the current lesson changes.
  useEffect(() => {
    if (!lesson || course?.locked) return;
    setWatched(0);
    autoDone.current = false;
    startedAt.current = Date.now();
    setActiveGame(null);
    setPdf((lesson.materials || []).find(isPdf) || null);
    api.get(`/games/lesson/${lesson.id}`).then((r) => setGames(r.data)).catch(() => setGames([]));
    setOpenSections((s) => ({ ...s, [sectionOf(lesson)]: true }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [lesson?.id]);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };
  const go = (i: number) => { if (lessons[i]) setParams({ lesson: lessons[i].id }); };

  const complete = async (score = 100) => {
    if (!lesson || busy) return;
    setBusy(true);
    try {
      const timeSpentSec = Math.round((Date.now() - startedAt.current) / 1000);
      const { data } = await api.post('/progress/complete', { lessonId: lesson.id, score, timeSpentSec });
      setProg((p) => ({ ...p, [lesson.id]: { completed: true, score } }));
      startedAt.current = Date.now();
      refresh();
      flash(data.awardedPoints ? `🎉 أحسنت! +${data.awardedPoints} نقطة` : '✓ تم حفظ تقدمك');
    } finally { setBusy(false); }
  };

  // Uploaded videos report progress; finishing 90% completes the lesson.
  const onTime = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    if (!v.duration) return;
    const pct = v.currentTime / v.duration;
    setWatched((w) => Math.max(w, pct));
    if (pct >= 0.9 && !autoDone.current && !prog[lesson.id]?.completed) {
      autoDone.current = true;
      complete(100);
    }
  };

  if (!course) {
    return <div className="min-h-screen grid place-items-center text-brand-pink font-black text-xl animate-pulse">تحميل الدورة…</div>;
  }

  const done = lessons.filter((l) => prog[l.id]?.completed).length;
  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const src = toVideoSource(lesson?.videoUrl);
  const materials = lesson?.materials || [];
  const isDone = !!(lesson && prog[lesson.id]?.completed);

  return (
    <div className="min-h-screen bg-slate-50">
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-brand-green text-white font-black rounded-full px-6 py-2.5 shadow-card z-50">
          {toast}
        </div>
      )}

      {/* ---------- top bar ---------- */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1500px] mx-auto px-4 h-16 flex items-center gap-4">
          <BrandLogo height={40} to="/learn" />
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-bold text-brand-pink">{PROGRAM_LABELS[course.program]}</div>
            <div className="font-black text-brand-ink truncate">{course.title}</div>
          </div>
          <div className="hidden md:flex items-center gap-2 text-sm font-bold text-slate-600">
            <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-brand-green transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span>{pct}%</span>
          </div>
          <span className="chip bg-amber-100 text-amber-700 text-sm">⭐ {user?.points ?? 0}</span>
          <button onClick={() => nav('/learn')} className="btn-ghost text-sm py-2 px-4">عالمي ←</button>
        </div>
      </header>

      {course.locked ? (
        <div className="max-w-3xl mx-auto px-4 py-10">
          <div className="card text-center bg-gradient-to-b from-amber-50 to-white">
            <div className="text-6xl">🔒</div>
            <h1 className="text-2xl font-black text-brand-navy mt-3">هذه الدورة ضمن باقة مادة</h1>
            <p className="text-slate-600 mt-2">اطلب الباقة (أو اطلب من وليّ أمرك ذلك)، وستُفتح الدروس فور موافقة الإدارة.</p>
            <button onClick={() => nav('/packages')} className="btn-pink mt-5">📦 اطلب الباقة ←</button>
          </div>
          <div className="card mt-6">
            <div className="font-black text-brand-navy mb-3">محتوى الدورة ({lessons.length} دروس)</div>
            {lessons.map((l, i) => (
              <div key={l.id} className="flex items-center gap-3 py-2.5 border-t border-slate-100 text-slate-500">
                <span className="w-6 h-6 rounded-full border-2 border-slate-300 grid place-items-center text-[11px] font-black">{i + 1}</span>
                <span className="flex-1 font-bold text-sm">{l.title}</span>
                <span className="text-xs">🔒 {l.durationMin} د</span>
              </div>
            ))}
          </div>
        </div>
      ) : lessons.length === 0 ? (
        <div className="max-w-xl mx-auto mt-16 card text-center text-slate-500">لا توجد دروس في هذه الدورة بعد.</div>
      ) : (
        <div className="max-w-[1500px] mx-auto px-4 py-6 grid lg:grid-cols-[minmax(0,1fr)_370px] gap-6 items-start">
          {/* ================= MAIN ================= */}
          <main className="space-y-5 min-w-0">
            {/* video */}
            <div className="bg-slate-900 rounded-2xl overflow-hidden aspect-video shadow-card">
              {src?.kind === 'iframe' && (
                <iframe key={src.src} src={src.src} title={lesson.title} className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen />
              )}
              {src?.kind === 'video' && (
                <video key={src.src} src={src.src} controls controlsList="nodownload" playsInline
                  className="w-full h-full bg-black" onTimeUpdate={onTime} />
              )}
              {!src && (
                <div className="w-full h-full grid place-items-center bg-gradient-to-br from-purple-500 to-pink-500 text-white text-center p-6">
                  <div>
                    <div className="text-6xl mb-3">📘</div>
                    <div className="text-xl font-black">هذا الدرس بدون فيديو</div>
                    <div className="opacity-90 mt-1">اطّلع على الشرح والملفات والاختبار أدناه</div>
                  </div>
                </div>
              )}
            </div>

            {/* watch progress + navigation */}
            <div className="card py-4">
              {src?.kind === 'video' ? (
                <div className="mb-3">
                  <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                    <span>نسبة مشاهدتك لهذا الدرس</span><span>{Math.round(watched * 100)}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-pink transition-all" style={{ width: `${Math.round(watched * 100)}%` }} />
                  </div>
                </div>
              ) : src ? (
                <p className="text-xs text-slate-500 mb-3">شاهد الفيديو ثم اضغط «إنهاء الدرس» لحفظ تقدمك.</p>
              ) : null}
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={() => go(idx - 1)} disabled={idx === 0} className="btn-ghost text-sm py-2 disabled:opacity-40">→ الدرس السابق</button>
                <button onClick={() => complete(100)} disabled={busy}
                  className={`btn text-sm py-2 flex-1 ${isDone ? 'bg-brand-green text-white' : 'btn-pink'}`}>
                  {isDone ? '✓ أكملت هذا الدرس' : busy ? '…' : '✓ إنهاء الدرس'}
                </button>
                <button onClick={() => go(idx + 1)} disabled={idx >= lessons.length - 1} className="btn-blue text-sm py-2 disabled:opacity-40">الدرس التالي ←</button>
              </div>
            </div>

            {/* title + tabs */}
            <div className="card">
              <div className="text-xs font-bold text-slate-400">{sectionOf(lesson)} • الدرس {idx + 1} من {lessons.length}</div>
              <h1 className="text-2xl font-black text-brand-ink mt-1">{lesson.title}</h1>
              <div className="text-xs text-slate-500 mt-1">⏱️ {lesson.durationMin} دقيقة • ⭐ {lesson.points} نقطة</div>

              <div className="flex gap-2 mt-4 border-b border-slate-100 overflow-x-auto">
                <TabBtn active={tab === 'about'} onClick={() => setTab('about')}>📝 الشرح</TabBtn>
                <TabBtn active={tab === 'files'} onClick={() => setTab('files')}>📄 الملفات ({materials.length})</TabBtn>
                <TabBtn active={tab === 'quiz'} onClick={() => setTab('quiz')}>🎯 الاختبار ({games.length})</TabBtn>
              </div>

              <div className="pt-4">
                {tab === 'about' && (
                  <p className="text-slate-700 leading-loose whitespace-pre-line">
                    {lesson.content || 'لا يوجد شرح مكتوب لهذا الدرس.'}
                  </p>
                )}

                {tab === 'files' && (
                  materials.length === 0 ? (
                    <div className="text-slate-400 text-sm">لا توجد ملفات لهذا الدرس.</div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        {materials.map((m: any) => (
                          <button key={m.id} onClick={() => isPdf(m) ? setPdf(m) : window.open(m.fileUrl, '_blank')}
                            className={`chip border text-sm ${pdf?.id === m.id ? 'bg-pink-50 border-brand-pink text-brand-pink' : 'bg-white border-slate-200 text-slate-700'}`}>
                            {isPdf(m) ? '📕' : isImage(m) ? '🖼️' : '🔗'} {m.title}
                          </button>
                        ))}
                      </div>
                      {pdf && (
                        <div className="rounded-2xl overflow-hidden border border-slate-200">
                          <div className="flex items-center justify-between bg-slate-100 px-4 py-2 text-sm">
                            <span className="font-bold text-slate-700 truncate">📕 {pdf.title}</span>
                            <div className="flex gap-3 shrink-0">
                              <a href={pdf.fileUrl} target="_blank" rel="noreferrer" className="text-brand-blue font-bold">فتح ↗</a>
                              <a href={pdf.fileUrl} download className="text-brand-pink font-bold">تحميل ⬇</a>
                            </div>
                          </div>
                          <iframe key={pdf.id} src={`${pdf.fileUrl}#toolbar=1&view=FitH`} title={pdf.title} className="w-full h-[70vh] bg-white" />
                        </div>
                      )}
                      {materials.filter(isImage).length > 0 && (
                        <div className="grid sm:grid-cols-2 gap-3">
                          {materials.filter(isImage).map((m: any) => (
                            <img loading="lazy" decoding="async" key={m.id} src={pic(m.fileUrl)} alt={m.title} className="rounded-2xl border border-slate-200 w-full" />
                          ))}
                        </div>
                      )}
                    </div>
                  )
                )}

                {tab === 'quiz' && (
                  games.length === 0 ? (
                    <div className="text-slate-400 text-sm">لا يوجد اختبار لهذا الدرس بعد.</div>
                  ) : activeGame ? (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-black text-brand-ink">{gameMeta(activeGame.type).emoji} {activeGame.title}</h3>
                        <button onClick={() => setActiveGame(null)} className="btn-ghost text-xs py-1.5">← كل الاختبارات</button>
                      </div>
                      <GamePlayer key={activeGame.id} game={activeGame} onFinish={(_pts, res) => {
                        refresh();
                        if (res.percent >= 50) complete(res.percent);
                        else flash('حاول مرة أخرى لتحصل على نتيجة أفضل 💪');
                      }} />
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {games.map((g) => (
                        <button key={g.id} onClick={() => setActiveGame(g)}
                          className="text-right rounded-2xl p-4 bg-blue-50 hover:bg-blue-100 transition">
                          <div className="font-black text-brand-ink">{gameMeta(g.type).emoji} {g.title}</div>
                          <div className="text-xs text-slate-500 mt-1">
                            {gameMeta(g.type).desc} • ⭐ حتى {g.rewardPoints} نقطة
                          </div>
                          <div className="text-brand-blue font-bold text-sm mt-2">ابدأ اللعب ←</div>
                        </button>
                      ))}
                    </div>
                  )
                )}
              </div>
            </div>
          </main>

          {/* ================= SIDEBAR (curriculum) ================= */}
          <aside className="space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-auto scrollbar-thin">
            <div className="card p-4">
              <div className="font-black text-brand-ink">محتوى الدورة</div>
              <div className="flex justify-between text-sm text-slate-500 mt-1">
                <span>{done} من {lessons.length} درس</span><span>{pct}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden mt-2">
                <div className="h-full bg-brand-green transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>

            {sections.map(([name, items]) => {
              const sDone = items.filter((l) => prog[l.id]?.completed).length;
              const open = openSections[name] ?? true;
              return (
                <div key={name} className="bg-white rounded-2xl shadow-soft overflow-hidden">
                  <button onClick={() => setOpenSections((s) => ({ ...s, [name]: !open }))}
                    className="w-full flex items-center justify-between px-4 py-3 font-black text-brand-ink">
                    <span className="flex items-center gap-2">
                      <span className="text-slate-400">{open ? '▾' : '◂'}</span>{name}
                    </span>
                    <span className="chip bg-slate-100 text-slate-500 text-xs">{sDone}/{items.length}</span>
                  </button>
                  {open && items.map((l) => {
                    const i = lessons.indexOf(l);
                    const active = l.id === lesson.id;
                    const completed = !!prog[l.id]?.completed;
                    const pdfs = (l.materials || []).filter(isPdf).length;
                    return (
                      <button key={l.id} onClick={() => go(i)}
                        className={`w-full flex items-start gap-3 px-4 py-3 text-right border-t border-slate-100 transition ${
                          active ? 'bg-pink-50 border-r-4 border-r-brand-pink' : 'hover:bg-slate-50'}`}>
                        <span className={`mt-0.5 w-6 h-6 shrink-0 rounded-full grid place-items-center text-[11px] font-black ${
                          completed ? 'bg-brand-green text-white' : active ? 'bg-brand-pink text-white' : 'border-2 border-slate-300 text-slate-400'}`}>
                          {completed ? '✓' : active ? '▶' : i + 1}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className={`block text-sm leading-snug ${active ? 'font-black text-brand-pink' : 'font-bold text-slate-700'}`}>{l.title}</span>
                          <span className="flex gap-2 text-[11px] text-slate-400 mt-1">
                            {l.videoUrl && <span>🎬 فيديو</span>}
                            {pdfs > 0 && <span>📄 {pdfs}</span>}
                            {quizLessons.has(l.id) && <span>🎯 اختبار</span>}
                          </span>
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0 mt-0.5">{l.durationMin} د</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </aside>
        </div>
      )}
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: any }) {
  return (
    <button onClick={onClick}
      className={`px-4 py-2.5 text-sm font-bold whitespace-nowrap border-b-2 -mb-px transition ${
        active ? 'border-brand-pink text-brand-pink' : 'border-transparent text-slate-500 hover:text-brand-ink'}`}>
      {children}
    </button>
  );
}
