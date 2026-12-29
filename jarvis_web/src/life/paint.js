// Draws a drawing. Used by the sheet of paper, by the creature's skin and by share pictures, so they always match.
import { G, SHEET, look } from './shape.js';

export const INKS = [ // the pen, and what closed shapes fill up with
  { id: 'night', name: 'Black', ink: '#12103f', fill: '#ffffff' }, { id: 'pink', name: 'Pink', ink: '#ff5fa8', fill: '#ffa3cd' }, { id: 'yellow', name: 'Yellow', ink: '#ffd83a', fill: '#ffec9a' },
  { id: 'mint', name: 'Green', ink: '#35cf9a', fill: '#8fe8c8' }, { id: 'orange', name: 'Orange', ink: '#ff6a3d', fill: '#ffae90' }, { id: 'sky', name: 'Blue', ink: '#3f8cff', fill: '#9cc6ff' },
];
export function paint(ctx, drawing, size, { bleed = false, eyes = false } = {}) {
  const k = size / SHEET, cell = size / G, { strokes } = drawing; ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  if (strokes.length) {
    const { fill } = look(strokes); // enclosed areas, drawn slightly too big so they tuck in under the lines
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const c = fill[y * G + x]; if (c >= 0) { ctx.fillStyle = INKS[c].fill; ctx.fillRect((x - 1.15) * cell, (y - 1.15) * cell, cell * 3.3, cell * 3.3); } }
  }
  const run = (extra) => { for (const s of strokes) { ctx.strokeStyle = INKS[s.c].ink; ctx.lineWidth = Math.max(s.w, (SHEET / G) * 2.4) * k + extra; ctx.beginPath(); ctx.moveTo(s.p[0] * k, s.p[1] * k); if (s.p.length === 2) ctx.lineTo(s.p[0] * k + 0.01, s.p[1] * k); for (let i = 2; i < s.p.length - 2; i += 2) ctx.quadraticCurveTo(s.p[i] * k, s.p[i + 1] * k, ((s.p[i] + s.p[i + 2]) / 2) * k, ((s.p[i + 1] + s.p[i + 3]) / 2) * k); if (s.p.length > 2) ctx.lineTo(s.p[s.p.length - 2] * k, s.p[s.p.length - 1] * k); ctx.stroke(); } };
  if (bleed) { ctx.globalCompositeOperation = 'destination-over'; run(cell * 6); ctx.globalCompositeOperation = 'source-over'; }
  run(0);
  if (eyes) for (const [x, y] of drawing.eyes || []) { ctx.fillStyle = '#fff'; ctx.strokeStyle = INKS[0].ink; ctx.lineWidth = 7 * k; ctx.beginPath(); ctx.arc(x * k, y * k, 42 * k, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INKS[0].ink; ctx.beginPath(); ctx.arc((x + 10) * k, y * k, 20 * k, 0, 7); ctx.fill(); }
  ctx.restore();
}
/** The colour a creature mostly is, for its name tag. */
export function mainInk(drawing) { const n = INKS.map(() => 0); for (const s of drawing.strokes) n[s.c] += s.p.length; return INKS[n.indexOf(Math.max(...n))]; }
