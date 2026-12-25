import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { SectionHeader } from './marketing';
import { picSet } from '../pic';

export type ShowcaseProgram = {
  id: string; slug: string; label: string; title: string; description: string; details?: string; image: string; color: string;
  link: string; buttonLabel: string; ages: string; points?: string[]; courses: number; courseProgram?: string | null;
  courseProgramLabel?: string; published?: boolean; order?: number;
};

/** colour themes the admin picks from (class names written out in full for Tailwind) */
export const PROGRAM_THEMES: Record<string, { name: string; bg: string; title: string; btn: string; dot: string; soft: string; hero: string }> = {
  blue: { name: 'أزرق', bg: 'bg-sky-50', title: 'text-brand-blue', btn: 'bg-brand-blue hover:bg-blue-600 text-white', dot: 'bg-brand-blue', soft: 'bg-sky-100 text-sky-700', hero: 'from-sky-100 to-white' },
  pink: { name: 'وردي', bg: 'bg-pink-50', title: 'text-brand-pink', btn: 'bg-brand-pink hover:bg-pink-600 text-white', dot: 'bg-brand-pink', soft: 'bg-pink-100 text-pink-700', hero: 'from-pink-100 to-white' },
  amber: { name: 'أصفر', bg: 'bg-amber-50', title: 'text-amber-500', btn: 'bg-amber-400 hover:bg-amber-500 text-white', dot: 'bg-amber-400', soft: 'bg-amber-100 text-amber-700', hero: 'from-amber-100 to-white' },
  violet: { name: 'بنفسجي', bg: 'bg-violet-50', title: 'text-violet-600', btn: 'bg-violet-500 hover:bg-violet-600 text-white', dot: 'bg-violet-500', soft: 'bg-violet-100 text-violet-700', hero: 'from-violet-100 to-white' },
  emerald: { name: 'أخضر', bg: 'bg-emerald-50', title: 'text-emerald-600', btn: 'bg-emerald-500 hover:bg-emerald-600 text-white', dot: 'bg-emerald-500', soft: 'bg-emerald-100 text-emerald-700', hero: 'from-emerald-100 to-white' },
  orange: { name: 'برتقالي', bg: 'bg-orange-50', title: 'text-orange-500', btn: 'bg-orange-500 hover:bg-orange-600 text-white', dot: 'bg-orange-500', soft: 'bg-orange-100 text-orange-700', hero: 'from-orange-100 to-white' },
};
export const themeOf = (c?: string) => PROGRAM_THEMES[c || ''] || PROGRAM_THEMES.blue;
export const programHref = (p: Pick<ShowcaseProgram, 'link' | 'slug'>) => p.link || `/programs/p/${encodeURIComponent(p.slug)}`;
export const coursesLabel = (n: number) => (n === 1 ? 'دورة واحدة' : n === 2 ? 'دورتان' : n <= 10 ? `${n} دورات` : `${n} دورة`);

// shown only if the server cannot be reached
const FALLBACK: ShowcaseProgram[] = [
  { id: 'brain', slug: 'brain', label: 'برنامج', title: 'تحدي الدماغ', image: '/assets/prog-brain.jpg', color: 'blue', link: '/programs/brain', buttonLabel: 'اكتشف البرنامج', ages: '', courses: 0,
    description: 'أنشطة وتمارين لتطوير التركيز والذاكرة والتفكير الإبداعي وبناء الثقة بالنفس.' },
  { id: 'reading', slug: 'reading', label: 'برنامج', title: 'تحدي القراءة', image: '/assets/prog-reading.jpg', color: 'pink', link: '/programs/reading', buttonLabel: 'اكتشف البرنامج', ages: '', courses: 0,
    description: 'رحلة شيقة لإتقان مهارات القراءة والكتابة والفهم بطريقة ممتعة وتفاعلية.' },
  { id: 'intelligence', slug: 'intelligence', label: 'برنامج', title: 'تنمية الذكاء والتركيز', image: '/assets/prog-intelligence.jpg', color: 'amber', link: '/programs/intelligence', buttonLabel: 'اكتشف البرنامج', ages: '', courses: 0,
    description: 'أنشطة وتمارين ممتعة لتنمية الذكاء والتركيز ومجموعة من القدرات والمهارات الأساسية بطريقة تفاعلية.' },
];

/** Time each slide stays: long enough to glance at the cards (3.5 to 6 s); hovering, touching or «اقرأ المزيد» pauses it. */
export const readingMs = (texts: string[]) => {
  const words = texts.join(' ').split(/\s+/).filter(Boolean).length;
  return Math.min(6000, Math.max(3500, Math.round((words / 6) * 1000) + 1000));
};
const LONG = 130; // characters before «اقرأ المزيد»

export function ProgramCard({ p, preview, expanded, onToggle }: { p: ShowcaseProgram; preview?: boolean; expanded?: boolean; onToggle?: () => void }) {
  const [own, setOwn] = useState(false);
  const open = expanded ?? own;
  const toggle = onToggle || (() => setOwn((x) => !x));
  const long = (p.description || '').length > LONG;
  const t = themeOf(p.color);
  const href = programHref(p);
  const btnCls = `btn ${t.btn} mt-5 text-sm self-center md:self-start`;
  const label = `${p.buttonLabel || 'اكتشف البرنامج'} ←`;
  return (
    <div className={`group h-full rounded-3xl overflow-hidden ${t.bg} border border-white shadow-sm hover:shadow-card hover:-translate-y-1 transition duration-300 flex flex-col text-center md:text-right`}>
      <div className="overflow-hidden h-52 bg-white/60 shrink-0">
        {p.image
          ? <img {...picSet(p.image, '(min-width: 768px) 420px, 100vw')} alt={p.title} loading="lazy" decoding="async" draggable={false} className="w-full h-full object-cover object-top transition duration-500 group-hover:scale-105" />
          : <div className="w-full h-full grid place-items-center text-6xl">🎯</div>}
      </div>
      <div className="px-6 pb-6 flex flex-col flex-1">
        <div className="mt-1 text-2xl font-black text-brand-navy">{p.label || 'برنامج'}</div>
        <h3 className={`text-3xl font-black leading-tight ${t.title}`}>{p.title || 'عنوان البرنامج'}</h3>
        {(p.ages || p.courses > 0) && (
          <div className="flex flex-wrap gap-2 mt-2 justify-center md:justify-start">
            {p.ages && <span className={`chip text-xs ${t.soft}`}>👶 {p.ages}</span>}
            {p.courses > 0 && <span className={`chip text-xs ${t.soft}`}>🎬 {coursesLabel(p.courses)}</span>}
          </div>
        )}
        <div className="flex-1 mt-3">
          <p className="text-slate-600 text-[15px] leading-relaxed"
            style={long && !open ? { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : undefined}>{p.description}</p>
          {long && (
            <button type="button" onClick={toggle} aria-expanded={open} className={`mt-1 text-sm font-black ${t.title} hover:underline`}>
              {open ? 'أقل ↑' : 'اقرأ المزيد ↓'}
            </button>
          )}
        </div>
        {preview ? <span className={btnCls}>{label}</span>
          : /^https?:\/\//.test(href) ? <a href={href} target="_blank" rel="noreferrer" className={btnCls}>{label}</a>
          : <Link to={href} className={btnCls}>{label}</Link>}
      </div>
    </div>
  );
}

/**
 * «برامجنا»: every program the admin published, in his order, in a carousel that scrolls sideways
 * (swipe on phones, arrows and dots on computers). 3 cards visible on desktop, 2 on tablets, 1 + a peek on phones.
 */
export function ProgramsCarousel({ title = 'برامجنا', subtitle, items: given, exclude, preview, autoplay = true }: {
  title?: string; subtitle?: string; items?: ShowcaseProgram[]; exclude?: string; preview?: boolean; autoplay?: boolean;
}) {
  const [loaded, setLoaded] = useState<ShowcaseProgram[] | null>(null);
  useEffect(() => {
    if (given) return;
    api.get('/showcase/programs').then((r) => setLoaded(r.data)).catch(() => setLoaded(FALLBACK));
  }, [given]);
  const items = (given || loaded)?.filter((p) => p.id !== exclude) || null;

  const track = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ index: 0, pages: 1, atStart: true, atEnd: true, visible: 1 });

  const geometry = () => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return null;
    const gap = parseFloat(getComputedStyle(el).columnGap || '0') || 0;
    return { el, step: card.offsetWidth + gap, rtl: getComputedStyle(el).direction === 'rtl' };
  };

  const measure = useCallback(() => {
    const g = geometry();
    if (!g) return;
    const { el, step } = g;
    const scrolled = Math.abs(el.scrollLeft); // RTL browsers count scrollLeft from 0 towards negative values
    const max = el.scrollWidth - el.clientWidth;
    const visible = Math.max(1, Math.round((el.clientWidth + 1) / step));
    const pages = Math.max(1, (items?.length || 0) - visible + 1);
    setPos({ index: Math.min(pages - 1, Math.round(scrolled / step)), pages, atStart: scrolled < 8, atEnd: scrolled > max - 8, visible });
  }, [items?.length]);

  useEffect(() => {
    measure();
    const el = track.current;
    el?.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => { el?.removeEventListener('scroll', measure); window.removeEventListener('resize', measure); };
  }, [measure, items?.length]);

  // the card we are heading to, so quick repeated clicks add up instead of restarting from mid-animation
  const want = useRef<number | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>();
  const goTo = (i: number) => {
    const g = geometry();
    if (!g) return;
    const target = Math.max(0, Math.min(pos.pages - 1, i));
    want.current = target;
    clearTimeout(settle.current);
    settle.current = setTimeout(() => { want.current = null; }, 700);
    g.el.scrollTo({ left: (g.rtl ? -1 : 1) * target * g.step, behavior: 'smooth' });
  };
  const go = (dir: 1 | -1) => { // 1 = next program
    const g = geometry();
    if (g) goTo((want.current ?? Math.round(Math.abs(g.el.scrollLeft) / g.step)) + dir);
  };

  // ---- automatic scrolling: waits the time needed to read the visible cards, pauses while the visitor is busy
  const [hover, setHover] = useState(false);
  const [stopped, setStopped] = useState(false); // the visitor pressed ⏸
  const [expanded, setExpanded] = useState<string | null>(null);
  const [hidden, setHidden] = useState(typeof document !== 'undefined' && document.hidden);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  const shown = (items || []).slice(pos.index, pos.index + pos.visible);
  const delay = readingMs(shown.map((p) => `${p.label} ${p.title} ${p.description}`));
  const running = autoplay && !reduced && pos.pages > 1 && !stopped;
  const paused = !running || hover || hidden || !!expanded;
  const [cycle, setCycle] = useState(0); // restarts the progress bar of the current dot
  useEffect(() => {
    setCycle((c) => c + 1);
    if (paused) return;
    const k = setTimeout(() => goTo(pos.index >= pos.pages - 1 ? 0 : pos.index + 1), delay);
    return () => clearTimeout(k);
  }, [pos.index, pos.pages, paused, delay]);

  if (items && items.length === 0) return null;
  const arrows = pos.pages > 1;

  return (
    <div>
      {title && <SectionHeader title={title} subtitle={subtitle} />}
      <div className="relative" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        onTouchStart={() => setHover(true)} onTouchEnd={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
        {arrows && (
          <>
            <button type="button" onClick={() => go(-1)} disabled={pos.atStart} aria-label="البرنامج السابق"
              className="hidden md:grid absolute top-1/2 -translate-y-1/2 -right-3 z-10 w-11 h-11 place-items-center rounded-full bg-white shadow-soft text-brand-navy text-xl font-black hover:scale-110 transition disabled:opacity-30 disabled:hover:scale-100">→</button>
            <button type="button" onClick={() => go(1)} disabled={pos.atEnd} aria-label="البرنامج التالي"
              className="hidden md:grid absolute top-1/2 -translate-y-1/2 -left-3 z-10 w-11 h-11 place-items-center rounded-full bg-white shadow-soft text-brand-navy text-xl font-black hover:scale-110 transition disabled:opacity-30 disabled:hover:scale-100">←</button>
          </>
        )}
        <div ref={track} tabIndex={0} aria-label={title || 'البرامج'}
          className="flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-px-1 no-scrollbar py-3 px-1 -my-3 focus:outline-none">
          {(items || [0, 1, 2].map(() => null)).map((p, i) => (
            <div key={p?.id || i} className="snap-start shrink-0 basis-[85%] sm:basis-[calc((100%_-_1.25rem)/2)] lg:basis-[calc((100%_-_2.5rem)/3)]">
              {p ? <ProgramCard p={p} preview={preview} expanded={expanded === p.id} onToggle={() => setExpanded((x) => (x === p.id ? null : p.id))} />
                : <div className="h-[26rem] rounded-3xl bg-slate-100 animate-pulse" />}
            </div>
          ))}
        </div>
      </div>
      {arrows && (
        <div className="flex justify-center items-center gap-2 mt-5">
          <div className="flex gap-2" role="tablist" aria-label="التنقل بين البرامج">
            {Array.from({ length: pos.pages }).map((_, i) => (
              <button key={i} type="button" onClick={() => goTo(i)} aria-label={`المجموعة ${i + 1}`} aria-selected={pos.index === i} role="tab"
                className={`h-2.5 rounded-full transition-all overflow-hidden ${pos.index === i ? 'w-10 bg-slate-300' : 'w-2.5 bg-slate-300 hover:bg-slate-400'}`}>
                {/* the current dot fills up during the reading time, then the next programs come */}
                {pos.index === i && (
                  <span key={cycle} className="block h-full bg-brand-navy rounded-full"
                    style={running ? { animation: `carousel-fill ${delay}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' } : { width: '100%' }} />
                )}
              </button>
            ))}
          </div>
          {autoplay && !reduced && (
            <button type="button" onClick={() => setStopped((x) => !x)} className="mr-2 w-8 h-8 rounded-full bg-white shadow-soft text-brand-navy text-xs grid place-items-center hover:scale-110 transition"
              aria-label={stopped ? 'تشغيل التمرير التلقائي' : 'إيقاف التمرير التلقائي'} title={stopped ? 'تشغيل التمرير التلقائي' : 'إيقاف التمرير التلقائي'}>
              {stopped ? '▶' : '⏸'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
