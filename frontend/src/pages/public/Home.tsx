import { Link } from 'react-router-dom';
import { SectionHeader, HeroArt, IconCard, StepsRow, Testimonials, CtaBanner } from '../../components/marketing';

const programs = [
  { to: '/programs/intelligence', title: 'تنمية الذكاء والتركيز', color: 'from-amber-100 to-amber-50', btn: 'btn-yellow', img: '/assets/prog-intelligence.jpg',
    desc: 'أنشطة وتمارين ممتعة لتنمية الذكاء والتركيز ومجموعة من القدرات والمهارات الأساسية بطريقة تفاعلية.' },
  { to: '/programs/reading', title: 'تحدي القراءة', color: 'from-pink-100 to-pink-50', btn: 'btn-pink', img: '/assets/prog-reading.jpg',
    desc: 'رحلة شيقة لإتقان مهارات القراءة والكتابة والفهم بطريقة ممتعة وتفاعلية.' },
  { to: '/programs/brain', title: 'تحدي الدماغ', color: 'from-blue-100 to-blue-50', btn: 'btn-blue', img: '/assets/prog-brain.jpg',
    desc: 'أنشطة وتمارين لتطوير التركيز والذاكرة والتفكير الإبداعي وبناء الثقة بالنفس.' },
];

const worldItems = [
  { emoji: '🎮', title: 'ألعاب', sub: 'تعلم من خلال اللعب' },
  { emoji: '🎬', title: 'فيديوهات', sub: 'شرح بسيط وجذاب' },
  { emoji: '📚', title: 'كتب تفاعلية', sub: 'قصص وكتب رقمية' },
  { emoji: '🧩', title: 'أنشطة', sub: 'متنوعة وتفاعلية' },
  { emoji: '🏆', title: 'تحديات', sub: 'جمع النقاط والإنجازات' },
  { emoji: '📊', title: 'متابعة التقدم', sub: 'تقارير وأوسمة واضحة' },
];

const steps = [
  { n: 1, title: 'التعلم', sub: 'اكتشاف مفاهيم جديدة في بيئة ممتعة' },
  { n: 2, title: 'اللعب', sub: 'التطبيق من خلال الألعاب والأنشطة' },
  { n: 3, title: 'الممارسة', sub: 'أنشطة وتحديات تفاعلية' },
  { n: 4, title: 'التحديات', sub: 'إنجاز المهام وجمع النقاط' },
  { n: 5, title: 'التقدم', sub: 'متابعة المستوى والانتقال لأعلى' },
];

const values = [
  { emoji: '🌱', title: 'تنمية الذات', color: 'bg-green-50' },
  { emoji: '🎯', title: 'المثابرة', color: 'bg-amber-50' },
  { emoji: '🤸', title: 'المرونة', color: 'bg-blue-50' },
  { emoji: '💗', title: 'التفكير الإيجابي', color: 'bg-pink-50' },
  { emoji: '🤝', title: 'التسامح', color: 'bg-purple-50' },
];

const storeCats = [
  { emoji: '📚', title: 'قصص الأطفال' },
  { emoji: '🗂️', title: 'ملفات تعليمية' },
  { emoji: '🃏', title: 'بطاقات تعليمية' },
  { emoji: '✏️', title: 'كراسات الأنشطة' },
  { emoji: '🎨', title: 'مواد تعليمية أخرى' },
];

const testimonials = [
  { name: 'أم ليلى', text: 'لاحظت تطوراً كبيراً في مهارات القراءة والثقة بالنفس لدى ابنتي.' },
  { name: 'أب أحمد', text: 'المنصة ممتعة وسهلة الاستخدام وطفلي يتقدم كل يوم.' },
  { name: 'أم محمد', text: 'محتوى رائع وأنشطة محفّزة، أصبح ابني أكثر تركيزاً وأقل تشتتاً.' },
];

export default function Home() {
  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative bg-gradient-to-b from-sky-50 to-white">
        <div className="blob bg-pink-200 w-40 h-40 -top-6 right-10" />
        <div className="blob bg-blue-200 w-28 h-28 top-40 left-6" />
        <div className="mx-auto max-w-7xl px-4 py-16 grid md:grid-cols-2 gap-8 items-center relative z-10">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black leading-tight text-brand-ink">
              عالم جديد يتعلم فيه طفلك <br />
              <span className="text-brand-pink">باللعب</span> <span className="text-brand-blue">والقراءة والتفاعل</span>
            </h1>
            <p className="mt-5 text-lg text-slate-600 leading-relaxed">
              أكاديمية تحدي تجمع بين التعليم، التفاعل والمرح. نساعد كل طفل على تنمية مهاراته
              واكتشاف قدراته والوصول إلى أفضل نسخة من نفسه.
            </p>
            <div className="mt-7 flex gap-3 justify-center md:justify-start">
              <Link to="/register" className="btn-pink text-lg">ابدأ رحلة طفلك الآن ←</Link>
              <Link to="/programs" className="btn-ghost text-lg">اكتشف البرامج</Link>
            </div>
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-bold text-slate-600">
              <span className="chip bg-amber-100 text-amber-700 justify-center">⭐ يدعم النمو الشامل</span>
              <span className="chip bg-blue-100 text-blue-700 justify-center">🛡️ محتوى آمن ومناسب</span>
              <span className="chip bg-green-100 text-green-700 justify-center">✅ بيئة موثوقة</span>
              <span className="chip bg-pink-100 text-pink-700 justify-center">💗 مناسب لكل طفل</span>
            </div>
          </div>
          <HeroArt src="/assets/hero-home.jpg" alt="تحدي أكاديمي كيدز" />
        </div>
      </section>

      {/* PROGRAMS */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="برامجنا الثلاثة" subtitle="رحلة متكاملة لبناء مهارات الطفل في مختلف المجالات" />
        <div className="grid md:grid-cols-3 gap-6">
          {programs.map((p) => (
            <div key={p.to} className={`rounded-3xl p-7 bg-gradient-to-b ${p.color} shadow-soft`}>
              <div className="rounded-2xl overflow-hidden mb-4 bg-white/40">
                <img src={p.img} alt={p.title} loading="lazy" className="w-full h-36 object-contain" />
              </div>
              <h3 className="text-xl font-black text-brand-ink">برنامج {p.title}</h3>
              <p className="text-slate-600 mt-2 text-sm leading-relaxed">{p.desc}</p>
              <Link to={p.to} className={`${p.btn} mt-5 text-sm`}>اكتشف البرنامج ←</Link>
            </div>
          ))}
        </div>
      </section>

      {/* DIGITAL WORLD */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="عالم رقمي متكامل لطفلك" subtitle="كل ما يحتاجه في منصة واحدة تفاعلية وآمنة" />
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            {worldItems.map((w) => <IconCard key={w.title} {...w} />)}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="كيف يعمل ؟" subtitle="رحلة تعلم بسيطة وممتعة" />
        <StepsRow steps={steps} />
        <div className="mt-10 relative">
          <div className="absolute -top-6 right-1/4 w-24 h-24 rounded-full bg-pink-200/50 z-0" />
          <div className="absolute -bottom-6 left-1/4 w-28 h-28 rounded-full bg-sky-200/50 z-0" />
          <img src="/assets/how-tablet.jpg" alt="منصة تحدي" loading="lazy"
            className="relative z-10 mx-auto rounded-[2rem] shadow-card max-w-4xl w-full object-cover" />
        </div>
      </section>

      {/* VALUES */}
      <section className="bg-gradient-to-b from-white to-pink-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="لماذا تحدي ؟" subtitle="نساعد الأطفال على النمو بالمهارات والقيم الصحيحة" />
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {values.map((v) => <IconCard key={v.title} {...v} />)}
          </div>
        </div>
      </section>

      {/* PARENT / TEACHER */}
      <section className="mx-auto max-w-7xl px-4 py-16 grid md:grid-cols-2 gap-6">
        <div className="card bg-gradient-to-br from-pink-50 to-white">
          <img src="/assets/hero-parents.jpg" alt="للأولياء" loading="lazy" className="w-full h-44 object-cover rounded-2xl mb-4" style={{ objectPosition: 'left center' }} />
          <h3 className="text-2xl font-black text-brand-pink">للأولياء</h3>
          <p className="text-slate-600 mt-1">رحلة طفلك.. راحة بالك</p>
          <ul className="mt-4 space-y-2 text-slate-700 text-sm">
            <li>✅ متابعة تقدم الطفل</li><li>✅ معرفة المستوى والأنشطة</li>
            <li>✅ الاطلاع على التقارير</li><li>✅ دعم تعلّمه في المنزل</li>
          </ul>
          <Link to="/for-parents" className="btn-pink mt-5 text-sm">اكتشف مساحة الأولياء ←</Link>
        </div>
        <div className="card bg-gradient-to-br from-blue-50 to-white">
          <img src="/assets/hero-teachers.jpg" alt="للمعلمين" loading="lazy" className="w-full h-44 object-cover rounded-2xl mb-4" style={{ objectPosition: 'left center' }} />
          <h3 className="text-2xl font-black text-brand-blue">للمعلمين</h3>
          <p className="text-slate-600 mt-1">علّم.. ألهم.. اصنع أثراً</p>
          <ul className="mt-4 space-y-2 text-slate-700 text-sm">
            <li>✅ أدوات تدريس متكاملة</li><li>✅ إدارة الفصول والطلاب</li>
            <li>✅ محتوى رقمي جاهز</li><li>✅ متابعة التقدم والتقييم</li>
          </ul>
          <Link to="/for-teachers" className="btn-blue mt-5 text-sm">انضم كمعلم ←</Link>
        </div>
      </section>

      {/* STORE */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="المتجر التعليمي" subtitle="أحضر تجربة تحدي إلى المنزل" />
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {storeCats.map((c) => <IconCard key={c.title} emoji={c.emoji} title={c.title} />)}
          </div>
          <div className="text-center mt-6"><Link to="/store" className="btn-pink">تصفح المتجر ←</Link></div>
        </div>
      </section>

      {/* BOOK + QR */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="card bg-gradient-to-l from-amber-50 to-pink-50 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-right">
            <h2 className="text-2xl md:text-3xl font-black text-brand-ink">الكتاب يفتح الباب لعالم أوسع من التعلم</h2>
            <p className="mt-3 text-slate-600">امسح رمز QR للوصول إلى فيديوهات وألعاب وأنشطة تفاعلية مرتبطة بالكتاب.</p>
            <div className="mt-5 flex items-center gap-4 justify-center md:justify-start">
              <div className="w-24 h-24 bg-white rounded-2xl grid place-items-center text-5xl shadow-soft">▦</div>
              <div className="text-sm font-bold text-slate-500">امسح الرمز</div>
            </div>
          </div>
          <div className="grid place-items-center">
            <div className="relative w-64 h-40 bg-gradient-to-br from-brand-blue to-brand-purple rounded-2xl shadow-card grid place-items-center text-white">
              <span className="text-5xl">▶️</span>
              <span className="absolute bottom-2 text-xs opacity-80">فيديو تعريفي</span>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="ماذا يقول أولياء الأمور والطلاب ؟" />
          <Testimonials items={testimonials} />
        </div>
      </section>

      <CtaBanner title="هل أنت مستعد لبدء رحلة طفلك ؟" subtitle="انضم إلى أكاديمية تحدي اليوم، وامنح طفلك تجربة تعلم ممتعة وأكثر إشراقاً." />
    </div>
  );
}
