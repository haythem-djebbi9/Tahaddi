import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { SectionHeader, HeroArt, IconCard, Testimonials, CtaBanner, CheckItem } from '../../components/marketing';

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
      <section className="relative bg-gradient-to-b from-sky-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black text-brand-ink">برامجنا التعليمية</h1>
            <p className="mt-3 text-xl font-bold text-brand-pink">3 برامج متكاملة لبناء جيل أكثر ذكاءً وإبداعاً</p>
            <p className="mt-4 text-slate-600 leading-relaxed">برامج مصممة خصيصاً للأطفال تجمع بين التعلم واللعب، لمساعدتهم على تطوير مهاراتهم في بيئة آمنة وممتعة.</p>
            <Link to="/register" className="btn-pink mt-6 text-lg">ابدأ الآن ←</Link>
          </div>
          <HeroArt src="/assets/hero-programs.jpg" alt="برامجنا التعليمية" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="اختر البرنامج المناسب لطفلك" subtitle="ثلاثة برامج متكاملة، كل واحد منها يركّز على جانب أساسي من تطور الطفل" />
        <div className="grid md:grid-cols-3 gap-6">
          {programs.map((p) => (
            <div key={p.to} className={`rounded-3xl p-7 bg-gradient-to-b ${p.color} shadow-soft flex flex-col`}>
              <div className="text-5xl mb-3">{p.emoji}</div>
              <h3 className="text-xl font-black text-brand-ink">برنامج {p.title}</h3>
              <p className="text-slate-600 mt-2 text-sm leading-relaxed">{p.desc}</p>
              <ul className="mt-4 space-y-1.5 text-sm flex-1">
                {p.points.map((pt) => <CheckItem key={pt}>{pt}</CheckItem>)}
              </ul>
              <Link to={p.to} className={`${p.btn} mt-5 text-sm`}>اكتشف البرنامج ←</Link>
            </div>
          ))}
        </div>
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
