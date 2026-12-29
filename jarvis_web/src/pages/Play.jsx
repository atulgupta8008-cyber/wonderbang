import { useEffect, useRef, useState } from 'react';
import { TAGLINE } from '../brand.js';
import { canUse3D } from '../lib/device.js';
import { play } from '../lib/sound.js';
import { Link } from '../lib/router.jsx';
import { paint } from '../life/paint.js';
import { unpack } from '../life/post.js';
import { begin, boot, elsewhere, feast, listen, live, onTick, progress, quit, redraw, setOpen, setVisitor, shelf, unboot, useGame } from '../play/game.js';
import Sheet from '../ui/Sheet.jsx';
import Belly from '../ui/Belly.jsx';
import Icon from '../ui/icons.jsx';

const touchy = () => window.matchMedia('(pointer: coarse)').matches;
function Mini({ drawing, size = 96 }) { const c = useRef(); useEffect(() => { const x = c.current.getContext('2d'); x.clearRect(0, 0, size * 2, size * 2); if (drawing) paint(x, drawing, size * 2, { eyes: true }); }, [drawing, size]); return <canvas ref={c} width={size * 2} height={size * 2} aria-hidden="true" />; }

/** Press and hold to run towards your finger, tap to jump. Works the same with a mouse. */
function Steer() {
  const pad = useRef(), nub = useRef();
  useEffect(() => {
    const el = pad.current; let id = null, from = null, t0 = 0, far = 0; const { input } = live, touch = touchy();
    const stop = () => { id = null; input.x = input.y = 0; nub.current?.classList.remove('on'); };
    const aim = (e) => { let x, y, full; if (touch) { x = e.clientX - from[0]; y = e.clientY - from[1]; full = 52; const l = Math.hypot(x, y), k = l > full ? full / l : 1; nub.current.style.setProperty('--x', `${x * k}px`); nub.current.style.setProperty('--y', `${y * k}px`); if (l > full * 1.7) from = [e.clientX - (x / l) * full * 1.7, e.clientY - (y / l) * full * 1.7]; } else { const c = live.me(), v = live.view(); if (!c || !v) return; const at = v.place(c.p); x = e.clientX - at.x; y = e.clientY - at.y; full = 90; } const l = Math.hypot(x, y) || 1, k = Math.min(1, l / full) / l; input.x = x * k; input.y = -y * k; };
    const down = (e) => { if (id !== null || e.button > 0) return; e.preventDefault(); el.setPointerCapture(e.pointerId); id = e.pointerId; from = [e.clientX, e.clientY]; t0 = performance.now(); far = 0; if (touch) { nub.current.style.left = `${from[0]}px`; nub.current.style.top = `${from[1]}px`; nub.current.style.setProperty('--x', '0px'); nub.current.style.setProperty('--y', '0px'); } };
    const move = (e) => { if (e.pointerId !== id) return; far = Math.max(far, Math.hypot(e.clientX - from[0], e.clientY - from[1])); if (touch && far > 8) nub.current.classList.add('on'); if (!touch || far > 8) aim(e); };
    const up = (e) => { if (e.pointerId !== id) return; if (performance.now() - t0 < 210 && far < 12) input.jump = true; stop(); };
    const hold = onTick(() => { if (id !== null && !touch && performance.now() - t0 > 160 && !input.x && !input.y) aim({ clientX: from[0], clientY: from[1] }); });
    const wheel = (e) => { e.preventDefault(); const v = live.view(); if (v) v.cam.zoom = Math.min(1.8, Math.max(0.6, v.cam.zoom * Math.exp(e.deltaY * 0.0008))); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', stop); el.addEventListener('wheel', wheel, { passive: false }); return () => { stop(); hold(); };
  }, []);
  return <><div ref={pad} className="steer" aria-hidden="true" /><div ref={nub} className="nub" aria-hidden="true"><i /></div></>;
}
const HINTS = { run: ['Arrow keys, WASD, or hold the mouse to run', 'Drag to run'], jump: ['Space to jump', 'Tap to jump'], slam: ['Space again in mid-air to slam', 'Tap again in mid-air to slam'], spit: ['E spits out the last thing you ate', 'The pink button spits things out'] };

function Hud() {
  const { words, next, ready, rivals, hint, planet, me, eaten } = useGame(), bar = useRef(), count = useRef(), tags = useRef(new Map()), [menu, setMenu] = useState(false);
  useEffect(() => onTick(() => { // things that move every frame skip React
    if (bar.current) bar.current.style.scale = `${progress()} 1`; const c = live.me(), v = live.view(), s = live.sim(); if (!c || !v || !s) return;
    const n = count.current; if (n) { const show = c.combo > 2; n.classList.toggle('on', show); if (show) { const r = s.big(c), at = v.place(c.p.map((q, i) => q + c.n[i] * r * 2.1)); n.style.translate = `${at.x.toFixed(0)}px ${at.y.toFixed(0)}px`; if (n.dataset.n !== String(c.combo)) { n.dataset.n = c.combo; n.firstChild.textContent = c.combo; n.firstChild.style.fontSize = `${Math.min(6.4, 1.8 + c.combo * 0.07)}rem`; n.firstChild.getAnimations().forEach((a) => a.cancel()); n.firstChild.animate([{ scale: 1.5 }, { scale: 1 }], { duration: 160, easing: 'ease-out' }); } } }
    for (const [id, el] of tags.current) { const r = s.creatures.find((q) => q.id === id); if (!r) { el.classList.remove('on'); continue; } const top = r.p.map((q, i) => q + r.n[i] * s.big(r) * 2.2), at = v.place(top); el.classList.toggle('on', at.on && !v.hidden(top)); el.classList.toggle('bigger', s.big(r) > s.big(c) * 1.18); el.classList.toggle('smaller', s.big(c) > s.big(r) * 1.18); el.style.translate = `${at.x.toFixed(0)}px ${at.y.toFixed(0)}px`; }
  }), []);
  const touch = typeof window !== 'undefined' && touchy(), word = (k) => words.find((w) => w.kind === k), place = word('place'), top = !place && words[words.length - 1], name = top && top.kind === 'name' && top, loud = top && !name && top;
  return (
    <div className="hud">
      {rivals.map((r) => <div key={r.id} className="rival" style={{ '--ink': r.ink }} ref={(el) => { if (el) tags.current.set(r.id, el); else tags.current.delete(r.id); }}><span>{r.name}</span></div>)}
      <div ref={count} className="combo" aria-hidden="true"><span>0</span></div>
      <div aria-live="polite">
        {place && <div className="arrive" key={place.id}><p className="nth">Planet {planet.n + 1}</p><h2>{[...place.text].map((c, i) => <span key={i} style={{ '--i': i }}>{c === ' ' ? '\u00a0' : c}</span>)}</h2><p>{place.sub}</p></div>}
        {name && <div className="shouted name" key={name.id}><h2>{name.text}</h2><p>{name.sub}</p></div>}
        {loud && <div className={`shouted ${loud.kind}`} key={loud.id}><h2 style={{ '--len': loud.text.length }}>{loud.text}</h2>{loud.sub && <p>{loud.sub}</p>}</div>}
      </div>
      {hint && !place && !loud && !name && <p className="hint" key={hint}>{HINTS[hint][touch ? 1 : 0]}</p>}
      <div className="menu">
        {ready ? <button className="eat-planet" onClick={feast}>Eat the planet</button> : next && <><p>Next on the menu: <b>{next.what}</b></p><div className="meter"><i ref={bar} /></div></>}
      </div>
      <button className="me" onClick={() => setOpen('belly')} aria-label={`Look inside ${me?.name}`}><Mini drawing={me?.drawing} size={72} /><span>{me?.name}<b>{eaten} eaten</b></span></button>
      <div className="corner">
        <button onClick={() => setOpen('draw')}><Icon name="pen" size={22} /><span>Redraw</span></button>
        <button onClick={() => setMenu(!menu)} aria-expanded={menu}><Icon name={menu ? 'close' : 'planet'} size={22} /><span>Go</span></button>
        {menu && <nav className="leave" aria-label="Go somewhere else"><button onClick={() => { setMenu(false); elsewhere(); }}>Another planet</button><button onClick={quit}>Start screen</button><Link to="/town">Toy Town’s physics box</Link><Link to="/what-if">The Daily Bang</Link><Link to="/about">About</Link></nav>}
      </div>
      <div className="thumbs"><button className="spit" onPointerDown={() => { live.input.spit = true; }} aria-label="Spit">Spit</button><button className="jump" onPointerDown={() => { live.input.jump = true; }} aria-label="Jump">Jump</button></div>
    </div>
  );
}
function Title() {
  const { visitor, status } = useGame(), [old, setOld] = useState([]);
  useEffect(() => setOld(shelf().slice(0, 5)), []);
  return (
    <div className="title">
      <div className="pitch2">
        <h1>{TAGLINE.split('. ').map((l) => <span key={l}>{l.replace(/\.?$/, '.')}</span>)}</h1>
        <p>{visitor ? `${visitor} is loose on this planet, and it’s hungry. Draw something bigger.` : 'Your drawing comes alive, and it’s hungry. Eat apples, then cows, then houses, then the planet.'}</p>
      </div>
      <Sheet action={status === 'ready' ? 'Bring it to life' : 'Warming up…'} onWake={(drawing) => begin({ drawing })}>
        {old.length > 0 && <div className="again"><p>Or be one you drew before</p><div>{old.map((z) => <button key={z.code} onClick={() => { play('pet'); begin(z); }} aria-label={`Play as ${z.name}`}><Mini drawing={z.drawing} size={64} /></button>)}</div></div>}
      </Sheet>
    </div>
  );
}
export default function Play() {
  const canvas = useRef(), { status, mode, open } = useGame(), box = useRef();
  useEffect(() => { boot(canvas.current, { calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches, able: canUse3D({ allowReduced: true }) }); const deaf = listen(); return () => { deaf(); unboot(); }; }, []);
  useEffect(() => { // a creature can arrive in a link
    const come = () => { const m = window.location.hash.match(/^#pet=([\w-]+)$/), pet = m && unpack(m[1]); if (!m) return; window.history.replaceState(null, '', '/play'); if (pet) setVisitor(pet); };
    come(); window.addEventListener('hashchange', come); return () => window.removeEventListener('hashchange', come);
  }, []);
  useEffect(() => { if (open === 'draw') box.current?.showModal(); }, [open]);
  return (
    <div className={`play is-${mode}`}>
      <div className={`sky ${status === 'ready' ? 'on' : ''}`} aria-hidden="true"><canvas ref={canvas} /></div>
      {status === 'failed' ? <div className="page f-blue"><h1 className="big">{TAGLINE}</h1><p className="lede">Your drawings need 3D graphics to come alive, and this browser can’t show them. Try another browser or device. <Link to="/what-if">The papers still work.</Link></p></div>
        : mode === 'title' ? <Title /> : <><Steer />{mode === 'play' && <Hud />}{mode === 'bang' && <p className="bang" aria-live="assertive">Bang</p>}</>}
      {open === 'belly' && <Belly />}
      {open === 'draw' && <dialog ref={box} className="redraw" onClose={() => setOpen(null)} aria-label="Draw yourself a new body"><Sheet action="Be this instead" onWake={redraw} /><button className="paper-x" onClick={() => box.current.close()} aria-label="Close"><Icon name="close" /></button></dialog>}
    </div>
  );
}
