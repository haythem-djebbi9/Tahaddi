import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, PARTNER_KINDS } from '../../api';
import { GOVERNORATES } from '../../cart';
import { BannerHero, SectionHeader } from '../../components/marketing';
import { SALON_KINDS, fmtDay } from './Salons';

export default function Regions() {
  const [region, setRegion] = useState('');
  const [partners, setPartners] = useState<any[]>([]);
  const [salons, setSalons] = useState<any[]>([]);
  const [allPartners, setAllPartners] = useState<any[]>([]);
  const [allSalons, setAllSalons] = useState<any[]>([]);

  useEffect(() => {
    api.get('/partners/directory').then((r) => setAllPartners(r.data)).catch(() => {});
    api.get('/salons/public').then((r) => setAllSalons(r.data)).catch(() => {});
  }, []);
  useEffect(() => {
    setPartners(region ? allPartners.filter((p) => p.region === region) : allPartners);
    setSalons(region ? allSalons.filter((s) => s.region === region) : allSalons);
  }, [region, allPartners, allSalons]);

  const count = (r: string) => allPartners.filter((p) => p.region === r).length + allSalons.filter((s) => s.region === r).length;

  return (
    <div className="overflow-hidden">
      <BannerHero left="/assets/heroes/contact-l.jpg" right="/assets/heroes/contact-r.jpg"
        title={<span className="text-brand-pink">تحدي في ولايتك</span>} subtitle="شركاؤنا وفعالياتنا في الولايات الـ 24"
        desc="اختر ولايتك لتجد الروضات والمراكز والمعلمين الشركاء، والصالونات والورشات القريبة منك." />

      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
          <button onClick={() => setRegion('')} className={`rounded-xl px-2 py-2.5 text-sm font-black ${region === '' ? 'bg-brand-pink text-white' : 'bg-white border border-slate-100 text-brand-navy'}`}>كل الولايات</button>
          {GOVERNORATES.map((g) => {
            const n = count(g);
            return (
              <button key={g} onClick={() => setRegion(g)}
                className={`rounded-xl px-2 py-2.5 text-sm font-bold transition ${region === g ? 'bg-brand-pink text-white' : n ? 'bg-pink-50 text-brand-navy hover:bg-pink-100' : 'bg-white border border-slate-100 text-slate-500 hover:bg-slate-50'}`}>
                {g}{n > 0 && <span className={`mr-1 text-[11px] ${region === g ? 'text-white' : 'text-brand-pink'}`}>({n})</span>}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-10">
        <SectionHeader title={`🏫 الشركاء ${region ? `في ${region}` : ''}`} subtitle="روضات ومراكز ومعلمون يدرّسون بمنصة تحدي" />
        {partners.length === 0 ? (
          <div className="card text-center text-slate-500 py-8">لا شركاء معتمدين هنا بعد. <Link to="/partners" className="text-brand-pink font-black">كن أول شريك في ولايتك ←</Link></div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {partners.map((p) => (
              <div key={p.id} className="card">
                <div className="flex items-center gap-3"><div className="w-12 h-12 rounded-2xl bg-blue-50 grid place-items-center text-2xl">🏫</div>
                  <div><div className="font-black text-brand-navy">{p.organization}</div><div className="text-xs text-slate-500">{PARTNER_KINDS[p.kind]} • 📍 {p.region}{p.city && ` — ${p.city}`}</div></div></div>
                {p.bio && <p className="text-sm text-slate-600 mt-3 line-clamp-3">{p.bio}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-14">
        <SectionHeader title={`🎪 الفعاليات القادمة ${region ? `في ${region}` : ''}`} />
        {salons.length === 0 ? <div className="card text-center text-slate-400 py-8">لا فعاليات قادمة هنا حالياً.</div> : (
          <div className="grid md:grid-cols-3 gap-4">
            {salons.map((s) => (
              <Link key={s.id} to="/salons" className="card hover:-translate-y-1 transition">
                <div className="text-xs font-bold text-brand-pink">{SALON_KINDS[s.kind]?.emoji} {SALON_KINDS[s.kind]?.label} • 📍 {s.region}</div>
                <div className="font-black text-brand-navy mt-1">{s.title}</div>
                <div className="text-sm text-slate-500 mt-1">📅 {fmtDay(s.startDate)}</div>
              </Link>
            ))}
          </div>
        )}
        <div className="grid md:grid-cols-2 gap-4 mt-10">
          <Link to="/partners" className="card bg-gradient-to-l from-blue-100 to-sky-50 hover:-translate-y-1 transition"><div className="text-3xl">🤝</div><div className="font-black text-brand-navy mt-1">أنت معلم أو روضة أو مركز؟</div><div className="text-sm text-slate-600">انضم إلى شبكة شركاء تحدي في ولايتك ←</div></Link>
          <Link to="/consultations" className="card bg-gradient-to-l from-pink-100 to-rose-50 hover:-translate-y-1 transition"><div className="text-3xl">💬</div><div className="font-black text-brand-navy mt-1">تحتاج استشارة لطفلك؟</div><div className="text-sm text-slate-600">مختصونا يتصلون بك أينما كنت ←</div></Link>
        </div>
      </section>
    </div>
  );
}
