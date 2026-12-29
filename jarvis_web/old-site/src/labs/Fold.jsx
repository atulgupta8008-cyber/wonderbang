import { useEffect, useRef, useState } from 'react';
import { foldThickness, formatLength } from '../lib/physics.js';
import { Reads } from './ui.jsx';

const MARKS = [[0.00007, 'A human hair'], [0.0072, 'A pencil'], [0.043, 'A golf ball'], [0.22, 'A football'], [1.7, 'A person'], [5.5, 'A giraffe'], [73, 'Qutub Minar'], [330, 'Eiffel Tower'], [828, 'Burj Khalifa'], [8849, 'Mount Everest'], [100000, 'The edge of space'], [408000, 'The space station'], [3214000, 'The length of India'], [12742000, 'The width of the Earth'], [35786000, 'TV satellites'], [384400000, 'The Moon']];
export default function FoldLab() {
  const [n, setN] = useState(0);
  const [view, setView] = useState(Math.log2(foldThickness(0))); // log2 of the thickness being shown
  const at = useRef(view);
  useEffect(() => {
    const goal = Math.log2(foldThickness(n));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { at.current = goal; setView(goal); return undefined; }
    let id;
    const tick = () => {
      at.current += (goal - at.current) * 0.13;
      if (Math.abs(goal - at.current) < 0.002) at.current = goal;
      setView(at.current);
      if (at.current !== goal) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [n]);
  const top = 2 ** view / 0.62; // the stack always fills 62% of the picture; the world shrinks around it
  const layers = Math.min(2 ** n, 32);
  const last = [...MARKS].reverse().find(([h]) => foldThickness(n) >= h);
  return (
    <>
      <div className="view" style={{ overflow: 'hidden' }} role="img" aria-label={`Folded ${n} times: ${formatLength(foldThickness(n))}`}>
        {MARKS.map(([h, name]) => {
          const y = (h / top) * 100;
          if (y < 5 || y > 94) return null;
          return <div key={name} style={{ position: 'absolute', left: 0, right: 0, bottom: `${y}%`, borderTop: '2px solid currentColor', opacity: Math.min(1, (y - 5) / 6), padding: '4px 20px', textAlign: 'right', fontWeight: 600 }}>{name}, {formatLength(h)}</div>;
        })}
        <div style={{ position: 'absolute', bottom: 0, left: 'clamp(24px, 14%, 160px)', width: 'clamp(90px, 22%, 200px)', height: '62%', color: 'var(--ink)', background: `repeating-linear-gradient(#fff 0 calc(${100 / layers}% - 1px), var(--blue) 0 ${100 / layers}%)` }} />
        <p className="note">{formatLength(foldThickness(n))}</p>
      </div>
      <div className="controls">
        <button className="btn" onClick={() => setN((x) => Math.min(42, x + 1))} disabled={n === 42}>Fold it</button>
        <button className="btn quiet" onClick={() => setN((x) => Math.min(42, x + 5))} disabled={n === 42}>Fold 5 times</button>
        <button className="btn quiet" onClick={() => setN(0)} disabled={!n}>Start over</button>
      </div>
      <Reads items={[['Folds', n], ['Layers', (2 ** n).toLocaleString('en-IN')], ['Thicker than', last ? last[1] : 'nothing yet']]} />
    </>
  );
}
