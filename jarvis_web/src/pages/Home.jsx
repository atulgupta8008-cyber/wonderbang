import { useEffect, useRef } from 'react';
import Loose from '../ui/Loose.jsx';
import Console from '../ui/Console.jsx';
import Notes from '../ui/Notes.jsx';
import Paper from '../ui/Paper.jsx';
import Rack from '../ui/Rack.jsx';
import Pad from '../ui/Pad.jsx';
import { Card, Tags } from '../ui/Pets.jsx';
import { unpack } from '../life/post.js';
import { ask, closeCard, getTown, hatch, openCard, openEdition, setPad, useStage, whenReady } from '../world/stage.js';

/** Keeps the town in the part of the screen the page isn't using. */
export function useRoom(measure, deps) {
  useEffect(() => {
    const fit = () => { const t = getTown(); if (t) Object.assign(t.inset, { left: 0, right: 0, top: 0, bottom: 0 }, measure(window.innerWidth, window.innerHeight)); };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
export default function Home() {
  const { status, broken, active, edition, rewinding, card, pad } = useStage();
  const page = useRef();
  useRoom((w, h) => {
    const dock = page.current?.querySelector('.dock')?.offsetHeight || 0, wide = w > 900;
    page.current?.style.setProperty('--dock', `${dock}px`);
    const panel = !wide && page.current?.querySelector('.card')?.getBoundingClientRect().bottom;
    return { top: wide ? 40 : panel ? panel - 10 : broken ? 60 : Math.min(h * 0.34, 260), bottom: dock - (wide ? 12 : 0), left: wide && (card || !broken) ? w * 0.3 : 0 };
  }, [status, broken, active, card]);
  useEffect(() => () => closeCard(), []);
  useEffect(() => { // a creature can arrive in a link
    const come = () => { const m = window.location.hash.match(/^#pet=([\w-]+)$/), pet = m && unpack(m[1]); if (!m) return; window.history.replaceState(null, '', '/town'); if (pet) whenReady(() => { const id = hatch(pet, { guest: true }); if (id) openCard(id); }); };
    come(); window.addEventListener('hashchange', come); return () => window.removeEventListener('hashchange', come);
  }, []);
  useEffect(() => { // links can carry a question or a back issue
    const p = new URLSearchParams(window.location.search), q = p.get('q'), id = p.get('break');
    if (!q && !id) return;
    window.history.replaceState(null, '', '/town');
    whenReady(() => (q ? ask(q) : openEdition(id)));
  }, []);
  if (status === 'failed') {
    return (
      <div className="page f-blue"><h1 className="big">Draw it. It lives.</h1><p className="lede">Your drawings need 3D graphics to come alive, and this browser can’t show them. Try another browser or device. The papers still work, though. Here’s what happened in the town.</p><Rack /></div>
    );
  }
  return (
    <div className="home" ref={page}>
      <div className={`pitch ${broken || card ? 'gone' : ''}`} inert={Boolean(card)}>
        <Loose lines={['Draw it.', 'It lives.']} className={`shout ${card ? 'hide' : ''}`} />
        <p>Scribble anything at all. It climbs off the page and teaches itself to walk. Then switch off gravity, and see how it copes.</p>
      </div>
      <Tags />
      <Card />
      {status !== 'ready' && <p className="loading" role="status">Building the town…</p>}
      {broken && !rewinding && edition && <p className="asked" key={edition.q}>{edition.q}</p>}
      <Notes />
      <Paper />
      <Console />
      <Pad key={pad ? 'open' : 'shut'} />
    </div>
  );
}
