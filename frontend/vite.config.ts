import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

/** { '/assets/x.jpg': '1a2b3c4d' } for every picture of public/ (see src/pic.ts). */
function pictureVersions() {
  const out: Record<string, string> = {};
  for (const f of readdirSync('public', { recursive: true }) as string[]) {
    if (!/\.(png|jpe?g)$/i.test(f)) continue;
    const h = createHash('md5').update(readFileSync(`public/${f}`));
    try { h.update(readFileSync(`public/${f}.webp`)); } catch { /* no WebP copy */ }
    out['/' + f.split('\\').join('/')] = h.digest('hex').slice(0, 8);
  }
  return out;
}

export default defineConfig({
  plugins: [react()],
  define: { __PICTURES__: JSON.stringify(pictureVersions()) },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
    },
  },
});
