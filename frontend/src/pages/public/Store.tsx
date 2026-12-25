import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { money, useCart } from '../../cart';
import { BannerHero } from '../../components/marketing';
import { api } from '../../api';
import { picSet } from '../../pic';

function Product({ p }: { p: any }) {
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const inCart = cart.lines.find((l) => l.productId === p.id)?.qty || 0;
  const out = p.stock <= 0;
  const add = () => { cart.add(p); setAdded(true); setTimeout(() => setAdded(false), 1400); };
  return (
    <div className="group card p-3 text-center hover:-translate-y-1 hover:shadow-card transition flex flex-col">
      <div className="rounded-2xl overflow-hidden bg-slate-50 mb-2 aspect-[5/6]">
        <img {...picSet(p.image, '240px')} alt={p.title} loading="lazy" decoding="async" className="w-full h-full object-contain transition duration-500 group-hover:scale-105" />
      </div>
      <div className="font-black text-brand-ink text-sm leading-snug min-h-[2.4rem]">{p.title}</div>
      {p.ageRange && <div className="text-xs text-slate-500 mt-1">{p.ageRange}</div>}
      <div className="text-brand-pink font-black text-lg mt-2">{money(p.price, p.currency || 'د.ت')}</div>
      {p.stock > 0 && p.stock <= 5 && <div className="text-[11px] text-amber-600 font-bold">بقي {p.stock} فقط</div>}
      <button onClick={add} disabled={out} className={`btn mt-auto text-sm w-full disabled:opacity-50 ${added ? 'bg-brand-green text-white' : 'btn-pink'}`}>
        {out ? 'نفدت الكمية' : added ? '✓ أُضيف للسلة' : inCart ? `🛒 في السلة (${inCart}) +1` : '🛒 إضافة إلى السلة'}
      </button>
    </div>
  );
}

function Shelf({ id, title, subtitle, items }: { id: string; title: string; subtitle?: string; items: any[] }) {
  return (
    <section id={id} className="mb-12 scroll-mt-24">
      <div className="flex items-end justify-between mb-5">
        <div>
          <h2 className="text-2xl font-black text-brand-pink">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <span className="text-xs font-bold text-slate-400">{items.length} منتج</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {items.map((p, i) => <Product key={i} p={p} />)}
      </div>
    </section>
  );
}

const categories = [
  { t: 'الكتب التعليمية', sub: 'سلسلة تحدي القراءة وكتب التمارين', emoji: '📚', color: 'from-pink-100 to-pink-50', id: 'books' },
  { t: 'المعلقات التعليمية', sub: 'للغرفة والمنزل', emoji: '🖼️', color: 'from-blue-100 to-blue-50', id: 'posters' },
  { t: 'البطاقات التعليمية', sub: 'حروف وكلمات وصور', emoji: '🃏', color: 'from-green-100 to-green-50', id: 'cards' },
];

export default function Store() {
  const cart = useCart();
  const [products, setProducts] = useState<any[]>([]);
  useEffect(() => { api.get('/products/public').then((r) => setProducts(r.data)).catch(() => {}); }, []);
  const byCat = (c: string) => products.filter((p) => p.category === c);
  const books = byCat('BOOK'), posters = byCat('POSTER'), cards = byCat('CARD'), other = byCat('OTHER');

  return (
    <div className="overflow-hidden">
      <BannerHero left="/assets/heroes/store-l.jpg" right="/assets/heroes/store-r.jpg" tone="dark"
        title="متجر دمدوم التعليمي"
        subtitle="كتب • معلقات • بطاقات تعليمية"
        desc="رحلة ممتعة في عالم الحروف والقراءة">
          <div className="mt-5 flex flex-wrap gap-2 justify-center">
            <span className="chip bg-white/90 shadow-soft text-brand-blue text-sm font-bold">🚚 شحن سريع</span>
            <span className="chip bg-white/90 shadow-soft text-brand-green text-sm font-bold">💵 الدفع عند الاستلام</span>
            <span className="chip bg-white/90 shadow-soft text-amber-600 text-sm font-bold">🎁 منتجات أصلية</span>
            <span className="chip bg-white/90 shadow-soft text-brand-pink text-sm font-bold">👶 مناسبة للأطفال</span>
          </div>
      </BannerHero>
    <div className="mx-auto max-w-7xl px-4 py-12">
      {/* Categories */}
      <div className="grid md:grid-cols-3 gap-4 mb-10">
        {categories.map((c) => (
          <a key={c.t} href={`#${c.id}`} className={`rounded-3xl p-5 bg-gradient-to-l ${c.color} shadow-soft flex items-center gap-4 hover:-translate-y-0.5 transition`}>
            <div className="text-4xl">{c.emoji}</div>
            <div className="flex-1">
              <div className="font-black text-brand-ink">{c.t}</div>
              <div className="text-xs text-slate-500">{c.sub}</div>
            </div>
            <span className="btn-pink text-xs py-1.5 px-3">تصفح ←</span>
          </a>
        ))}
      </div>

      {products.length === 0 && <div className="card text-center text-slate-400 py-10">جاري تحميل المنتجات…</div>}
      {books.length > 0 && <Shelf id="books" title="الكتب التعليمية" subtitle="سلسلة متكاملة لتنمية مهارات القراءة والكتابة" items={books} />}
      {posters.length > 0 && <Shelf id="posters" title="المعلقات التعليمية" subtitle="معلقات عالية الجودة لتعليم الحروف والقراءة بطريقة ممتعة" items={posters} />}
      {cards.length > 0 && <Shelf id="cards" title="البطاقات التعليمية" subtitle="مجموعة بطاقات ملونة وممتعة لتعلم الحروف والكلمات" items={cards} />}
      {other.length > 0 && <Shelf id="other" title="منتجات أخرى" items={other} />}

      {/* trust bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[['🚚', 'توصيل لكل الولايات'], ['💵', 'الدفع عند الاستلام'], ['🎁', 'منتجات أصلية'], ['📦', 'تتبّع طلبك بسهولة']].map(([e, t]) => (
          <div key={t} className="card text-center py-4"><div className="text-2xl">{e}</div><div className="font-bold text-sm text-slate-700 mt-1">{t}</div></div>
        ))}
      </div>

      <div className="rounded-3xl bg-gradient-to-l from-pink-500 to-rose-400 text-white p-8 text-center">
        <h2 className="text-2xl md:text-3xl font-black">اجعل التعلم جزءاً من يومهم !</h2>
        <p className="mt-2 opacity-90">منتجات تعليمية مبتكرة من عالم دمدوم</p>
        <div className="flex flex-wrap gap-3 justify-center mt-5">
          <a href="#books" className="btn bg-white text-brand-pink">تسوق الآن ←</a>
          <Link to="/store/orders" className="btn bg-white/20 text-white">📦 تتبّع طلبي</Link>
        </div>
      </div>
    </div>

    {/* floating cart bar */}
    {cart.count > 0 && (
      <div className="fixed bottom-4 inset-x-0 z-30 px-4 pointer-events-none">
        <Link to="/store/cart" className="pointer-events-auto mx-auto max-w-md flex items-center gap-3 rounded-full bg-brand-navy text-white shadow-card px-5 py-3 game-pop">
          <span className="relative text-2xl">🛒<span className="absolute -top-2 -left-2 bg-brand-pink text-[11px] font-black rounded-full w-5 h-5 grid place-items-center">{cart.count}</span></span>
          <span className="font-bold flex-1">{money(cart.subtotal)}</span>
          <span className="font-black">إتمام الطلب ←</span>
        </Link>
      </div>
    )}
    </div>
  );
}
