/**
 * Pictures of public/ prepared at build time, so every screen downloads only what it needs:
 *  - a manifest for src/pic.ts: { '/assets/x.jpg': [version, width, average colour] }
 *  - smaller copies in dist, in AVIF and WebP: x.jpg.w800.avif, x.jpg.w800.webp … and x.jpg.avif (full size).
 * The server picks the copy from "?w=" and the formats the browser accepts (backend/src/main.ts).
 */
import type { Plugin } from 'vite';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { heroSet, HEROES, WIDTHS, type Pictures } from './src/picture-sizes';

const RECIPE = 'r1';          // change it when the settings below change: browsers then fetch the new copies
const MAX_WIDTH = 2400;
const AVIF = { quality: 64, effort: 3, chromaSubsampling: '4:4:4' };
const WEBP = { quality: 88, effort: 4, smartSubsample: true };

const UNUSED = /^assets\/(hero-|how-tablet|cta-banner|home\/(avatar|cta-band))/; // first drafts, not shown by any page: no copies
const files = () => (readdirSync('public', { recursive: true }) as string[]).filter((f) => /\.(png|jpe?g)$/i.test(f)).map((f) => f.split('\\').join('/'));

export async function readPictures(): Promise<Pictures> {
  const out: Pictures = {};
  await Promise.all(files().map(async (f) => {
    const data = readFileSync(`public/${f}`);
    const h = createHash('md5').update(RECIPE).update(data);
    if (existsSync(`public/${f}.webp`)) h.update(readFileSync(`public/${f}.webp`));
    const { width = 0, hasAlpha } = await sharp(data).metadata();
    const scene = !hasAlpha && /^assets\/(heroes|home|prog-)/.test(f) && width >= 600;
    const tint = scene ? '#' + (await sharp(data).resize(1, 1, { fit: 'fill' }).removeAlpha().raw().toBuffer()).toString('hex').slice(0, 6) : '';
    out['/' + f] = [h.digest('hex').slice(0, 8), Math.min(width, MAX_WIDTH), tint];
  }));
  return Object.fromEntries(Object.entries(out).sort());
}

export function pictures(manifest: Pictures): Plugin {
  let dist = 'dist';
  return {
    name: 'tahaddi-pictures',
    apply: 'build',
    configResolved(c) { dist = c.build.outDir; },
    // the banner of the opened page starts downloading with the HTML, before the scripts
    transformIndexHtml() {
      const map = Object.fromEntries(Object.entries(HEROES).map(([route, [src, sizes]]) => [route, [heroSet(manifest, src), sizes]]));
      return [{
        tag: 'script', injectTo: 'head-prepend',
        children: `(function(){var h=${JSON.stringify(map)}[location.pathname.replace(/(.)\\/$/,'$1')];if(!h)return;var l=document.createElement('link');l.rel='preload';l.as='image';l.fetchPriority='high';l.imageSizes=h[1];l.imageSrcset=h[0];document.head.appendChild(l)})()`,
      }];
    },
    async closeBundle() {
      for (const f of files()) {
        const width = manifest['/' + f][1];
        if (width < 400 || UNUSED.test(f)) continue; // icons are light already
        const src = readFileSync(`public/${f}`);
        await Promise.all([...WIDTHS.filter((w) => w < width), 0].flatMap((w) => {
          const to = `${dist}/${f}${w ? `.w${w}` : ''}`;
          const im = () => sharp(src).resize(w || width);
          return [im().avif(AVIF).toFile(`${to}.avif`), ...(w ? [im().webp(WEBP).toFile(`${to}.webp`)] : [])];
        }));
      }
    },
  };
}
