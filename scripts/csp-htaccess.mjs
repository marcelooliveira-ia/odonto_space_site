// Gera a CSP do dist/.htaccess a partir dos scripts inline reais do build (hashes sha256).
// Com PUBLIC_GTM_ID, libera somente os domínios do Google Tag Manager / Google Analytics.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const DIST = resolve('dist');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const hashes = new Set();
for (const f of walk(DIST).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (m[1].trim()) hashes.add(`'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  }
}
const gtm = Boolean(process.env.PUBLIC_GTM_ID);
const G = gtm ? ' https://*.googletagmanager.com' : '';
const GA = gtm ? ' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com' : '';
const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].sort().join(' ')}${G}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data:${GA}`,
  "font-src 'self'",
  `connect-src 'self'${GA}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');
const p = join(DIST, '.htaccess');
const ht = readFileSync(p, 'utf8');
const re = /Header always set Content-Security-Policy "[^"]*"/;
if (!re.test(ht)) { console.error('CSP não encontrada no .htaccess'); process.exit(1); }
writeFileSync(p, ht.replace(re, `Header always set Content-Security-Policy "${csp}"`));
console.log(`CSP do .htaccess: ${hashes.size} script(s) inline${gtm ? ' + Google Tag Manager/Analytics' : ''}.`);
