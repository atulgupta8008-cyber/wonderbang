import { useEffect, useRef } from 'react';
import { onFilm, planOf } from '../world/stage.js';

const COLOURS = ['#4b46f2', '#8a80f0', '#ff5fa8', '#ffd83a']; // the ones at the back are dimmer
/** What it's practising, right now, in its head. Every runner is a real attempt from one of the background workers. */
export default function Dream({ id, on }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current, x = c.getContext('2d'), known = planOf(id); if (!known) return undefined;
    const { plan, corners } = known, order = new Map(); for (let j = 0, o = 0; j < plan.n; j++) if (plan.rest[j * 3 + 2] > 0) order.set(j, o++);
    const quads = plan.cells.map((_, i) => [4, 5, 7, 6].map((k) => order.get(corners[i * 8 + k]))), lanes = COLOURS.map((colour, i) => ({ colour, film: null, t: 0, delay: i * 0.25 })), queue = [];
    const off = onFilm((who, film) => { if (who === id && film.shots.length > 4) { queue.push(film); if (queue.length > 8) queue.shift(); } });
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let raf, last = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000), dpr = Math.min(2, window.devicePixelRatio || 1); last = now;
      const W = c.clientWidth, H = c.clientHeight; if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      const s = Math.min(W / 24, H / 10.5), base = H - 16; x.fillStyle = 'rgba(255,255,255,.28)'; for (let m = 0; m * s < W; m += 2) x.fillRect(m * s, base + 6, 2, m % 10 ? 4 : 9);
      lanes.forEach((l, i) => {
        if (!l.film) { l.delay -= dt; if (l.delay < 0 && queue.length) { l.film = queue.pop(); l.t = 0; } else return; }
        const { shots, every } = l.film, f = Math.min(shots.length - 1, Math.floor((l.t += dt * (calm ? 1 : 2.4)) / every)), a = shots[f], end = shots.length * every, fade = Math.min(1, l.t * 5, Math.max(0, (end + 0.8 - l.t) * 4)), y0 = base - (3 - i) * H * 0.045, x0 = 4 * s + i * 5;
        if (l.t > end + 0.8) { l.film = null; l.delay = Math.random() * 0.15; return; }
        x.save(); x.translate(0, y0); x.scale(1, fade); x.translate(0, -y0); x.fillStyle = l.colour; x.beginPath(); // the shape of the body at this moment
        for (const q of quads) { x.moveTo(x0 + a[q[0] * 2] * s, y0 - a[q[0] * 2 + 1] * s); for (let k = 1; k < 4; k++) x.lineTo(x0 + a[q[k] * 2] * s, y0 - a[q[k] * 2 + 1] * s); x.closePath(); } x.fill(); x.lineWidth = 3; x.strokeStyle = l.colour; x.lineJoin = 'round'; x.stroke(); x.restore();
      });
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); off(); };
  }, [id]);
  return <canvas ref={ref} className={`dream ${on ? 'on' : ''}`} aria-hidden="true" />;
}
