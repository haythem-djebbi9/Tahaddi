/** Shared by the site (src/pic.ts) and the build (pictures.ts). */
export type Pictures = Record<string, [version: string, width: number, colour: string]>;

/** Widths of the smaller copies made at build time. */
export const WIDTHS = [480, 800, 1200, 1600];

// how wide the banner pictures are drawn, at least (their height is fixed, so they can be wider than their box)
export const HOME_HERO = '(min-width: 768px) max(62vw, 810px), 100vw';
export const INNER_HERO = '(min-width: 768px) max(58vw, 1000px), max(100vw, 520px)';
export const BANNER = '(min-width: 768px) 700px, max(100vw, 430px)';

export const heroSet = (all: Pictures, path: string) => {
  const p = all[path];
  if (!p || p[1] < 400) return '';
  return [...WIDTHS.filter((w) => w < p[1]).map((w) => `${path}?v=${p[0]}&w=${w} ${w}w`), `${path}?v=${p[0]} ${p[1]}w`].join(', ');
};

/** First picture of the most visited pages: downloaded at once (must match the page's own picture and size). */
export const HEROES: Record<string, [string, string]> = {
  '/': ['/assets/home/hero-scene.jpg', HOME_HERO],
  '/programs': ['/assets/heroes/programs.jpg', INNER_HERO],
  '/programs/brain': ['/assets/heroes/brain.jpg', INNER_HERO],
  '/programs/reading': ['/assets/heroes/reading.jpg', INNER_HERO],
  '/programs/intelligence': ['/assets/heroes/intelligence.jpg', INNER_HERO],
  '/platform': ['/assets/heroes/platform.jpg', INNER_HERO],
  '/for-parents': ['/assets/heroes/parents.jpg', INNER_HERO],
  '/for-teachers': ['/assets/heroes/teachers.jpg', INNER_HERO],
  '/programs/development': ['/assets/heroes/brain.jpg', INNER_HERO],
  '/programs/foundation': ['/assets/heroes/reading.jpg', INNER_HERO],
  '/programs/education': ['/assets/heroes/platform.jpg', INNER_HERO],
  '/student-journey': ['/assets/heroes/journey-l.jpg', BANNER],
  '/store': ['/assets/heroes/store-l.jpg', BANNER],
  '/about': ['/assets/heroes/about-l.jpg', BANNER],
  '/faq': ['/assets/heroes/faq-l.jpg', BANNER],
  '/contact': ['/assets/heroes/contact-l.jpg', BANNER],
};
