import { useEffect, useRef } from 'react';
import { getTown, onFrame, useStage } from '../world/stage.js';

/** Little paper notes pinned to whatever is misbehaving. */
export default function Notes() {
  const { notes } = useStage();
  const refs = useRef(new Map());
  useEffect(() => onFrame(() => {
    const town = getTown(); if (!town) return;
    const asked = document.querySelector('.asked'), held = document.querySelector('.shout[data-state="held"]'), taken = [], narrow = window.innerWidth <= 900, card = narrow ? null : document.querySelector('.card')?.offsetWidth, top = asked ? asked.getBoundingClientRect().bottom + 14 : narrow && document.querySelector('.card') ? document.querySelector('.card').getBoundingClientRect().bottom + 10 : 74, left = held && !narrow ? held.getBoundingClientRect().bottom + 24 : top + (asked ? 0 : 30), bottom = (document.querySelector('.dock')?.getBoundingClientRect().top ?? window.innerHeight) - 14;
    for (const n of notes) {
      const el = refs.current.get(n.id); if (!el) continue;
      const live = town.age >= n.from && town.age < n.until;
      el.classList.toggle('show', live);
      if (!live) continue;
      const w = el.offsetWidth, h = el.offsetHeight, at = ((n.pin || n.pet || n.latest) && town.place(n.pet ? { pet: n.pet } : n.latest ? { thing: true } : n.pin)) || { x: window.innerWidth / 2, y: top + 120, on: true };
      // Notes sit in the margins, never over the town, with a string to whatever they're about.
      const side = narrow ? 0 : at.x < window.innerWidth * 0.5 ? -1 : 1, paper = side > 0 && document.querySelector('.extra')?.offsetHeight;
      let x = side ? (side < 0 && !card ? w / 2 + 40 : side < 0 ? card + w / 2 + 24 : window.innerWidth - w / 2 - 40) : window.innerWidth / 2, y = narrow ? top + h / 2 : (paper ? 84 + paper + 40 + h / 2 : Math.max((side < 0 ? left : top) + h / 2, at.y - h * 0.8));
      x = Math.min(window.innerWidth - w / 2 - 14, Math.max(w / 2 + 14, x)); y = Math.min(bottom - h / 2, Math.max(top + h / 2, y));
      for (const t of taken) if (Math.abs(t.x - x) < (t.w + w) / 2 && Math.abs(t.y - y) < (t.h + h) / 2 + 8) y = t.y + (t.h + h) / 2 + 10;
      taken.push({ x, y, w, h });
      n.x = n.x === undefined ? x : n.x + (x - n.x) * 0.12; n.y = n.y === undefined ? y : n.y + (y - n.y) * 0.12;
      el.style.translate = `${(n.x - w / 2).toFixed(1)}px ${(n.y - h / 2).toFixed(1)}px`;
      const line = el.firstChild; const dx = at.x - n.x, dy = at.y - n.y, len = Math.hypot(dx, dy);
      line.style.display = (n.pin || n.pet || n.latest) && at.on ? '' : 'none'; line.style.width = `${len}px`; line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    }
  }), [notes]);
  return (
    <div className="notes" role="status" aria-live="polite">
      {notes.map((n) => (
        <div className="note" key={n.id} ref={(el) => { if (el) refs.current.set(n.id, el); else refs.current.delete(n.id); }}>
          <i className="string" /><div>{n.fresh && <span className="new">New on your record</span>}{n.title && <strong>{n.title}</strong>}<p>{n.text}</p></div>
        </div>
      ))}
    </div>
  );
}
