// An X-ray of your drawing, with everything it's eaten still inside. For looking at, and for showing people.
import * as THREE from 'three';
import { INK, ink, shared } from '../world/print.js';
import { G, SHEET, makeShape } from '../life/shape.js';
import { paint } from '../life/paint.js';
import { shapeOf } from './View.js';
import { stuff } from './stuff.js';

const pictures = new Map(), SIZE = 176;
/** Small pictures of things, taken once each. */
export function snaps(ids) {
  const need = ids.filter((id) => !pictures.has(id)); if (!need.length) return pictures;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE; const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(SIZE, SIZE, false); r.setClearColor(0, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100), sun = new THREE.DirectionalLight('#ffffff', 3.5); sun.position.set(-2, 5, 5); scene.add(sun, new THREE.HemisphereLight('#ffffff', '#ffffff', 1));
  const was = [shared.uDark.value, shared.uGlow.value, shared.uCell.value, shared.uInk.value.clone()]; shared.uDark.value = 0; shared.uGlow.value = 0; shared.uCell.value = 4.2; shared.uInk.value.set('#6a66ff');
  for (const id of need) { const s = stuff(id), m = new THREE.Mesh(shapeOf(id), ink({ color: s.own || INK.pink, tintable: false })), d = Math.hypot(...s.half) * 5.1; cam.position.set(d * 0.62, d * 0.42, d * 0.68); cam.lookAt(0, 0, 0); scene.add(m); r.render(scene, cam); scene.remove(m); m.material.dispose(); const c = document.createElement('canvas'); c.width = c.height = SIZE; c.getContext('2d').drawImage(canvas, 0, 0); pictures.set(id, c); }
  [shared.uDark.value, shared.uGlow.value, shared.uCell.value] = was; shared.uInk.value.copy(was[3]); r.dispose(); r.forceContextLoss(); return pictures;
}
/** Draws the X-ray into a square of the given size. */
export function xray(ctx, x0, y0, size, { drawing, ate }) {
  const shape = makeShape(drawing); if (!shape) return; const [a, b, c, d] = shape.box, k = (size * 0.94) / Math.max(c - a, d - b), ox = x0 + (size - (c - a) * k) / 2 - a * k, oy = y0 + (size - (d - b) * k) / 2 - b * k, full = G * k;
  const skin = document.createElement('canvas'); skin.width = skin.height = Math.ceil(full); const s = skin.getContext('2d'); paint(s, drawing, full, {}); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#5f8bff'; s.fillRect(0, 0, full, full);
  ctx.save(); ctx.globalAlpha = 0.45; ctx.filter = `blur(${size * 0.02}px)`; ctx.drawImage(skin, ox, oy); ctx.filter = 'none'; ctx.globalAlpha = 0.9; ctx.drawImage(skin, ox, oy);
  const line = document.createElement('canvas'); line.width = line.height = Math.ceil(full); const l = line.getContext('2d'); paint(l, { strokes: drawing.strokes.map((q) => ({ ...q, w: q.w * 0.4 })), eyes: [] }, full, {}); l.globalCompositeOperation = 'source-in'; l.fillStyle = '#dfe9ff'; l.fillRect(0, 0, full, full); ctx.globalAlpha = 0.32; ctx.drawImage(line, ox, oy); ctx.restore();
  const list = Object.entries(ate).sort((p, q) => stuff(q[0]).girth - stuff(p[0]).girth).flatMap(([id, n]) => Array(Math.min(n, 1 + Math.ceil(Math.sqrt(n)))).fill(id)).slice(0, 90), put = [], pics = snaps([...new Set(list)]);
  let seed = list.length * 91 + 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spots = []; for (let i = 0; i < G * G; i++) if (shape.mask[i] && shape.deep[i] > 1.5) spots.push(i); if (!spots.length) return; const thick = Math.max(...spots.map((i) => shape.deep[i])), area = Math.sqrt(spots.length / Math.max(8, list.length));
  for (const id of list) { let best = null; const want = area * (0.72 + rnd() * 0.5); for (let t = 0; t < 46; t++) { const i = spots[Math.floor(rnd() * spots.length)], X = i % G, Y = Math.floor(i / G), room = Math.min(shape.deep[i] * 1.02, thick, want, ...put.map((q) => Math.hypot(q.X - X, q.Y - Y) - q.r * 0.8)); if (room > (best?.r || 1.1)) best = { X, Y, r: room }; } if (!best) continue; put.push(best); const w = best.r * k * 2.9; ctx.save(); ctx.translate(ox + (best.X + 0.5) * k, oy + (best.Y + 0.5) * k); ctx.rotate((rnd() - 0.5) * 2.4); ctx.drawImage(pics.get(id), -w / 2, -w / 2, w, w); ctx.restore(); }
  for (const [ex, ey] of drawing.eyes || []) { const X = ox + (ex / SHEET) * full, Y = oy + (ey / SHEET) * full, r = full * 0.036; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fill(); ctx.fillStyle = INK.night; ctx.beginPath(); ctx.arc(X + r * 0.25, Y, r * 0.5, 0, 7); ctx.fill(); }
}
/** A picture to send: the X-ray, a name and a boast. */
export async function poster(trip, boast) {
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; await document.fonts.load('900 60px "Anybody Variable"');
  const font = (px, stretch = 'condensed') => { x.font = `900 ${px}px "Anybody Variable"`; if ('fontStretch' in x) x.fontStretch = stretch; };
  x.fillStyle = '#0b0a2a'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgb(95 139 255 / .16)'; x.lineWidth = 2; for (let i = 60; i < W; i += 60) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let i = 60; i < H; i += 60) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
  xray(x, 90, 200, 900, trip); x.textBaseline = 'alphabetic'; x.fillStyle = INK.yellow; let s = 190; font(s); while (x.measureText(trip.name).width > W - 110 && s > 50) font(s -= 6); x.fillText(trip.name, 54, 60 + s * 0.76);
  x.fillStyle = '#fff'; let f = 58; font(f); while (x.measureText(boast).width > W - 110 && f > 26) font(f -= 2); x.fillText(boast, 54, H - 112); x.fillStyle = INK.pink; font(38); x.fillText(window.location.host, 54, H - 50);
  return new Promise((r) => { c.toBlob((b) => r(new File([b], 'xray.png', { type: 'image/png' })), 'image/png'); });
}
