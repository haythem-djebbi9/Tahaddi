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
  const [view, setView] = useState<'partners' | 'students'>('partners');
  // everyone by default (applications waiting for approval come first); ?status=PENDING from the to-do list
  const [status, setStatus] = useState(new URLSearchParams(window.location.search).get('status') || '');
  const [list, setList] = useState<any[]>([]);
  const load = () => api.get('/partners/admin/all', { params: { status: status || undefined } }).then((r) => setList([...r.data].sort((a: any, b: any) => (a.status === 'PENDING' ? 0 : 1) - (b.status === 'PENDING' ? 0 : 1))));
  useEffect(() => { load(); }, [status]);

  return (
    <DashboardShell title="الشركاء" accent="purple">
      <div className="flex gap-2 mb-4">
        <button onClick={() => setView('partners')} className={`px-5 py-2 rounded-full font-black text-sm ${view === 'partners' ? 'bg-brand-navy text-white' : 'bg-white text-slate-600'}`}>🏫 الشركاء</button>
        <button onClick={() => setView('students')} className={`px-5 py-2 rounded-full font-black text-sm ${view === 'students' ? 'bg-brand-navy text-white' : 'bg-white text-slate-600'}`}>🧒 تلاميذ الشركاء</button>
      </div>
      {view === 'students' ? <PartnerStudents /> : (<>
      <div className="flex flex-wrap gap-2 mb-5">
        {[['', 'الكل'], ['PENDING', 'قيد المراجعة'], ['APPROVED', 'المعتمدون'], ['SUSPENDED', 'الموقوفون']].map(([k, v]) => (
          <button key={k} onClick={() => setStatus(k)} className={`px-4 py-1.5 rounded-full text-sm font-bold ${status === k ? 'bg-brand-purple text-white' : 'bg-white text-slate-600'}`}>{v}</button>
        ))}
      </div>
      {list.length === 0 ? <div className="card text-center text-slate-400 py-10">لا شركاء في هذه القائمة.</div> : (
        <div className="space-y-3">{list.map((p) => <PartnerRow key={p.id} p={p} onChanged={load} />)}</div>
      )}
      </>)}
    </DashboardShell>
  );
}

function PartnerRow({ p, onChanged }: { p: any; onChanged: () => void }) {
  const [discount, setDiscount] = useState(p.discountPercent);
  const [note, setNote] = useState(p.adminNote || '');
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<any>(null);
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
        <button onClick={async () => setDetail((await api.get(`/partners/admin/${p.id}`)).data)} className="btn-blue text-sm">👁️ عرض الشريك</button>
        {p.status !== 'SUSPENDED' && <button disabled={busy} onClick={() => confirm('إيقاف هذا الشريك؟ تختفي مجموعاته عن التلاميذ الجدد.') && update({ status: 'SUSPENDED', adminNote: note })} className="btn-ghost text-sm text-red-500">⛔ إيقاف</button>}
      </div>
      {detail && <PartnerDetail d={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function PartnerDetail({ d, onClose }: { d: any; onClose: () => void }) {
  const p = d.profile;
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex justify-start" onClick={onClose}>
      <div className="bg-slate-50 w-full max-w-3xl h-full overflow-auto p-5 scrollbar-thin" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div><h3 className="text-2xl font-black text-brand-navy">🏫 {p.organization}</h3>
            <div className="text-sm text-slate-500">{PARTNER_KINDS[p.kind]} • 📍 {p.region}{p.city && ` — ${p.city}`} • 👤 {p.user?.fullName} • تخفيض {p.discountPercent}%</div></div>
          <button onClick={onClose} className="text-slate-400 text-2xl">✕</button>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mb-5 text-center text-xs">
          {[['👥', d.stats.groups, 'مجموعات'], ['🧒', d.stats.students, 'تلاميذ'], ['🎬', d.stats.courses, 'دورات'], ['🧾', d.stats.orders, 'طلبات'], ['💰', money(d.stats.spent), 'مشتريات'], ['🎁', money(d.stats.saved), 'تخفيضات']].map(([e, v, l]) => (
            <div key={l as string} className="card py-2"><div>{e}</div><div className="font-black text-brand-ink">{v}</div><div className="text-slate-400">{l}</div></div>
          ))}
        </div>
        <h4 className="font-black text-brand-navy mb-2">👥 المجموعات</h4>
        {d.groups.length === 0 ? <div className="card text-sm text-slate-400 mb-4">لا مجموعات بعد.</div> : d.groups.map((g: any) => (
          <div key={g.id} className="card mb-3">
            <div className="flex items-center gap-2 flex-wrap"><span className="text-2xl">{g.emoji}</span><b className="text-brand-navy">{g.name}</b><span className="text-xs text-slate-500">{g.grade}</span>
              <span className="chip bg-amber-50 text-amber-700 text-xs mr-auto" dir="ltr">{g.joinCode}</span></div>
            <div className="text-xs text-slate-500 mt-1">🎬 {g.courses.map((c: any) => c.title).join('، ') || 'لا دورات'}</div>
            <div className="flex flex-wrap gap-2 mt-2">{g.members.map((m: any) => <span key={m.id} className="chip bg-slate-100 text-xs">🧒 {m.fullName} • {m.age} س • ⭐ {m.points}</span>)}
              {g.members.length === 0 && <span className="text-xs text-slate-400">لا تلاميذ</span>}</div>
          </div>
        ))}
        <h4 className="font-black text-brand-navy mb-2 mt-5">🎬 الدورات</h4>
        <div className="card mb-4">{d.courses.length === 0 ? <span className="text-sm text-slate-400">لا دورات.</span> : d.courses.map((c: any) => (
          <div key={c.id} className="flex items-center gap-2 py-1.5 border-b border-slate-50 text-sm"><b>{c.title}</b><span className="text-xs text-slate-400">{c.lessons} دروس</span><span className="mr-auto text-xs">{c.published ? '🌍 مفعّلة' : '📝 مسودة'}</span></div>
        ))}</div>
        <h4 className="font-black text-brand-navy mb-2">🧾 طلبات الكتب</h4>
        <div className="card">{d.orders.length === 0 ? <span className="text-sm text-slate-400">لا طلبات.</span> : d.orders.map((o: any) => (
          <div key={o.id} className="flex flex-wrap items-center gap-2 py-1.5 border-b border-slate-50 text-sm"><b dir="ltr">{o.number}</b>{o.groupName && <span className="chip bg-blue-50 text-xs">👥 {o.groupName}</span>}
            <span className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleDateString('ar-TN')}</span><span className="mr-auto font-black">{money(o.total)}</span><span className="text-xs">{o.status}</span></div>
        ))}</div>
      </div>
    </div>
  );
}

const LEVEL_CLS: Record<string, string> = { 'ممتاز': 'bg-emerald-100 text-emerald-700', 'جيد': 'bg-sky-100 text-sky-700', 'متوسط': 'bg-amber-100 text-amber-700', 'يحتاج دعماً': 'bg-rose-100 text-rose-700' };

/** Every child in every partner group: partner, group, progress and last test level. */
function PartnerStudents() {
  const [partnerId, setPartnerId] = useState('');
  const [q, setQ] = useState('');
  const [d, setD] = useState<any>({ partners: [], students: [] });
  const load = () => api.get('/partners/admin/students', { params: { partnerId: partnerId || undefined, q: q || undefined } }).then((r) => setD(r.data));
  useEffect(() => { load(); }, [partnerId]);
  const st = d.students;
  return (
    <div>
      <div className="card mb-4 flex flex-wrap items-center gap-2 py-3">
        <select className="input w-auto py-2" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
          <option value="">كل الشركاء</option>
          {d.partners.map((p: any) => <option key={p.id} value={p.id}>{p.organization}{p.status !== 'APPROVED' ? ' (موقوف/قيد المراجعة)' : ''}</option>)}
        </select>
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2">
          <input className="input py-2 w-56" placeholder="بحث: اسم، مستخدم، مجموعة…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn-ghost text-sm py-2">بحث</button>
        </form>
        <div className="mr-auto flex gap-2 text-xs font-bold">
          <span className="chip bg-blue-50 text-brand-blue">🧒 {st.length} تلميذ</span>
          <span className="chip bg-emerald-50 text-emerald-700">✅ {st.reduce((a: number, s: any) => a + s.lessonsDone, 0)} درس مكتمل</span>
          <span className="chip bg-violet-50 text-brand-purple">📝 {st.filter((s: any) => s.lastTest).length} اجتازوا اختباراً</span>
        </div>
      </div>
      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50"><tr className="text-slate-500 text-xs">
            <th className="text-right p-3">التلميذ</th><th>العمر</th><th className="text-right">الشريك</th><th className="text-right">المجموعة</th><th>الولاية</th>
            <th>دورات</th><th>دروس مكتملة</th><th>النقاط</th><th>آخر اختبار</th><th>انضمّ</th>
          </tr></thead>
          <tbody>
            {st.length === 0 && <tr><td colSpan={10} className="text-center text-slate-400 p-8">لا تلاميذ.</td></tr>}
            {st.map((s: any) => (
              <tr key={`${s.id}-${s.group.id}`} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="p-3"><div className="font-bold text-brand-ink">{s.fullName}</div><div className="text-[11px] text-slate-400" dir="ltr">{s.username}</div></td>
                <td className="text-center">{s.age ?? '—'}</td>
                <td><span className="font-bold">{s.partner.organization}</span>{s.partner.status !== 'APPROVED' && <span className="chip bg-slate-200 text-slate-600 text-[10px] mr-1">موقوف</span>}</td>
                <td>{s.group.emoji} {s.group.name}</td>
                <td className="text-center text-xs">{s.region || '—'}</td>
                <td className="text-center">{s.courses}</td>
                <td className="text-center font-black text-emerald-700">{s.lessonsDone}</td>
                <td className="text-center">⭐ {s.points}</td>
                <td className="text-center">{s.lastTest ? <span className={`chip text-xs ${LEVEL_CLS[s.lastTest.level] || 'bg-slate-100'}`}>{s.lastTest.grade20 ?? '—'}/20 {s.lastTest.level}</span> : <span className="text-slate-300">—</span>}</td>
                <td className="text-center text-xs text-slate-400">{new Date(s.joinedAt).toLocaleDateString('ar-TN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
