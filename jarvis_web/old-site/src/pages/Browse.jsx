import { EXPERIMENTS, QUESTIONS, experimentPath, questionPath } from '../data/index.js';
import { useProgress } from '../lib/progress.js';
import { Link } from '../lib/router.jsx';

export function Lab() {
  const { answers } = useProgress();
  return (
    <div className="wrap">
      <header className="page-head"><h1>Break your intuition.</h1><p className="lead">Eight experiments you can run right here. Guess first. It’s far more fun that way.</p></header>
      <div className="lab-grid">
        {EXPERIMENTS.map((e) => (
          <Link key={e.id} to={experimentPath(e.id)} className={`tile f-${e.field}`}>
            <h2>{e.title}</h2>
            <p>{e.q}{answers[e.id] && <strong> You’ve done this one.</strong>}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
export function Questions() {
  const { answers } = useProgress();
  const topics = [...new Set(QUESTIONS.map((q) => q.topic))];
  return (
    <div className="wrap">
      <header className="page-head"><h1>Questions that fool your gut.</h1><p className="lead">Pick one, make a guess, find out why. They take about a minute each.</p></header>
      {topics.map((t) => (
        <section key={t} className="q-section">
          <h2>{t}</h2>
          <ul className="q-list">{QUESTIONS.filter((q) => q.topic === t).map((q) => <li key={q.id}><Link to={questionPath(q.id)}>{q.q}{answers[q.id] && <span>Done</span>}</Link></li>)}</ul>
        </section>
      ))}
    </div>
  );
}
