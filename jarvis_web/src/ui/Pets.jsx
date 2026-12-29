import { useEffect, useRef, useState } from 'react';
import { closeCard, getTown, letGo, linkTo, onFrame, openCard, portrait, rename, setPad, useStage } from '../world/stage.js';
import { frontPage, useShare } from '../lib/share.js';
import Dream from './Dream.jsx';
import Icon from './icons.jsx';

const MOOD = { born: '', learning: '…', helpless: '?!', stuck: '?', walking: '', gone: '' };
/** Name tags that follow the creatures about. */
export function Tags() {
  const { pets, card, status } = useStage(), refs = useRef(new Map());
  useEffect(() => onFrame(() => { const town = getTown(); if (!town) return; for (const [id, el] of refs.current) { const at = town.place({ pet: id }); el.classList.toggle('show', Boolean(at?.on) && !town.sim.rewinding && town.age > 2.4); if (at) el.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`; } }), [pets.length]);
  if (status !== 'ready') return null;
  return <div className="tags">{pets.map((p) => <button key={p.id} className={`tag ${card === p.id ? 'mine' : ''}`} style={{ '--ink': p.ink }} ref={(el) => { if (el) refs.current.set(p.id, el); else refs.current.delete(p.id); }} onClick={() => (card === p.id ? closeCard() : openCard(p.id))} aria-label={`${p.name}. ${p.status === 'learning' ? 'Learning to move.' : ''} Open its card`}><span>{p.name || 'No name'}{MOOD[p.status] && <i>{MOOD[p.status]}</i>}</span></button>)}</div>;
}
function Curve({ list }) {
  if (list.length < 2) return null;
  const top = Math.max(0.6, ...list), n = list.length - 1;
  return <svg className="curve" viewBox="0 0 200 40" preserveAspectRatio="none" role="img" aria-label={`Best speed so far rose from ${list[0].toFixed(1)} to ${list[n].toFixed(1)}`}><polyline points={list.map((v, i) => `${(i / n) * 200},${38 - (v / top) * 35}`).join(' ')} /></svg>;
}
export function Card() {
  const { pets, card } = useStage(), p = pets.find((q) => q.id === card), [share, shared] = useShare(), [sure, setSure] = useState(false);
  useEffect(() => { setSure(false); }, [card]);
  if (!p) return null;
  const n = p.name || 'It', world = p.where ? ` in ${p.where}` : '';
  const line = { born: 'Waking up…', learning: p.where ? p.copes ? `The old walk still works with ${p.where}, at ${p.copes.toFixed(1)} metres a second. ${n} is looking for a better one.` : `The old walk doesn’t work with ${p.where}. ${n} is working out a new one.` : `${n} has never moved before. Nobody’s showing it how.`, helpless: p.where === 'no gravity' ? `Nothing to push against. Nobody could walk here, not even you.` : `Nobody could walk here. Put gravity back.`, stuck: `${n} has given up${world}. Try changing the laws a little, or draw it some better legs.`, gone: `${n} has left town. Put it all back and it’ll come home.`,
    walking: p.guest && !p.taught ? `Somebody drew ${n}, and it taught itself to walk. Now it lives here too.` : p.taught ? `${n} worked it out${world}, after ${p.taught.toLocaleString('en')} tries. Now break a law and see if it can cope.` : `${n} can already walk${world}. Break a law and watch it learn again.` }[p.status];
  const send = async () => share(`This is ${n}. I drew it, and it taught itself to walk.`, linkTo(p.id), await frontPage({ headline: `${n} Is Alive`, q: 'Drawn by hand. Taught by nobody.', photo: portrait() }));
  return (
    <section className={`card ${p.status}`} aria-label={n}>
      <label className="sr" htmlFor="pet-name">Its name</label>
      <input id="pet-name" className="pet-name" value={p.name} maxLength={18} style={{ '--len': Math.max(6, p.name.length) }} onChange={(e) => rename(p.id, e.target.value)} spellCheck="false" autoComplete="off" />
      <p className="card-line" role="status">{line}</p>
      {(p.status === 'learning' || p.status === 'born') && <div className="mind"><div className="tries"><p><strong>{p.tries.toLocaleString('en')}</strong> tries so far</p><Curve list={p.curve} /></div><Dream id={p.id} on={p.status === 'learning'} /></div>}
      {p.status === 'walking' && p.speed > 0 && <dl className="facts"><div><dt>Speed</dt><dd>{p.speed.toFixed(1)} m/s</dd></div>{p.taught ? <div><dt>Tries</dt><dd>{p.taught.toLocaleString('en')}</dd></div> : null}<div><dt>Lessons</dt><dd>None</dd></div></dl>}
      <div className="card-row">
        {p.guest ? <button className="btn" onClick={() => setPad(true)}>Draw one of your own</button> : p.status === 'walking' && <button className="btn" onClick={send}><Icon name="share" size={20} />Send {n} to a friend</button>}
        {sure ? <button className="btn plain" onClick={() => letGo(p.id)}>Yes, goodbye {n}</button> : <button className="btn plain" onClick={() => setSure(true)}>Let it go</button>}
      </div>
      <p role="status" className="card-said">{shared}</p>
      <button className="card-x" onClick={closeCard} aria-label="Close"><Icon name="close" size={18} /></button>
    </section>
  );
}
