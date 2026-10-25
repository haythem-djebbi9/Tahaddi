import { Link } from 'react-router-dom';
import { Mascot } from '../../components/Mascot';

const programs = [
  { key: 'INTELLIGENCE', title: 'تنمية الذكاء والتركيز', color: 'from-amber-100 to-amber-50', btn: 'btn-yellow', emoji: '💡',
    desc: 'أنشطة وتمارين ممتعة لتنمية الذكاء والتركيز ومجموعة من القدرات والمهارات الأساسية بطريقة تفاعلية.' },
  { key: 'READING', title: 'تحدي القراءة', color: 'from-pink-100 to-pink-50', btn: 'btn-pink', emoji: '📖',
    desc: 'رحلة شيقة لإتقان مهارات القراءة والكتابة والفهم بطريقة ممتعة وتفاعلية.' },
  { key: 'BRAIN', title: 'تحدي الدماغ', color: 'from-blue-100 to-blue-50', btn: 'btn-blue', emoji: '🧠',
    desc: 'أنشطة وتمارين لتطوير التركيز والذاكرة والتفكير الإبداعي وبناء الثقة بالنفس.' },
];

const worldItems = [
  { icon: '🎮', title: 'ألعاب', sub: 'تعلم من خلال اللعب' },
  { icon: '🎬', title: 'فيديوهات', sub: 'شرح بسيط وجذاب' },
  { icon: '📚', title: 'كتب تفاعلية', sub: 'قصص وكتب رقمية' },
  { icon: '🧩', title: 'أنشطة', sub: 'متنوعة وتفاعلية' },
  { icon: '🏆', title: 'تحديات', sub: 'جمع النقاط والإنجازات' },
  { icon: '📊', title: 'متابعة التقدم', sub: 'تقارير وأوسمة واضحة' },
];

const steps = [
  { n: 1, title: 'التعلم', sub: 'اكتشاف مفاهيم جديدة في بيئة ممتعة' },
  { n: 2, title: 'اللعب', sub: 'التطبيق من خلال الألعاب والأنشطة' },
  { n: 3, title: 'الممارسة', sub: 'أنشطة وتحديات تفاعلية' },
  { n: 4, title: 'التحديات', sub: 'إنجاز المهام وجمع النقاط' },
  { n: 5, title: 'التقدم', sub: 'متابعة المستوى والانتقال لمستويات أعلى' },
];

const values = [
  { icon: '🌱', title: 'تنمية الذات', color: 'bg-green-50' },
  { icon: '🎯', title: 'المثابرة', color: 'bg-amber-50' },
  { icon: '🤸', title: 'المرونة', color: 'bg-blue-50' },
  { icon: '💗', title: 'التفكير الإيجابي', color: 'bg-pink-50' },
  { icon: '🤝', title: 'التسامح', color: 'bg-purple-50' },
];

const testimonials = [
  { name: 'أم ليلى', text: 'لاحظت تطوراً كبيراً في مهارات القراءة والثقة بالنفس لدى ابنتي.' },
  { name: 'أب أحمد', text: 'المنصة ممتعة وسهلة الاستخدام وطفلي يتقدم كل يوم.' },
  { name: 'أم محمد', text: 'محتوى رائع وأنشطة محفّزة، أصبح ابني أكثر تركيزاً وأقل تشتتاً.' },
];

function Stars() {
  return <div className="text-brand-yellow">{'★★★★★'}</div>;
}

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
            <div className="mt-8 flex flex-wrap gap-4 justify-center md:justify-start text-sm font-bold text-slate-600">
              <span className="chip bg-amber-100 text-amber-700">⭐ محتوى آمن ومناسب</span>
              <span className="chip bg-blue-100 text-blue-700">👥 مناسب لكل طفل</span>
              <span className="chip bg-pink-100 text-pink-700">💗 يدعم النمو الشامل</span>
            </div>
          </div>
          <div className="relative grid place-items-center">
            <div className="absolute inset-0 bg-gradient-to-tr from-pink-200 to-blue-200 rounded-[3rem] rotate-3 opacity-40" />
            <div className="relative bg-white rounded-[3rem] shadow-card p-8 grid place-items-center">
              <Mascot size={220} />
              <div className="absolute -top-4 -left-4 bg-brand-yellow text-brand-ink font-black rounded-2xl px-3 py-1 shadow-soft rotate-[-8deg]">أتعلم</div>
              <div className="absolute top-20 -right-4 bg-brand-pink text-white font-black rounded-2xl px-3 py-1 shadow-soft rotate-[6deg]">ألعب</div>
              <div className="absolute bottom-6 -left-2 bg-brand-blue text-white font-black rounded-2xl px-3 py-1 shadow-soft rotate-[4deg]">أكتشف</div>
            </div>
          </div>
        </div>
      </section>

      {/* PROGRAMS */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="text-center mb-10">
          <h2 className="section-title">برامجنا الثلاثة</h2>
          <p className="text-slate-500 mt-2">رحلة متكاملة لبناء مهارات الطفل في مختلف المجالات</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {programs.map((p) => (
            <div key={p.key} className={`rounded-3xl p-7 bg-gradient-to-b ${p.color} shadow-soft`}>
              <div className="text-5xl mb-3">{p.emoji}</div>
              <h3 className="text-xl font-black text-brand-ink">برنامج {p.title}</h3>
              <p className="text-slate-600 mt-2 text-sm leading-relaxed">{p.desc}</p>
              <Link to="/programs" className={`${p.btn} mt-5 text-sm`}>اكتشف البرنامج ←</Link>
            </div>
          ))}
        </div>
      </section>

      {/* DIGITAL WORLD */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="text-center mb-10">
            <h2 className="section-title">عالم رقمي متكامل لطفلك</h2>
            <p className="text-slate-500 mt-2">كل ما يحتاجه في منصة واحدة تفاعلية وآمنة</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            {worldItems.map((w) => (
              <div key={w.title} className="card text-center hover:-translate-y-1 transition">
                <div className="text-4xl mb-2">{w.icon}</div>
                <div className="font-black text-brand-ink">{w.title}</div>
                <div className="text-xs text-slate-500 mt-1">{w.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="text-center mb-10">
          <h2 className="section-title">كيف يعمل ؟</h2>
          <p className="text-slate-500 mt-2">رحلة تعلم بسيطة وممتعة</p>
        </div>
        <div className="grid md:grid-cols-5 gap-4">
          {steps.map((s) => (
            <div key={s.n} className="card text-center">
              <div className="mx-auto w-11 h-11 grid place-items-center rounded-full bg-brand-pink text-white font-black text-lg mb-2">{s.n}</div>
              <div className="font-black text-brand-ink">{s.title}</div>
              <div className="text-xs text-slate-500 mt-1">{s.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* WHY / VALUES */}
      <section className="bg-gradient-to-b from-white to-pink-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="text-center mb-10">
            <h2 className="section-title">لماذا تحدي ؟</h2>
            <p className="text-slate-500 mt-2">نساعد الأطفال على النمو بالمهارات والقيم الصحيحة</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {values.map((v) => (
              <div key={v.title} className={`rounded-3xl p-6 text-center ${v.color} shadow-soft`}>
                <div className="text-4xl mb-2">{v.icon}</div>
                <div className="font-black text-brand-ink">{v.title}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PARENT / TEACHER */}
      <section className="mx-auto max-w-7xl px-4 py-16 grid md:grid-cols-2 gap-6">
        <div className="card bg-gradient-to-br from-pink-50 to-white">
          <h3 className="text-2xl font-black text-brand-pink">للأولياء</h3>
          <p className="text-slate-600 mt-1">رحلة طفلك.. راحة بالك</p>
          <ul className="mt-4 space-y-2 text-slate-700">
            <li>✅ متابعة تقدم الطفل</li>
            <li>✅ معرفة المستوى والأنشطة</li>
            <li>✅ الاطلاع على التقارير الدورية</li>
            <li>✅ دعم تعلّمه في المنزل</li>
          </ul>
          <Link to="/register" className="btn-pink mt-5 text-sm">اكتشف مساحة الأولياء ←</Link>
        </div>
        <div className="card bg-gradient-to-br from-blue-50 to-white">
          <h3 className="text-2xl font-black text-brand-blue">للمعلمين</h3>
          <p className="text-slate-600 mt-1">علّم.. ألهم.. اصنع أثراً</p>
          <ul className="mt-4 space-y-2 text-slate-700">
            <li>✅ أدوات تدريس متكاملة</li>
            <li>✅ إدارة الفصول والطلاب</li>
            <li>✅ محتوى رقمي جاهز</li>
            <li>✅ متابعة التقدم والتقييم</li>
          </ul>
          <Link to="/register" className="btn-blue mt-5 text-sm">انضم كمعلم ←</Link>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="text-center mb-10">
            <h2 className="section-title">ماذا يقول أولياء الأمور والطلاب ؟</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.name} className="card">
                <Stars />
                <p className="text-slate-700 mt-3">“{t.text}”</p>
                <div className="mt-4 font-black text-brand-ink">{t.name}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-r from-brand-pink to-brand-purple text-white py-16">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-black">هل أنت مستعد لبدء رحلة طفلك ؟</h2>
          <p className="mt-3 opacity-90">انضم إلى أكاديمية تحدي اليوم، وامنح طفلك تجربة تعلم ممتعة وأكثر إشراقاً.</p>
          <Link to="/register" className="btn bg-white text-brand-pink mt-6 text-lg">ابدأ رحلة طفلك الآن ←</Link>
        </div>
      </section>
    </div>
  );
}
