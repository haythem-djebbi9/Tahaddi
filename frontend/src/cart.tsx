import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type CartLine = { productId: string; title: string; price: number; image?: string; currency?: string; stock: number; qty: number };

type Cart = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (p: any, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const KEY = 'tahaddi.cart';
const CartCtx = createContext<Cart>(null as any);

function read(): CartLine[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(read);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* private mode */ } }, [lines]);

  const cap = (l: CartLine, q: number) => Math.max(1, Math.min(q, 20, l.stock || 20));
  const value: Cart = {
    lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    subtotal: Math.round(lines.reduce((s, l) => s + l.price * l.qty, 0) * 1000) / 1000,
    add: (p, qty = 1) => setLines((ls) => {
      const found = ls.find((l) => l.productId === p.id);
      if (found) return ls.map((l) => (l.productId === p.id ? { ...l, qty: cap(l, l.qty + qty) } : l));
      const line = { productId: p.id, title: p.title, price: Number(p.price), image: p.image, currency: p.currency, stock: p.stock, qty: 1 };
      return [...ls, { ...line, qty: cap(line, qty) }];
    }),
    setQty: (id, qty) => setLines((ls) => ls.map((l) => (l.productId === id ? { ...l, qty: cap(l, qty) } : l))),
    remove: (id) => setLines((ls) => ls.filter((l) => l.productId !== id)),
    clear: () => setLines([]),
  };
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);

export const money = (n: number, cur = 'د.ت') => `${Number(n).toFixed(3)} ${cur}`;

export const GOVERNORATES = [
  'تونس', 'أريانة', 'بن عروس', 'منوبة', 'نابل', 'زغوان', 'بنزرت', 'باجة', 'جندوبة', 'الكاف', 'سليانة', 'سوسة',
  'المنستير', 'المهدية', 'صفاقس', 'القيروان', 'القصرين', 'سيدي بوزيد', 'قابس', 'مدنين', 'تطاوين', 'قفصة', 'توزر', 'قبلي',
];

export const ORDER_STATUS: Record<string, { label: string; cls: string; emoji: string }> = {
  NEW: { label: 'جديد', cls: 'bg-amber-100 text-amber-700', emoji: '🆕' },
  CONFIRMED: { label: 'مؤكَّد', cls: 'bg-blue-100 text-blue-700', emoji: '✔️' },
  SHIPPED: { label: 'قيد التوصيل', cls: 'bg-violet-100 text-violet-700', emoji: '🚚' },
  DELIVERED: { label: 'تم التسليم', cls: 'bg-emerald-100 text-emerald-700', emoji: '🎁' },
  CANCELLED: { label: 'ملغى', cls: 'bg-slate-200 text-slate-600', emoji: '✕' },
};
export const ORDER_FLOW = ['NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED'];
