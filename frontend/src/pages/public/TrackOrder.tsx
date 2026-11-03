import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { money } from '../../cart';
import { OrderLines, OrderTimeline, StatusBadge } from '../../components/OrderUi';

export default function TrackOrder() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [number, setNumber] = useState(params.get('number') || '');
  const [phone, setPhone] = useState('');
  const [found, setFound] = useState<any>(null);
  const [err, setErr] = useState('');
  const [mine, setMine] = useState<any[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => { if (user) api.get('/orders/mine').then((r) => setMine(r.data)).catch(() => {}); }, [user]);

  const track = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setFound(null);
    try {
      const { data } = await api.get('/orders/track', { params: { number, phone } });
      setFound(data);
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'لم نجد هذا الطلب');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-black text-brand-ink">📦 تتبّع طلبي</h1>
      <p className="text-slate-500 mt-1 mb-6">اكتب رقم الطلب ورقم الهاتف الذي استعملته عند الطلب.</p>

      <form onSubmit={track} className="card grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
        <div><label className="label">رقم الطلب</label><input className="input" dir="ltr" placeholder="TH-1001" required value={number} onChange={(e) => setNumber(e.target.value)} /></div>
        <div><label className="label">رقم الهاتف</label><input className="input" dir="ltr" required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <button className="btn-pink">بحث</button>
      </form>
      {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold mt-3">{err}</div>}

      {found && (
        <div className="card mt-4 space-y-4 game-pop">
          <div className="flex items-center justify-between">
            <div className="font-black text-brand-ink text-lg" dir="ltr">{found.number}</div>
            <StatusBadge status={found.status} />
          </div>
          <OrderTimeline status={found.status} />
          {found.adminNote && <div className="bg-blue-50 text-blue-800 rounded-xl p-3 text-sm">💬 {found.adminNote}</div>}
          <OrderLines order={found} />
        </div>
      )}

      {user && (
        <div className="mt-10">
          <h2 className="text-xl font-black text-brand-ink mb-3">طلباتي</h2>
          {mine.length === 0 ? (
            <div className="card text-center text-slate-400">لا طلبات مرتبطة بحسابك بعد. <Link to="/store" className="text-brand-pink font-bold">تسوّق الآن</Link></div>
          ) : (
            <div className="space-y-3">
              {mine.map((o) => (
                <div key={o.id} className="card">
                  <button onClick={() => setOpenId(openId === o.id ? null : o.id)} className="w-full flex items-center gap-3 text-right">
                    <span className="font-black text-brand-ink" dir="ltr">{o.number}</span>
                    <span className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleDateString('ar-TN')}</span>
                    <span className="text-sm font-black text-brand-pink mr-auto">{money(o.total, o.currency)}</span>
                    <StatusBadge status={o.status} />
                  </button>
                  {openId === o.id && <div className="mt-4 space-y-4"><OrderTimeline status={o.status} /><OrderLines order={o} /></div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
