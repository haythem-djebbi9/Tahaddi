/** Content hash of every picture of the site, made at build time (vite.config.ts). */
declare const __PICTURES__: Record<string, string>;

/**
 * Address of a picture with its version: /assets/x.jpg -> /assets/x.jpg?v=1a2b3c4d.
 * Browsers keep pictures for days; when a picture changes, its address changes too and the new one shows at once.
 * Uploaded files and outside addresses are returned as they are.
 */
export const pic = (path: string) => (path && __PICTURES__[path] ? `${path}?v=${__PICTURES__[path]}` : path);
