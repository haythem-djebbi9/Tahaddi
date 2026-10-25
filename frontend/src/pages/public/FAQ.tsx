import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SectionHeader, HeroArt } from '../../components/marketing';

const categories = [
  { key: 'about', emoji: '🏫', label: 'عن الأكاديمية', color: 'bg-pink-50' },
  { key: 'programs', emoji: '📘', label: 'البرامج التعليمية', color: 'bg-blue-50' },
  { key: 'platform', emoji: '💻', label: 'المنصة الرقمية', color: 'bg-purple-50' },
  { key: 'store', emoji: '🃏', label: 'الكتب والبطاقات', color: 'bg-green-50' },
  { key: 'payment', emoji: '👛', label: 'الاشتراك والدفع', color: 'bg-amber-50' },
  { key: 'parents', emoji: '👨‍👩‍👧', label: 'للأولياء', color: 'bg-rose-50' },
  { key: 'teachers', emoji: '🧑‍🏫', label: 'للمعلمين', color: 'bg-sky-50' },
];

const faqs: Record<string, { q: string; a: string }[]> = {
  about: [
    { q: 'ما هي أكاديمية تحدي للأطفال ؟', a: 'أكاديمية تحدي للأطفال هي منصة تعليمية متكاملة تهدف إلى جعل التعلم تجربة ممتعة ومفيدة، من خلال شخصيات محبوبة مثل «دمدوم»، وبرامج تعليمية مبتكرة، وكتب ومعلقات وبطاقات تعليمية عالية الجودة، في عالم يجمع بين اللعب والمعرفة.' },
    { q: 'ما الفئة العمرية المستهدفة ؟', a: 'برامجنا ومحتوانا مصممة للأطفال من سن 4 إلى 12 سنة، مع تدرّج في المستويات يناسب كل مرحلة عمرية.' },
    { q: 'ما الذي يميز أكاديمية تحدي عن غيرها ؟', a: 'نجمع بين المحتوى التربوي المعتمد والتجربة الرقمية التفاعلية والمنتجات التعليمية الملموسة، في بيئة آمنة وممتعة تحفّز الطفل على الاستمرار.' },
    { q: 'ما هي رؤية ورسالة الأكاديمية ؟', a: 'رؤيتنا أن نكون المنصة التعليمية الأولى للأطفال في العالم العربي، ورسالتنا تقديم محتوى تعليمي مبتكر وممتع يساعد الأطفال على التعلم بسهولة وبناء مهاراتهم بثقة وسعادة.' },
    { q: 'هل المحتوى مبني على منهج معتمد ؟', a: 'نعم، يُصمم المحتوى بناءً على أسس تربوية وعلمية ويُراجع من قبل مختصين في تعليم الأطفال.' },
  ],
  programs: [
    { q: 'ما هي البرامج المتوفرة حالياً ؟', a: 'لدينا ثلاثة برامج: تنمية الذكاء والتركيز، تحدي القراءة، وتحدي الدماغ.' },
    { q: 'هل البرامج مناسبة للمبتدئين ؟', a: 'نعم، كل برنامج يبدأ بتقييم مستوى ثم مسار متدرّج يناسب المبتدئ والمتقدم.' },
    { q: 'هل تعتمد على اللعب والتفاعل ؟', a: 'بالتأكيد، التعلم باللعب هو جوهر برامجنا عبر ألعاب وأنشطة تفاعلية.' },
  ],
  platform: [
    { q: 'ما خطوات التسجيل في المنصة ؟', a: 'سجّل حساباً، اختر دور (ولي أمر/معلم/طالب)، ثم ابدأ رحلة التعلم مباشرة.' },
    { q: 'على أي أجهزة تعمل ؟', a: 'تعمل على الهاتف، الكمبيوتر اللوحي والكمبيوتر، وعلى جميع المتصفحات.' },
    { q: 'هل يمكن استخدام أكثر من حساب ؟', a: 'نعم، يمكن لولي الأمر ربط أكثر من طفل بحسابه ومتابعة كل منهم.' },
  ],
  store: [
    { q: 'هل المنتجات مطبوعة أم رقمية ؟', a: 'نوفر منتجات مطبوعة عالية الجودة (كتب، معلقات، بطاقات) إضافة إلى محتوى رقمي.' },
    { q: 'هل يمكن الشراء بشكل منفصل ؟', a: 'نعم، يمكنك شراء كل منتج على حدة أو ضمن باقات.' },
    { q: 'هل توصلون لجميع الدول العربية ؟', a: 'نعمل على توسيع التوصيل تدريجياً لمختلف الدول العربية.' },
  ],
  payment: [
    { q: 'ما طرق الدفع المتاحة ؟', a: 'نوفر وسائل دفع متعددة وآمنة حسب بلدك.' },
    { q: 'هل هناك اشتراك شهري أم سنوي ؟', a: 'تتوفر خطط شهرية وسنوية بأسعار مناسبة للعائلات.' },
    { q: 'هل يمكن استرداد المبلغ ؟', a: 'نعم، وفق سياسة الاسترجاع المعلنة خلال المدة المحددة.' },
  ],
  parents: [
    { q: 'كيف أختار البرنامج المناسب لطفلي ؟', a: 'يبدأ كل برنامج بتقييم يحدد المستوى المناسب، ويمكنك التواصل معنا للمساعدة.' },
    { q: 'من أي عمر يمكن البدء ؟', a: 'من سن 4 سنوات، مع محتوى مناسب لكل مرحلة.' },
    { q: 'هل تساعد البرامج في تحسين القراءة ؟', a: 'نعم، برنامج تحدي القراءة مصمم خصيصاً لتطوير مهارات القراءة والفهم.' },
  ],
  teachers: [
    { q: 'هل يمكن استخدام المنتجات في الصف ؟', a: 'نعم، المحتوى والأدوات مصممة للاستخدام داخل الصف أو عن بُعد.' },
    { q: 'هل توجد أسعار خاصة بالمدارس ؟', a: 'نعم، نوفر باقات ومزايا خاصة للمؤسسات التعليمية.' },
    { q: 'هل تقدمون تدريباً أو ورش عمل ؟', a: 'نعم، نوفر إرشادات وورش للمعلمين لتحقيق أفضل استفادة.' },
  ],
};

function Accordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="bg-white rounded-2xl shadow-soft overflow-hidden">
          <button onClick={() => setOpen(open === i ? -1 : i)}
            className="w-full flex items-center justify-between gap-3 p-4 text-right font-black text-brand-ink">
            <span>{it.q}</span>
            <span className={`shrink-0 w-7 h-7 grid place-items-center rounded-full ${open === i ? 'bg-brand-pink text-white' : 'bg-slate-100 text-slate-500'}`}>{open === i ? '−' : '+'}</span>
          </button>
          {open === i && <div className="px-4 pb-4 text-slate-600 leading-relaxed text-sm">{it.a}</div>}
        </div>
      ))}
    </div>
  );
}

export default function FAQ() {
  const [cat, setCat] = useState('about');
  const active = categories.find((c) => c.key === cat)!;

  return (
    <div className="overflow-hidden">
      <section className="relative bg-gradient-to-b from-sky-100 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black text-brand-pink">الأسئلة الشائعة</h1>
            <p className="mt-3 text-lg text-slate-600">كل ما تريد معرفته عن تحدي أكاديمي كيدز</p>
            <p className="mt-1 text-slate-500">إجابات واضحة ... لتجربة تعليمية أفضل !</p>
          </div>
          <HeroArt src="/assets/hero-faq.jpg" alt="الأسئلة الشائعة" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 -mt-6 relative z-10">
        <div className="flex flex-wrap gap-2 justify-center">
          {categories.map((c) => (
            <button key={c.key} onClick={() => setCat(c.key)}
              className={`rounded-2xl px-4 py-3 font-bold text-sm shadow-soft transition ${cat === c.key ? 'bg-brand-pink text-white' : `${c.color} text-slate-700`}`}>
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-3xl">{active.emoji}</span>
          <h2 className="text-2xl font-black text-brand-pink">{active.label}</h2>
        </div>
        <Accordion items={faqs[cat]} />
      </section>

      <section className="bg-gradient-to-b from-pink-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="أسئلة شائعة من مختلف الأقسام" />
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.slice(1).map((c) => (
              <button key={c.key} onClick={() => { setCat(c.key); window.scrollTo({ top: 300, behavior: 'smooth' }); }}
                className={`rounded-3xl p-5 text-right ${c.color} shadow-soft hover:-translate-y-1 transition`}>
                <div className="text-3xl mb-2">{c.emoji}</div>
                <div className="font-black text-brand-ink text-sm">{c.label}</div>
                <ul className="mt-2 space-y-1 text-xs text-slate-500">
                  {faqs[c.key].slice(0, 2).map((f, i) => <li key={i}>• {f.q}</li>)}
                </ul>
                <div className="text-brand-pink font-bold text-xs mt-2">عرض المزيد ←</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16">
        <div className="card bg-gradient-to-l from-pink-100 to-blue-100 text-center">
          <h2 className="text-2xl md:text-3xl font-black text-brand-ink">لم تجد إجابة على سؤالك ؟</h2>
          <p className="mt-2 text-slate-600">نحن هنا لمساعدتك دائماً ! تواصل معنا وسنكون سعداء بالرد على جميع استفساراتك.</p>
          <Link to="/contact" className="btn-pink mt-5">تواصل معنا الآن ←</Link>
        </div>
      </section>
    </div>
  );
}
