import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import {
  SectionHeader, IconCard, StepsRow, Testimonials, CtaBanner, CheckItem, TrustRow,
} from '../../components/marketing';

// RTL order as in the template: brain on the right … intelligence on the left.
const programs = [
  { to: '/programs/brain', pre: 'برنامج', title: 'تحدي الدماغ', img: '/assets/prog-brain.jpg',
    bg: 'bg-sky-50', title_c: 'text-brand-blue', btn: 'bg-brand-blue hover:bg-blue-600 text-white',
    desc: 'أنشطة وتمارين لتطوير التركيز والذاكرة والتفكير الإبداعي وبناء الثقة بالنفس.' },
  { to: '/programs/reading', pre: 'برنامج', title: 'تحدي القراءة', img: '/assets/prog-reading.jpg',
    bg: 'bg-pink-50', title_c: 'text-brand-pink', btn: 'bg-brand-pink hover:bg-pink-600 text-white',
    desc: 'رحلة شيقة لإتقان مهارات القراءة والكتابة والفهم بطريقة ممتعة وتفاعلية.' },
  { to: '/programs/intelligence', pre: 'برنامج', title: 'تنمية الذكاء والتركيز', img: '/assets/prog-intelligence.jpg',
    bg: 'bg-amber-50', title_c: 'text-amber-500', btn: 'bg-amber-400 hover:bg-amber-500 text-white',
    desc: 'أنشطة وتمارين ممتعة لتنمية الذكاء والتركيز ومجموعة من القدرات والمهارات الأساسية بطريقة تفاعلية.' },
];

// RTL order as in the template (first item = rightmost).
const worldItems = [
  { icon: 'chart', title: 'متابعة التقدم', sub: 'تقارير وأوسمة واضحة' },
  { icon: 'trophy', title: 'تحديات', sub: 'جمع النقاط والإنجازات' },
  { icon: 'puzzle', title: 'أنشطة', sub: 'متنوعة وتفاعلية' },
  { icon: 'book', title: 'كتب تفاعلية', sub: 'قصص وكتب رقمية' },
  { icon: 'play', title: 'فيديوهات', sub: 'شرح بسيط وجذاب' },
  { icon: 'gamepad', title: 'ألعاب', sub: 'تعلم من خلال اللعب' },
] as const;

const steps = [
  { n: 1, title: 'التعلم', sub: 'اكتشاف مفاهيم جديدة في بيئة ممتعة' },
  { n: 2, title: 'اللعب', sub: 'التطبيق من خلال الألعاب والأنشطة' },
  { n: 3, title: 'الممارسة', sub: 'أنشطة وتدريبات تفاعلية' },
  { n: 4, title: 'التحديات', sub: 'إنجاز المهام وجمع النقاط' },
  { n: 5, title: 'التقدم', sub: 'متابعة المستوى والانتقال إلى مستويات أعلى' },
];

const values = [
  { icon: 'group', title: 'التسامح', sub: 'احترام الآخرين وتقبل الاختلافات', color: 'bg-violet-50' },
  { icon: 'heartLg', title: 'التفكير الإيجابي', sub: 'رؤية الجانب المشرق دائماً', color: 'bg-pink-50' },
  { icon: 'shieldBlue', title: 'المرونة', sub: 'مواجهة التحديات بثقة', color: 'bg-sky-50' },
  { icon: 'mountain', title: 'المثابرة', sub: 'الاستمرار وعدم اليأس', color: 'bg-amber-50' },
  { icon: 'plant', title: 'تنمية الذات', sub: 'الإيمان بالقدرات واكتشاف الإمكانات', color: 'bg-emerald-50' },
] as const;

const storeCats = [
  { img: '/assets/home/store-stories.jpg', title: 'قصص الأطفال' },
  { img: '/assets/home/store-files.jpg', title: 'ملفات تعليمية' },
  { img: '/assets/home/store-cards.jpg', title: 'بطاقات تعليمية' },
  { img: '/assets/home/store-activity.jpg', title: 'كراسات الأنشطة' },
  { img: '/assets/home/store-other.jpg', title: 'مواد تعليمية أخرى' },
];

const testimonials = [
  { name: 'أم محمد', text: 'محتوى رائع وأنشطة محفّزة، أصبح ابني أكثر تركيزاً وأقل تشتتاً.' },
  { name: 'أب أحمد', text: 'المنصة ممتعة وسهلة الاستخدام وطفلي يتقدم كل يوم.' },
  { name: 'أم ليلى', text: 'لاحظت تطوراً كبيراً في مهارات القراءة والثقة بالنفس لدى ابنتي.' },
];

export default function Home() {
  // real parent reviews once the admin has approved some; the template's examples otherwise
  const [reviews, setReviews] = useState<any[]>([]);
  useEffect(() => { api.get('/reviews/public?limit=3').then((r) => setReviews(r.data.items)).catch(() => {}); }, []);
  return (
    <div className="overflow-hidden">
      {/* ===== HERO: full-bleed castle scene, text on the right ===== */}
      <section className="relative md:min-h-[600px]">
        {/* the castle scene; its right edge already fades to white like the template */}
        <img src="/assets/home/hero-scene.jpg" alt="" aria-hidden
          className="hidden md:block absolute top-0 left-0 h-full w-[62%] object-cover object-left-top"
          style={{ WebkitMaskImage: 'linear-gradient(to left, transparent 0%, #000 14%)', maskImage: 'linear-gradient(to left, transparent 0%, #000 14%)' }} />
        <img src="/assets/home/hero-scene.jpg" alt="" aria-hidden className="md:hidden w-full" />
        <span aria-hidden className="hidden md:block absolute -left-10 bottom-16 w-28 h-28 rounded-full bg-brand-pink" />
        <span aria-hidden className="hidden md:block absolute left-16 -bottom-8 w-24 h-24 rounded-full bg-sky-400" />
        <span aria-hidden className="hidden md:block absolute -right-10 bottom-0 w-24 h-24 rounded-full bg-sky-400/90" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 md:py-20 grid md:grid-cols-[1fr_1.1fr]">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-[2.75rem] xl:text-[3.1rem] font-black leading-[1.3] text-brand-navy">
              <span className="whitespace-nowrap">عالم جديد يتعلم فيه طفلك</span>
              <br />
              <span className="text-brand-blue">باللعب </span>
              <span className="text-amber-500">والقراءة </span>
              <span className="text-brand-pink">والتفاعل</span>
            </h1>
            <p className="mt-5 text-lg text-slate-600 leading-relaxed max-w-lg md:mr-0 mx-auto">
              أكاديمية تحدي تجمع بين التعليم، التفاعل والمرح. نساعد كل طفل على تنمية مهاراته
              واكتشاف قدراته والوصول إلى أفضل نسخة من نفسه.
            </p>
            <Link to="/register" className="btn-pink mt-7 text-lg px-8">ابدأ رحلة طفلك الآن ←</Link>
            <TrustRow items={[
              { icon: 'heart', text: 'يدعم النمو الشامل' },
              { icon: 'shield', text: 'بيئة تعليمية موثوقة' },
              { icon: 'people', text: 'مناسب لكل طفل' },
              { icon: 'star', text: 'محتوى آمن ومناسب' },
            ]} />
          </div>
        </div>
      </section>

      {/* ===== 3 PROGRAMS ===== */}
      <section className="relative mx-auto max-w-7xl px-4 py-14">
        <SectionHeader title="برامجنا الثلاثة" subtitle="رحلة متكاملة لبناء مهارات الطفل في مختلف المجالات" />
        <div className="grid md:grid-cols-3 gap-6">
          {programs.map((p) => (
            <div key={p.to} className={`group rounded-3xl overflow-hidden ${p.bg} border border-white shadow-sm hover:shadow-card hover:-translate-y-1 transition duration-300 flex flex-col text-center md:text-right`}>
              <div className="overflow-hidden h-52">
                <img src={p.img} alt={p.title} loading="lazy" decoding="async" className="w-full h-full object-cover object-top transition duration-500 group-hover:scale-105" />
              </div>
              <div className="px-6 pb-6 flex flex-col flex-1">
              <div className="mt-1 text-2xl font-black text-brand-navy">{p.pre}</div>
              <h3 className={`text-3xl font-black leading-tight ${p.title_c}`}>{p.title}</h3>
              <p className="text-slate-600 mt-3 text-[15px] leading-relaxed flex-1">{p.desc}</p>
              <Link to={p.to} className={`btn ${p.btn} mt-5 text-sm self-center md:self-start`}>اكتشف البرنامج ←</Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== DIGITAL WORLD ===== */}
      <section className="relative mx-auto max-w-7xl px-4 pb-14">
        <SectionHeader title="عالم رقمي متكامل لطفلك" subtitle="كل ما يحتاجه في منصة واحدة تفاعلية وآمنة" />
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {worldItems.map((w, i) => <IconCard key={w.title} icon={w.icon} title={w.title} sub={w.sub} color="bg-white" index={i} />)}
        </div>
      </section>

      {/* ===== HOW IT WORKS + TABLET SCENE ===== */}
      <section className="relative pt-4">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="كيف يعمل ؟" subtitle="رحلة تعلم بسيطة وممتعة" />
          <div className="pt-6"><StepsRow steps={steps} /></div>
        </div>
        <img src="/assets/home/tablet-scene.jpg" alt="منصة تحدي" loading="lazy" decoding="async" className="w-full mt-6 block" />
      </section>

      {/* ===== WHY TAHADDI ===== */}
      <section className="relative mx-auto max-w-7xl px-4 py-14">
        <SectionHeader title="لماذا تحدي ؟" subtitle="نساعد الأطفال على النمو بالمهارات والقيم الصحيحة" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {values.map((v, i) => <IconCard key={v.title} icon={v.icon} title={v.title} sub={v.sub} color={v.color} index={i} />)}
        </div>
      </section>

      {/* ===== PARENTS / TEACHERS (photo cards) ===== */}
      <section className="mx-auto max-w-7xl px-4 pb-14 grid md:grid-cols-2 gap-6">
        <PhotoCard photo="/assets/home/teacher-photo.jpg" title="للمعلمين" tag="علّم .. ألهم .. اصنع أثراً" tagColor="text-brand-sky"
          items={['أدوات تدريس متكاملة', 'إدارة الفصول والطلاب', 'محتوى رقمي جاهز', 'متابعة التقدم والتقييم']}
          cta={{ to: '/for-teachers', label: '← انضم كمعلم', cls: 'btn-blue' }} />
        <PhotoCard photo="/assets/home/parent-photo.jpg" title="للأولياء" tag="رحلة طفلك .. راحة بالك" tagColor="text-brand-sky"
          items={['متابعة تقدم الطفل', 'معرفة المستوى والأنشطة', 'الاطلاع على التقارير', 'دعم تعلمه في المنزل']}
          cta={{ to: '/for-parents', label: '← اكتشف مساحة الأولياء', cls: 'btn-pink' }} />
      </section>

      {/* ===== STORE ===== */}
      <section className="relative mx-auto max-w-7xl px-4 pb-12">
        <div className="flex items-end justify-between mb-6 flex-wrap gap-3">
          <div className="text-center md:text-right flex-1">
            <h2 className="text-2xl md:text-4xl font-black text-brand-navy">المتجر التعليمي</h2>
            <p className="mt-2 font-bold text-brand-sky">أحضر تجربة تحدي إلى المنزل</p>
          </div>
          <Link to="/store" className="btn bg-white border-2 border-brand-sky text-brand-sky text-sm py-2">تصفح المتجر ←</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {storeCats.map((c) => (
            <Link key={c.title} to="/store" className="group bg-white rounded-2xl border border-slate-100 shadow-sm p-3 text-center hover:-translate-y-1 hover:shadow-card transition">
              <div className="overflow-hidden rounded-xl bg-slate-50 h-28 grid place-items-center">
                <img src={c.img} alt={c.title} loading="lazy" decoding="async" className="w-full h-full object-contain transition duration-500 group-hover:scale-110" />
              </div>
              <div className="font-black text-brand-navy text-sm mt-2">{c.title}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== BOOK + QR ===== */}
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <div className="rounded-3xl bg-gradient-to-l from-sky-50 to-amber-50 border border-white shadow-sm grid md:grid-cols-[1.1fr_1fr_1.2fr] items-center gap-6 p-6">
          <img src="/assets/home/video-tablet.jpg" alt="فيديو تعليمي" loading="lazy" className="w-full rounded-2xl" />
          <div className="text-center md:text-right">
            <h2 className="text-2xl md:text-3xl font-black text-brand-navy leading-snug">الكتاب يفتح الباب<br />لعالم أوسع من التعلم</h2>
            <p className="mt-3 text-slate-600 text-sm leading-relaxed">امسح رمز QR للوصول إلى فيديوهات وألعاب وأنشطة تفاعلية مرتبطة بالكتاب.</p>
            <div className="mt-4 inline-flex flex-col items-center">
              <img src="/assets/home/qr.png" alt="رمز QR" className="w-24 h-24 rounded-xl bg-white p-1 shadow-sm" />
              <span className="text-xs font-bold text-brand-navy mt-1">امسح الرمز</span>
            </div>
          </div>
          <img src="/assets/home/book-promo.jpg" alt="كتاب تحدي القراءة" loading="lazy" className="w-full rounded-2xl" />
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <section className="mx-auto max-w-7xl px-4 pb-14">
        <SectionHeader title="ماذا يقول أولياء الأمور والطلاب ؟" />
        <Testimonials items={reviews.length ? reviews.map((r) => ({ name: r.parentName, sub: r.region, text: r.text })) : testimonials} />
        <div className="text-center mt-5"><Link to="/reviews" className="font-black text-brand-pink">كل آراء الأولياء ←</Link></div>
      </section>

      <CtaBanner title="هل أنت مستعد لبدء رحلة طفلك ؟" subtitle="انضم إلى أكاديمية تحدي اليوم، وامنح طفلك تجربة تعلم ممتعة وأكثر إشراقاً." />
    </div>
  );
}

function PhotoCard({ photo, title, tag, tagColor, items, cta }: {
  photo: string; title: string; tag: string; tagColor: string; items: string[];
  cta: { to: string; label: string; cls: string };
}) {
  return (
    <div className="group bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-card transition overflow-hidden grid grid-cols-[1.05fr_1fr] items-stretch">
      <div className="p-6 flex flex-col">
        <h3 className="text-3xl font-black text-brand-navy">{title}</h3>
        <p className={`font-bold mt-1 ${tagColor}`}>{tag}</p>
        <ul className="mt-4 space-y-2 text-sm flex-1">{items.map((t) => <CheckItem key={t}>{t}</CheckItem>)}</ul>
        <Link to={cta.to} className={`${cta.cls} mt-4 text-sm self-start`}>{cta.label}</Link>
      </div>
      <div className="overflow-hidden"><img src={photo} alt={title} loading="lazy" decoding="async" className="w-full h-full object-cover transition duration-700 group-hover:scale-105" /></div>
    </div>
  );
}
