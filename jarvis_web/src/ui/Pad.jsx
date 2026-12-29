import { useEffect, useRef, useState } from 'react';
import { IDEAS, doodle } from '../data/creatures.js';
import { INKS, paint } from '../life/paint.js';
import { SHEET, makeShape } from '../life/shape.js';
import { hatch, openCard, setPad, useStage } from '../world/stage.js';
import { play } from '../lib/sound.js';
import Icon from './icons.jsx';

const PENS = [['Thin', 18], ['Medium', 34], ['Fat', 62]];
const DRAFT = 'wonderbang.draft';

/** A sheet of paper. Whatever's on it when you press the button is alive a second later. */
export default function Pad() {
  const { pad, unknown } = useStage();
  const box = useRef(), canvas = useRef(), art = useRef({ strokes: [], eyes: [] }), live = useRef(null), past = useRef([]);
  const [ink, setInk] = useState(1), [pen, setPen] = useState(1), [eye, setEye] = useState(false), [, bump] = useState(0), [idea, setIdea] = useState(''), [say, setSay] = useState(''), [going, setGoing] = useState(false);
  const draw = () => { const c = canvas.current; if (!c) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); paint(x, live.current ? { ...art.current, strokes: [...art.current.strokes, live.current] } : art.current, c.width, { eyes: true }); };
  useEffect(() => {
    if (!pad) return undefined;
    setGoing(false); setSay(''); box.current.showModal(); play('paper');
    try { const d = JSON.parse(sessionStorage.getItem(DRAFT)); if (d?.strokes?.length && !art.current.strokes.length) art.current = d; } catch { /* no draft */ }
    const c = canvas.current, fit = () => { const s = Math.round(c.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (s && c.width !== s) { c.width = c.height = s; } draw(); }, o = new ResizeObserver(fit); o.observe(c); fit(); bump((n) => n + 1);
    return () => o.disconnect();
  }, [pad]);
  if (!pad) return null;
  const keep = () => { past.current.push(JSON.stringify(art.current)); if (past.current.length > 60) past.current.shift(); };
  const settle = () => { try { sessionStorage.setItem(DRAFT, JSON.stringify(art.current)); } catch { /* fine */ } bump((n) => n + 1); draw(); };
  const at = (e) => { const r = canvas.current.getBoundingClientRect(), f = (v) => Math.round(Math.min(SHEET - 14, Math.max(14, v))); return [f(((e.clientX - r.left) / r.width) * SHEET), f(((e.clientY - r.top) / r.height) * SHEET)]; };
  const down = (e) => {
    if (e.button > 0 || live.current) return; e.preventDefault(); canvas.current.setPointerCapture(e.pointerId); setSay('');
    if (eye) { const p = at(e); keep(); const near = art.current.eyes.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 60); if (near >= 0) art.current.eyes.splice(near, 1); else if (art.current.eyes.length < 9) art.current.eyes.push(p); play('pop'); settle(); return; }
    keep(); live.current = { c: ink, w: PENS[pen][1], p: at(e) }; draw();
  };
  const move = (e) => { const s = live.current; if (!s) return; for (const q of e.nativeEvent.getCoalescedEvents?.() || [e]) { const [x, y] = at(q), n = s.p.length; if (Math.hypot(x - s.p[n - 2], y - s.p[n - 1]) > 7) s.p.push(x, y); } if (Math.random() < 0.25) play('scribble'); draw(); };
  const up = () => { const s = live.current; if (!s) return; live.current = null; if (art.current.strokes.length < 60) art.current.strokes.push(s); settle(); };
  const undo = () => { const last = past.current.pop(); if (last) { art.current = JSON.parse(last); settle(); } };
  const wake = () => {
    if (!art.current.strokes.length || !makeShape(art.current)) { setSay('It needs a bit more body than that. Go bigger.'); return; }
    setGoing(true); const drawing = JSON.parse(JSON.stringify(art.current));
    setTimeout(() => { setPad(false); const id = hatch({ drawing }); if (id) { openCard(id); art.current = { strokes: [], eyes: [] }; past.current = []; try { sessionStorage.removeItem(DRAFT); } catch { /* fine */ } } }, 420);
  };
  const any = art.current.strokes.length > 0;
  return (
    <dialog ref={box} className={`pad-box ${going ? 'going' : ''}`} onClose={() => { if (!going) setPad(false); }} aria-labelledby="pad-title">
      <div className="pad">
        <div className="sheet">
          <canvas ref={canvas} className={eye ? 'sticking' : ''} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Drawing sheet. Draw with a mouse, a finger or a pen." role="img" />
          {!any && !live.current && <p className="sheet-hint">{idea || (unknown ? `One ${unknown}, please` : 'Draw anything. Badly is best.')}</p>}
        </div>
        <div className="kit">
          <h2 id="pad-title">What shall we wake up?</h2>
          <div className="inks" role="group" aria-label="Colour">{INKS.map((k, i) => <button key={k.id} style={{ '--ink': k.ink }} aria-label={k.name} aria-pressed={!eye && ink === i} onClick={() => { setInk(i); setEye(false); }} />)}</div>
          <div className="pens" role="group" aria-label="Pen">{PENS.map(([n, w], i) => <button key={n} aria-label={n} aria-pressed={!eye && pen === i} onClick={() => { setPen(i); setEye(false); }}><i style={{ width: w / 2.2, height: w / 2.2 }} /></button>)}</div>
          <button className="eye-tool" aria-pressed={eye} onClick={() => setEye(!eye)}><i />Stick on an eye</button>
          <div className="pad-row"><button onClick={undo} disabled={!past.current.length}><Icon name="back" size={20} />Undo</button><button onClick={() => { keep(); art.current = { strokes: [], eyes: [] }; settle(); }} disabled={!any}>Clear</button><button onClick={() => setIdea(IDEAS[(IDEAS.indexOf(idea) + 1 + Math.floor(Math.random() * 5)) % IDEAS.length])}>{idea ? 'Another idea' : 'I need an idea'}</button><button onClick={() => { keep(); art.current = doodle(); setIdea(''); settle(); }}>Draw one for me</button></div>
          {idea && any && <p className="pad-idea">{idea}</p>}
          <button className="btn wake" onClick={wake} disabled={!any || going}>Bring it to life</button>
          <p className="pad-say" role="status">{say || (eye ? 'Tap where the eye goes. It walks the way it’s looking.' : '')}</p>
        </div>
        <button className="paper-x" onClick={() => box.current.close()} aria-label="Close the drawing sheet"><Icon name="close" /></button>
      </div>
    </dialog>
  );
}
