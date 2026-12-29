import { useEffect, useRef, useState } from 'react';
import { caseFor, caseFromCode, caseNumber, codeFor, dayNumber, FAULTS, proofOf, rank, SUSPECTS, TESTS } from '../data/cases.js';
import { lawById } from '../data/laws.js';
import { charge, closeCase, streak, useRecord } from '../lib/record.js';
import { useShare } from '../lib/share.js';
import { play } from '../lib/sound.js';
import { enterCase, getTown, healCase, leaveCase, useStage } from '../world/stage.js';
import { SWING } from '../world/spots.js';
import Icon from '../ui/icons.jsx';
import { useRoom } from './Home.jsx';

const TRIES = 3;
const SPOT = { drop: { at: [-5, 4, 9], zoom: 0.32, turn: true }, slide: { at: [-6, 1, 9], zoom: 0.32, turn: true }, bounce: { at: [-5.6, 3.5, 9], zoom: 0.3, turn: true }, swing: { at: [SWING.x, SWING.y - 2, SWING.z], zoom: 0.3, turn: true } };
const LABEL = { 'gravity-': 'Too weak', 'gravity+': 'Too strong', 'grip-': 'Too slippery', 'grip+': 'Too sticky', 'air-': 'Gone', 'air+': 'Too thick', 'bounce+': 'Never stops', 'heat-': 'Too cold', 'heat+': 'Too hot', 'spin+': 'Spinning' };
const plural = (n, one, many = `${one}s`) => `${n === 0 ? 'no' : n} ${n === 1 ? one : many}`;
const worldOf = (l) => (l.air === 0 && l.gravity === 0.165 ? 'the Moon' : '');

function Accuse({ picks, setPicks, max, disabled }) {
  const pick = (f) => setPicks((p) => (p.includes(f) ? p.filter((x) => x !== f) : [...p.filter((x) => x.slice(0, -1) !== f.slice(0, -1)), f].slice(-max)));
  return (
    <ul className="suspects">
      {SUSPECTS.map((id) => (
        <li key={id}><span className="who"><Icon name={id} size={22} />{lawById[id].name}</span><span className="ways">{Object.keys(FAULTS).filter((f) => f.slice(0, -1) === id).map((f) => <button key={f} type="button" className="way" aria-pressed={picks.includes(f)} disabled={disabled} onClick={() => pick(f)}>{LABEL[f]}</button>)}</span></li>
      ))}
    </ul>
  );
}
function Frame() {
  const [picks, setPicks] = useState([]);
  const [share, shared] = useShare();
  return (
    <section className="frame">
      <h2>Frame a friend</h2>
      <p>Break one or two laws yourself, then send your friend the town and see if they can work out what you did.</p>
      <Accuse picks={picks} setPicks={setPicks} max={2} />
      <button className="btn dark" disabled={!picks.length} onClick={() => share('I’ve broken something in this town. Bet you can’t work out what.', `${window.location.origin}/case?c=${codeFor(picks, Math.floor(Math.random() * 46656))}`)}><Icon name="share" />Send the case</button>
      <p role="status">{shared}</p>
    </section>
  );
}
function Countdown() {
  const [left, setLeft] = useState('');
  useEffect(() => { const f = () => { const n = new Date(), m = Math.ceil((new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 60000); setLeft(`${Math.floor(m / 60)} h ${m % 60} min`); }; f(); const t = setInterval(f, 20000); return () => clearInterval(t); }, []);
  return <p className="count">Next case in <strong>{left}</strong></p>;
}

export default function Case() {
  const { status } = useStage();
  const record = useRecord();
  const [file, setFile] = useState(null);
  const [found, setFound] = useState({});
  const [running, setRunning] = useState('');
  const [picks, setPicks] = useState([]);
  const [misses, setMisses] = useState([]);
  const [end, setEnd] = useState(null); // { solved, tests, wrong }
  const [share, shared] = useShare();
  const panel = useRef();

  useEffect(() => {
    const day = dayNumber(), c = caseFromCode(new URLSearchParams(window.location.search).get('c')) || caseFor(day);
    setFile(c);
    const old = c.day && record.cases[c.day];
    if (old) setEnd({ tests: old[0], wrong: old[1], solved: Boolean(old[2]), old: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (status !== 'ready' || !file) return undefined;
    if (end) leaveCase(); else enterCase(file.laws);
    return leaveCase;
  }, [status, file]); // eslint-disable-line react-hooks/exhaustive-deps
  useRoom((w, h) => (w > 900 ? { left: (panel.current?.offsetWidth || 0) + 60, top: 40 } : { bottom: h - (panel.current?.getBoundingClientRect().top ?? h), top: 56 }), [status, file, end]);

  const run = (id) => {
    if (running || end) return;
    const town = getTown();
    setRunning(id);
    town.focus = SPOT[id] || null; // step closer to watch
    town.sim.tests[id]((r) => { setFound((f) => ({ ...f, [id]: TESTS[id].read(r) })); setRunning(''); setTimeout(() => { town.focus = null; }, 900); });
  };
  const finish = (solved, wrong) => {
    const tests = Object.keys(found).length;
    setEnd({ solved, tests, wrong });
    if (file.day) closeCase(file.day, tests, wrong, solved);
    if (solved) charge('case', dayNumber());
    play(solved ? 'solved' : 'wrong');
    requestAnimationFrame(() => panel.current?.scrollTo(0, 0));
    setTimeout(() => getTown() && healCase(null, () => {}), 700);
  };
  const accuse = () => {
    const right = picks.filter((p) => file.faults.includes(p)).length;
    if (right === file.faults.length) { finish(true, misses.length); return; }
    const next = [...misses, { names: picks.map((p) => FAULTS[p].name), right }];
    setMisses(next); setPicks([]);
    if (next.length >= TRIES) finish(false, next.length); else play('wrong');
  };

  const n = file?.faults.length || 1, friend = Boolean(file?.code), used = Object.keys(found).length, world = file && worldOf(file.laws);
  const title = friend ? 'A friend framed this town.' : 'Something’s wrong with the town.';
  return (
    <section className="case" ref={panel} aria-busy={!file}>
      <header><p className="stampline">{friend ? 'Private case' : `Case no. ${file ? caseNumber(file.day) : '…'}`}</p><h1>{title}</h1></header>
      {!end && <p>Someone has secretly broken <strong>{n === 1 ? 'one law' : 'two laws'} of physics</strong>. Watch, run experiments, then make your accusation. The fewer experiments you need, the better.</p>}
      {status === 'failed' && <p className="msg bad">Cases need 3D graphics, and this browser can’t show them.</p>}
      {file && <div className="quotes">{file.lines.map((l) => <blockquote key={l}>“{l}”</blockquote>)}</div>}
      {!end && (
        <>
          <h2>Experiments</h2>
          <ul className="tests">
            {Object.entries(TESTS).map(([id, t]) => (
              <li key={id} className={found[id] ? 'done' : ''}>
                <button disabled={status !== 'ready' || Boolean(running) || Boolean(found[id])} onClick={() => run(id)}><Icon name={id} size={24} /><span>{t.name}</span><em>{running === id ? 'Watch…' : found[id] ? '' : 'Run it'}</em></button>
                {found[id] && <dl><div><dt>Today</dt><dd>{found[id]}</dd></div><div><dt>Normal day</dt><dd>{t.normal}</dd></div></dl>}
              </li>
            ))}
          </ul>
          <h2>{n === 1 ? 'Who did it?' : 'Name both culprits'}</h2>
          <Accuse picks={picks} setPicks={setPicks} max={n} disabled={status !== 'ready'} />
          {misses.map((m, i) => <p className="msg bad" key={i} role="alert">Not “{m.names.join('” and “')}”. {n === 2 && m.right === 1 ? 'One of those is right, though.' : ''}</p>)}
          <button className="btn dark wide" disabled={picks.length !== n || Boolean(running)} onClick={accuse}>Accuse{misses.length ? ` (${TRIES - misses.length} left)` : ''}</button>
        </>
      )}
      {end && file && (
        <>
          <p className={`verdict ${end.solved ? 'good' : ''}`}><span>{end.solved ? rank(Math.max(1, end.tests + end.wrong)) : 'It got away'}</span></p>
          <p>{end.solved ? `Solved with ${plural(end.tests, 'experiment')} and ${plural(end.wrong, 'wrong accusation')}.` : 'Three wrong accusations. Here’s what really happened.'}</p>
          <ul className="proof">{file.faults.map((f) => <li key={f}><strong>{FAULTS[f].name}.</strong> {proofOf(f, file.faults)}</li>)}</ul>
          {world && <p className="world">By the way, a town with these laws exists. You’d have been on <strong>{world}</strong>.</p>}
          <button className="btn dark wide" onClick={() => share(friend ? `I ${end.solved ? 'solved' : 'fell for'} the case you sent me on Wonderbang.` : `Wonderbang case ${caseNumber(file.day)}: ${end.solved ? `${rank(Math.max(1, end.tests + end.wrong))}. ${plural(end.tests, 'experiment')}, ${plural(end.wrong, 'wrong accusation')}.` : 'it got away from me.'} Can you do better?`, friend ? window.location.href : `${window.location.origin}/case`)}><Icon name="share" />Share your result</button>
          <p role="status">{shared}</p>
          {!friend && <><p className="count">{streak(record.cases, file.day) > 1 && <>{streak(record.cases, file.day)} days in a row. </>}</p><Countdown /></>}
          <Frame />
        </>
      )}
      <p className="sr" role="status">{running ? `Running: ${TESTS[running].name}` : used ? `Result: ${Object.values(found).at(-1)}` : ''}</p>
    </section>
  );
}
