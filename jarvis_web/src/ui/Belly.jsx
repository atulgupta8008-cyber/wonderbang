import { useEffect, useMemo, useRef, useState } from 'react';
import { belly, linkTo, rename, setOpen, theTrip, useGame } from '../play/game.js';
import { KINDS, one, stuff } from '../play/stuff.js';
import { useShare } from '../lib/share.js';
import Icon from './icons.jsx';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** The proudest thing in there. */
const prize = (ate) => Object.keys(ate).sort((a, b) => stuff(b).girth - stuff(a).girth)[0];
function Snap({ id, tools, known }) { const c = useRef(); useEffect(() => { const x = c.current.getContext('2d'); x.clearRect(0, 0, 176, 176); x.drawImage(tools.snaps([id]).get(id), 0, 0); if (!known) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#3a37a8'; x.fillRect(0, 0, 176, 176); x.globalCompositeOperation = 'source-over'; } }, [id, tools, known]); return <canvas ref={c} width="176" height="176" aria-hidden="true" />; }

/** What's inside you. An X-ray on one side, everything you've ever eaten on the other. */
export default function Belly() {
  const { me } = useGame(), box = useRef(), plate = useRef(), [tools, setTools] = useState(null), [pick, setPick] = useState(null), [share, shared] = useShare();
  const trip = useMemo(() => theTrip(), []), all = useMemo(() => belly(), []), got = KINDS.filter((k) => all[k] || trip.ate[k]), top = prize(trip.ate), boast = trip.count ? `Ate ${trip.count} ${trip.count === 1 ? 'thing' : 'things'}, including ${one(top)}.` : 'Hasn’t eaten a thing. Yet.';
  useEffect(() => { box.current.showModal(); import('../play/xray.js').then(setTools); }, []);
  useEffect(() => { if (!tools) return; const c = plate.current, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); tools.xray(x, 0, 0, c.width, trip); }, [tools, trip]);
  return (
    <dialog ref={box} className="belly" onClose={() => setOpen(null)} aria-labelledby="belly-name">
      <div className="belly-in">
        <section className="plate">
          <h2 id="belly-name" className="sr">Inside {me?.name}</h2><label className="sr" htmlFor="belly-rename">Its name</label>
          <input id="belly-rename" value={me?.name || ''} maxLength={18} onChange={(e) => rename(e.target.value)} spellCheck="false" autoComplete="off" />
          <canvas ref={plate} width="900" height="900" role="img" aria-label={`X-ray of ${trip.name}. ${boast}`} />
          <p>{boast}</p>
          <button className="btn" onClick={async () => { const t = { ...trip, name: me.name || trip.name }; share(`This is ${t.name}. I drew it. It ${boast[0].toLowerCase()}${boast.slice(1)} Now it’s loose on your planet.`, linkTo(), tools && await tools.poster(t, boast)); }}><Icon name="share" size={20} />Set {me?.name || 'it'} loose on a friend</button>
          <p role="status" className="small-print">{shared}</p>
        </section>
        <section className="menu-of">
          <h3><strong>{got.length}</strong> of {KINDS.length} things eaten</h3>
          <p className="fact" role="status">{pick ? <><b>{cap(one(pick))}.</b> {got.includes(pick) ? stuff(pick).thing.fact : 'You haven’t eaten one of these yet.'}</> : 'Pick one.'}</p>
          <ul>{tools && KINDS.map((k) => { const known = got.includes(k); return <li key={k}><button className={known ? '' : 'unknown'} aria-pressed={pick === k} aria-label={known ? k : 'Not eaten yet'} onClick={() => setPick(k)}><Snap id={k} tools={tools} known={known} />{known && <span>{all[k] || trip.ate[k]}</span>}</button></li>; })}</ul>
        </section>
        <button className="paper-x" onClick={() => box.current.close()} aria-label="Close"><Icon name="close" /></button>
      </div>
    </dialog>
  );
}
