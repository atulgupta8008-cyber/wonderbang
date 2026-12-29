import { lazy, Suspense, useEffect, useState } from 'react';
import { EXPERIMENTS, QUESTIONS } from '../data/index.js';
import { Link } from '../lib/router.jsx';
import { canUse3D } from '../lib/device.js';
import { Mark } from '../components/Logo.jsx';

const Film = lazy(() => import('../three/Film.jsx'));
const WORDS = {
  feather: 'Drop them on the Moon. Pick a winner first.',
  doors: 'Your gut says it’s fifty-fifty. Your gut is about to have a bad day.',
  fold: 'Forty-two folds. Go on, guess how tall.',
  cannon: 'Throw something fast enough and it falls forever.',
  pendulum: 'Heavier rider, bigger push, longer chain. Only one of them really matters.',
};
const FIELDS = ['blue', 'blue', 'blue', 'night', 'pink', 'yellow', 'night', 'blue', 'blue'];
// The words sit on the opposite side from the 3D object, which alternates.
const side = (i) => ([1, 1, 1, -1, 1, -1, 1, -1, 1][i] < 0 ? 'flip' : '');

export default function Home() {
  const [film, setFilm] = useState(false);
  useEffect(() => { setFilm(canUse3D()); }, []);
  // The header takes the colours of whichever section is behind it.
  useEffect(() => {
    const top = document.querySelector('.top');
    const paint = () => {
      const el = [...document.querySelectorAll('.shot, .after')].findLast((s) => s.getBoundingClientRect().top < 36);
      top.className = `top ${[...(el?.classList || [])].find((c) => c.startsWith('f-')) || 'f-blue'} ${el?.classList.contains('after') ? 'solid' : ''}`;
    };
    paint();
    window.addEventListener('scroll', paint, { passive: true });
    return () => { window.removeEventListener('scroll', paint); top.className = 'top'; };
  }, []);
  const shot = (i, body) => (
    <section key={i} className={`shot ${side(i)} f-${FIELDS[i]}`} style={film ? { background: 'none' } : undefined}><div>{body}</div></section>
  );
  return (
    <>
      {film && <Suspense fallback={null}><Film /></Suspense>}
      <div className="film">
        {shot(0, <>
          <h1>Be gloriously wrong.</h1>
          <p className="lead">Questions that fool your gut, and experiments that show you why. Free, and no sign-up.</p>
          <div className="row"><Link className="btn" to="/today">Guess today’s question</Link><Link className="btn quiet" to="/lab">Open the lab</Link></div>
          {!film && <Mark size={180} />}
        </>)}
        {shot(1, <><h2>First, you guess.</h2><p className="lead">No lesson. No notes. Just a question and your gut feeling, which is often wrong. That’s when it gets good.</p></>)}
        {shot(2, <><h2>Then it turns.</h2><p className="lead">Same shape, seen from a new side. A question mark becomes an exclamation mark, and you can’t unsee it.</p></>)}
        {EXPERIMENTS.slice(0, 5).map((e, i) => shot(i + 3, <>
          <h2>{e.title}</h2>
          <p className="lead">{WORDS[e.id]}</p>
          <Link className="btn" to={`/lab/${e.id}`}>Make a guess</Link>
        </>))}
        {shot(8, <>
          <h2>One question a day.</h2>
          <p className="lead">Everyone gets the same one. Guess, say how sure you are, and add a slab to a sculpture of your own. Right or wrong, every question counts.</p>
          <div className="row"><Link className="btn" to="/today">Today’s question</Link><Link className="btn quiet" to="/me">See my sculpture</Link></div>
        </>)}
      </div>
      <section className="after f-pale">
        <div className="wrap two">
          <div className="stack">
            <h2>Made by hand. AI on request.</h2>
            <p className="lead">The {EXPERIMENTS.length} experiments and {QUESTIONS.length} questions are written and built, not generated. The answers don’t change and they load instantly.</p>
          </div>
          <div className="stack prose">
            <p>AI turns up in two places, where a fixed answer can’t help. <Link to="/ask">Ask why</Link> is a tutor for your own follow-up questions. <Link to="/teach">Teach it back</Link> gives you an AI student who keeps asking until your explanation makes sense.</p>
            <p>Those two need a free account. Everything else is open.</p>
            <Link className="btn" to="/questions">Browse all {QUESTIONS.length} questions</Link>
          </div>
        </div>
      </section>
    </>
  );
}
