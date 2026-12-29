// After the normal build: writes a real HTML file for every page, plus sitemap, robots and manifest.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.env.NODE_ENV = 'production';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const { render, metaFor, NOT_FOUND, allPaths, jsonLd, BRAND, SITE_URL, DESCRIPTION } = await import(pathToFileURL(join(root, 'dist-ssr/entry-server.js')));
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const fonts = readdirSync(join(dist, 'assets')).filter((f) => /^(anybody-latin-standard-normal|hanken-grotesk-latin-wght-normal).*\.woff2$/.test(f));
if (fonts.length !== 2) throw new Error(`Expected 2 fonts to preload, found ${fonts.length}`);
const preload = fonts.map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`).join('\n    ');

function head(m) {
  const url = SITE_URL + (m.path || '/'), img = SITE_URL + m.image;
  return [
    `<title>${esc(m.title)}</title>`, `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="robots" content="${m.noindex ? 'noindex' : 'index, follow, max-image-preview:large'}" />`,
    m.path && `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${m.item ? 'article' : 'website'}" />`, `<meta property="og:site_name" content="${BRAND}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`, `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${url}" />`, `<meta property="og:image" content="${img}" />`,
    '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${esc(m.item ? m.item.q : `${BRAND}: ${m.description}`)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />', preload,
    `<script type="application/ld+json">${jsonLd(m)}</script>`,
  ].filter(Boolean).join('\n    ');
}
async function page(path, meta, file) {
  const html = template.replace(/<!--head-->[\s\S]*<!--\/head-->/, () => head(meta)).replace('<div id="root"></div>', `<div id="root">${await render(path)}</div>`.replace(/\$/g, '$$$$'));
  const out = join(dist, file);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}
const paths = allPaths();
for (const p of paths) await page(p, metaFor(p), p === '/' ? 'index.html' : `${p.slice(1)}/index.html`);
await page('/not-found', NOT_FOUND, '404.html');

const open = paths.filter((p) => !metaFor(p).noindex);
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${open.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
writeFileSync(join(dist, 'site.webmanifest'), JSON.stringify({ name: BRAND, short_name: BRAND, description: DESCRIPTION, start_url: '/', scope: '/', display: 'standalone', background_color: '#2323e6', theme_color: '#2323e6', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 2));
rmSync(join(root, 'dist-ssr'), { recursive: true });
console.log(`Wrote ${paths.length + 1} pages (${open.length} in the sitemap).`);
