import { Link } from 'react-router-dom';
import { SectionHeader, IconCard, StepsRow, Testimonials, CtaBanner, InnerHero } from './marketing';
import { picSet } from '../pic';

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
      <InnerHero img={data.heroImg}
        title={<>برنامج <span className={accentText[data.accent]}>{data.title}</span></>}
        subtitle={data.tagline} desc={data.desc} cta={null}>
        <div className="mt-7 flex flex-wrap gap-3 justify-center md:justify-start">
          <Link to="/register" className="btn-pink text-lg px-7 shadow-card">ابدأ الآن ←</Link>
          <Link to="/programs" className="btn-ghost text-lg">كل البرامج</Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 justify-center md:justify-start">
          {data.heroBadges.map((b, i) => <span key={i} className="chip bg-white shadow-soft text-slate-700 text-sm">{b.emoji} {b.text}</span>)}
        </div>
      </InnerHero>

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
              <img {...picSet('/assets/heroes/platform.jpg', '(min-width: 768px) 440px, 100vw')} alt="تجربة تفاعلية" loading="lazy" decoding="async"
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
