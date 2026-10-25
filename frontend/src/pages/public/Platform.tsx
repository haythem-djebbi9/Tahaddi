import { Link } from 'react-router-dom';
import { SectionHeader, HeroArt, IconCard, Testimonials, CtaBanner, CheckItem } from '../../components/marketing';

const inside = [
  { emoji: '🎮', title: 'ألعاب تفاعلية', sub: 'ألعاب تعليمية ممتعة تنمي المهارات' },
  { emoji: '🎬', title: 'فيديوهات تعليمية', sub: 'شروحات وقصص مرئية مشوقة' },
  { emoji: '📖', title: 'قصص رقمية', sub: 'قصص تفاعلية لتعزيز القراءة والفهم' },
  { emoji: '🧩', title: 'أنشطة وتمارين', sub: 'أنشطة متنوعة في التركيز والذاكرة' },
  { emoji: '🏆', title: 'تحديات ومكافآت', sub: 'نقاط وشارات تحفز الاستمرار' },
  { emoji: '📊', title: 'متابعة التقدم', sub: 'تقارير واضحة عن تطور طفلك' },
];

const personal = [
  { emoji: '📈', title: 'محتوى متدرج', sub: 'يناسب مستوى كل طفل ويُطوّر معه', color: 'bg-green-50' },
  { emoji: '🎯', title: 'توصيات ذكية', sub: 'تقترح الأنشطة المناسبة بناءً على الأداء', color: 'bg-pink-50' },
  { emoji: '🧭', title: 'رحلة تعليمية مخصصة', sub: 'تجربة فريدة لكل طفل حسب اهتماماته', color: 'bg-amber-50' },
];

const devices = [
  { emoji: '📱', title: 'الهاتف الذكي', sub: 'Mobile' },
  { emoji: '💻', title: 'الكمبيوتر اللوحي', sub: 'Tablet' },
  { emoji: '🖥️', title: 'الكمبيوتر', sub: 'Desktop' },
];

const safety = [
  { emoji: '🛡️', title: 'محتوى آمن 100% للأطفال' },
  { emoji: '👨‍👩‍👧', title: 'رقابة الوالدين وإدارة الوقت' },
  { emoji: '🔒', title: 'بيئة خالية من الإعلانات المزعجة' },
  { emoji: '📘', title: 'محتوى تعليمي مراجع ومعتمد' },
  { emoji: '💗', title: 'تصميم إيجابي يعزز القيم والسلوك' },
];

const testimonials = [
  { name: 'أم ياسمين', text: 'ابنتي أصبحت تحب التعلم وتتطلع للدخول إلى المنصة كل يوم.' },
  { name: 'أب محمد', text: 'المنصة منظمة وسهلة الاستخدام وتوفر علينا الكثير من الوقت.' },
  { name: 'أم سارة', text: 'محتوى رائع وممتع والفرق واضح في تركيز طفلي.' },
];

export default function Platform() {
  return (
    <div className="overflow-hidden">
      <section className="relative bg-gradient-to-b from-sky-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black text-brand-ink">المنصة <span className="text-brand-pink">التعليمية</span></h1>
            <p className="mt-3 text-xl font-bold text-slate-700">عالم تفاعلي أمن وممتع لطفلك</p>
            <p className="mt-4 text-slate-600 leading-relaxed">منصة رقمية متكاملة تجمع بين التعليم واللعب، تمنح طفلك تجربة شخصية تساعد على تنمية مهاراته العقلية والقرائية والحياتية بطريقة ممتعة وتفاعلية.</p>
            <Link to="/register" className="btn-pink mt-6 text-lg">ابدأ الآن ←</Link>
            <div className="mt-6 flex flex-wrap gap-2 justify-center md:justify-start text-xs">
              <span className="chip bg-white shadow-soft">🔄 متاحة على جميع الأجهزة</span>
              <span className="chip bg-white shadow-soft">👧 مناسبة 4-12 سنة</span>
              <span className="chip bg-white shadow-soft">⭐ محتوى عالي الجودة</span>
              <span className="chip bg-white shadow-soft">🛡️ آمنة للأطفال</span>
            </div>
          </div>
          <div className="relative grid place-items-center">
            <div className="bg-slate-900 rounded-[2rem] p-3 shadow-card w-full max-w-lg">
              <div className="bg-gradient-to-br from-sky-100 to-pink-100 rounded-2xl p-4 grid grid-cols-3 gap-2">
                {['💡','📖','🧠'].map((e, i) => (
                  <div key={i} className="bg-white rounded-xl aspect-square grid place-items-center text-3xl shadow-soft">{e}</div>
                ))}
                {['🎮','🎬','🏆','📊','🧩','⭐'].map((e, i) => (
                  <div key={i} className="bg-white/70 rounded-lg aspect-square grid place-items-center text-xl">{e}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="ماذا يجد طفلك داخل المنصة؟" subtitle="محتوى متنوع وتفاعلي يجمع بين التعليم والترفيه" />
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {inside.map((i) => <IconCard key={i.title} {...i} />)}
        </div>
      </section>

      <section className="bg-gradient-to-b from-purple-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="تجربة شخصية لكل طفل" subtitle="محتوى يتكيف مع مستوى وقدرات طفلك" />
          <div className="grid md:grid-cols-3 gap-6">
            {personal.map((p) => <IconCard key={p.title} {...p} />)}
          </div>
        </div>
      </section>

      <section className="bg-sky-50 py-16">
        <div className="mx-auto max-w-7xl px-4 grid md:grid-cols-2 gap-8 items-center">
          <div>
            <SectionHeader title="متاحة على جميع الأجهزة" subtitle="تعلم في أي وقت وأي مكان" />
            <div className="grid grid-cols-3 gap-4">
              {devices.map((d) => <IconCard key={d.sub} emoji={d.emoji} title={d.title} sub={d.sub} />)}
            </div>
          </div>
          <ul className="space-y-3 bg-white rounded-3xl shadow-soft p-6">
            <CheckItem>واجهة سهلة الاستخدام</CheckItem>
            <CheckItem>تصميم مناسب للأطفال</CheckItem>
            <CheckItem>لا يتطلب خبرة تقنية</CheckItem>
            <CheckItem>يعمل على جميع المتصفحات</CheckItem>
          </ul>
        </div>
      </section>

      <section className="bg-gradient-to-b from-pink-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="بيئة آمنة ومناسبة للأطفال" subtitle="مكان أمن يتعلم فيه طفلك بثقة" />
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {safety.map((s) => <IconCard key={s.title} emoji={s.emoji} title={s.title} />)}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="ماذا يقول أولياء الأمور ؟" />
          <Testimonials items={testimonials} />
        </div>
      </section>

      <CtaBanner title="هل أنت مستعد لرحلة تعليمية مميزة لطفلك؟" subtitle="انضم إلى الآلاف من العائلات في Tahaddi Academy Kids." />
    </div>
  );
}
