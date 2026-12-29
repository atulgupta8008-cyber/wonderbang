// Takes the newspaper photos inside the real town, then draws the share images and app icons into public/.
// Run "npm run images" after adding a back issue. It uses the Edge or Chrome already installed on this computer.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { EDITIONS } from '../src/data/editions.js';

const at = (p) => new URL(`../${p}`, import.meta.url), only = process.argv.slice(2);
const font = (p) => `data:font/woff2;base64,${readFileSync(at(`node_modules/@fontsource-variable/${p}`)).toString('base64')}`;
const mark = (hook, bang) => `<path d="M13 25a19 19 0 1 1 27.500 17L32 46" fill="none" stroke="${hook}" stroke-width="10"/><path d="M26 14h12l-2.500 29h-7z" fill="${bang}"/><rect x="27" y="49" width="10" height="10" fill="${bang}"/>`;
const save = (name, dataUrl) => writeFileSync(at(`public/${name}`), Buffer.from(dataUrl.split(',')[1], 'base64'));
// How long to let each disaster run, in seconds, and where to stand.
const SHOTS = {
  'no-gravity': [15, { zoom: 0.92 }], 'upside-down': [2, { pitch: 0.22, zoom: 1 }], jupiter: [3, { zoom: 0.34, pitch: 0.34, focus: [2, 1, 12] }], 'no-friction': [6, { zoom: 0.8 }], 'no-air': [4, { zoom: 0.86 }], 'thick-air': [13, { pitch: 0.3, zoom: 0.95 }], 'endless-bounce': [13.5, { pitch: 0.22, zoom: 0.74 }],
  'deep-freeze': [8, { zoom: 0.74 }], 'boiling-day': [8, { zoom: 0.78 }], 'sun-out': [9, { zoom: 0.72, pitch: 0.4 }], 'everything-attracts': [17, { zoom: 0.6, pitch: 0.36 }], 'earth-stops': [2.3, { zoom: 1, pitch: 0.42 }], 'fast-spin': [3.2, { zoom: 0.95 }], 'moon-town': [6.5, { zoom: 0.72, pitch: 0.36 }],
  'mars-town': [6, { zoom: 0.78 }], 'titan-town': [7, { zoom: 0.78 }], giants: [6.5, { zoom: 0.7, pitch: 0.42 }], 'honey-lake': [7, { zoom: 0.5, pitch: 0.62, focus: [9, 0, 11] }],
};
for (const d of ['photos', 'og']) mkdirSync(at(`public/${d}`), { recursive: true });
const server = await createServer({ root: at('.').pathname.replace(/^\/(\w:)/, '$1'), server: { port: 5298, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const p = await browser.newPage({ viewport: { width: 1260, height: 860 } });
  await p.goto('http://localhost:5298/town'); await p.waitForSelector('.backdrop.on', { timeout: 40000 });
  await p.evaluate(() => { const t = window.wonderbang(); cancelAnimationFrame(t.raf); t.raf = 1; t.onFrame = null; t.listeners.clear(); for (let i = 0; i < 120; i++) t.sim.step(); });
  const shoot = (recipe, sec, view, ratio, width) => p.evaluate(([recipe, sec, { focus, pet, ...view }, ratio, width]) => {
    const t = window.wonderbang(); if (pet) focus = [...t.pets.values()][0].c.body.mid; if (!t.sim.normal) t.sim.reset(); t.sort(); t.puffs.length = 0; t.age = 5; t.spinA = 0; t.starShow = 0; t.focus = { at: focus || [0, 2, 0], zoom: 1 }; t.at.set(...t.focus.at); t.star = t.car = null;
    Object.assign(t.inset, { left: 0, right: 0, top: 0, bottom: 0 }); Object.assign(t.insetNow, t.inset); Object.assign(t.view, { yaw: 0.72, pitch: 0.5, zoom: 1, far: 0, lift: 0, vy: 0, vp: 0 }, view); t.drift = 0;
    if (recipe) t.sim.apply(recipe);
    for (let i = 0; i < sec * 60; i++) { t.sim.step(); if (t.sim.bodies.length !== t.count) t.sort(); if (i % 3 === 0) t.weather(1 / 20); }
    for (let i = 0; i < 80; i++) { t.draw(i % 4 ? 1e-9 : 0.05, 1); t.sky.copy(t.skyWant); }
    const c = t.photo(ratio, width); return [c.toDataURL('image/webp', 0.72), c.toDataURL('image/jpeg', 0.86)];
  }, [recipe, sec, view, ratio, width]);
  const photos = {};
  const planet = async () => { // Biscuit, out for lunch
    const g = await browser.newPage({ viewport: { width: 1200, height: 630 } }); await g.goto('http://localhost:5298/play'); await g.waitForSelector('.sky.on', { timeout: 40000 }); await g.evaluate(() => window.wonderplay.begin()); await g.waitForTimeout(4500);
    await g.evaluate(() => { const { live, grow } = window.wonderplay; live.me().ai = true; grow(1.7); live.view().cam.side = 1; }); await g.waitForTimeout(3200); await g.addStyleTag({ content: '.hud,.top{display:none!important}' });
    const shot = await g.screenshot({ type: 'jpeg', quality: 90 }); await g.close(); return `data:image/jpeg;base64,${shot.toString('base64')}`;
  };
  const front = async () => { // the name in 3D, just after it lands
    const g = await browser.newPage({ viewport: { width: 1200, height: 630 } }); await g.goto('http://localhost:5298/'); await g.waitForSelector('.landing.is-ready', { timeout: 40000 }); await g.addStyleTag({ content: '.top,.words{opacity:0!important}' }); await g.evaluate(() => { window.wonderscene.room = () => ({ top: 26, bottom: 14, width: 1200 }); window.wonderscene.resize(); }); await g.waitForTimeout(4000);
    writeFileSync(at('public/og/home.jpg'), await g.screenshot({ type: 'jpeg', quality: 88 })); await g.close();
  };
  if (!only.length || only.includes('home')) await front();
  if (!only.length || only.includes('play')) photos.play = await planet();
  await p.evaluate(() => { const t = window.wonderbang(); for (const id of [...t.pets.keys()]) t.release(id); });
  for (const e of EDITIONS) if (!only.length || only.includes(e.id)) { const [small, sharp] = await shoot(e.recipe, ...SHOTS[e.id], 1.5, 1080); save(`photos/${e.id}.webp`, small); photos[e.id] = sharp; }
  if (!only.length || only.includes('duck')) save('photos/duck.webp', (await shoot(null, 5, { focus: [9.2, 1.9, 9.2], zoom: 0.1, pitch: 0.16, yaw: 0.75 }, 1.25, 800))[0]);

  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const css = `@font-face{font-family:A;src:url(${font('anybody/files/anybody-latin-standard-normal.woff2')});font-weight:100 900;font-stretch:50% 150%}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;font-family:A;font-weight:900;color:#12103f}`;
  await page.setContent(`<style>${css}</style><body></body>`);
  for (const [id, photo] of Object.entries(photos)) {
    const e = EDITIONS.find((x) => x.id === id);
    await page.evaluate(async ([html, bg]) => { document.body.style.background = bg; document.body.innerHTML = html; await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, [e
      ? `<div style="padding:26px 44px"><p style="font-size:62px;line-height:1;font-stretch:135%;text-align:center;white-space:nowrap;border-bottom:7px solid;padding-bottom:14px">The Daily Bang</p><div style="display:flex;gap:34px;margin-top:26px;align-items:stretch"><p style="flex:1;align-self:center;font-size:${Math.min(118, 3500 / e.headline.length, 1010 / Math.max(...e.headline.split(/[ -]/).map((w) => w.length)))}px;line-height:.9;font-stretch:60%;text-wrap:balance">${e.headline}</p><img src="${photo}" style="width:640px;height:440px;object-fit:cover"></div></div>`
      : `<img src="${photo}" style="position:absolute;right:0;top:0;width:1200px;height:630px;object-fit:cover"><p style="position:absolute;left:56px;top:64px;color:#fff;font-size:150px;line-height:.86;font-stretch:70%;-webkit-text-stroke:14px #12103f;paint-order:stroke fill">Draw it.<br><span style="color:#ffd83a">Be it.</span></p><p style="position:absolute;left:62px;bottom:64px;color:#fff;font-size:44px;font-weight:800;-webkit-text-stroke:9px #12103f;paint-order:stroke fill">Wonderbang</p>`, e ? '#ffc2dd' : '#2323e6']);
    writeFileSync(at(`public/og/${id}.jpg`), await page.screenshot({ type: 'jpeg', quality: 84 }));
  }
  if (!only.length || only.includes('icons')) for (const [name, size, radius, scale] of [['icon-192', 192, 14, 0.82], ['icon-512', 512, 14, 0.82], ['apple-touch-icon', 180, 0, 0.78], ['icon-maskable', 512, 0, 0.62]]) {
    await page.setViewportSize({ width: size, height: size });
    const o = 32 - 32 * scale;
    await page.setContent(`<style>*{margin:0}svg{display:block}</style><svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" rx="${radius}" fill="#2323e6"/><g transform="translate(${o} ${o - 1.5}) scale(${scale})">${mark('#ff5fa8', '#ffd83a')}</g></svg>`);
    writeFileSync(at(`public/${name}.png`), await page.screenshot({ omitBackground: true }));
  }
} finally { await browser.close(); await server.close(); }
