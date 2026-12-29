import { useEffect, useRef, useState } from 'react';
import { LAWS, describe, fromDial, isBroken, lawById, toDial } from '../data/laws.js';
import { ask, fix, setActive, setLaw, setPad, toggleLaw, useStage } from '../world/stage.js';
import Icon from './icons.jsx';

const CRACKS = ['M38 0 46 22 30 34 52 50 36 66 48 100M52 50 100 38M30 34 0 28M36 66 0 80', 'M64 0 52 26 70 40 44 56 58 74 46 100M44 56 0 44M70 40 100 52M58 74 100 88', 'M20 0 34 30 24 48 50 58 40 78 56 100M50 58 100 64M24 48 0 56M34 30 100 12'];
const HINTS = ['ten penguins', 'What if it rained cows?', 'a black hole', 'a grand piano', 'pizza', 'What if the sea were honey?', 'What if frogs were as big as cars?', 'What if everyone could run like a cheetah?', 'What if the ground were a trampoline?', 'What if the Sun came closer?'];

function Dial({ id }) {
  const law = lawById[id], { recipe } = useStage(), v = recipe.laws[id], p = toDial(law, v);
  const n = law.marks.length - 1;
  const move = (raw) => { let q = raw / 1000; const near = Math.round(q * n) / n; if (Math.abs(near - q) < 0.022) q = near; setLaw(id, fromDial(law, q)); }; // gently catches on the marks
  const keys = (e) => { // arrows move in small steps, Page Up and Page Down jump from mark to mark
    const by = { ArrowRight: 0.02, ArrowUp: 0.02, ArrowLeft: -0.02, ArrowDown: -0.02 }[e.key], jump = { PageUp: 1, PageDown: -1 }[e.key];
    if (!by && !jump) return;
    e.preventDefault();
    const q = by ? p + by : (jump > 0 ? Math.floor(p * n + 1.001) : Math.ceil(p * n - 1.001)) / n;
    setLaw(id, fromDial(law, Math.min(1, Math.max(0, q))));
  };
  return (
    <div className="dial" role="group" aria-label={law.name}>
      <p className="dial-now"><span>{law.name}</span><strong style={{ fontStretch: `${55 + p * 95}%` }}>{describe(law, v)}</strong></p>
      <input type="range" min="0" max="1000" value={Math.round(p * 1000)} onChange={(e) => move(+e.target.value)} onKeyDown={keys} aria-label={law.name} aria-valuetext={describe(law, v)} />
      <ol className="marks" aria-hidden="true">{law.marks.map(([m, label], i) => <li key={label} style={{ left: `${(i / n) * 100}%` }} className={m === law.normal ? 'normal' : ''}><button tabIndex={-1} onClick={() => setLaw(id, m)}>{label}</button></li>)}</ol>
    </div>
  );
}
function Ask() {
  const { asking, error, typed, unknown } = useStage();
  const [text, setText] = useState('');
  const [hint, setHint] = useState(0);
  const busy = useRef(false); busy.current = text || asking;
  useEffect(() => { const t = setInterval(() => { if (!busy.current) setHint((h) => (h + 1) % HINTS.length); }, 3600); return () => clearInterval(t); }, []);
  useEffect(() => { if (typed) setText(''); }, [typed]);
  const go = () => { const q = text || HINTS[hint]; ask(q); if (!/\bif\b/i.test(q)) setText(''); };
  return (
    <form className={`ask ${asking ? 'busy' : ''}`} onSubmit={(e) => { e.preventDefault(); if (!asking) go(); }}>
      <label className="sr" htmlFor="what-if">Name anything to drop it in the town, or type any “what if”</label>
      <input id="what-if" value={text} onChange={(e) => setText(e.target.value)} placeholder={asking ? 'Working on it…' : `Type anything: ${HINTS[hint]}`} maxLength={120} autoComplete="off" enterKeyHint="go" readOnly={asking} />
      <button disabled={asking} aria-label="Make it happen"><span>{asking ? 'Hold on' : 'Make it happen'}</span><Icon name="go" /></button>
      {error && <p className="ask-error" role="alert">{error}</p>}
      {unknown && <p className="ask-error" role="alert">Nobody in town has ever seen “{unknown}”. <button type="button" onClick={() => setPad(true)}>Draw them one</button></p>}
    </form>
  );
}
export default function Console() {
  const { status, recipe, active, broken, rewinding, asking } = useStage();
  const ready = status === 'ready' && !rewinding && !asking;
  return (
    <div className="dock">
      <div className="dock-top">
        <button className={`mend ${broken ? 'on' : ''}`} onClick={() => fix()} disabled={!broken || rewinding} tabIndex={broken ? 0 : -1} aria-hidden={!broken}><Icon name="back" />{rewinding ? 'Rewinding…' : 'Put it all back'}</button>
        <button className="make" onClick={() => setPad(true)} disabled={status !== 'ready' || rewinding}><Icon name="pen" size={26} />Draw something</button>
        {active && !rewinding ? <><Dial id={active} /><button className="swap" onClick={() => setActive(null)}>Type anything</button></> : <Ask />}
      </div>
      <div className="laws" role="group" aria-label="The laws of physics. Press one to break it.">
        {LAWS.map((l, i) => {
          const on = isBroken(l, recipe.laws[l.id]);
          return (
            <button key={l.id} data-law={l.id} className={`law ${on ? 'broken' : ''} ${active === l.id ? 'active' : ''}`} disabled={!ready} aria-pressed={on} onClick={() => (on && active !== l.id ? setActive(l.id) : toggleLaw(l.id))} style={{ '--i': i }}>
              <svg className="crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={CRACKS[i % 3]} pathLength="1" /></svg>
              <Icon name={l.id} size={28} /><span className="law-name">{l.name}</span><span className="law-now">{on ? describe(l, recipe.laws[l.id]) : 'Unbroken'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
