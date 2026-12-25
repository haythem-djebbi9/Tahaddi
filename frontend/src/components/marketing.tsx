import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Mascot } from './Mascot';
import { pic, picSet, preview } from '../pic';
import { BANNER, INNER_HERO } from '../picture-sizes';

// ---- 3D icon library (cut from the brand templates) ----
export const ICONS = {
  gamepad: '/assets/icons/gamepad.png', play: '/assets/icons/play.png', book: '/assets/icons/book.png',
  puzzle: '/assets/icons/puzzle.png', trophy: '/assets/icons/trophy.png', chart: '/assets/icons/chart.png',
  people: '/assets/icons/people.png', devices: '/assets/icons/devices.png', person: '/assets/icons/person.png',
  target: '/assets/icons/target.png', sliders: '/assets/icons/sliders.png', star: '/assets/icons/star.png',
  desktop: '/assets/icons/desktop.png', mobile: '/assets/icons/mobile.png', tablet: '/assets/icons/tablet.png',
  heart: '/assets/icons/heart.png', heartLg: '/assets/icons/heart-lg.png', shieldCheck: '/assets/icons/shield-check.png',
  lock: '/assets/icons/lock.png', parents: '/assets/icons/parents.png', shield: '/assets/icons/shield.png',
  shieldBlue: '/assets/icons/shield-blue.png', group: '/assets/icons/group.png', mountain: '/assets/icons/mountain.png',
  plant: '/assets/icons/plant.png', rocket: '/assets/icons/rocket.png', gears: '/assets/icons/gears.png',
  bulb: '/assets/icons/bulb.png', brain: '/assets/icons/brain.png', targetGreen: '/assets/icons/target-green.png',
  headBrain: '/assets/icons/head-brain.png', maze: '/assets/icons/maze.png', numbers: '/assets/icons/numbers.png',
  cubes: '/assets/icons/cubes.png', puzzle2: '/assets/icons/puzzle2.png', gearPurple: '/assets/icons/gear-purple.png',
  database: '/assets/icons/database.png', personBlue: '/assets/icons/person-blue.png', brainGym: '/assets/icons/brain-gym.png',
  targetBlue: '/assets/icons/target-blue.png', headBulb: '/assets/icons/head-bulb.png', puzzlePink: '/assets/icons/puzzle-pink.png',
  cubesGreen: '/assets/icons/cubes-green.png', palette: '/assets/icons/palette.png', lotus: '/assets/icons/lotus.png',
  infinity: '/assets/icons/infinity.png',
} as const;
export type IconName = keyof typeof ICONS;

// Emoji used across the pages -> the matching 3D icon from the templates.
export const EMOJI_ICON: Record<string, IconName> = {
  '🎮': 'gamepad', '🎬': 'play', '▶️': 'play', '📖': 'book', '📚': 'book', '📘': 'book', '📕': 'book',
  '🧩': 'puzzle', '🏆': 'trophy', '📊': 'chart', '📈': 'chart', '👨‍👩‍👧': 'parents', '👥': 'people',
  '🙌': 'people', '🤝': 'group', '👧': 'person', '🧒': 'person', '🧑‍🏫': 'personBlue', '👩‍🏫': 'personBlue',
  '🎯': 'target', '⭐': 'star', '🌟': 'star', '💻': 'desktop', '🖥️': 'desktop', '📱': 'mobile',
  '💗': 'heart', '❤️': 'heart', '🛡️': 'shield', '🔒': 'lock', '🔐': 'lock', '🚀': 'rocket',
  '⚙️': 'gears', '💡': 'bulb', '🧠': 'brain', '🏋️': 'brainGym', '🎨': 'palette', '🌱': 'plant',
  '🔢': 'numbers', '🟦': 'cubes', '🌀': 'maze', '🧭': 'targetBlue', '🗂️': 'database', '🏫': 'group',
};

export const AVATARS = ['/assets/home/avatar-1.jpg', '/assets/home/avatar-2.jpg', '/assets/home/avatar-3.jpg'];

export function Icon3D({ name, size = 56, className = '' }: { name: IconName; size?: number; className?: string }) {
  return <img loading="lazy" decoding="async" src={pic(ICONS[name])} alt="" aria-hidden style={{ height: size, width: 'auto' }} className={`mx-auto object-contain drop-shadow-sm ${className}`} />;
}

export function SectionHeader({ title, subtitle, light }: { title: string; subtitle?: string; light?: boolean }) {
  return (
    <div className="text-center mb-8">
      <h2 className={`text-2xl md:text-4xl font-black ${light ? 'text-white' : 'text-brand-navy'}`}>{title}</h2>
      {subtitle && <p className={`mt-2 font-bold ${light ? 'text-white/85' : 'text-brand-sky'}`}>{subtitle}</p>}
    </div>
  );
}

// Hero illustration: real brand artwork as a full scene with playful circles (template look).
export function HeroArt({ src, alt = 'Tahaddi', size = 200 }: { src?: string; alt?: string; size?: number }) {
  if (src) {
    return (
      <div className="relative">
        <div className="absolute -top-5 -right-4 w-20 h-20 rounded-full bg-brand-pink/80 z-0" />
        <div className="absolute -bottom-6 -left-5 w-28 h-28 rounded-full bg-sky-400/70 z-0" />
        <div className="absolute top-1/2 -left-7 w-12 h-12 rounded-full bg-amber-300 z-0" />
        <img {...picSet(src, '(min-width: 768px) 640px, 100vw')} alt={alt} loading="eager"
          className="relative z-10 w-full rounded-[2.2rem] shadow-card object-cover"
          style={{ objectPosition: 'left center' }} />
      </div>
    );
  }
  return (
    <div className="relative grid place-items-center">
      <div className="relative bg-white rounded-[3rem] shadow-card p-8 grid place-items-center">
        <Mascot size={size} />
      </div>
    </div>
  );
}

// Scattered solid circles at the edges of a section, like the template.
export function EdgeDots({ variant = 0 }: { variant?: number }) {
  const sets = [
    ['-right-10 top-10 w-24 h-24 bg-sky-400', '-left-8 bottom-10 w-16 h-16 bg-amber-300'],
    ['-left-10 top-16 w-24 h-24 bg-amber-300', '-right-8 bottom-6 w-20 h-20 bg-brand-pink'],
    ['-right-12 top-1/3 w-28 h-28 bg-brand-pink', '-left-6 top-10 w-14 h-14 bg-sky-400'],
  ];
  return (
    <>
      {sets[variant % sets.length].map((c, i) => (
        <span key={i} aria-hidden className={`pointer-events-none absolute rounded-full opacity-90 ${c}`} />
      ))}
    </>
  );
}

// Pastel tile with a 3D icon (falls back to an emoji when no icon is given).
const TILE_BG = ['bg-violet-50', 'bg-pink-50', 'bg-amber-50', 'bg-sky-50', 'bg-emerald-50', 'bg-orange-50'];
export function IconCard({ emoji, icon, title, sub, color, index = 0 }: {
  emoji?: string; icon?: IconName; title: string; sub?: string; color?: string; index?: number;
}) {
  const resolved = icon || (emoji ? EMOJI_ICON[emoji] : undefined);
  return (
    <div className={`tile ${color || TILE_BG[index % TILE_BG.length]}`}>
      <div className="h-16 grid place-items-center mb-2">
        {resolved ? <Icon3D name={resolved} size={60} /> : <span className="text-4xl">{emoji}</span>}
      </div>
      <div className="font-black text-brand-navy text-base md:text-lg leading-snug">{title}</div>
      {sub && <div className="text-[13px] text-slate-500 mt-1 leading-relaxed">{sub}</div>}
    </div>
  );
}

export function CheckItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-slate-700">
      <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-brand-green text-white grid place-items-center text-[11px] font-black">✓</span>
      <span>{children}</span>
    </li>
  );
}

// Steps row with arrow connectors (RTL numbered journey), like the template.
const STEP_COLORS = ['bg-blue-500', 'bg-orange-500', 'bg-emerald-500', 'bg-violet-500', 'bg-brand-pink', 'bg-sky-500'];
export function StepsRow({ steps }: { steps: { n: number; title: string; sub: string }[] }) {
  return (
    <div className="flex flex-col md:flex-row items-stretch gap-2">
      {steps.map((s, i) => (
        <div key={s.n} className="flex flex-col md:flex-row items-center flex-1 gap-2">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center w-full h-full">
            <div className={`mx-auto -mt-9 mb-2 w-12 h-12 grid place-items-center rounded-full text-white font-black text-lg ring-4 ring-white ${STEP_COLORS[i % STEP_COLORS.length]}`}>{s.n}</div>
            <div className="font-black text-brand-navy text-lg">{s.title}</div>
            <div className="text-sm text-slate-500 mt-1 leading-relaxed">{s.sub}</div>
          </div>
          {i < steps.length - 1 && <span className="text-brand-sky text-2xl font-black md:rotate-0 rotate-90">‹</span>}
        </div>
      ))}
    </div>
  );
}

export function Stars({ n = 5 }: { n?: number }) {
  return <div className="text-brand-yellow tracking-tight text-lg">{'★'.repeat(n)}</div>;
}

// soft gradient avatars (the old photo crops were blurry or cut): a mum, a dad or a family, in the brand colours
const AVATAR_BG = [
  'from-pink-300 to-rose-400', 'from-sky-300 to-blue-400', 'from-amber-200 to-orange-300',
  'from-violet-300 to-purple-400', 'from-emerald-200 to-teal-300', 'from-fuchsia-300 to-pink-400',
];
export function KidAvatar({ seed = 0, size = 52, name = '' }: { seed?: number; size?: number; name?: string }) {
  const emoji = /^(أم|ام|الأم|ماما)(\s|$)/.test(name.trim()) ? '👩' : /^(أب|اب|أبو|ابو|الأب|بابا)(\s|$)/.test(name.trim()) ? '👨' : '👪';
  const n = (name ? [...name].reduce((s, c) => s + c.charCodeAt(0), 0) : 0) + seed;
  return (
    <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.5 }}
      className={`rounded-full bg-gradient-to-br ${AVATAR_BG[n % AVATAR_BG.length]} grid place-items-center shrink-0 ring-4 ring-white shadow-[0_6px_16px_-6px_rgba(236,72,153,0.45)]`}>
      {emoji}
    </span>
  );
}

export function Testimonials({ items }: { items: { name: string; text: string; sub?: string }[] }) {
  return (
    <div className="grid md:grid-cols-3 gap-5">
      {items.map((t, i) => (
        <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex gap-4 items-start">
          <KidAvatar seed={i} size={60} name={t.name} />
          <div className="flex-1">
            <p className="text-slate-700 text-sm leading-relaxed">“{t.text}”</p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="font-black text-brand-navy text-sm">{t.name}{t.sub && <span className="text-xs text-slate-400 font-normal"> — {t.sub}</span>}</div>
              <Stars />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// The castle & landscape CTA band (real template art) used at the bottom of the pages.
export function CtaBanner({
  title, subtitle, to = '/register', label = 'ابدأ رحلة طفلك الآن ←',
}: { title: string; subtitle?: string; to?: string; label?: string }) {
  return (
    <section className="relative overflow-hidden bg-[#cdeefc]">
      {/* template art: mascot+star on the left, castle on the right; inner edges faded into the sky */}
      <img loading="lazy" decoding="async" {...picSet('/assets/home/cta-left.png', '520px')} alt="" aria-hidden
        className="hidden md:block absolute bottom-0 left-0 h-full max-w-[36%] object-cover object-right-bottom"
        style={{ WebkitMaskImage: 'linear-gradient(to left, transparent, #000 22%)', maskImage: 'linear-gradient(to left, transparent, #000 22%)' }} />
      <img loading="lazy" decoding="async" {...picSet('/assets/home/cta-right.png', '520px')} alt="" aria-hidden
        className="hidden md:block absolute bottom-0 right-0 h-full max-w-[36%] object-cover object-left-bottom"
        style={{ WebkitMaskImage: 'linear-gradient(to right, transparent, #000 22%)', maskImage: 'linear-gradient(to right, transparent, #000 22%)' }} />
      <div className="relative z-10 mx-auto max-w-xl px-6 py-14 md:py-16 text-center">
        <h2 className="text-2xl md:text-4xl font-black text-brand-navy drop-shadow-[0_2px_0_rgba(255,255,255,0.8)]">{title}</h2>
        {subtitle && <p className="mt-2 text-slate-700 font-medium">{subtitle}</p>}
        <Link to={to} className="btn-pink mt-6 text-lg shadow-card px-8">{label}</Link>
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
      <EdgeDots />
      <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center relative z-10">
        <div className="text-center md:text-right">
          {badge && <span className="chip bg-amber-100 text-amber-700 mb-3">{badge}</span>}
          <h1 className="text-3xl md:text-5xl font-black leading-tight text-brand-navy text-glow">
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

const fadeTo = (dir: 'left' | 'right', stop = 14) => {
  const m = `linear-gradient(to ${dir}, transparent 0%, #000 ${stop}%)`;
  return { WebkitMaskImage: m, maskImage: m };
};

// Template "style A" hero: full-bleed scene on the left fading into white, text block on the right.
export function InnerHero({
  img, title, subtitle, desc, cta = { to: '/register', label: 'ابدأ رحلة طفلك الآن ←' }, trust, children, position = 'left top',
}: {
  img: string; title: ReactNode; subtitle?: ReactNode; desc?: ReactNode;
  cta?: { to: string; label: string } | null; trust?: { icon: IconName; text: string }[];
  children?: ReactNode; position?: string;
}) {
  return (
    <section className="relative md:min-h-[480px] lg:min-h-[520px] bg-white">
      <img loading="eager" fetchPriority="high" decoding="sync" {...picSet(img, INNER_HERO)} alt="" aria-hidden
        className="hidden md:block absolute inset-y-0 left-0 h-full w-[58%] object-cover"
        style={{ objectPosition: position, ...preview(img), ...fadeTo('left') }} />
      <img loading="eager" fetchPriority="high" decoding="sync" {...picSet(img, INNER_HERO)} alt="" aria-hidden className="md:hidden w-full max-h-72 object-cover" style={{ objectPosition: position, ...preview(img) }} />
      <span aria-hidden className="hidden md:block absolute -left-10 bottom-10 w-24 h-24 rounded-full bg-brand-pink/90" />
      <span aria-hidden className="hidden md:block absolute left-14 -bottom-8 w-20 h-20 rounded-full bg-sky-400/90" />
      <span aria-hidden className="hidden md:block absolute -right-10 bottom-4 w-24 h-24 rounded-full bg-sky-300/80" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-9 md:py-16 grid md:grid-cols-[1fr_1.15fr]">
        <div className="text-center md:text-right">
          <h1 className="text-[2rem] md:text-5xl font-black leading-[1.25] text-brand-navy text-glow">{title}</h1>
          {subtitle && <p className="mt-3 text-lg md:text-2xl font-black text-brand-navy/90 text-glow">{subtitle}</p>}
          {desc && <p className="mt-4 text-base md:text-lg text-slate-700 font-medium leading-relaxed max-w-xl mx-auto md:mr-0 text-glow-soft">{desc}</p>}
          {children}
          {cta && (cta.to.startsWith('#')
            ? <a href={cta.to} className="btn-pink mt-7 text-lg px-8 shadow-card">{cta.label}</a>
            : <Link to={cta.to} className="btn-pink mt-7 text-lg px-8 shadow-card">{cta.label}</Link>)}
          {trust && <TrustRow items={trust} />}
        </div>
      </div>
    </section>
  );
}

// Template "style B" banner: room scene on both sides, centred title (store, about, faq, contact, journey).
export function BannerHero({
  left, right, title, subtitle, desc, children, tone = 'light',
}: { left: string; right?: string; title: ReactNode; subtitle?: ReactNode; desc?: ReactNode; children?: ReactNode; tone?: 'light' | 'dark' }) {
  // light: dark letters with a white glow · dark: white letters with a black shadow
  const dark = tone === 'dark';
  return (
    <section className="relative overflow-hidden bg-[#fbf3e6]">
      {/* soft blurred copy of the art fills the middle, like the room behind the template title */}
      <img loading="eager" fetchPriority="high" decoding="sync" {...picSet(left, BANNER)} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-50" />
      <div aria-hidden className={`absolute inset-0 ${dark ? 'bg-black/20' : 'bg-white/45'}`} />
      <img loading="eager" fetchPriority="high" decoding="sync" {...picSet(left, BANNER)} alt="" aria-hidden
        className="hidden md:block absolute inset-y-0 left-0 h-full max-w-[34%] object-cover object-right"
        style={fadeTo('left', 45)} />
      {right && (
        <img loading="eager" fetchPriority="high" decoding="sync" {...picSet(right, BANNER)} alt="" aria-hidden
          className="hidden md:block absolute inset-y-0 right-0 h-full max-w-[26%] object-cover object-left"
          style={fadeTo('right', 45)} />
      )}
      <img loading="eager" fetchPriority="high" decoding="sync" {...picSet(left, BANNER)} alt="" aria-hidden className="md:hidden relative w-full max-h-60 object-cover object-right" />
      <div className="relative z-10 mx-auto max-w-2xl px-6 py-9 md:py-20 text-center">
        <div className={dark ? 'text-on-dark' : ''}>
          <h1 className={`text-[2rem] md:text-5xl font-black leading-tight text-brand-navy ${dark ? '' : 'text-glow'}`}>{title}</h1>
          {subtitle && <p className={`mt-3 text-lg md:text-2xl font-black text-brand-navy ${dark ? '' : 'text-glow'}`}>{subtitle}</p>}
          {desc && <p className={`mt-3 text-base md:text-lg text-slate-700 font-bold leading-relaxed ${dark ? '' : 'text-glow-soft'}`}>{desc}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

// Row of small 3D-icon trust badges (used under heroes).
export function TrustRow({ items }: { items: { icon: IconName; text: string }[] }) {
  return (
    <div className="mt-7 flex flex-wrap gap-x-7 gap-y-4 justify-center md:justify-start">
      {items.map((it) => (
        <div key={it.text} className="flex flex-col items-center w-20 text-center">
          <Icon3D name={it.icon} size={38} />
          <span className="text-[11px] font-bold text-brand-navy mt-1 leading-tight">{it.text}</span>
        </div>
      ))}
    </div>
  );
}
