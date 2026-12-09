// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// Padrão = GitHub Pages do projeto (https://marcelooliveira-ia.github.io/odonto_space_site/).
// Domínio próprio / Vercel: defina PUBLIC_SITE_URL=https://seudominio.com.br e PUBLIC_BASE_PATH=/
const site = process.env.PUBLIC_SITE_URL || 'https://marcelooliveira-ia.github.io';
const base = process.env.PUBLIC_BASE_PATH || '/odonto_space_site';
const prefix = base === '/' ? '' : base.replace(/\/$/, '');

// lastmod do sitemap = data do último commit do arquivo da página (src/pages/<página>.astro).
// Sem git ou sem histórico do arquivo, a URL sai sem lastmod (como antes).
function lastmodFor(url) {
  const slug = new URL(url).pathname.slice(prefix.length).replace(/^\/|\/$/g, '') || 'index';
  const file = `src/pages/${slug}.astro`;
  if (!existsSync(file)) return undefined;
  try {
    const d = execSync(`git log -1 --format=%cI -- "${file}"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return d || undefined;
  } catch { return undefined; }
}

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'directory' },
  vite: { build: { assetsInlineLimit: 0 } },
  compressHTML: true,
  // Endereço antigo (versão anterior do site): Ortodontia e Invisalign agora são duas páginas.
  redirects: { '/ortodontia-invisalign': `${prefix}/invisalign` },
  integrations: [sitemap({
    filter: (page) => !page.includes('/404'),
    serialize: (item) => {
      const lastmod = lastmodFor(item.url);
      return lastmod ? { ...item, lastmod } : item;
    },
  })],
});
