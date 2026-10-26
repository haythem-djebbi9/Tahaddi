import { useEffect, useState } from 'react';
import { api } from '../../api';

function Product({ p }: { p: any }) {
  const [added, setAdded] = useState(false);
  return (
    <div className="card p-3 text-center hover:-translate-y-1 transition flex flex-col">
      <div className="rounded-2xl overflow-hidden bg-slate-50 mb-2">
        <img src={p.image} alt={p.title} loading="lazy" className="w-full h-40 object-contain" />
      </div>
      <div className="font-black text-brand-ink text-sm leading-snug min-h-[2.4rem]">{p.title}</div>
      {p.ageRange && <div className="text-xs text-slate-500 mt-1">{p.ageRange}</div>}
      <div className="text-brand-pink font-black text-lg mt-2">{Number(p.price).toFixed(3)} {p.currency || 'د.ت'}</div>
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
  const [products, setProducts] = useState<any[]>([]);
  useEffect(() => { api.get('/products/public').then((r) => setProducts(r.data)).catch(() => {}); }, []);
  const byCat = (c: string) => products.filter((p) => p.category === c);
  const books = byCat('BOOK'), posters = byCat('POSTER'), cards = byCat('CARD'), other = byCat('OTHER');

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

      {products.length === 0 && <div className="card text-center text-slate-400 py-10">جاري تحميل المنتجات…</div>}
      {books.length > 0 && <Shelf title="الكتب التعليمية" subtitle="سلسلة متكاملة لتنمية مهارات القراءة والكتابة" items={books} />}
      {posters.length > 0 && <Shelf title="المعلقات التعليمية" subtitle="معلقات عالية الجودة لتعليم الحروف والقراءة بطريقة ممتعة" items={posters} />}
      {cards.length > 0 && <Shelf title="البطاقات التعليمية" subtitle="مجموعة بطاقات ملونة وممتعة لتعلم الحروف والكلمات" items={cards} />}
      {other.length > 0 && <Shelf title="منتجات أخرى" items={other} />}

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
