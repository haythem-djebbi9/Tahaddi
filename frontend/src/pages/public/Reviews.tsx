import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, TRACKS } from '../../api';
import { useAuth } from '../../auth';
import { BannerHero, KidAvatar, Stars } from '../../components/marketing';

export function ReviewForm({ onDone }: { onDone?: () => void }) {
  const [f, setF] = useState({ rating: 5, text: '', childAge: 7, track: '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg('');
    try { await api.post('/reviews', { ...f, track: f.track || undefined }); setMsg('✓ شكراً! سيظهر رأيك بعد مراجعة الإدارة.'); setF({ ...f, text: '' }); onDone?.(); }
    catch (e: any) { setMsg('✗ ' + [].concat(e?.response?.data?.message || 'خطأ').join(' • ')); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={send} className="space-y-3">
      {msg && <div className={`rounded-xl p-3 text-sm font-bold ${msg.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg}</div>}
      <div className="flex items-center gap-1 text-3xl" dir="ltr">
        {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} onClick={() => setF({ ...f, rating: n })} className={n <= f.rating ? 'text-amber-400' : 'text-slate-200'} aria-label={`${n} نجوم`}>★</button>)}
      </div>
      <textarea className="input" rows={3} required minLength={10} maxLength={800} placeholder="كيف كانت تجربة طفلك مع تحدي؟" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
      <div className="grid grid-cols-2 gap-2">
        <select className="input" value={f.track} onChange={(e) => setF({ ...f, track: e.target.value })}><option value="">— المسار (اختياري) —</option>{TRACKS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select>
        <input type="number" min={3} max={18} className="input" value={f.childAge} onChange={(e) => setF({ ...f, childAge: +e.target.value })} title="عمر الطفل" />
      </div>
      <button disabled={busy} className="btn-pink w-full">{busy ? '…' : 'أرسل رأيي'}</button>
    </form>
  );
}

/** Long opinions: 4 lines, then «اقرأ المزيد». */
function ReadMore({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 180;
  return (
    <div className="mt-2">
      <p className="text-slate-700 text-sm leading-relaxed" style={long && !open ? { display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : undefined}>{text}</p>
      {long && <button type="button" onClick={() => setOpen(!open)} className="text-xs font-black text-brand-pink mt-1 hover:underline">{open ? 'أقل ↑' : 'اقرأ المزيد ↓'}</button>}
    </div>
  );
}

export default function Reviews() {
  const { user } = useAuth();
  const [data, setData] = useState<any>({ count: 0, average: 0, items: [] });
  const [track, setTrack] = useState('');
  useEffect(() => { api.get('/reviews/public?limit=60').then((r) => setData(r.data)).catch(() => {}); }, []);
  const items = data.items.filter((r: any) => !track || r.track === track);

  return (
    <div className="overflow-hidden">
      <BannerHero left="/assets/heroes/about-l.jpg" right="/assets/heroes/about-r.jpg"
        title={<span className="text-brand-pink">آراء الأولياء</span>} subtitle="تجارب حقيقية من عائلات تحدي"
        desc={data.count ? `${data.average} / 5 من ${data.count} رأياً` : undefined}>
        <div className="mt-3 text-4xl text-amber-400">{'★'.repeat(Math.round(data.average || 5))}</div>
      </BannerHero>

      <section className="mx-auto max-w-6xl px-4 py-12 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap gap-2 mb-5">
            {[{ key: '', label: 'الكل' }, ...TRACKS].map((t) => (
              <button key={t.key} onClick={() => setTrack(t.key)} className={`px-4 py-1.5 rounded-full text-sm font-bold ${track === t.key ? 'bg-brand-pink text-white' : 'bg-white text-slate-600 border border-slate-100'}`}>{t.label}</button>
            ))}
          </div>
          {items.length === 0 ? <div className="card text-center text-slate-400">لا آراء في هذا المسار بعد.</div> : (
            <div className="grid md:grid-cols-2 gap-4">
              {items.map((r: any, i: number) => (
                <div key={r.id} className="card flex gap-3 animate-[fade-up_.5s_ease-out_both] hover:-translate-y-1 hover:shadow-card transition duration-300"
                  style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}>
                  <KidAvatar seed={i} size={56} name={r.parentName} />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2"><div className="font-black text-brand-navy">{r.parentName}</div><Stars n={r.rating} /></div>
                    <div className="text-xs text-slate-400">{r.region}{r.childAge ? ` • طفل ${r.childAge} سنوات` : ''}{r.track ? ` • ${TRACKS.find((t) => t.key === r.track)?.label}` : ''}</div>
                    <ReadMore text={`“${r.text}”`} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <aside className="card h-fit lg:sticky lg:top-24">
          <h2 className="font-black text-brand-navy text-lg mb-2">✍️ شاركنا رأيك</h2>
          {user?.role === 'PARENT' ? <ReviewForm /> : (
            <div className="text-sm text-slate-600">آراء هذه الصفحة يكتبها الأولياء من حساباتهم.
              <div className="flex gap-2 mt-3"><Link to="/login" className="btn-pink text-sm">دخول الولي</Link><Link to="/register" className="btn-ghost text-sm">حساب جديد</Link></div>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
