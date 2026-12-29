import { useEffect, useRef } from 'react';
import { getTown, onFrame, useStage } from '../world/stage.js';

/** True if nothing about these laws would move a letter hanging on a page. */
const hangs = (l) => l.gravity === 1 && l.air < 200 && l.grip >= 0.5 && l.bounce < 0.3 && l.spin < 0.1 && l.pull < 0.1;
const felt = (l) => l.heat > 45 || l.heat < 0 || l.sun < 0.2 || l.air < 0.1; // but these would still change it

// The headline is made of real letters, and they obey the same laws as the town.
export default function Loose({ lines, as: Tag = 'h1', className = '' }) {
  const box = useRef();
  const { broken, rewinding, recipe } = useStage();
  const state = !broken || rewinding ? 'rest' : !hangs(recipe.laws) ? 'loose' : felt(recipe.laws) ? 'held' : 'away';
  useEffect(() => {
    if (!broken || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const items = [...box.current.querySelectorAll('.ch')].map((el) => { const r = el.getBoundingClientRect(); return { el, x: 0, y: 0, r: 0, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 40, vr: (Math.random() - 0.5) * 60, left: r.left, top: r.top, w: r.width, h: r.height, wait: Math.random() * 0.5 }; });
    const floor = () => document.querySelector('.dock')?.getBoundingClientRect().top ?? window.innerHeight;
    let t = 0;
    return onFrame((dt) => {
      const sim = getTown()?.sim; if (!sim) return;
      const l = sim.laws, W = window.innerWidth, H = floor(); t += dt;
      for (const i of items) {
        if (sim.rewinding) { i.el.classList.remove('hollow'); const k = Math.exp(-dt * 5); i.x *= k; i.y *= k; i.r *= k; i.vx = i.vy = i.vr = 0; } else {
          if (t < i.wait) continue;
          const held = hangs(l);
          i.el.classList.toggle('hollow', l.air < 0.1);
          if (held) { if (l.heat > 45) { i.y += dt * 9; i.sag = Math.min(2.4, (i.sag || 1) + dt * 0.16); } else if (l.heat < 0) i.x = Math.sin(t * 70 + i.left) * 1.4; } else {
            const cx = i.left + i.x + i.w / 2 - W / 2, cy = i.top + i.y + i.h / 2 - H / 2;
            i.vy += (l.air > 200 ? -60 : l.gravity * 1500) * dt; i.vx += cx * l.spin * 5 * dt - cx * l.pull * 3 * dt; i.vy += cy * l.spin * 5 * dt - cy * l.pull * 3 * dt;
            const drag = Math.exp(-dt * Math.min(3, l.air * 0.12)); i.vx *= drag; i.vy *= drag; i.x += i.vx * dt; i.y += i.vy * dt; i.r += i.vr * dt;
            const e = 0.25 + 0.72 * l.bounce, rub = 1 - Math.min(1, l.grip * 5 * dt);
            if (i.top + i.y + i.h > H) { i.y = H - i.h - i.top; if (i.vy > 60 && l.grip === 0) i.vx += (Math.random() - 0.5) * 500; i.vy = -Math.abs(i.vy) * e; if (Math.abs(i.vy) < 40) i.vy = 0; i.vx *= rub; i.vr *= rub; }
            if (l.spin === 0 && i.top + i.y < 0) { i.y = -i.top; i.vy = Math.abs(i.vy) * e; i.vx *= rub; i.vr *= rub; }
            if (l.spin === 0) { if (i.left + i.x < 0) { i.x = -i.left; i.vx = Math.abs(i.vx) * 0.8; } if (i.left + i.x + i.w > W) { i.x = W - i.w - i.left; i.vx = -Math.abs(i.vx) * 0.8; } }
          }
        }
        i.el.style.transform = `translate(${i.x.toFixed(1)}px,${i.y.toFixed(1)}px) rotate(${i.r.toFixed(1)}deg)${i.sag && !sim.rewinding ? ` scaleY(${i.sag.toFixed(3)})` : ''}`;
      }
    });
  }, [broken]);
  useEffect(() => { if (!broken) box.current.querySelectorAll('.ch').forEach((el) => { el.style.transform = ''; }); }, [broken]);
  return (
    <Tag ref={box} className={`loose ${className}`} data-state={state} aria-label={lines.join(' ')}>
      {lines.map((line) => <span className="line" key={line} aria-hidden="true">{[...line].map((c, i) => (c === ' ' ? <span key={i}> </span> : <span className="ch" key={i}>{c}</span>))}</span>)}
    </Tag>
  );
}
