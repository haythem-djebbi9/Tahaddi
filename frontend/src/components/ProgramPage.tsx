import { Link } from 'react-router-dom';
import { SectionHeader, HeroArt, IconCard, StepsRow, Testimonials, CtaBanner } from './marketing';

export interface ProgramData {
  accent: 'pink' | 'blue' | 'amber';
  heroImg: string;
  badge: string;
  title: string;
  tagline: string;
  desc: string;
  heroBadges: { emoji: string; text: string }[];
  outcomesTitle: string;
  outcomes: { emoji: string; title: string; sub: string }[];
  steps: { n: number; title: string; sub: string }[];
  contentTitle: string;
  contentSub: string;
  content: { emoji: string; title: string; sub: string }[];
  interactiveList: { emoji: string; text: string }[];
  levels: { name: string; age: string; sub: string; stars: number; color: string }[];
  testimonials?: { name: string; text: string }[];
}

const accentHero = {
  pink: 'from-pink-50', blue: 'from-blue-50', amber: 'from-amber-50',
};
const accentText = { pink: 'text-brand-pink', blue: 'text-brand-blue', amber: 'text-amber-600' };

export function ProgramPage({ data }: { data: ProgramData }) {
  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className={`relative bg-gradient-to-b ${accentHero[data.accent]} to-white`}>
        <div className="blob bg-pink-200 w-40 h-40 -top-6 right-10" />
        <div className="blob bg-blue-200 w-28 h-28 top-40 left-6" />
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center relative z-10">
          <div className="text-center md:text-right">
            <div className="text-sm text-slate-400 mb-2">الرئيسية ‹ برامجنا ‹ {data.title}</div>
            <span className={`chip bg-white shadow-soft ${accentText[data.accent]} mb-2`}>{data.badge}</span>
            <h1 className="text-4xl md:text-5xl font-black text-brand-ink">برنامج <span className={accentText[data.accent]}>{data.title}</span></h1>
            <p className="mt-3 text-lg font-bold text-slate-700">{data.tagline}</p>
            <p className="mt-4 text-slate-600 leading-relaxed">{data.desc}</p>
            <div className="mt-6 flex gap-3 justify-center md:justify-start">
              <Link to="/register" className="btn-pink text-lg">ابدأ الآن ←</Link>
              <button className="btn-ghost text-lg">▶ شاهد فيديو تعريفي</button>
            </div>
            <div className="mt-6 flex flex-wrap gap-3 justify-center md:justify-start">
              {data.heroBadges.map((b, i) => <span key={i} className="chip bg-white shadow-soft text-slate-700 text-sm">{b.emoji} {b.text}</span>)}
            </div>
          </div>
          <HeroArt src={data.heroImg} alt={data.title} />
        </div>
      </section>

      {/* OUTCOMES */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title={data.outcomesTitle} />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {data.outcomes.map((o) => <IconCard key={o.title} {...o} />)}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="كيف يعمل البرنامج ؟" subtitle="رحلة تعلم بسيطة ومنظمة" />
          <StepsRow steps={data.steps} />
        </div>
      </section>

      {/* CONTENT */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title={data.contentTitle} subtitle={data.contentSub} />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {data.content.map((c) => <IconCard key={c.title} {...c} color="bg-gradient-to-b from-slate-50 to-white" />)}
        </div>
      </section>

      {/* INTERACTIVE */}
      <section className="bg-gradient-to-b from-pink-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4 grid md:grid-cols-2 gap-8 items-center">
          <div className="relative grid place-items-center">
            <div className="bg-slate-900 rounded-[2rem] p-3 shadow-card w-full max-w-md">
              <img src="/assets/hero-platform.jpg" alt="تجربة تفاعلية"
                className="rounded-2xl w-full object-cover aspect-video" style={{ objectPosition: 'left center' }} />
            </div>
          </div>
          <div>
            <SectionHeader title="تجربة تعليمية تفاعلية" subtitle="قصص عالمية وأنشطة ممتعة في عالم رقمي آمن" />
            <div className="space-y-2">
              {data.interactiveList.map((it, i) => (
                <div key={i} className="chip bg-white shadow-soft text-slate-700 w-full justify-start text-sm">{it.emoji} {it.text}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* LEVELS */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="مستويات البرنامج" subtitle="مراحل متدرجة تناسب كل طفل" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {data.levels.map((l) => (
            <div key={l.name} className={`rounded-3xl p-6 text-center ${l.color} shadow-soft`}>
              <div className="text-brand-yellow text-lg">{'★'.repeat(l.stars)}</div>
              <div className="font-black text-brand-ink mt-2">{l.name}</div>
              <div className="text-xs text-slate-500 mt-1">{l.age}</div>
              <div className="text-xs text-slate-600 mt-1">{l.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {data.testimonials && (
        <section className="bg-slate-50 py-16">
          <div className="mx-auto max-w-7xl px-4">
            <SectionHeader title="ماذا يقول أولياء الأمور ؟" />
            <Testimonials items={data.testimonials} />
          </div>
        </section>
      )}

      <CtaBanner title="هل أنت مستعد لبدء رحلة طفلك ؟" subtitle={`انضم إلى Tahaddi Academy Kids وامنح طفلك تجربة ${data.title} ممتعة.`} />
    </div>
  );
}
