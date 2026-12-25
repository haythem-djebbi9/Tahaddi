import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { GOVERNORATES, money, useCart } from '../../cart';
import { OrderLines, OrderTimeline } from '../../components/OrderUi';
import { picSet } from '../../pic';

export default function Cart() {
  const cart = useCart();
  const { user } = useAuth();
  const [cfg, setCfg] = useState({ deliveryFee: 7, freeDeliveryFrom: 100 });
  const [form, setForm] = useState({ customerName: '', phone: '', email: '', governorate: '', city: '', address: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [order, setOrder] = useState<any>(null);
  // approved partners: discount on books + order for one of their groups
  const [pct, setPct] = useState(0);
  const [groups, setGroups] = useState<any[]>([]);
  const [groupId, setGroupId] = useState('');

  useEffect(() => { api.get('/orders/config').then((r) => setCfg(r.data)).catch(() => {}); }, []);
  useEffect(() => {
    if (user?.role !== 'PARTNER') return;
    api.get('/partners/me').then((r) => setPct(r.data.profile.status === 'APPROVED' ? r.data.profile.discountPercent : 0)).catch(() => {});
    api.get('/partners/groups').then((r) => setGroups(r.data)).catch(() => {});
  }, [user]);
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, customerName: f.customerName || user.fullName || '', email: f.email || (user.email?.includes('@') ? user.email : '') }));
  }, [user]);
  // refresh prices / stock so the cart never shows stale data
  useEffect(() => {
    api.get('/products/public').then((r) => {
      for (const l of cart.lines) {
        const p = r.data.find((x: any) => x.id === l.productId);
        if (!p) cart.remove(l.productId);
      }
    }).catch(() => {});
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const discount = Math.round(cart.subtotal * pct * 10) / 1000;
  const net = cart.subtotal - discount;
  const delivery = net >= cfg.freeDeliveryFrom ? 0 : cfg.deliveryFee;
  const missing = cfg.freeDeliveryFrom - net;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const { data } = await api.post('/orders', { ...form, email: form.email || undefined, groupId: groupId || undefined, items: cart.lines.map((l) => ({ productId: l.productId, qty: l.qty })) });
      setOrder(data);
      cart.clear();
      window.scrollTo(0, 0);
    } catch (e: any) {
      setErr([].concat(e?.response?.data?.message || 'تعذّر إرسال الطلب، حاول مرة أخرى').join(' • '));
    } finally { setBusy(false); }
  };

  // ---------- confirmation ----------
  if (order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="card text-center">
          <div className="text-6xl game-pop">🎉</div>
          <h1 className="text-2xl md:text-3xl font-black text-brand-ink mt-2">شكراً {order.customerName}! تم استلام طلبك</h1>
          <p className="text-slate-600 mt-2">سنتصل بك على الرقم <b dir="ltr">{order.phone}</b> لتأكيد الطلب قبل التوصيل.</p>
          <div className="inline-block mt-4 rounded-2xl bg-pink-50 px-6 py-3">
            <div className="text-xs text-slate-500 font-bold">رقم الطلب</div>
            <div className="text-3xl font-black text-brand-pink tracking-wider" dir="ltr">{order.number}</div>
          </div>
          <div className="mt-6"><OrderTimeline status={order.status} /></div>
        </div>
        <div className="card mt-4"><OrderLines order={order} /></div>
        <div className="flex flex-wrap gap-3 justify-center mt-6">
          <Link to={`/store/orders?number=${order.number}`} className="btn-blue">تتبّع طلبي</Link>
          <Link to="/store" className="btn-ghost">مواصلة التسوق</Link>
        </div>
      </div>
    );
  }

  // ---------- empty ----------
  if (!cart.lines.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="text-7xl">🛒</div>
        <h1 className="text-2xl font-black text-brand-ink mt-3">سلتك فارغة</h1>
        <p className="text-slate-500 mt-1">اختر كتباً ومعلقات وبطاقات تعليمية لطفلك من المتجر.</p>
        <div className="flex gap-3 justify-center mt-6">
          <Link to="/store" className="btn-pink">تصفّح المتجر ←</Link>
          <Link to="/store/orders" className="btn-ghost">تتبّع طلب سابق</Link>
        </div>
      </div>
    );
  }

  // ---------- cart + order form ----------
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-black text-brand-ink mb-1">إتمام الطلب</h1>
      <p className="text-slate-500 mb-6">💵 الدفع نقداً عند الاستلام — لا حاجة لبطاقة بنكية.</p>
      <div className="grid lg:grid-cols-5 gap-6">
        {/* form */}
        <form onSubmit={submit} className="lg:col-span-3 card space-y-4 order-2 lg:order-1">
          <h2 className="font-black text-brand-ink text-lg">① معلومات التوصيل</h2>
          {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="label">الاسم واللقب *</label><input className="input" required minLength={3} value={form.customerName} onChange={(e) => set('customerName', e.target.value)} /></div>
            <div><label className="label">رقم الهاتف *</label><input className="input" dir="ltr" required inputMode="tel" pattern="\+?[0-9 ]{8,15}" title="8 أرقام على الأقل" placeholder="20 123 456" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">الولاية *</label>
              <select className="input" required value={form.governorate} onChange={(e) => set('governorate', e.target.value)}>
                <option value="">— اختر —</option>
                {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div><label className="label">المدينة / المعتمدية *</label><input className="input" required minLength={2} value={form.city} onChange={(e) => set('city', e.target.value)} /></div>
          </div>
          <div><label className="label">العنوان بالتفصيل *</label><textarea className="input" rows={2} required minLength={5} placeholder="الشارع، رقم المنزل، علامة مميزة…" value={form.address} onChange={(e) => set('address', e.target.value)} /></div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="label">البريد الإلكتروني (اختياري)</label><input className="input" dir="ltr" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></div>
            <div><label className="label">ملاحظة (اختياري)</label><input className="input" maxLength={500} placeholder="مثال: الاتصال بعد الخامسة" value={form.notes} onChange={(e) => set('notes', e.target.value)} /></div>
          </div>
          {groups.length > 0 && (
            <div className="rounded-2xl bg-blue-50 p-3">
              <label className="label">👥 الطلب لمجموعة (اختياري)</label>
              <select className="input" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">— طلب عام —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.emoji} {g.name} ({g.members} تلميذ)</option>)}
              </select>
            </div>
          )}
          <button disabled={busy} className="btn-pink w-full text-lg">{busy ? 'يرسل…' : `✓ تأكيد الطلب — ${money(net + delivery)}`}</button>
          <p className="text-xs text-slate-400 text-center">بالضغط على «تأكيد الطلب» نتصل بك لتأكيده قبل الشحن.{!user && <> لديك حساب؟ <Link to="/login" className="text-brand-blue font-bold">سجّل الدخول</Link> لتجد طلباتك في حسابك.</>}</p>
        </form>

        {/* summary */}
        <div className="lg:col-span-2 order-1 lg:order-2">
          <div className="card lg:sticky lg:top-24">
            <h2 className="font-black text-brand-ink text-lg mb-2">② سلتك ({cart.count})</h2>
            <div className="divide-y divide-slate-100">
              {cart.lines.map((l) => (
                <div key={l.productId} className="flex items-center gap-3 py-3">
                  {l.image ? <img loading="lazy" decoding="async" {...picSet(l.image, '56px')} alt="" className="w-14 h-14 rounded-xl object-contain bg-slate-50" /> : <span className="w-14 h-14 rounded-xl bg-slate-100 grid place-items-center">📚</span>}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-brand-ink truncate">{l.title}</div>
                    <div className="text-xs text-slate-400">{money(l.price, l.currency)}</div>
                    <div className="flex items-center gap-1 mt-1">
                      <button type="button" onClick={() => l.qty > 1 ? cart.setQty(l.productId, l.qty - 1) : cart.remove(l.productId)} className="w-7 h-7 rounded-full bg-slate-100 font-black">−</button>
                      <span className="w-7 text-center font-black text-sm">{l.qty}</span>
                      <button type="button" onClick={() => cart.setQty(l.productId, l.qty + 1)} disabled={l.qty >= Math.min(20, l.stock || 20)} className="w-7 h-7 rounded-full bg-slate-100 font-black disabled:opacity-30">+</button>
                      <button type="button" onClick={() => cart.remove(l.productId)} className="text-xs text-red-400 mr-2">حذف</button>
                    </div>
                  </div>
                  <div className="text-sm font-black">{money(l.price * l.qty, l.currency)}</div>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-100 mt-2 pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-500"><span>المجموع الفرعي</span><span>{money(cart.subtotal)}</span></div>
              {pct > 0 && <div className="flex justify-between text-emerald-700 font-bold"><span>🤝 تخفيض الشريك ({pct}%)</span><span>- {money(discount)}</span></div>}
              <div className="flex justify-between text-slate-500"><span>التوصيل</span><span>{delivery ? money(delivery) : 'مجاني 🎉'}</span></div>
              {missing > 0 && <div className="text-xs bg-amber-50 text-amber-700 rounded-lg px-2 py-1.5">أضف {money(missing)} لتحصل على توصيل مجاني 🚚</div>}
              <div className="flex justify-between font-black text-base text-brand-ink pt-1"><span>الإجمالي</span><span className="text-brand-pink">{money(net + delivery)}</span></div>
            </div>
            <Link to="/store" className="block text-center text-sm font-bold text-brand-blue mt-3">+ إضافة منتجات أخرى</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
