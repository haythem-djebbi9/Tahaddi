import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { money, ORDER_FLOW, ORDER_STATUS } from '../../cart';
import { OrderLines, OrderTimeline, StatusBadge } from '../../components/OrderUi';

const NEXT_LABEL: Record<string, string> = { NEW: '✔️ تأكيد الطلب', CONFIRMED: '🚚 تم الشحن', SHIPPED: '🎁 تم التسليم' };

export default function AdminOrders() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'NEW';
  const [q, setQ] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/orders/admin/all', { params: { status: status || undefined, q: q || undefined } })
      .then((r) => setOrders(r.data)).finally(() => setLoading(false));
    api.get('/orders/admin/stats').then((r) => setStats(r.data));
  };
  useEffect(() => { load(); }, [status]);

  const tabs = [...ORDER_FLOW, 'CANCELLED', ''];

  return (
    <DashboardShell title="طلبات المتجر" accent="purple"
      right={<div className="flex gap-2">
        <button onClick={() => nav('/admin/store')} className="bg-white/20 text-white rounded-full px-4 py-1.5 text-sm font-black">📚 الكتب والمنتجات</button>
        <button onClick={() => nav('/admin')} className="bg-white/20 text-white rounded-full px-3 py-1.5 text-sm font-bold">← لوحة الإدارة</button>
      </div>}>
      {/* stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
        {ORDER_FLOW.concat('CANCELLED').map((s) => (
          <button key={s} onClick={() => setParams({ status: s })} className={`card text-center py-4 hover:-translate-y-0.5 transition ${status === s ? 'ring-2 ring-brand-purple' : ''}`}>
            <div className="text-2xl">{ORDER_STATUS[s].emoji}</div>
            <div className="text-2xl font-black text-brand-ink">{stats?.byStatus?.[s] ?? '–'}</div>
            <div className="text-xs text-slate-500 font-bold">{ORDER_STATUS[s].label}</div>
          </button>
        ))}
        <div className="card text-center py-4 bg-emerald-50">
          <div className="text-2xl">💰</div>
          <div className="text-lg font-black text-emerald-700">{stats ? money(stats.revenue) : '–'}</div>
          <div className="text-xs text-slate-500 font-bold">مبيعات مُسلَّمة</div>
        </div>
      </div>

      {/* filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {tabs.map((s) => (
          <button key={s || 'all'} onClick={() => setParams({ status: s })}
            className={`px-4 py-1.5 rounded-full text-sm font-bold transition ${status === s ? 'bg-brand-purple text-white' : 'bg-white text-slate-600 hover:bg-purple-50'}`}>
            {s ? ORDER_STATUS[s].label : 'الكل'}{s && stats ? ` (${stats.byStatus[s]})` : ''}
          </button>
        ))}
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2 mr-auto">
          <input className="input py-2 w-56" placeholder="بحث: رقم، اسم أو هاتف" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn-ghost text-sm py-2">بحث</button>
        </form>
      </div>

      {loading ? <div className="card text-slate-400">تحميل…</div> : orders.length === 0 ? (
        <div className="card text-center text-slate-400 py-12">لا طلبات {status ? `بحالة «${ORDER_STATUS[status].label}»` : ''} حالياً.</div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => <OrderRow key={o.id} order={o} open={openId === o.id} onToggle={() => setOpenId(openId === o.id ? null : o.id)} onChanged={load} />)}
        </div>
      )}
    </DashboardShell>
  );
}

function OrderRow({ order: o, open, onToggle, onChanged }: { order: any; open: boolean; onToggle: () => void; onChanged: () => void }) {
  const [note, setNote] = useState(o.adminNote || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const at = ORDER_FLOW.indexOf(o.status);
  const next = at >= 0 ? ORDER_FLOW[at + 1] : undefined; // a cancelled order has no "next" step
  const count = o.items.reduce((s: number, it: any) => s + it.qty, 0);

  const update = async (body: any) => {
    setBusy(true); setErr('');
    try { await api.put(`/orders/admin/${o.id}`, body); onChanged(); }
    catch (e: any) { setErr([].concat(e?.response?.data?.message || 'تعذّر التحديث').join(' • ')); }
    finally { setBusy(false); }
  };

  return (
    <div className={`card p-0 overflow-hidden ${o.status === 'NEW' ? 'border-r-4 border-amber-400' : ''}`}>
      <button onClick={onToggle} className="w-full flex flex-wrap items-center gap-x-4 gap-y-1 p-4 text-right hover:bg-slate-50">
        <span className="font-black text-brand-ink" dir="ltr">{o.number}</span>
        <span className="font-bold text-slate-700">{o.customerName}</span>
        <span className="text-sm text-slate-500" dir="ltr">{o.phone}</span>
        <span className="text-sm text-slate-500">📍 {o.governorate}</span>
        <span className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleString('ar-TN', { dateStyle: 'short', timeStyle: 'short' })}</span>
        <span className="mr-auto text-sm text-slate-500">{count} قطعة</span>
        <span className="font-black text-brand-pink">{money(o.total, o.currency)}</span>
        <StatusBadge status={o.status} />
      </button>

      {open && (
        <div className="border-t border-slate-100 p-4 grid md:grid-cols-2 gap-5 bg-slate-50/40">
          <div className="space-y-3">
            <OrderTimeline status={o.status} />
            <div className="bg-white rounded-2xl border border-slate-100 p-3 text-sm space-y-1">
              <div className="font-black text-brand-ink mb-1">👤 العميل</div>
              <div>{o.customerName}</div>
              <div>📞 <a href={`tel:${o.phone}`} className="text-brand-blue font-bold" dir="ltr">{o.phone}</a></div>
              {o.email && <div>✉️ <span dir="ltr">{o.email}</span></div>}
              <div>📍 {o.governorate} — {o.city}</div>
              <div className="text-slate-600">{o.address}</div>
              {o.notes && <div className="bg-amber-50 text-amber-800 rounded-lg px-2 py-1 mt-1">📝 {o.notes}</div>}
              <div className="text-xs text-slate-400 pt-1">💵 الدفع عند الاستلام{o.userId ? ' • طلب من حساب مسجَّل' : ' • زائر'}</div>
            </div>
          </div>
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-100 p-3"><OrderLines order={o} /></div>
            <div className="bg-white rounded-2xl border border-slate-100 p-3 space-y-2">
              <label className="label">💬 ملاحظة للعميل (تظهر في صفحة التتبّع)</label>
              <div className="flex gap-2">
                <input className="input py-2 flex-1" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: التوصيل يوم الخميس" />
                <button onClick={() => update({ adminNote: note })} disabled={busy} className="btn-ghost text-sm py-2">حفظ</button>
              </div>
            </div>
            {err && <div className="bg-red-50 text-red-600 rounded-xl p-2 text-sm font-bold">{err}</div>}
            <div className="flex flex-wrap gap-2">
              {next && <button onClick={() => update({ status: next })} disabled={busy} className="btn-pink text-sm">{NEXT_LABEL[o.status]}</button>}
              {o.status !== 'CANCELLED' && o.status !== 'DELIVERED' && (
                <button onClick={() => confirm('إلغاء هذا الطلب؟ ستُعاد الكميات إلى المخزون.') && update({ status: 'CANCELLED' })} disabled={busy} className="btn-ghost text-sm text-red-500">✕ إلغاء الطلب</button>
              )}
              {o.status === 'CANCELLED' && <button onClick={() => update({ status: 'NEW' })} disabled={busy} className="btn-ghost text-sm">↺ إعادة فتح الطلب</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
