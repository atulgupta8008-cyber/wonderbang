import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ITEMS, dayNumber } from '../data/index.js';
import { bestStreak, calibration, CONFIDENCE, setName, streak, useProgress } from '../lib/progress.js';
import { canUse3D } from '../lib/device.js';
import { useAuth } from '../auth/auth.jsx';
import { Link } from '../lib/router.jsx';

const MyShape = lazy(() => import('../three/MyShape.jsx'));

export default function Me() {
  const { answers, days, name } = useProgress();
  const { user, openSignIn, signOut, deleteData } = useAuth();
  const [today, setToday] = useState(null);
  const [show, setShow] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => { setToday(dayNumber()); setShow(canUse3D({ allowReduced: true })); }, []);
  const done = Object.keys(answers).length;
  const filled = useMemo(() => new Set(ITEMS.flatMap((it, i) => (answers[it.id] ? [i] : []))), [answers]);
  const calib = calibration(answers);
  const played = new Set(days);
  const pad = today === null ? 0 : (today + 4) % 7; // day 0 (1 Jan 1970) was a Thursday; weeks start on Sunday
  const first = today === null ? 0 : today - 7 * 17 - pad;
  return (
    <div className="wrap blocks">
      <section className="me-top">
        <div className="stack">
          <h1>{name ? `${name}’s sculpture` : 'Your sculpture'}</h1>
          <p className="lead">{done === 0 ? `${ITEMS.length} slabs, one for each question and experiment. Answer one and it lights up, right or wrong.` : done === ITEMS.length ? 'Every slab is lit. You’ve seen it all.' : `${done} of ${ITEMS.length} slabs lit. Every answer adds one, right or wrong.`}</p>
          <dl className="figures">
            <div><dt>Day streak</dt><dd>{today === null ? 0 : streak(days, today)}</dd></div>
            <div><dt>Best streak</dt><dd>{bestStreak(days)}</dd></div>
            <div><dt>Slabs</dt><dd>{done}</dd></div>
          </dl>
          <Link className="btn" to={played.has(today) ? '/questions' : '/today'}>{played.has(today) ? 'Light another slab' : 'Answer today’s question'}</Link>
        </div>
        <div className="me-shape">{show && <Suspense fallback={null}><MyShape filled={filled} /></Suspense>}</div>
      </section>

      <section className="stack">
        <h2>Do you know what you know?</h2>
        <p className="lead">When you feel certain, are you right? People who are good at this aren’t always right. They just know when they’re guessing.</p>
        <div className="calib" style={{ width: '100%' }}>
          {calib.map(({ n, right }, i) => (
            <div key={CONFIDENCE[i]}><strong>{CONFIDENCE[i]}</strong>: {n ? `right ${right} of ${n} times` : 'no answers yet'}<div className="bar"><i style={{ width: n ? `${(right / n) * 100}%` : 0 }} /></div></div>
          ))}
        </div>
      </section>

      <section className="stack">
        <h2>Daily questions</h2>
        <div className="scroll-x"><div className="days" role="img" aria-label={`${days.length} daily questions answered in total`}>{today !== null && Array.from({ length: today - first + 1 }, (_, i) => <i key={i} className={`${played.has(first + i) ? 'on' : ''} ${first + i === today ? 'now' : ''}`} />)}</div></div>
      </section>

      <section className="stack">
        <h2>Keep it safe</h2>
        <label className="field" style={{ maxWidth: 420 }}>First name, shown on challenges you send<input value={name} maxLength={20} autoComplete="given-name" onChange={(e) => setName(e.target.value)} /></label>
        {user ? (
          <>
            <p>Signed in as {user.email}. Your progress is saved to your account.</p>
            <div className="row"><button className="btn quiet small" onClick={signOut}>Sign out</button>
              <button className="link" onClick={async () => { if (window.confirm('Delete your progress, your profile and all your AI conversations? This cannot be undone.')) setNote(await deleteData()); }}>Delete my data</button></div>
          </>
        ) : (
          <><p>Your progress is saved in this browser. Sign in to have it on your other devices too.</p><button className="btn small" onClick={() => openSignIn()}>Sign in or create an account</button></>
        )}
        {note && <p role="status">{note}</p>}
      </section>
    </div>
  );
}
