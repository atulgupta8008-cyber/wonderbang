import { useEffect, useRef, useState } from 'react';
import { editionById } from '../data/editions.js';
import { closePaper, fix, linkTo, openEdition, restart, setPad, useStage } from '../world/stage.js';
import { frontPage, useShare } from '../lib/share.js';
import { play } from '../lib/sound.js';
import Icon from './icons.jsx';

/** One full front page. Used in the pop-up and on the back-issue pages. */
export function Sheet({ e, photo, facts, level: H = 'h2', children }) {
  return (
    <article className="paper">
      <header className="mast"><p className="mast-name">The Daily Bang</p><p className="mast-line"><span>Town edition</span><span>{e.q}</span><span>Price: one law</span></p></header>
      <H className="headline" style={{ '--len': Math.max(12, e.headline.length) }}>{e.headline}</H>
      <figure className="photo"><img src={photo} alt={`The town after: ${e.q}`} width="900" height="600" />{facts && <figcaption><dl>{facts.map(([k, v]) => <div key={k}><dd>{v}</dd><dt>{k}</dt></div>)}</dl></figcaption>}</figure>
      <div className="columns">
        <p className="lead">{e.lead}</p>
        <section><h3>What really happened</h3>{e.truth.map((t) => <p key={t}>{t}</p>)}</section>
        <section className="real"><h3>Somewhere, this is real</h3><p>{e.real}</p></section>
        <aside className="briefs"><h3>In brief</h3>{e.briefs.map((b) => <p key={b}>{b}</p>)}</aside>
        <p className="school"><span>At school they call this</span><strong>{e.school[0]}</strong><em>{e.school[1]}</em></p>
      </div>
      {e.ai && <p className="small">This story was written by AI, from your question. The town’s physics is real, but check the facts before you put them in your homework.</p>}
      {children}
    </article>
  );
}
export default function Paper() {
  const { paper } = useStage();
  const [open, setOpen] = useState(false);
  const box = useRef();
  const [share, shared] = useShare();
  useEffect(() => { if (!paper) setOpen(false); }, [paper]);
  useEffect(() => { if (open) { box.current?.showModal(); play('paper'); } }, [open]);
  if (!paper) return null;
  const e = paper.edition, close = () => box.current?.close();
  const link = e.pet ? linkTo(e.pet) : e.ai ? `${window.location.origin}/town?q=${encodeURIComponent(e.q)}` : `${window.location.origin}/what-if/${e.id}`;
  return (
    <>
      <div className="extra">
        <button className="extra-paper" onClick={() => setOpen(true)} aria-label={`Read the paper: ${e.headline}`}>
          <span className="extra-mast">The Daily Bang</span><span className="extra-head">{e.headline}</span><img src={paper.photo} alt="" /><span className="extra-tag">Extra! Read it</span>
        </button>
        <button className="extra-x" onClick={closePaper} aria-label="Throw the paper away"><Icon name="close" size={16} /></button>
      </div>
      {open && (
        <dialog ref={box} className="paper-box" onClose={() => setOpen(false)} onClick={(ev) => { if (ev.target === box.current) close(); }} aria-label={e.headline}>
          <Sheet e={e} photo={paper.photo} facts={paper.facts}>
            <footer className="paper-foot">
              {e.next && <div className="next"><h3>Now try</h3>{e.next.map((id) => <button key={id} className="btn" onClick={() => { close(); restart(() => openEdition(id)); }}>{editionById[id].q}</button>)}</div>}
              <div className="row"><button className="btn dark" onClick={async () => share(`“${e.headline}.” ${e.q}`, link, await frontPage({ headline: e.headline, q: e.q, photo: paper.photo }))}><Icon name="share" />Share this front page</button>{e.pet ? <button className="btn plain" onClick={() => { close(); setPad(true); }}>Draw another</button> : <button className="btn plain" onClick={() => { close(); fix(); }}>Put the town back</button>}</div>
              <p role="status">{shared}</p>
            </footer>
          </Sheet>
          <button className="paper-x" onClick={close} aria-label="Close the paper"><Icon name="close" /></button>
        </dialog>
      )}
    </>
  );
}
