import { money, ORDER_FLOW, ORDER_STATUS } from '../cart';
import { picSet } from '../pic';

export function StatusBadge({ status }: { status: string }) {
  const s = ORDER_STATUS[status] || ORDER_STATUS.NEW;
  return <span className={`chip text-xs ${s.cls}`}>{s.emoji} {s.label}</span>;
}

/** NEW → CONFIRMED → SHIPPED → DELIVERED, with the current step highlighted. */
export function OrderTimeline({ status }: { status: string }) {
  if (status === 'CANCELLED') return <div className="rounded-2xl bg-slate-100 text-slate-600 p-3 text-sm font-bold text-center">✕ تم إلغاء هذا الطلب</div>;
  const at = ORDER_FLOW.indexOf(status);
  return (
    <div className="flex items-start">
      {ORDER_FLOW.map((s, i) => (
        <div key={s} className="flex-1 flex flex-col items-center text-center relative">
          {i > 0 && <span className={`absolute top-4 right-1/2 w-full h-1 -z-0 ${i <= at ? 'bg-emerald-400' : 'bg-slate-200'}`} />}
          <span className={`relative z-10 w-9 h-9 rounded-full grid place-items-center text-sm font-black ${i <= at ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'} ${i === at ? 'ring-4 ring-emerald-100' : ''}`}>
            {i < at ? '✓' : ORDER_STATUS[s].emoji}
          </span>
          <span className={`text-[11px] mt-1 font-bold ${i <= at ? 'text-emerald-700' : 'text-slate-400'}`}>{ORDER_STATUS[s].label}</span>
        </div>
      ))}
    </div>
  );
}

export function OrderLines({ order }: { order: any }) {
  return (
    <div>
      <div className="divide-y divide-slate-100">
        {order.items.map((it: any) => (
          <div key={it.productId} className="flex items-center gap-3 py-2">
            {it.image ? <img loading="lazy" decoding="async" {...picSet(it.image, '48px')} alt="" className="w-12 h-12 rounded-xl object-contain bg-slate-50" /> : <span className="w-12 h-12 rounded-xl bg-slate-100 grid place-items-center">📚</span>}
            <div className="flex-1 text-sm font-bold text-brand-ink">{it.title}<div className="text-xs text-slate-400 font-normal">{it.qty} × {money(it.price, order.currency)}</div></div>
            <div className="text-sm font-black">{money(it.lineTotal, order.currency)}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-100 mt-2 pt-2 space-y-1 text-sm">
        <div className="flex justify-between text-slate-500"><span>المجموع الفرعي</span><span>{money(order.subtotal, order.currency)}</span></div>
        {Number(order.discount) > 0 && <div className="flex justify-between text-emerald-700 font-bold"><span>🤝 تخفيض الشريك ({order.discountPercent}%)</span><span>- {money(order.discount, order.currency)}</span></div>}
        {order.groupName && <div className="flex justify-between text-brand-blue"><span>👥 للمجموعة</span><span>{order.groupName}</span></div>}
        <div className="flex justify-between text-slate-500"><span>التوصيل</span><span>{Number(order.deliveryFee) ? money(order.deliveryFee, order.currency) : 'مجاني 🎉'}</span></div>
        <div className="flex justify-between font-black text-brand-ink text-base"><span>الإجمالي (عند الاستلام)</span><span className="text-brand-pink">{money(order.total, order.currency)}</span></div>
      </div>
    </div>
  );
}
