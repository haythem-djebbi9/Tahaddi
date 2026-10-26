import { useState } from 'react';

const A = '/assets/store';

// index 0 = rightmost (RTL), matching the template grid
const books = [
  { img: `${A}/book6.jpg`, t: 'موسوعة أصدقاء مكتبة دمدوم', sub: 'العمر: 5 - 6 سنوات', price: '10.000' },
  { img: `${A}/book5.jpg`, t: 'المستوى الثالث', sub: 'العمر: 5 - 6 سنوات', price: '8.000' },
  { img: `${A}/book4.jpg`, t: 'المستوى الثاني', sub: 'العمر: 5 - 6 سنوات', price: '8.000' },
  { img: `${A}/book3.jpg`, t: 'المستوى الثاني', sub: 'العمر: 5 - 6 سنوات', price: '8.000' },
  { img: `${A}/book2.jpg`, t: 'المستوى الأول', sub: 'العمر: 5 - 6 سنوات', price: '8.000' },
  { img: `${A}/book1.jpg`, t: 'المستوى الأول', sub: 'العمر: 5 - 6 سنوات', price: '8.000' },
];
const posters = [
  { img: `${A}/poster6.jpg`, t: 'معلقة الحروف الهجائية', price: '5.000' },
  { img: `${A}/poster5.jpg`, t: 'معلقة الأحرف القمرية والشمسية', price: '5.000' },
  { img: `${A}/poster4.jpg`, t: 'معلقة الحركات القصيرة', price: '5.000' },
  { img: `${A}/poster3.jpg`, t: 'معلقة الحركات الطويلة', price: '5.000' },
  { img: `${A}/poster2.jpg`, t: 'معلقة التنوين', price: '5.000' },
  { img: `${A}/poster1.jpg`, t: 'معلقة المقطع الساكن', price: '5.000' },
];
const cards = [
  { img: `${A}/card6.jpg`, t: 'بطاقات الحروف والكلمات المصورة (1)', price: '6.000' },
  { img: `${A}/card5.jpg`, t: 'بطاقات الحروف والكلمات المصورة (2)', price: '6.000' },
  { img: `${A}/card4.jpg`, t: 'بطاقات الحروف والكلمات المصورة (3)', price: '6.000' },
  { img: `${A}/card3.jpg`, t: 'بطاقات أشكال الحروف (1)', price: '6.000' },
  { img: `${A}/card2.jpg`, t: 'بطاقات أشكال الحروف (2)', price: '6.000' },
  { img: `${A}/card1.jpg`, t: 'بطاقات موضع الحرف', price: '6.000' },
];

function Product({ p }: { p: any }) {
  const [added, setAdded] = useState(false);
  return (
    <div className="card p-3 text-center hover:-translate-y-1 transition flex flex-col">
      <div className="rounded-2xl overflow-hidden bg-slate-50 mb-2">
        <img src={p.img} alt={p.t} loading="lazy" className="w-full h-40 object-contain" />
      </div>
      <div className="font-black text-brand-ink text-sm leading-snug min-h-[2.4rem]">{p.t}</div>
      {p.sub && <div className="text-xs text-slate-500 mt-1">{p.sub}</div>}
      <div className="text-brand-pink font-black text-lg mt-2">{p.price} د.ت</div>
      <button onClick={() => setAdded(true)} className={`btn mt-2 text-sm w-full ${added ? 'bg-brand-green text-white' : 'btn-pink'}`}>
        {added ? '✓ أُضيف للسلة' : '🛒 إضافة إلى السلة'}
      </button>
    </div>
  );
}

function Shelf({ title, subtitle, items }: { title: string; subtitle?: string; items: any[] }) {
  return (
    <section className="mb-12">
      <div className="flex items-end justify-between mb-5">
        <div>
          <h2 className="text-2xl font-black text-brand-pink">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <button className="btn-pink text-xs py-2 px-4">عرض الكل ←</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {items.map((p, i) => <Product key={i} p={p} />)}
      </div>
    </section>
  );
}

const categories = [
  { t: 'الكتب التعليمية', sub: 'سلسلة تحدي القراءة وكتب التمارين', emoji: '📚', color: 'from-pink-100 to-pink-50' },
  { t: 'المعلقات التعليمية', sub: 'للغرفة والمنزل', emoji: '🖼️', color: 'from-blue-100 to-blue-50' },
  { t: 'البطاقات التعليمية', sub: 'حروف وكلمات وصور', emoji: '🃏', color: 'from-green-100 to-green-50' },
];

export default function Store() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-l from-pink-100 to-blue-100 p-6 md:p-8 mb-8 grid md:grid-cols-2 gap-6 items-center">
        <div className="text-center md:text-right">
          <h1 className="text-3xl md:text-4xl font-black text-brand-pink">متجر دمدوم التعليمي</h1>
          <p className="text-slate-700 mt-2 font-bold">كتب • معلقات • بطاقات تعليمية</p>
          <p className="text-slate-600 mt-1 text-sm">رحلة ممتعة في عالم الحروف والقراءة</p>
          <div className="flex flex-wrap gap-2 justify-center md:justify-start mt-4 text-sm font-bold">
            <span className="chip bg-white text-brand-blue">🚚 شحن سريع</span>
            <span className="chip bg-white text-brand-green">🔒 دفع آمن</span>
            <span className="chip bg-white text-amber-600">🎁 منتجات أصلية</span>
            <span className="chip bg-white text-brand-pink">👶 مناسبة للأطفال</span>
          </div>
        </div>
        <img src="/assets/hero-store.jpg" alt="متجر دمدوم" loading="eager" className="w-full rounded-2xl shadow-card object-cover" style={{ objectPosition: 'left center' }} />
      </div>

      {/* Categories */}
      <div className="grid md:grid-cols-3 gap-4 mb-10">
        {categories.map((c) => (
          <div key={c.t} className={`rounded-3xl p-5 bg-gradient-to-l ${c.color} shadow-soft flex items-center gap-4`}>
            <div className="text-4xl">{c.emoji}</div>
            <div className="flex-1">
              <div className="font-black text-brand-ink">{c.t}</div>
              <div className="text-xs text-slate-500">{c.sub}</div>
            </div>
            <span className="btn-pink text-xs py-1.5 px-3">تصفح ←</span>
          </div>
        ))}
      </div>

      <Shelf title="الكتب التعليمية" subtitle="سلسلة متكاملة لتنمية مهارات القراءة والكتابة" items={books} />
      <Shelf title="المعلقات التعليمية" subtitle="معلقات عالية الجودة لتعليم الحروف والقراءة بطريقة ممتعة" items={posters} />
      <Shelf title="البطاقات التعليمية" subtitle="مجموعة بطاقات ملونة وممتعة لتعلم الحروف والكلمات" items={cards} />

      {/* trust bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[['🚚', 'شحن سريع'], ['🔒', 'دفع آمن'], ['🎁', 'منتجات أصلية'], ['⭐', 'مناسبة للأطفال']].map(([e, t]) => (
          <div key={t} className="card text-center py-4"><div className="text-2xl">{e}</div><div className="font-bold text-sm text-slate-700 mt-1">{t}</div></div>
        ))}
      </div>

      <div className="rounded-3xl bg-gradient-to-l from-pink-500 to-rose-400 text-white p-8 text-center">
        <h2 className="text-2xl md:text-3xl font-black">اجعل التعلم جزءاً من يومهم !</h2>
        <p className="mt-2 opacity-90">منتجات تعليمية مبتكرة من عالم دمدوم</p>
        <button className="btn bg-white text-brand-pink mt-5">تسوق الآن ←</button>
      </div>
    </div>
  );
}
