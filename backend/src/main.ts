import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';

const PROD = process.env.NODE_ENV === 'production';

/** On a public server, refuse to start with the development defaults. */
function checkProductionConfig() {
  if (!PROD) return;
  const problems: string[] = [];
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 32 || /change-me|tahaddi_secret/i.test(secret)) problems.push('JWT_SECRET must be a random value of at least 32 characters');
  if (!process.env.DB_PASS || process.env.DB_PASS === 'tahaddi_pass') problems.push('DB_PASS must be set to a private password');
  if (problems.length) {
    // eslint-disable-next-line no-console
    console.error('\n✗ Production configuration refused:\n  - ' + problems.join('\n  - ') + '\n');
    process.exit(1);
  }
}

/**
 * Pictures of the website have lighter copies next to them, made at build time (frontend/pictures.ts and
 * frontend/scripts/optimize_images.py): name.jpg.avif, name.jpg.webp and smaller ones, name.jpg.w800.avif…
 * Browsers get the lightest copy they accept under the usual address; "?w=800" asks for a smaller one.
 */
function lightPictures() {
  const site = join(process.cwd(), '..', 'frontend', 'dist');
  const known = new Map<string, boolean>();
  const has = (rel: string) => {
    if (!known.has(rel)) known.set(rel, existsSync(join(site, rel)));
    return known.get(rel);
  };
  return (req: any, res: any, next: () => void) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const [path, query = ''] = (req.url as string).split('?');
    if (!/\.(png|jpe?g)$/i.test(path) || path.startsWith('/api/') || path.startsWith('/uploads/')) return next();
    res.setHeader('Vary', 'Accept');
    let rel: string;
    try { rel = decodeURIComponent(path); } catch { return next(); }
    if (rel.includes('..') || !existsSync(join(site, rel))) return next();
    const accept = req.headers.accept || '';
    const formats = ['avif', 'webp'].filter((f) => accept.includes(`image/${f}`));
    const w = /(?:^|&)w=(480|800|1200|1600)(?:&|$)/.exec(query)?.[1];
    const copy = [...(w ? formats.map((f) => `.w${w}.${f}`) : []), ...formats.map((f) => `.${f}`)].find((c) => has(rel + c));
    if (copy) {
      req.url = path + copy;
      res.setHeader('Content-Type', copy.endsWith('.avif') ? 'image/avif' : 'image/webp'); // the file server doesn't know .avif
    }
    next();
  };
}

async function bootstrap() {
  checkProductionConfig();
  const uploadsDir = join(process.cwd(), 'uploads');
  if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });

  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  app.disable('x-powered-by');
  // behind the HTTPS proxy (Caddy): trust its X-Forwarded-* headers
  if (PROD) app.set('trust proxy', 1);
  // The site and the API share one address; in production only the public address may call the API from a browser.
  const site = (process.env.FRONTEND_URL || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
  app.enableCors(PROD && site.length ? { origin: site, credentials: true } : { origin: true, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: false }),
  );
  app.enableShutdownHooks();
  app.use(lightPictures());

  const port = process.env.PORT || 4000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`\n🚀 Tahaddi is running: http://localhost:${port}   (API: http://localhost:${port}/api)\n`);
}
bootstrap();
