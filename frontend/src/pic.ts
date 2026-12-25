import { heroSet, type Pictures } from './picture-sizes';

/** Every picture of the site: content version, width, average colour; made at build time (pictures.ts). */
declare const __PICTURES__: Pictures;

/**
 * Address of a picture with its version: /assets/x.jpg -> /assets/x.jpg?v=1a2b3c4d.
 * Browsers keep pictures for a year; when a picture changes, its address changes too and the new one shows at once.
 * Uploaded files and outside addresses are returned as they are.
 */
export const pic = (path: string) => (path && __PICTURES__[path] ? `${path}?v=${__PICTURES__[path][0]}` : path);

/**
 * <img {...picSet(path, '400px')}>: the browser downloads the copy that fits its screen.
 * `sizes` is the width the picture is drawn at (CSS sizes).
 */
export const picSet = (path: string, sizes: string) => {
  const srcSet = path ? heroSet(__PICTURES__, path) : '';
  return srcSet ? { sizes, srcSet, src: pic(path) } : { src: pic(path) };
};

/** Soft plain colour shown in place of a scene until it has arrived (only for pictures that fill their box). */
export const preview = (path: string) => {
  const colour = __PICTURES__[path]?.[2];
  return colour ? { backgroundColor: `${colour}66` } : {};
};
