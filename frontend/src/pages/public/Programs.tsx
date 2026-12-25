import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, PROGRAM_ICONS, PROGRAM_LABELS, TRACKS } from '../../api';
import { SectionHeader, IconCard, Testimonials, CtaBanner, CheckItem, InnerHero } from '../../components/marketing';
import { ProgramsCarousel } from '../../components/ProgramsCarousel';
import { picSet } from '../../pic';

const programs = [
  { to: '/programs/intelligence', title: 'تنمية الذكاء والتركيز', color: 'from-amber-100 to-amber-50', btn: 'btn-yellow', emoji: '💡',
    desc: 'أنشطة وتمارين ممتعة لتنمية الذكاء والتركيز ومجموعة من القدرات والمهارات الأساسية بطريقة تفاعلية.',
    points: ['تحسين التركيز والانتباه', 'تقوية الذاكرة العاملة', 'تنمية مهارات حل المشكلات', 'تعزيز التفكير المنطقي والإبداعي'] },
  { to: '/programs/reading', title: 'تحدي القراءة', color: 'from-pink-100 to-pink-50', btn: 'btn-pink', emoji: '📖',
    desc: 'رحلة شيقة لإتقان مهارات القراءة والكتابة والفهم بطريقة ممتعة وتفاعلية.',
    points: ['تعزيز حب القراءة', 'تنمية الفهم والاستيعاب', 'تطوير مهارات الكتابة', 'قصص وأنشطة تفاعلية'] },
  { to: '/programs/brain', title: 'تحدي الدماغ', color: 'from-blue-100 to-blue-50', btn: 'btn-blue', emoji: '🧠',
    desc: 'أنشطة وتمارين لتطوير التركيز والذاكرة والتفكير الإبداعي وبناء الثقة بالنفس.',
    points: ['تقوية الذاكرة', 'تنمية التفكير الإبداعي', 'حل المشكلات', 'بناء الثقة بالنفس'] },
];

const distinct = [
  { emoji: '🎮', title: 'تعلم باللعب', sub: 'تجربة ممتعة وتفاعلية' },
  { emoji: '🛡️', title: 'بيئة آمنة', sub: 'محتوى ومناسب للأطفال' },
  { emoji: '📊', title: 'تقدم واضح', sub: 'تقارير ومتابعة مستمرة' },
  { emoji: '🏆', title: 'مكافآت وتحفيز', sub: 'نقاط وشهادات وإنجازات' },
  { emoji: '👧', title: 'مناسب لكل طفل', sub: 'يراعي الفروق الفردية' },
  { emoji: '🧠', title: 'محتوى علمي', sub: 'مبني على أسس تربوية' },
];

const journey = [
  { n: 1, title: 'اكتشاف', sub: 'تحديد مستوى الطفل واحتياجاته' },
  { n: 2, title: 'تعلم', sub: 'أنشطة وتمارين تفاعلية وممتعة' },
  { n: 3, title: 'ممارسة', sub: 'تحديات ومهام لترسيخ المهارات' },
  { n: 4, title: 'إتقان', sub: 'بناء الثقة ومتابعة التقدم' },
];

const ages = [
  { range: '4 - 6 سنوات', title: 'اكتشاف العالم', sub: 'وبناء الأساسيات', color: 'bg-pink-50' },
  { range: '6 - 8 سنوات', title: 'تنمية القدرات والمهارات', sub: 'بطريقة ممتعة', color: 'bg-purple-50' },
  { range: '9 - 11 سنوات', title: 'تطوير المهارات الأساسية', sub: 'والبناء المعرفي', color: 'bg-blue-50' },
  { range: '10 - 12 سنة', title: 'تعزيز الاستقلالية', sub: 'والتفكير المتقدم', color: 'bg-amber-50' },
];

const testimonials = [
  { name: 'أم سارة', text: 'منصة رائعة ومحتوى عالي الجودة، أطفالي يستمتعون بالتعلم كل يوم.' },
  { name: 'أب أحمد', text: 'ابنتي أصبحت تحب القراءة وأصبحت أكثر ثقة في نفسها. شكراً Tahaddi.' },
  { name: 'أم محمد', text: 'رأيت فرقاً كبيراً في تركيز ابني وقدرته على حل المشكلات. البرامج ممتعة جداً.' },
];

export default function Programs() {
  const [courses, setCourses] = useState<any[]>([]);
  useEffect(() => { api.get('/courses/public').then((r) => setCourses(r.data)).catch(() => {}); }, []);

  return (
    <div className="overflow-hidden">
      <InnerHero img="/assets/heroes/programs.jpg"
        title={<>برامجنا <span className="text-brand-pink">التعليمية</span></>}
        subtitle="3 مسارات: التطوير • التأسيسية • التعليمية"
        desc="مسار لتنمية المهارات العقلية والذكية، ومسار لتأسيس القراءة والحساب، ومسار للمنظومة الدراسية — مع أدوات ذكية بالذكاء الاصطناعي في كل مسار."
        trust={[
          { icon: 'brain', text: 'التطوير' }, { icon: 'book', text: 'التأسيسية' },
          { icon: 'person', text: 'التعليمية' }, { icon: 'bulb', text: 'أدوات ذكية' },
        ]} />

      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="اختر المسار المناسب لطفلك" subtitle="ثلاثة مسارات متكاملة، لكل مسار برامجه ودوراته وأداته الذكية" />
        <div className="grid md:grid-cols-3 gap-6">
          {TRACKS.map((t) => (
            <div key={t.key} className={`group rounded-3xl overflow-hidden bg-gradient-to-b ${t.color} shadow-soft hover:shadow-card hover:-translate-y-1 transition flex flex-col`}>
              <div className="overflow-hidden h-44"><img {...picSet(t.hero, '(min-width: 768px) 420px, 100vw')} alt={t.label} loading="lazy" className="w-full h-full object-cover object-left transition duration-500 group-hover:scale-105" /></div>
              <div className="p-6 flex flex-col flex-1">
                <div className="text-sm font-bold text-slate-500">{t.emoji} مسار</div>
                <h3 className={`text-3xl font-black ${t.accent}`}>{t.label}</h3>
                <p className="font-black text-brand-navy mt-1">{t.tagline}</p>
                <p className="text-slate-600 mt-2 text-sm leading-relaxed">{t.desc}</p>
                <div className="flex flex-wrap gap-2 mt-4 flex-1 content-start">
                  {t.programs.map((p) => <span key={p} className="chip bg-white text-brand-navy text-xs">{PROGRAM_ICONS[p]} {PROGRAM_LABELS[p]}</span>)}
                </div>
                <Link to={t.path} className={`${t.btn} mt-5 text-sm self-start`}>اكتشف المسار ←</Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16">
        <ProgramsCarousel title="كل برامجنا" subtitle="اختر البرنامج المناسب لطفلك — مرّر لترى المزيد" />
      </section>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="ماذا يميز برامجنا؟" subtitle="تجربة تعليمية متكاملة صُممت خصيصاً للأطفال" />
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            {distinct.map((d) => <IconCard key={d.title} {...d} />)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="رحلة تعلم متكاملة" subtitle="من الاكتشاف إلى الإتقان" />
        <div className="grid md:grid-cols-4 gap-4">
          {journey.map((j, i) => (
            <div key={j.n} className="card text-center">
              <div className={`mx-auto w-12 h-12 grid place-items-center rounded-full text-white font-black text-lg mb-2 ${['bg-amber-500','bg-brand-blue','bg-brand-green','bg-brand-pink'][i]}`}>{j.n}</div>
              <div className="font-black text-brand-ink">{j.title}</div>
              <div className="text-xs text-slate-500 mt-1">{j.sub}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gradient-to-b from-white to-pink-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="مناسب لمختلف الفئات العمرية" subtitle="محتوى مصمم لكل مرحلة من مراحل نمو الطفل" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ages.map((a) => (
              <div key={a.range} className={`rounded-3xl p-6 text-center ${a.color} shadow-soft`}>
                <span className="chip bg-white text-brand-pink font-black">{a.range}</span>
                <div className="font-black text-brand-ink mt-3">{a.title}</div>
                <div className="text-xs text-slate-500 mt-1">{a.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {courses.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16">
          <SectionHeader title="الدورات المتاحة الآن" subtitle="ابدأ فوراً مع دوراتنا المنشورة" />
          <div className="grid md:grid-cols-3 gap-6">
            {courses.map((c) => (
              <div key={c.id} className="card flex flex-col">
                <h3 className="font-black text-brand-ink">{c.title}</h3>
                <p className="text-sm text-slate-600 mt-2 line-clamp-2 flex-1">{c.metaDescription || c.description}</p>
                <div className="text-xs text-slate-500 mt-2">👶 {c.ageMin}-{c.ageMax} سنة • {c.level}</div>
                <Link to="/register" className="btn-pink mt-3 text-sm">ابدأ الآن ←</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="ماذا يقول أولياء الأمور ؟" />
          <Testimonials items={testimonials} />
        </div>
      </section>

      <CtaBanner title="ابدأ رحلة طفلك الآن" subtitle="منح طفلك فرصة لاكتشاف قدراته وتطوير مهاراته مع Tahaddi Academy Kids." />
    </div>
  );
}
