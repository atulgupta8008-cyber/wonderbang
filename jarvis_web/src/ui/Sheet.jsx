import { useEffect, useRef, useState } from 'react';
import { IDEAS, doodle } from '../data/creatures.js';
import { INKS, paint } from '../life/paint.js';
import { SHEET, makeShape } from '../life/shape.js';
import { play } from '../lib/sound.js';
import Icon from './icons.jsx';

const PENS = [['Thin', 18], ['Medium', 34], ['Fat', 62]], BLANK = { strokes: [], eyes: [] };
/** Paper and pens. Hands over whatever's on it when the button is pressed. */
export default function Sheet({ action, onWake, children }) {
  const canvas = useRef(), art = useRef(BLANK), live = useRef(null), past = useRef([]);
  const [ink, setInk] = useState(1), [pen, setPen] = useState(1), [eye, setEye] = useState(false), [, bump] = useState(0), [say, setSay] = useState(''), [idea, setIdea] = useState('Draw anything'), [going, setGoing] = useState(false);
  const draw = () => { const c = canvas.current; if (!c) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); paint(x, live.current ? { ...art.current, strokes: [...art.current.strokes, live.current] } : art.current, c.width, { eyes: true }); };
  useEffect(() => { const c = canvas.current, fit = () => { const s = Math.round(c.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (s && c.width !== s) c.width = c.height = s; draw(); }, o = new ResizeObserver(fit); o.observe(c); fit(); return () => o.disconnect(); }, []);
  useEffect(() => { const t = setInterval(() => { if (!art.current.strokes.length && !live.current) setIdea(IDEAS[Math.floor(Math.random() * IDEAS.length)]); }, 2600); return () => clearInterval(t); }, []);
  const keep = () => { past.current.push(JSON.stringify(art.current)); if (past.current.length > 60) past.current.shift(); }, done = () => { bump((n) => n + 1); draw(); };
  const at = (e) => { const r = canvas.current.getBoundingClientRect(), f = (v) => Math.round(Math.min(SHEET - 14, Math.max(14, v))); return [f(((e.clientX - r.left) / r.width) * SHEET), f(((e.clientY - r.top) / r.height) * SHEET)]; };
  const down = (e) => {
    if (e.button > 0 || live.current) return; e.preventDefault(); canvas.current.setPointerCapture(e.pointerId); setSay('');
    if (eye) { const p = at(e); keep(); const eyes = [...art.current.eyes], near = eyes.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 60); if (near >= 0) eyes.splice(near, 1); else if (eyes.length < 9) eyes.push(p); art.current = { ...art.current, eyes }; play('pop'); done(); return; }
    keep(); live.current = { c: ink, w: PENS[pen][1], p: at(e) }; done();
  };
  const move = (e) => { const s = live.current; if (!s) return; for (const q of e.nativeEvent.getCoalescedEvents?.() || [e]) { const [x, y] = at(q), n = s.p.length; if (Math.hypot(x - s.p[n - 2], y - s.p[n - 1]) > 7) s.p.push(x, y); } if (Math.random() < 0.25) play('scribble'); draw(); };
  const up = () => { const s = live.current; if (!s) return; live.current = null; if (art.current.strokes.length < 60) art.current = { ...art.current, strokes: [...art.current.strokes, s] }; done(); };
  const wake = (drawing) => { if (!drawing.strokes.length || !makeShape(drawing)) { setSay('It needs a bit more body than that. Go bigger.'); return; } setGoing(true); play('paper'); setTimeout(() => { onWake(JSON.parse(JSON.stringify(drawing))); }, 380); };
  const any = art.current.strokes.length > 0 || live.current;
  return (
    <div className={`sketch ${going ? 'going' : ''}`}>
      <div className="paper-sheet">
        <canvas ref={canvas} className={eye ? 'sticking' : ''} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Drawing sheet. Draw with a mouse, a finger or a pen." role="img" />
        {!any && <p className="nudge" key={idea}>{idea}</p>}
        <div className="edits"><button onClick={() => { const l = past.current.pop(); if (l) { art.current = JSON.parse(l); done(); } }} disabled={!past.current.length} aria-label="Undo" title="Undo"><Icon name="back" size={20} /></button><button onClick={() => { keep(); art.current = BLANK; done(); }} disabled={!any} aria-label="Clear the sheet" title="Clear"><Icon name="close" size={20} /></button></div>
      </div>
      <div className="tools">
        <div className="pots" role="group" aria-label="Colour">{INKS.map((k, i) => <button key={k.id} style={{ '--ink': k.ink }} aria-label={k.name} aria-pressed={!eye && ink === i} onClick={() => { setInk(i); setEye(false); }} />)}</div>
        <div className="nibs" role="group" aria-label="Pen">{PENS.map(([n, w], i) => <button key={n} aria-label={n} aria-pressed={!eye && pen === i} onClick={() => { setPen(i); setEye(false); }}><i style={{ width: w / 2.4, height: w / 2.4 }} /></button>)}<button className="eyeball" aria-label="Stick on an eye" title="Stick on an eye" aria-pressed={eye} onClick={() => { setEye(!eye); setSay(eye ? '' : 'Tap where the eye goes. It runs the way it’s looking.'); }}><i /></button></div>
      </div>
      <div className="wakes"><button className="go" onClick={() => wake(art.current)} disabled={!any || going}>{action}</button><button className="lazy" onClick={() => { keep(); art.current = doodle(); setSay(''); done(); }}>Draw one for me</button></div>
      <p className="mutter" role="status">{say}</p>
      {children}
    </div>
  );
}
