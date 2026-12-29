import { useEffect, useRef, useState } from 'react';
import { MATH } from '../data/math.js';
import { ITEMS, isExperiment, pathOf } from '../data/index.js';
import { CONFIDENCE, recordAnswer, useProgress } from '../lib/progress.js';
import { challengeUrl, readChallenge, useShare } from '../lib/share.js';
import { Link, navigate } from '../lib/router.jsx';

export function Explanation({ item }) {
  return (
    <div className="answer-grid">
      <div className="stack">
        <h2>Why?</h2>
        <div className="prose lead">{item.why.map((p) => <p key={p}>{p}</p>)}</div>
      </div>
      {item.math && (
        <div className="stack" style={{ justifyItems: 'stretch' }}>
          <div className="formula"><div dangerouslySetInnerHTML={{ __html: MATH[item.id] }} /><p>{item.mathNote}</p></div>
          <h3>Where it shows up</h3>
          <ul className="world">{item.world.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

function verdict(right, conf) {
  if (right) return ['Good guess!', 'You knew it.', 'Nailed it.'][conf];
  return ['Not quite.', 'Fooled you.', 'Gloriously wrong.'][conf];
}

function Reveal({ item, answer, friend, onDaily }) {
  const { answers, name } = useProgress();
  const [share, shared] = useShare();
  const [choice, conf] = answer;
  const right = choice === item.a;
  const next = () => {
    const kind = isExperiment(item.id);
    const pool = ITEMS.filter((i) => !answers[i.id] && isExperiment(i.id) === kind);
    const any = pool.length ? pool : ITEMS.filter((i) => i.id !== item.id);
    navigate(pathOf(any[Math.floor(Math.random() * any.length)].id));
  };
  return (
    <section className="answer" aria-live="polite">
      <div className="stack">
        <p className="big verdict">{verdict(right, conf)}</p>
        {!right && <p className="trap">Easy to fall for. {item.trap}</p>}
        {friend && <p className="friend">{friend.by} guessed “{item.opts[friend.choice]}”. {friend.choice === item.a ? (right ? 'You both got it.' : 'That was right. This round is theirs.') : (right ? 'You win this one.' : 'It got you both.')}</p>}
        {onDaily}
      </div>
      <Explanation item={item} />
      <div className="stack">
        <div className="row">
          <button className="btn" onClick={() => share(`${item.q} I’ve made my guess. What’s yours?`, challengeUrl(item, choice, name))}>Challenge a friend</button>
          <button className="btn quiet" onClick={next}>Fool me again</button>
        </div>
        {shared && <p role="status">{shared}</p>}
        <p>Still curious? <Link to={`/ask?q=${encodeURIComponent(item.ask)}`}>{item.ask}</Link></p>
      </div>
    </section>
  );
}

/**
 * Guess → (experiment) → reveal. The first guess is kept; people can come back and replay the experiment.
 * children(answered) renders the experiment between the guess and the explanation.
 */
export default function Guess({ item, as: Title = 'h1', onAnswer, onDaily, children }) {
  const { answers } = useProgress();
  const saved = answers[item.id];
  const [choice, setChoice] = useState(null);
  const [friend, setFriend] = useState(null);
  const [open, setOpen] = useState(false);
  const after = useRef();
  useEffect(() => { setFriend(readChallenge(item)); }, [item]);
  const lock = (conf) => {
    recordAnswer(item.id, choice, conf);
    onAnswer?.();
    requestAnimationFrame(() => after.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  return (
    <div className="blocks">
      <section className="guess">
        <Title className="q">{item.q}</Title>
        {friend && !saved && <p className="friend">{friend.by} has already guessed. Make yours to see who was right.</p>}
        <div className="opts" role="group" aria-label="Your guess">
          {item.opts.map((o, i) => (saved ? (
            <div key={o} className={`opt ${i === item.a ? 'right' : i === saved[0] ? 'wrong' : ''}`}>{o}{(i === item.a || i === saved[0]) && <em>{i === item.a ? (i === saved[0] ? 'Your guess, and right' : 'The answer') : 'Your guess'}</em>}</div>
          ) : (
            <button key={o} className="opt" aria-pressed={choice === i} onClick={() => setChoice(i)}>{o}</button>
          )))}
        </div>
        {!saved && choice !== null && (
          <div className="sure">
            <p><strong>How sure are you?</strong></p>
            <div className="row">{CONFIDENCE.map((c, i) => <button key={c} className="btn" onClick={() => lock(i)}>{c}</button>)}</div>
          </div>
        )}
        {!saved && (
          <details className="spoiler" onToggle={(e) => setOpen(e.currentTarget.open)}>
            <summary>Just tell me</summary>
            <div className="blocks" style={{ paddingTop: 24, gap: 24 }}><p className="big" style={{ fontSize: '1.8rem' }}>{item.opts[item.a]}</p><Explanation item={item} /></div>
          </details>
        )}
      </section>
      <div ref={after} className="blocks" style={{ scrollMarginTop: 80 }}>
        {children?.(Boolean(saved) || open)}
        {saved && <Reveal item={item} answer={saved} friend={friend} onDaily={onDaily} />}
      </div>
    </div>
  );
}
