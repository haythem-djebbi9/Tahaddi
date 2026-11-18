import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, PARTNER_KINDS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { money } from '../../cart';

const ST: Record<string, { label: string; cls: string }> = {
  PENDING: { label: '⏳ قيد المراجعة', cls: 'bg-amber-100 text-amber-700' },
  APPROVED: { label: '✓ معتمد', cls: 'bg-emerald-100 text-emerald-700' },
  SUSPENDED: { label: '⛔ موقوف', cls: 'bg-slate-200 text-slate-600' },
};

export default function AdminPartners() {
  const nav = useNavigate();
  const [status, setStatus] = useState('PENDING');
  const [list, setList] = useState<any[]>([]);
  const load = () => api.get('/partners/admin/all', { params: { status: status || undefined } }).then((r) => setList(r.data));
  useEffect(() => { load(); }, [status]);

  return (
    <DashboardShell title="الشركاء" accent="purple"
      right={<button onClick={() => nav('/admin')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← لوحة الإدارة</button>}>
      <div className="flex flex-wrap gap-2 mb-5">
        {[['PENDING', 'قيد المراجعة'], ['APPROVED', 'المعتمدون'], ['SUSPENDED', 'الموقوفون'], ['', 'الكل']].map(([k, v]) => (
          <button key={k} onClick={() => setStatus(k)} className={`px-4 py-1.5 rounded-full text-sm font-bold ${status === k ? 'bg-brand-purple text-white' : 'bg-white text-slate-600'}`}>{v}</button>
        ))}
      </div>
      {list.length === 0 ? <div className="card text-center text-slate-400 py-10">لا شركاء في هذه القائمة.</div> : (
        <div className="space-y-3">{list.map((p) => <PartnerRow key={p.id} p={p} onChanged={load} />)}</div>
      )}
    </DashboardShell>
  );
}

function PartnerRow({ p, onChanged }: { p: any; onChanged: () => void }) {
  const [discount, setDiscount] = useState(p.discountPercent);
  const [note, setNote] = useState(p.adminNote || '');
  const [busy, setBusy] = useState(false);
  const update = async (body: any) => { setBusy(true); try { await api.put(`/partners/admin/${p.id}`, body); onChanged(); } finally { setBusy(false); } };
  return (
    <div className="card">
      <div className="flex flex-wrap items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 grid place-items-center text-2xl">🏫</div>
        <div className="flex-1 min-w-[220px]">
          <div className="flex items-center gap-2 flex-wrap"><span className="font-black text-brand-navy text-lg">{p.organization}</span><span className={`chip text-xs ${ST[p.status].cls}`}>{ST[p.status].label}</span></div>
          <div className="text-sm text-slate-500">{PARTNER_KINDS[p.kind]} • 📍 {p.region}{p.city && ` — ${p.city}`} • منذ {new Date(p.createdAt).toLocaleDateString('ar-TN')}</div>
          <div className="text-sm text-slate-600 mt-1">👤 {p.user?.fullName} • ✉️ <span dir="ltr">{p.user?.email}</span>{p.user?.phone && <> • 📞 <a href={`tel:${p.user.phone}`} className="text-brand-blue" dir="ltr">{p.user.phone}</a></>}</div>
          {p.bio && <p className="text-sm text-slate-500 mt-2 bg-slate-50 rounded-xl p-2">{p.bio}</p>}
        </div>
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          {[['👥', p.stats.groups, 'مجموعات'], ['🧒', p.stats.students, 'تلاميذ'], ['🎬', p.stats.courses, 'دورات'], ['🧾', money(p.stats.spent), 'مشتريات']].map(([e, v, l]) => (
            <div key={l as string} className="bg-slate-50 rounded-xl px-2 py-1.5"><div>{e}</div><div className="font-black text-brand-ink">{v}</div><div className="text-slate-400">{l}</div></div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3 mt-4 border-t border-slate-100 pt-3">
        <div><label className="label">تخفيض الكتب %</label><input type="number" min={0} max={60} className="input w-24" value={discount} onChange={(e) => setDiscount(+e.target.value)} /></div>
        <div className="flex-1 min-w-[200px]"><label className="label">ملاحظة الإدارة</label><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
        {p.status !== 'APPROVED' && <button disabled={busy} onClick={() => update({ status: 'APPROVED', discountPercent: discount, adminNote: note })} className="btn bg-brand-green text-white text-sm">✓ اعتماد</button>}
        {p.status === 'APPROVED' && <button disabled={busy} onClick={() => update({ discountPercent: discount, adminNote: note })} className="btn-blue text-sm">حفظ</button>}
        {p.status !== 'SUSPENDED' && <button disabled={busy} onClick={() => confirm('إيقاف هذا الشريك؟ تختفي مجموعاته عن التلاميذ الجدد.') && update({ status: 'SUSPENDED', adminNote: note })} className="btn-ghost text-sm text-red-500">⛔ إيقاف</button>}
      </div>
    </div>
  );
}
