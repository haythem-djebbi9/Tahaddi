import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Mascot } from './Mascot';

export function SectionHeader({ title, subtitle, light }: { title: string; subtitle?: string; light?: boolean }) {
  return (
    <div className="text-center mb-10">
      <h2 className={`text-3xl md:text-4xl font-black ${light ? 'text-white' : 'text-brand-ink'}`}>{title}</h2>
      {subtitle && <p className={`mt-2 ${light ? 'text-white/80' : 'text-slate-500'}`}>{subtitle}</p>}
    </div>
  );
}

// Hero illustration: real brand artwork as a full scene with playful circles (template look).
export function HeroArt({ src, alt = 'Tahaddi', size = 200 }: { src?: string; alt?: string; size?: number }) {
  if (src) {
    return (
      <div className="relative">
        {/* playful solid circles like the template */}
        <div className="absolute -top-5 -right-4 w-20 h-20 rounded-full bg-brand-pink/80 z-0" />
        <div className="absolute -bottom-6 -left-5 w-28 h-28 rounded-full bg-sky-400/70 z-0" />
        <div className="absolute top-1/2 -left-7 w-12 h-12 rounded-full bg-amber-300 z-0" />
        <div className="absolute -top-3 left-10 w-10 h-10 rounded-full bg-purple-400/70 z-0" />
        <img src={src} alt={alt} loading="eager"
          className="relative z-10 w-full rounded-[2.2rem] shadow-card object-cover"
          style={{ objectPosition: 'left center' }} />
      </div>
    );
  }
  return (
    <div className="relative grid place-items-center">
      <div className="absolute inset-0 bg-gradient-to-tr from-pink-200 to-blue-200 rounded-[3rem] rotate-3 opacity-40" />
      <div className="relative bg-white rounded-[3rem] shadow-card p-8 grid place-items-center">
        <Mascot size={size} />
      </div>
    </div>
  );
}

// Big decorative circles for hero sections (scattered like the template).
export function HeroBlobs() {
  return (
    <>
      <div className="pointer-events-none absolute -top-10 right-24 w-32 h-32 rounded-full bg-pink-300/40 z-0" />
      <div className="pointer-events-none absolute top-24 -left-12 w-40 h-40 rounded-full bg-sky-300/40 z-0" />
      <div className="pointer-events-none absolute bottom-6 left-1/3 w-20 h-20 rounded-full bg-amber-300/40 z-0" />
      <div className="pointer-events-none absolute -bottom-8 right-10 w-28 h-28 rounded-full bg-purple-300/40 z-0" />
    </>
  );
}

export function IconCard({ emoji, title, sub, color = 'bg-white' }: { emoji: string; title: string; sub?: string; color?: string }) {
  return (
    <div className={`rounded-3xl p-5 text-center shadow-soft hover:-translate-y-1 transition ${color}`}>
      <div className="text-4xl mb-2">{emoji}</div>
      <div className="font-black text-brand-ink text-sm md:text-base">{title}</div>
      {sub && <div className="text-xs text-slate-500 mt-1 leading-relaxed">{sub}</div>}
    </div>
  );
}

export function CheckItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-slate-700">
      <span className="mt-0.5 text-brand-green font-black">✓</span>
      <span>{children}</span>
    </li>
  );
}

// Steps row with connectors (RTL numbered journey).
export function StepsRow({ steps }: { steps: { n: number; title: string; sub: string }[] }) {
  const colors = ['bg-blue-500', 'bg-brand-pink', 'bg-brand-green', 'bg-amber-500', 'bg-purple-500', 'bg-rose-500'];
  return (
    <div className="grid md:grid-cols-5 gap-4">
      {steps.map((s, i) => (
        <div key={s.n} className="card text-center relative">
          <div className={`mx-auto w-11 h-11 grid place-items-center rounded-full text-white font-black text-lg mb-2 ${colors[i % colors.length]}`}>{s.n}</div>
          <div className="font-black text-brand-ink">{s.title}</div>
          <div className="text-xs text-slate-500 mt-1 leading-relaxed">{s.sub}</div>
        </div>
      ))}
    </div>
  );
}

export function Stars({ n = 5 }: { n?: number }) {
  return <div className="text-brand-yellow tracking-tight">{'★'.repeat(n)}</div>;
}

export function KidAvatar({ seed = 0, size = 44 }: { seed?: number; size?: number }) {
  const sets = ['from-pink-300 to-rose-300', 'from-blue-300 to-sky-300', 'from-amber-300 to-yellow-300',
    'from-purple-300 to-fuchsia-300', 'from-green-300 to-emerald-300'];
  const faces = ['🧒', '👧', '👦', '🙂', '😊'];
  return (
    <div className={`rounded-full bg-gradient-to-br ${sets[seed % sets.length]} grid place-items-center`}
      style={{ width: size, height: size, fontSize: size * 0.5 }}>
      {faces[seed % faces.length]}
    </div>
  );
}

export function Testimonials({ items }: { items: { name: string; text: string; sub?: string }[] }) {
  return (
    <div className="grid md:grid-cols-3 gap-6">
      {items.map((t, i) => (
        <div key={i} className="card">
          <Stars />
          <p className="text-slate-700 mt-3 leading-relaxed">“{t.text}”</p>
          <div className="mt-4 flex items-center gap-3">
            <KidAvatar seed={i} />
            <div>
              <div className="font-black text-brand-ink text-sm">{t.name}</div>
              {t.sub && <div className="text-xs text-slate-400">{t.sub}</div>}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// The green "castle & landscape" CTA banner at the bottom of every marketing page (original art via CSS + emoji).
export function CtaBanner({
  title, subtitle, to = '/register', label = 'ابدأ رحلة طفلك الآن ←',
}: { title: string; subtitle?: string; to?: string; label?: string }) {
  return (
    <section className="relative overflow-hidden"
      style={{ backgroundImage: 'url(/assets/cta-banner.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="absolute inset-0 bg-white/55 backdrop-blur-[1px]" />
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-3xl md:text-4xl font-black text-brand-ink drop-shadow">{title}</h2>
        {subtitle && <p className="mt-2 text-slate-800 font-medium">{subtitle}</p>}
        <Link to={to} className="btn-pink mt-6 text-lg shadow-card">{label}</Link>
      </div>
    </section>
  );
}

// Reusable marketing hero for inner pages.
export function PageHero({
  badge, title, highlight, desc, bullets, accent = 'pink', art,
}: {
  badge?: string; title: string; highlight?: string; desc: string;
  bullets?: { emoji: string; text: string }[]; accent?: 'pink' | 'blue' | 'purple'; art?: ReactNode;
}) {
  const hl = { pink: 'text-brand-pink', blue: 'text-brand-blue', purple: 'text-brand-purple' }[accent];
  return (
    <section className="relative bg-gradient-to-b from-sky-50 to-white overflow-hidden">
      <div className="blob bg-pink-200 w-40 h-40 -top-6 right-10" />
      <div className="blob bg-blue-200 w-28 h-28 top-40 left-6" />
      <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center relative z-10">
        <div className="text-center md:text-right">
          {badge && <span className="chip bg-amber-100 text-amber-700 mb-3">{badge}</span>}
          <h1 className="text-3xl md:text-5xl font-black leading-tight text-brand-ink">
            {title} {highlight && <span className={hl}>{highlight}</span>}
          </h1>
          <p className="mt-4 text-lg text-slate-600 leading-relaxed">{desc}</p>
          {bullets && (
            <div className="mt-5 flex flex-wrap gap-3 justify-center md:justify-start">
              {bullets.map((b, i) => <span key={i} className="chip bg-white shadow-soft text-slate-700 text-sm">{b.emoji} {b.text}</span>)}
            </div>
          )}
          <div className="mt-7 flex gap-3 justify-center md:justify-start">
            <Link to="/register" className="btn-pink text-lg">ابدأ الآن ←</Link>
          </div>
        </div>
        <div>{art || <HeroArt />}</div>
      </div>
    </section>
  );
}
