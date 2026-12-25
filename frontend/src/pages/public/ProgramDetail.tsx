import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api';
import { useAuth, homeFor } from '../../auth';
import { CtaBanner, SectionHeader } from '../../components/marketing';
import { ProgramsCarousel, coursesLabel, themeOf } from '../../components/ProgramsCarousel';
import { NotFound } from '../../components/ErrorPages';
import { picSet } from '../../pic';

/** The page of a program created by the admin: what it is, what the child learns, and its courses. */
export default function ProgramDetail() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const [d, setD] = useState<any>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    setD(null); setMissing(false);
    api.get(`/showcase/programs/${encodeURIComponent(slug)}`).then((r) => setD(r.data)).catch(() => setMissing(true));
  }, [slug]);

  if (missing) return <NotFound />;
  if (!d) return <div className="min-h-[60vh] grid place-items-center text-slate-400 font-bold">تحميل…</div>;
  const p = d.program;
  const t = themeOf(p.color);
  const start = user ? { to: homeFor(user.role), label: 'افتح فضائي ←' } : { to: '/register', label: 'ابدأ رحلة طفلك ←' };

  return (
    <div className="overflow-hidden">
      {/* hero */}
      <section className={`bg-gradient-to-b ${t.hero}`}>
        <div className="mx-auto max-w-7xl px-4 py-12 md:py-16 grid md:grid-cols-2 gap-10 items-center">
          <div className="text-center md:text-right">
            <div className="text-2xl md:text-3xl font-black text-brand-navy">{p.label}</div>
            <h1 className={`text-4xl md:text-5xl font-black leading-tight text-glow ${t.title}`}>{p.title}</h1>
            <div className="flex flex-wrap gap-2 mt-4 justify-center md:justify-start">
              {p.ages && <span className={`chip ${t.soft}`}>👶 {p.ages}</span>}
              {p.courses > 0 && <span className={`chip ${t.soft}`}>🎬 {coursesLabel(p.courses)}</span>}
            </div>
            <p className="mt-5 text-lg text-slate-600 leading-relaxed">{p.description}</p>
            <div className="mt-7 flex flex-wrap gap-3 justify-center md:justify-start">
              <Link to={start.to} className={`btn ${t.btn} text-lg px-7`}>{start.label}</Link>
              <Link to="/programs" className="btn-ghost text-lg">كل البرامج</Link>
            </div>
          </div>
          {p.image
            ? <img loading="lazy" decoding="async" {...picSet(p.image, '(min-width: 768px) 640px, 100vw')} alt={p.title} className="w-full max-h-[420px] object-cover rounded-[2rem] shadow-soft" />
            : <div className="h-72 rounded-[2rem] bg-white grid place-items-center text-8xl shadow-soft">🎯</div>}
        </div>
      </section>

      {/* what the child learns */}
      {(p.points?.length > 0 || p.details) && (
        <section className="mx-auto max-w-7xl px-4 py-14">
          <SectionHeader title="ماذا يتعلم طفلك؟" />
          {p.points?.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {p.points.map((x: string, i: number) => (
                <div key={i} className={`rounded-3xl p-5 ${t.bg} border border-white shadow-sm flex items-start gap-3`}>
                  <span className={`w-9 h-9 rounded-full grid place-items-center text-white font-black shrink-0 ${t.dot}`}>{i + 1}</span>
                  <span className="font-black text-brand-navy leading-snug pt-1">{x}</span>
                </div>
              ))}
            </div>
          )}
          {p.details && <p className="max-w-3xl mx-auto text-center text-slate-600 leading-loose mt-8 text-lg whitespace-pre-line">{p.details}</p>}
        </section>
      )}

      {/* courses */}
      <section className="bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="دورات البرنامج" subtitle={d.courses.length ? 'دروس بالفيديو وأنشطة وألعاب ذكية في كل دورة' : undefined} />
          {d.courses.length === 0 ? (
            <div className="card text-center py-10 max-w-xl mx-auto">
              <div className="text-5xl">🌱</div>
              <div className="font-black text-brand-navy mt-2">دورات هذا البرنامج قيد التحضير</div>
              <p className="text-sm text-slate-500 mt-1">سجّل طفلك الآن لتصلك أول الدورات فور نشرها.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {d.courses.map((c: any) => (
                <div key={c.id} className="card flex flex-col">
                  <h3 className="font-black text-brand-ink text-lg">{c.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">{c.description}</p>
                  <div className="flex flex-wrap gap-2 mt-3 text-xs">
                    <span className="chip bg-slate-100">👶 {c.ageMin}-{c.ageMax} سنة</span>
                    {c.lessons > 0 && <span className="chip bg-slate-100">🎬 {c.lessons} دروس</span>}
                    {c.level && <span className="chip bg-slate-100">{c.level}</span>}
                  </div>
                  <Link to={start.to} className={`btn ${t.btn} mt-4 text-sm`}>{user ? 'افتح فضائي ←' : 'ابدأ الآن ←'}</Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* the other programs */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <ProgramsCarousel title="برامج أخرى" subtitle="مرّر لترى كل برامج تحدي" exclude={p.id} />
      </section>

      <CtaBanner title="هل أنت مستعد لبدء رحلة طفلك ؟" subtitle="انضم إلى أكاديمية تحدي اليوم، وامنح طفلك تجربة تعلم ممتعة." />
    </div>
  );
}
