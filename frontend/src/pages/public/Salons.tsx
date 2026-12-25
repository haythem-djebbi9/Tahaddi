import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { GOVERNORATES } from '../../cart';
import { BannerHero } from '../../components/marketing';
import { picSet } from '../../pic';

export const SALON_KINDS: Record<string, { label: string; emoji: string }> = {
  SALON: { label: 'صالون', emoji: '🎪' }, WORKSHOP: { label: 'ورشة', emoji: '🛠️' }, FAIR: { label: 'معرض', emoji: '📚' }, MEETUP: { label: 'لقاء', emoji: '🤝' },
};
export const fmtDay = (d?: string) => (d ? new Date(d).toLocaleDateString('ar-TN', { weekday: 'long', day: 'numeric', month: 'long' }) : '');

export default function Salons() {
  const { user } = useAuth();
  const [region, setRegion] = useState('');
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState<any>(null);
  const [f, setF] = useState({ name: '', phone: '', region: '', kidsCount: 1 });
  const [msg, setMsg] = useState('');
  const load = () => api.get('/salons/public', { params: { region: region || undefined } }).then((r) => setList(r.data)).catch(() => {});
  useEffect(() => { load(); }, [region]);
  useEffect(() => { if (user) setF((s) => ({ ...s, name: s.name || user.fullName })); }, [user]);

  const register = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    try { await api.post(`/salons/${open.id}/register`, { ...f, region: f.region || open.region }); setMsg('✓ تم تسجيلك! نراك هناك 🎉'); load(); }
    catch (e: any) { setMsg('✗ ' + [].concat(e?.response?.data?.message || 'خطأ').join(' • ')); }
  };

  return (
    <div className="overflow-hidden">
      <BannerHero left="/assets/heroes/store-l.jpg" right="/assets/heroes/journey-r.jpg"
        title={<span className="text-brand-pink">الصالونات والفعاليات</span>} subtitle="تحدي قريبة منك في كل الولايات"
        desc="صالونات القراءة، ورشات المهارات، ومعارض كتاب الطفل — سجّل مجاناً واحجز مكان طفلك." />

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <span className="font-black text-brand-navy">📍 الولاية:</span>
          <select className="input w-auto" value={region} onChange={(e) => setRegion(e.target.value)}><option value="">كل الولايات</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select>
          <span className="text-sm text-slate-500">{list.length} فعالية قادمة</span>
        </div>
        {list.length === 0 ? <div className="card text-center text-slate-400 py-10">لا فعاليات قادمة في هذه الولاية حالياً — تابعنا قريباً!</div> : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {list.map((s) => {
              const k = SALON_KINDS[s.kind] || SALON_KINDS.SALON;
              const full = s.capacity && s.registered >= s.capacity;
              return (
                <div key={s.id} className="card p-0 overflow-hidden flex flex-col group">
                  <div className="h-40 overflow-hidden bg-slate-100">{s.image && <img {...picSet(s.image, '(min-width: 768px) 420px, 100vw')} alt="" loading="lazy" className="w-full h-full object-cover transition duration-500 group-hover:scale-105" />}</div>
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex gap-2 text-xs font-bold"><span className="chip bg-pink-50 text-brand-pink">{k.emoji} {k.label}</span><span className="chip bg-sky-50 text-sky-700">📍 {s.region}</span></div>
                    <h3 className="font-black text-brand-navy text-lg mt-2">{s.title}</h3>
                    <div className="text-sm text-slate-600 mt-1">📅 {fmtDay(s.startDate)}{s.endDate && ` ← ${fmtDay(s.endDate)}`}</div>
                    {s.venue && <div className="text-sm text-slate-500">🏛️ {s.venue}{s.city && `، ${s.city}`}</div>}
                    <p className="text-sm text-slate-500 mt-2 line-clamp-3 flex-1">{s.description}</p>
                    <div className="flex items-center justify-between mt-4">
                      <span className="text-xs text-slate-400">{s.registered} مسجّل{s.capacity ? ` / ${s.capacity}` : ''}</span>
                      <button disabled={!!full} onClick={() => { setOpen(s); setMsg(''); }} className="btn-pink text-sm disabled:opacity-40">{full ? 'اكتمل العدد' : 'سجّل مجاناً ←'}</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {open && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setOpen(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={register} className="card w-full max-w-md space-y-3 game-pop">
            <div className="flex items-center justify-between"><h3 className="font-black text-brand-navy">التسجيل في «{open.title}»</h3><button type="button" onClick={() => setOpen(null)} className="text-slate-400 text-xl">✕</button></div>
            <div className="text-sm text-slate-500">📅 {fmtDay(open.startDate)} • 📍 {open.region}</div>
            {msg && <div className={`rounded-xl p-3 text-sm font-bold ${msg.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg}</div>}
            {!msg.startsWith('✓') && (<>
              <input className="input" required minLength={3} placeholder="الاسم واللقب" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <input className="input" dir="ltr" required pattern="\+?[0-9 ]{8,15}" placeholder="رقم الهاتف" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <select className="input" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}><option value="">ولايتك</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select>
                <select className="input" value={f.kidsCount} onChange={(e) => setF({ ...f, kidsCount: +e.target.value })}>{[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} أطفال</option>)}</select>
              </div>
              <button className="btn-pink w-full">تأكيد التسجيل</button>
            </>)}
          </form>
        </div>
      )}
    </div>
  );
}
