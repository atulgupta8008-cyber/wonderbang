import { useEffect, useState } from 'react';
import Guess from '../components/Guess.jsx';
import { dailyNumber, dailyQuestion, dayNumber, questionPath } from '../data/index.js';
import { recordDaily, streak, useProgress } from '../lib/progress.js';
import { Link } from '../lib/router.jsx';

function Countdown() {
  const [left, setLeft] = useState('');
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const s = Math.max(0, Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 1000));
      setLeft([s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'));
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return <span style={{ fontVariantNumeric: 'tabular-nums' }}>{left}</span>;
}

export default function Today() {
  const [day, setDay] = useState(null); // the reader's own date, so only known in the browser
  const { days, answers } = useProgress();
  useEffect(() => {
    const sync = () => setDay(dayNumber());
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  const item = day && dailyQuestion(day);
  // Someone may meet today's question elsewhere first; opening it here still counts for today.
  useEffect(() => { if (item && answers[item.id]) recordDaily(day); }, [item, answers, day]);
  const run = day ? streak(days, day) : 0;
  const past = day ? [1, 2, 3, 4, 5, 6, 7].map((n) => dailyQuestion(day - n)) : [];
  return (
    <div className="wrap blocks">
      {item ? (
        <Guess item={item} key={item.id} onDaily={<p className="lead"><strong>{run === 1 ? 'Day one of your streak.' : `${run} days in a row.`}</strong> Next question in <Countdown />.</p>} />
      ) : (
        <div className="guess"><h1 className="q">Today’s question</h1><p className="lead">One surprising question a day, the same for everyone.</p></div>
      )}
      {item && (
        <section className="q-section">
          <h2>Missed a day?</h2>
          <p className="lead" style={{ marginBottom: 20 }}>{dailyNumber(day) > 0 && `This is question ${dailyNumber(day)}. `}The past week is still open.</p>
          <ul className="q-list">{past.map((q) => <li key={q.id}><Link to={questionPath(q.id)}>{q.q}<span>{answers[q.id] ? 'Done' : q.topic}</span></Link></li>)}</ul>
        </section>
      )}
    </div>
  );
}
