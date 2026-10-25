import { Link } from 'react-router-dom';
import { SectionHeader, HeroArt, IconCard, Testimonials, CtaBanner, CheckItem } from '../../components/marketing';

const why = [
  { emoji: '🚀', title: 'ثقة أكبر', sub: 'يساعد طفلك على بناء الثقة بالنفس وتحقيق إنجازات حقيقية.', color: 'bg-amber-50' },
  { emoji: '🎮', title: 'تعلم ممتع', sub: 'أنشطة وألعاب تفاعلية تحفز طفلك على التعلم بمتعة واستمرارية.', color: 'bg-pink-50' },
  { emoji: '🧠', title: 'مهارات للمستقبل', sub: 'تنمية التركيز، التفكير الإبداعي، حل المشكلات والمهارات الحياتية.', color: 'bg-blue-50' },
  { emoji: '🛡️', title: 'بيئة أمنة', sub: 'محتوى مناسب للعمر ومراقبة شاملة لضمان تجربة أمنة وموثوقة.', color: 'bg-rose-50' },
];

const dashboard = [
  '🔵 رؤية تقدم طفلك في كل برنامج',
  '🟢 معرفة نقاط القوة والمجالات التي تحتاج إلى دعم',
  '🟡 متابعة الأنشطة والوقت المخصص للتعلم',
  '🟠 الاطلاع على التقارير الدورية',
  '🔴 التواصل مع فريق الدعم عند الحاجة',
];

const ages = [
  { range: '4 - 6 سنة', title: 'اكتشاف العالم من حوله', color: 'bg-green-50' },
  { range: '6 - 8 سنة', title: 'بناء الأساس القوي للتعلم', color: 'bg-pink-50' },
  { range: '8 - 10 سنة', title: 'تعزيز المهارات وتوسيع المعرفة', color: 'bg-amber-50' },
  { range: '10 - 12 سنة', title: 'استعداد للمستقبل وتطوير الذات', color: 'bg-blue-50' },
];

const testimonials = [
  { name: 'أم لينا', text: 'أحببت التقارير الواضحة ومتابعة التقدم، كما أن الأنشطة ممتعة وآمنة جداً لأطفالي.' },
  { name: 'أب محمد', text: 'المنصة سهلة الاستخدام وممتازة. ابني أصبح أكثر انضباطاً في الدراسة.' },
  { name: 'أم ياسين', text: 'لاحظت تحسناً كبيراً في تركيز ابني وأصبح يحب التعلم أكثر من أي وقت مضى. شكراً Tahaddi.' },
];

export default function ForParents() {
  return (
    <div className="overflow-hidden">
      <section className="relative bg-gradient-to-b from-sky-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black text-brand-pink">للأولياء</h1>
            <p className="mt-2 text-2xl font-black text-brand-blue">شريككم في رحلة نمو طفلك</p>
            <p className="mt-4 text-slate-600 leading-relaxed">نؤمن أن كل طفل يمكنه أن يتعلم ويطوّر مهاراته في بيئة أمنة وممتعة، ونعمل معكم خطوة بخطوة لمنح طفلك أفضل بداية لمستقبله.</p>
            <Link to="/register" className="btn-pink mt-6 text-lg">ابدأ الآن ←</Link>
          </div>
          <HeroArt src="/assets/hero-parents.jpg" alt="للأولياء" />
        </div>
      </section>

      <section className="bg-sky-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="لماذا يختار الآباء Tahaddi ؟" subtitle="لأننا نجمع بين التعليم، الترفيه، والرعاية في تجربة واحدة متكاملة" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {why.map((w) => <IconCard key={w.title} {...w} />)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 grid md:grid-cols-2 gap-8 items-center">
        <div className="relative grid place-items-center">
          <div className="bg-slate-900 rounded-[2rem] p-3 shadow-card w-full max-w-md">
            <div className="bg-gradient-to-br from-sky-100 to-pink-100 rounded-2xl p-4">
              <div className="bg-white rounded-xl p-3 mb-2 font-black text-brand-ink">مرحباً يا أحمد 👋</div>
              <div className="grid grid-cols-2 gap-2">
                {['📊 تقدمي','⭐ أنشطتي','🏅 الجوائز','📈 تقارير'].map((t) => (
                  <div key={t} className="bg-white/80 rounded-lg p-3 text-sm font-bold text-slate-600">{t}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div>
          <SectionHeader title="تابع رحلة طفلك خطوة بخطوة" subtitle="من خلال لوحة تحكم بسيطة وواضحة" />
          <ul className="space-y-3">
            {dashboard.map((d, i) => <li key={i} className="chip bg-white shadow-soft w-full justify-start text-slate-700">{d}</li>)}
          </ul>
        </div>
      </section>

      <section className="bg-gradient-to-b from-pink-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="مناسب لكل مرحلة من نمو طفلك" subtitle="محتوى وأنشطة مصممة بعناية حسب الفئة العمرية" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ages.map((a) => (
              <div key={a.range} className={`rounded-3xl p-6 text-center ${a.color} shadow-soft`}>
                <span className="chip bg-white text-brand-pink font-black">{a.range}</span>
                <div className="font-bold text-brand-ink mt-3 text-sm">{a.title}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="ماذا يقول أولياء الأمور ؟" subtitle="آراء حقيقية من عائلات تثق بنا" />
          <Testimonials items={testimonials} />
        </div>
      </section>

      <CtaBanner title="ابدأ رحلة طفلك الآن" subtitle="امنح طفلك فرصة التعلم والنمو في بيئة أمنة وممتعة." />
    </div>
  );
}
