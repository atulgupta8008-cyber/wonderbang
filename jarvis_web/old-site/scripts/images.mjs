// Draws the app icons and one share image per page into public/. Run "npm run images" after adding questions.
// Uses the Edge or Chrome already installed on this computer.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { BRAND, TAGLINE } from '../src/brand.js';
import { EXPERIMENTS, ITEMS } from '../src/data/index.js';

const at = (p) => new URL(`../${p}`, import.meta.url);
const font = (p) => `data:font/woff2;base64,${readFileSync(at(`node_modules/@fontsource-variable/${p}`)).toString('base64')}`;
const mark = (hook, bang) => `<path d="M13 25a19 19 0 1 1 27.500 17L32 46" fill="none" stroke="${hook}" stroke-width="10"/><path d="M26 14h12l-2.500 29h-7z" fill="${bang}"/><rect x="27" y="49" width="10" height="10" fill="${bang}"/>`;
const css = `@font-face{font-family:A;src:url(${font('anybody/files/anybody-latin-standard-normal.woff2')});font-weight:100 900;font-stretch:50% 150%}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;font:800 80px/1 A;overflow:hidden}`;
const LOOK = [['#2323e6', '#fff', '#ff8ac4', '#ffe14d'], ['#ff8ac4', '#12103f', '#2323e6', '#fff'], ['#ffe14d', '#12103f', '#ff5fae', '#2323e6'], ['#0c0b2e', '#fff', '#ff8ac4', '#ffe14d'], ['#c9bfff', '#12103f', '#e8409a', '#2323e6']];
const FIELD = { blue: 0, pink: 1, yellow: 2, night: 3, lilac: 4 };
mkdirSync(at('public/og'), { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
const card = async (page, name, text, [bg, fg, hook, bang], home) => {
  const size = home ? 140 : text.length > 105 ? 56 : text.length > 70 ? 66 : 80;
  await page.setContent(`<style>${css}</style><body style="background:${bg};color:${fg}"><svg viewBox="0 0 64 64" style="position:absolute;right:${home ? 30 : -30}px;top:${home ? 40 : 60}px;width:${home ? 420 : 540}px;opacity:1">${mark(hook, bang)}</svg><p style="position:absolute;left:64px;top:64px;width:${home ? 780 : 690}px;font-size:${size}px;text-wrap:balance">${text}</p><p style="position:absolute;left:64px;bottom:56px;font-size:40px">${home ? TAGLINE : BRAND}</p></body>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: at(`public/og/${name}.png`).pathname.slice(1) });
};
const jobs = [['home', 'Wonder<br>bang', LOOK[0], true], ...ITEMS.map((it, i) => [it.id, it.q, LOOK[EXPERIMENTS[i] ? FIELD[EXPERIMENTS[i].field] : i % 5]])];
await Promise.all(Array.from({ length: 4 }, async () => { const page = await browser.newPage({ viewport: { width: 1200, height: 630 } }); for (let j = jobs.shift(); j; j = jobs.shift()) await card(page, ...j); }));
const page = await browser.newPage();
for (const [name, size, radius, scale] of [['icon-192', 192, 14, 0.82], ['icon-512', 512, 14, 0.82], ['apple-touch-icon', 180, 0, 0.78], ['icon-maskable', 512, 0, 0.62]]) {
  await page.setViewportSize({ width: size, height: size });
  const o = 32 - 32 * scale;
  await page.setContent(`<style>*{margin:0}svg{display:block}</style><svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" rx="${radius}" fill="#2323e6"/><g transform="translate(${o} ${o - 1.5}) scale(${scale})">${mark('#ff8ac4', '#ffe14d')}</g></svg>`);
  await page.screenshot({ path: at(`public/${name}.png`).pathname.slice(1), omitBackground: true });
}
await browser.close();
