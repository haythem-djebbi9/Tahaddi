import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, TRACKS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { GOVERNORATES } from '../../cart';
import { Stars } from '../../components/marketing';
import { CONSULT_CATS } from '../public/Consultations';
import { SALON_KINDS, fmtDay } from '../public/Salons';

const TABS = [{ key: 'consultations', label: '💬 الاستشارات' }, { key: 'reviews', label: '⭐ آراء الأولياء' }, { key: 'salons', label: '🎪 الصالونات والفعاليات' }];

export default function AdminCommunity() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'consultations';
  return (
    <DashboardShell title="المجتمع" accent="purple"
      right={<button onClick={() => nav('/admin')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← لوحة الإدارة</button>}>
      <div className="flex gap-2 mb-5 overflow-x-auto">
        {TABS.map((t) => <button key={t.key} onClick={() => setParams({ tab: t.key })} className={`px-4 py-2 rounded-full font-black text-sm whitespace-nowrap ${tab === t.key ? 'bg-brand-purple text-white' : 'bg-white text-slate-600'}`}>{t.label}</button>)}
      </div>
      {tab === 'consultations' && <ConsultationsAdmin />}
      {tab === 'reviews' && <ReviewsAdmin />}
      {tab === 'salons' && <SalonsAdmin />}
    </DashboardShell>
  );
}

// ---------------- consultations ----------------
const C_STATUS: Record<string, string> = { NEW: '🆕 جديدة', SCHEDULED: '📅 موعد محدد', DONE: '✓ تمت', CLOSED: 'مغلقة' };
const URGENCY: Record<string, string> = { HIGH: 'bg-red-100 text-red-700', MEDIUM: 'bg-amber-100 text-amber-700', LOW: 'bg-emerald-100 text-emerald-700' };

function ConsultationsAdmin() {
  const [f, setF] = useState({ status: 'NEW', category: '', region: '' });
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const load = () => api.get('/consultations/admin', { params: { status: f.status || undefined, category: f.category || undefined, region: f.region || undefined } }).then((r) => setList(r.data));
  useEffect(() => { load(); }, [f]);
  const exportCsv = async () => {
    const { data } = await api.get('/consultations/admin/export', { responseType: 'blob' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = 'consultations.csv'; a.click();
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <select className="input w-auto" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">كل الحالات</option>{Object.entries(C_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="input w-auto" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">كل المجالات</option>{Object.entries(CONSULT_CATS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select>
        <select className="input w-auto" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}><option value="">كل الولايات</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select>
        <span className="text-sm text-slate-500">{list.length} استشارة</span>
        <button onClick={exportCsv} className="btn-ghost text-sm mr-auto">⬇ تصدير البيانات (CSV / Excel)</button>
      </div>
      {list.length === 0 ? <div className="card text-center text-slate-400 py-10">لا استشارات.</div> : (
        <div className="space-y-2">{list.map((c) => <ConsultRow key={c.id} c={c} open={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} onChanged={load} />)}</div>
      )}
    </div>
  );
}

function ConsultRow({ c, open, onToggle, onChanged }: { c: any; open: boolean; onToggle: () => void; onChanged: () => void }) {
  const [f, setF] = useState({ assignedTo: c.assignedTo || '', scheduledAt: c.scheduledAt ? c.scheduledAt.slice(0, 16) : '', adminNote: c.adminNote || '' });
  const save = async (status?: string) => {
    await api.put(`/consultations/admin/${c.id}`, { ...f, scheduledAt: f.scheduledAt ? new Date(f.scheduledAt).toISOString() : undefined, ...(status ? { status } : {}) });
    onChanged();
  };
  return (
    <div className={`card p-0 overflow-hidden ${c.ai?.urgency === 'HIGH' && c.status !== 'DONE' ? 'border-r-4 border-red-400' : ''}`}>
      <button onClick={onToggle} className="w-full flex flex-wrap items-center gap-x-4 gap-y-1 p-4 text-right hover:bg-slate-50">
        <b dir="ltr">{c.number}</b>
        <span className="font-bold">{c.parentName}</span>
        <span className="text-sm">{CONSULT_CATS[c.category]?.emoji} {CONSULT_CATS[c.category]?.label}</span>
        <span className="text-sm text-slate-500">👶 {c.childAge} سنوات • 📍 {c.region}</span>
        {c.ai?.urgency && <span className={`chip text-xs ${URGENCY[c.ai.urgency]}`}>{({ HIGH: 'أولوية عالية', MEDIUM: 'متوسطة', LOW: 'عادية' } as any)[c.ai.urgency]}</span>}
        <span className="text-xs text-slate-400 mr-auto">{new Date(c.createdAt).toLocaleDateString('ar-TN')}</span>
        <span className="chip bg-slate-100 text-xs">{C_STATUS[c.status]}</span>
      </button>
      {open && (
        <div className="border-t border-slate-100 p-4 grid md:grid-cols-2 gap-4 bg-slate-50/40">
          <div className="space-y-2 text-sm">
            <div className="bg-white rounded-2xl p-3 border border-slate-100">
              <div className="font-black text-brand-navy mb-1">وصف الولي</div><p className="text-slate-700 leading-relaxed">{c.message}</p>
              <div className="text-xs text-slate-500 mt-2">📞 <a href={`tel:${c.phone}`} className="text-brand-blue" dir="ltr">{c.phone}</a> • عبر {({ PHONE: 'الهاتف', WHATSAPP: 'واتساب', EMAIL: 'البريد' } as any)[c.contactBy]} {c.preferredTime && `• ${c.preferredTime}`} {c.grade && `• ${c.grade}`} {c.email && <span dir="ltr">• {c.email}</span>}</div>
            </div>
            {c.ai && (c.ai.summary || c.ai.tips?.length > 0) && (
              <div className="bg-violet-50 rounded-2xl p-3">
                <div className="font-black text-brand-purple mb-1">✨ قراءة Gemini الأولية</div>
                {c.ai.summary && <p className="text-slate-700">{c.ai.summary}</p>}
                {c.ai.suggestedCategory && c.ai.suggestedCategory !== c.category && <p className="text-xs text-slate-500 mt-1">المجال المقترح: {CONSULT_CATS[c.ai.suggestedCategory]?.label}</p>}
                {c.ai.tips?.length > 0 && <ul className="mt-1 text-xs text-slate-600 list-disc pr-4">{c.ai.tips.map((t: string, i: number) => <li key={i}>{t}</li>)}</ul>}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">المختص</label><input className="input" value={f.assignedTo} onChange={(e) => setF({ ...f, assignedTo: e.target.value })} placeholder="اسم المختص" /></div>
              <div><label className="label">الموعد</label><input type="datetime-local" className="input" value={f.scheduledAt} onChange={(e) => setF({ ...f, scheduledAt: e.target.value })} /></div>
            </div>
            <div><label className="label">ملاحظات المتابعة</label><textarea className="input" rows={3} value={f.adminNote} onChange={(e) => setF({ ...f, adminNote: e.target.value })} /></div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => save()} className="btn-blue text-sm">حفظ</button>
              {c.status !== 'DONE' && <button onClick={() => save('DONE')} className="btn bg-brand-green text-white text-sm">✓ تمت الاستشارة</button>}
              {c.status !== 'CLOSED' && <button onClick={() => save('CLOSED')} className="btn-ghost text-sm">إغلاق</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- reviews ----------------
function ReviewsAdmin() {
  const [status, setStatus] = useState('PENDING');
  const [list, setList] = useState<any[]>([]);
  const load = () => api.get('/reviews/admin', { params: { status: status || undefined } }).then((r) => setList(r.data));
  useEffect(() => { load(); }, [status]);
  const set = async (id: string, s: string) => { await api.put(`/reviews/admin/${id}`, { status: s }); load(); };
  return (
    <div>
      <div className="flex gap-2 mb-4">{[['PENDING', 'بانتظار المراجعة'], ['APPROVED', 'منشورة'], ['HIDDEN', 'مخفية'], ['', 'الكل']].map(([k, v]) => (
        <button key={k} onClick={() => setStatus(k)} className={`px-4 py-1.5 rounded-full text-sm font-bold ${status === k ? 'bg-brand-pink text-white' : 'bg-white text-slate-600'}`}>{v}</button>
      ))}</div>
      {list.length === 0 ? <div className="card text-center text-slate-400 py-10">لا آراء هنا.</div> : (
        <div className="grid md:grid-cols-2 gap-3">{list.map((r) => (
          <div key={r.id} className="card">
            <div className="flex items-center justify-between"><b className="text-brand-navy">{r.parentName}</b><Stars n={r.rating} /></div>
            <div className="text-xs text-slate-400">{r.region} {r.childAge && `• طفل ${r.childAge} سنوات`} {r.track && `• ${TRACKS.find((t) => t.key === r.track)?.label}`} • {new Date(r.createdAt).toLocaleDateString('ar-TN')}</div>
            <p className="text-sm text-slate-700 mt-2">“{r.text}”</p>
            <div className="flex gap-2 mt-3">
              {r.status !== 'APPROVED' && <button onClick={() => set(r.id, 'APPROVED')} className="btn bg-brand-green text-white text-xs py-1.5">✓ نشر</button>}
              {r.status !== 'HIDDEN' && <button onClick={() => set(r.id, 'HIDDEN')} className="btn-ghost text-xs py-1.5">إخفاء</button>}
            </div>
          </div>
        ))}</div>
      )}
    </div>
  );
}

// ---------------- salons ----------------
const emptySalon = { title: '', kind: 'SALON', region: 'تونس', city: '', venue: '', startDate: '', endDate: '', description: '', image: '', capacity: 0, published: true };

function SalonsAdmin() {
  const [list, setList] = useState<any[]>([]);
  const [edit, setEdit] = useState<any>(null);
  const [regs, setRegs] = useState<{ salon: any; rows: any[] } | null>(null);
  const [err, setErr] = useState('');
  const load = () => api.get('/salons/admin').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const body = { ...edit, capacity: +edit.capacity || 0, startDate: new Date(edit.startDate).toISOString(), endDate: edit.endDate ? new Date(edit.endDate).toISOString() : undefined };
    delete body.id; delete body.registered; delete body.createdAt;
    try { edit.id ? await api.put(`/salons/admin/${edit.id}`, body) : await api.post('/salons/admin', body); setEdit(null); load(); }
    catch (e: any) { setErr([].concat(e?.response?.data?.message || 'خطأ').join(' • ')); }
  };
  const showRegs = async (s: any) => setRegs({ salon: s, rows: (await api.get(`/salons/admin/${s.id}/registrations`)).data });
  const toLocal = (d?: string) => (d ? new Date(d).toISOString().slice(0, 16) : '');
  return (
    <div>
      <div className="flex justify-end mb-4"><button onClick={() => setEdit({ ...emptySalon })} className="btn-pink">+ فعالية جديدة</button></div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{list.map((s) => (
        <div key={s.id} className="card">
          <div className="text-xs font-bold text-brand-pink">{SALON_KINDS[s.kind]?.emoji} {SALON_KINDS[s.kind]?.label} • 📍 {s.region} {!s.published && '• مخفية'}</div>
          <div className="font-black text-brand-navy mt-1">{s.title}</div>
          <div className="text-sm text-slate-500">📅 {fmtDay(s.startDate)}</div>
          <div className="text-sm mt-1">🧾 {s.registered} مسجّل{s.capacity ? ` / ${s.capacity}` : ''}</div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => setEdit({ ...s, startDate: toLocal(s.startDate), endDate: toLocal(s.endDate) })} className="btn-ghost text-xs py-1.5">تعديل</button>
            <button onClick={() => showRegs(s)} className="btn-blue text-xs py-1.5">المسجّلون</button>
            <button onClick={async () => { if (confirm('حذف الفعالية ومسجّليها؟')) { await api.delete(`/salons/admin/${s.id}`); load(); } }} className="text-red-400 text-xs mr-auto">حذف</button>
          </div>
        </div>
      ))}</div>

      {edit && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setEdit(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={save} className="card w-full max-w-xl space-y-3 max-h-[90vh] overflow-auto">
            <h3 className="font-black text-brand-navy">{edit.id ? 'تعديل فعالية' : 'فعالية جديدة'}</h3>
            {err && <div className="bg-red-50 text-red-600 rounded-xl p-2 text-sm font-bold">{err}</div>}
            <input className="input" required minLength={3} placeholder="العنوان" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
            <div className="grid grid-cols-3 gap-2">
              <select className="input" value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value })}>{Object.entries(SALON_KINDS).map(([k, v]) => <option key={k} value={k}>{v.emoji} {v.label}</option>)}</select>
              <select className="input" value={edit.region} onChange={(e) => setEdit({ ...edit, region: e.target.value })}>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select>
              <input className="input" placeholder="المدينة" value={edit.city} onChange={(e) => setEdit({ ...edit, city: e.target.value })} />
            </div>
            <input className="input" placeholder="المكان" value={edit.venue} onChange={(e) => setEdit({ ...edit, venue: e.target.value })} />
            <div className="grid grid-cols-3 gap-2">
              <div><label className="label">البداية *</label><input type="datetime-local" required className="input" value={edit.startDate} onChange={(e) => setEdit({ ...edit, startDate: e.target.value })} /></div>
              <div><label className="label">النهاية</label><input type="datetime-local" className="input" value={edit.endDate} onChange={(e) => setEdit({ ...edit, endDate: e.target.value })} /></div>
              <div><label className="label">الطاقة (0 = مفتوح)</label><input type="number" min={0} className="input" value={edit.capacity} onChange={(e) => setEdit({ ...edit, capacity: e.target.value })} /></div>
            </div>
            <textarea className="input" rows={3} placeholder="الوصف" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            <input className="input" dir="ltr" placeholder="/assets/heroes/store-l.jpg" value={edit.image} onChange={(e) => setEdit({ ...edit, image: e.target.value })} />
            <label className="flex items-center gap-2 font-bold text-sm"><input type="checkbox" checked={edit.published} onChange={(e) => setEdit({ ...edit, published: e.target.checked })} /> منشورة</label>
            <div className="flex gap-2"><button className="btn-pink flex-1">حفظ</button><button type="button" onClick={() => setEdit(null)} className="btn-ghost">إلغاء</button></div>
          </form>
        </div>
      )}

      {regs && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setRegs(null)}>
          <div onClick={(e) => e.stopPropagation()} className="card w-full max-w-xl max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between mb-3"><h3 className="font-black text-brand-navy">المسجّلون في «{regs.salon.title}»</h3><button onClick={() => setRegs(null)} className="text-slate-400 text-xl">✕</button></div>
            <div className="text-sm text-slate-500 mb-2">{regs.rows.length} تسجيل • {regs.rows.reduce((a, r) => a + r.kidsCount, 0)} طفل</div>
            <table className="w-full text-sm"><tbody>{regs.rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-50"><td className="py-1.5 font-bold">{r.name}</td><td dir="ltr">{r.phone}</td><td>{r.region}</td><td>{r.kidsCount} 👶</td></tr>
            ))}</tbody></table>
          </div>
        </div>
      )}
    </div>
  );
}
