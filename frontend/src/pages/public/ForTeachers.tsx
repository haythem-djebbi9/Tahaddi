import { Link } from 'react-router-dom';
import { SectionHeader, HeroArt, IconCard, Testimonials, CtaBanner } from '../../components/marketing';

const why = [
  { emoji: '💻', title: 'يساعدك على إلهام الطلاب', sub: 'أنشطة ممتعة ومحفزة تزيد من تفاعل الأطفال وحب التعلم.', color: 'bg-pink-50' },
  { emoji: '🎯', title: 'يوفر لك محتوى جاهز', sub: 'دروس، أنشطة وتمارين مصممة من قبل خبراء في تعليم الأطفال.', color: 'bg-amber-50' },
  { emoji: '⏱️', title: 'يوفر وقتك وجهدك', sub: 'أدوات سهلة الاستخدام وإدارة بسيطة للفصول والأنشطة.', color: 'bg-blue-50' },
  { emoji: '📈', title: 'يدعم تطوير مهارات حقيقية', sub: 'تركيز، تفكير، إبداع، قراءة ومهارات حياتية بنتائج قابلة للقياس.', color: 'bg-green-50' },
];

const tools = [
  { emoji: '📚', title: 'محتوى تعليمي جاهز', sub: 'دروس وأنشطة تفاعلية متنوعة حسب الأعمار.' },
  { emoji: '🎮', title: 'أنشطة تفاعلية', sub: 'ألعاب وتمارين تعزز المشاركة والتفاعل داخل الصف.' },
  { emoji: '💻', title: 'مرونة في الاستخدام', sub: 'يصلح للتعليم داخل الصف أو عن بُعد.' },
  { emoji: '🏫', title: 'إدارة الفصول بسهولة', sub: 'إضافة الطلاب، إنشاء المجموعات ومتابعة التقدم.' },
  { emoji: '📊', title: 'تقارير تفصيلية', sub: 'متابعة أداء كل طالب وتحديد نقاط القوة والتحسين.' },
  { emoji: '🗂️', title: 'مكتبة موارد المعلم', sub: 'خطط دروس، أوراق عمل وإرشادات تعليمية.' },
];

const experience = [
  { emoji: '🚀', title: 'نتائج أفضل', sub: 'طلاب أكثر تركيزاً وثقة ومهارات أقوى للحياة.' },
  { emoji: '💡', title: 'تعلم بالاستكشاف', sub: 'تجارب وقصص تفاعلية تعزز الفهم والتذكر.' },
  { emoji: '🙌', title: 'مشاركة أكبر', sub: 'أنشطة وألعاب تحفز كل طالب على المشاركة.' },
];

const testimonials = [
  { name: 'أ. نورة', text: 'المنصة ساعدتني على جعل حصصي أكثر تفاعلاً وإمتاعاً. الطلاب أصبحوا أكثر تركيزاً ومشاركة.' },
  { name: 'أ. سامي', text: 'التقارير التفصيلية تساعدني كثيراً في معرفة نقاط القوة لكل طالب وتحديد الدعم المناسب.' },
  { name: 'أ. فاطمة', text: 'المحتوى جاهز وسهل الاستخدام ويوفر عليّ الكثير من الوقت، مع نتائج رائعة مع الطلاب.' },
];

export default function ForTeachers() {
  return (
    <div className="overflow-hidden">
      <section className="relative bg-gradient-to-b from-blue-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black text-brand-blue">للمعلمين</h1>
            <p className="mt-2 text-2xl font-black text-brand-ink">أدوات ذكية لتعليم أكثر تفاعلاً وفعالية</p>
            <p className="mt-4 text-slate-600 leading-relaxed">نمنح المعلمين منصة تعليمية متكاملة تساعدهم على تقديم تجربة تعليمية حديثة، ممتعة ونتائج ملموسة لمساعدة كل طفل على تطوير مهاراته وتحقيق إمكاناته.</p>
            <Link to="/register" className="btn-blue mt-6 text-lg">ابدأ الآن ←</Link>
            <div className="mt-6 flex flex-wrap gap-2 justify-center md:justify-start text-sm">
              <span className="chip bg-white shadow-soft">📊 يدعم التعلم داخل الصف</span>
              <span className="chip bg-white shadow-soft">👍 سهل الاستخدام</span>
              <span className="chip bg-white shadow-soft">👥 مناسب لجميع المعلمين</span>
            </div>
          </div>
          <HeroArt src="/assets/hero-teachers.jpg" alt="للمعلمين" />
        </div>
      </section>

      <section className="bg-sky-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="لماذا Tahaddi للمعلمين ؟" subtitle="لأننا نجمع بين التكنولوجيا الحديثة والمحتوى التربوي المصمم خصيصاً للأطفال" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {why.map((w) => <IconCard key={w.title} {...w} />)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="أدوات المعلم في منصة Tahaddi" subtitle="كل ما تحتاجه في مكان واحد" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {tools.map((t) => <IconCard key={t.title} {...t} />)}
        </div>
      </section>

      <section className="bg-gradient-to-b from-purple-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="تجربة تعليمية ممتعة للطلاب" subtitle="محتوى تفاعلي يجعل التعلم أكثر حيوية داخل الصف" />
          <div className="grid md:grid-cols-3 gap-6">
            {experience.map((e) => <IconCard key={e.title} {...e} />)}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="ماذا يقول المعلمون ؟" subtitle="آراء معلمين يستخدمون منصة Tahaddi" />
          <Testimonials items={testimonials} />
        </div>
      </section>

      <CtaBanner title="انضم إلى مجتمع معلمي Tahaddi" subtitle="اكتشف كيف يمكن أن تصبح تجربة التعليم أكثر متعة وفعالية." label="ابدأ الآن ←" />
    </div>
  );
}
