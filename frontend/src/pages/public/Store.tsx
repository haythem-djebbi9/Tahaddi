import { useState } from 'react';

const books = [
  { t: 'تحدي القراءة - المستوى الأول', age: '5 - 6 سنوات', price: '8.000', e: '📘' },
  { t: 'اكتب وأمرح - المستوى الأول', age: '5 - 6 سنوات', price: '8.000', e: '📗' },
  { t: 'تحدي القراءة - المستوى الثاني', age: '6 - 7 سنوات', price: '8.000', e: '📙' },
  { t: 'موسوعة الحروف الهجائية', age: '5 - 6 سنوات', price: '10.000', e: '📚' },
];
const posters = [
  { t: 'معلقة الحروف الهجائية', price: '5.000', e: '🔤' },
  { t: 'معلقة الحركات القصيرة', price: '5.000', e: '✏️' },
  { t: 'معلقة الحركات الطويلة', price: '5.000', e: '📝' },
  { t: 'معلقة التنوين', price: '5.000', e: '🅰️' },
];
const cards = [
  { t: 'بطاقات الحروف المصورة (1)', price: '6.000', e: '🃏' },
  { t: 'بطاقات الحروف المصورة (2)', price: '6.000', e: '🎴' },
  { t: 'بطاقات أشكال الحروف', price: '6.000', e: '🔡' },
  { t: 'بطاقات موضع الحرف', price: '6.000', e: '🎯' },
];

function Product({ p }: { p: any }) {
  const [added, setAdded] = useState(false);
  return (
    <div className="card text-center hover:-translate-y-1 transition">
      <div className="text-5xl mb-2">{p.e}</div>
      <div className="font-black text-brand-ink text-sm h-10">{p.t}</div>
      {p.age && <div className="text-xs text-slate-500 mt-1">{p.age}</div>}
      <div className="text-brand-pink font-black text-lg mt-2">{p.price} د.ت</div>
      <button
        onClick={() => setAdded(true)}
        className={`btn mt-3 text-sm w-full ${added ? 'bg-brand-green text-white' : 'btn-pink'}`}
      >
        {added ? '✓ أُضيف للسلة' : 'أضف إلى السلة'}
      </button>
    </div>
  );
}

function Shelf({ title, items }: { title: string; items: any[] }) {
  return (
    <section className="mb-12">
      <h2 className="text-2xl font-black text-brand-ink mb-5">{title}</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {items.map((p) => <Product key={p.t} p={p} />)}
      </div>
    </section>
  );
}

export default function Store() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="rounded-3xl bg-gradient-to-l from-pink-100 to-blue-100 p-6 md:p-8 mb-10 grid md:grid-cols-2 gap-6 items-center">
        <div className="text-center md:text-right">
          <h1 className="text-3xl md:text-4xl font-black text-brand-pink">متجر دمدوم التعليمي</h1>
          <p className="text-slate-600 mt-2">كتب • معلقات • بطاقات تعليمية — رحلة ممتعة في عالم الحروف والقراءة</p>
          <div className="flex flex-wrap gap-3 justify-center md:justify-start mt-4 text-sm font-bold">
            <span className="chip bg-white text-brand-blue">🚚 شحن سريع</span>
            <span className="chip bg-white text-brand-green">🔒 دفع آمن</span>
            <span className="chip bg-white text-amber-600">🎁 منتجات أصلية</span>
          </div>
        </div>
        <img src="/assets/hero-store.jpg" alt="متجر دمدوم" loading="lazy" className="w-full rounded-2xl shadow-card object-cover" style={{ objectPosition: 'left center' }} />
      </div>
      <Shelf title="الكتب التعليمية" items={books} />
      <Shelf title="المعلقات التعليمية" items={posters} />
      <Shelf title="البطاقات التعليمية" items={cards} />
    </div>
  );
}
