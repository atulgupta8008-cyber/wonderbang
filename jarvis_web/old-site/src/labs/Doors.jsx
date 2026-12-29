import { useRef, useState } from 'react';
import { playDoors } from '../lib/physics.js';
import { Door } from '../three/parts.jsx';
import { Reads, View3D } from './ui.jsx';

const rnd = (n) => Math.floor(Math.random() * n);
const fresh = () => ({ step: 'pick', prize: rnd(3), pick: null, shown: null });
export default function DoorsLab() {
  const [g, setG] = useState(fresh);
  const [tally, setTally] = useState({ stay: [0, 0], swap: [0, 0] });
  const open = useRef([0, 0, 0]);
  const choose = (d) => {
    if (g.step !== 'pick') return;
    const losers = [0, 1, 2].filter((x) => x !== d && x !== g.prize);
    const shown = losers[rnd(losers.length)];
    open.current = [0, 1, 2].map((x) => (x === shown ? 1 : 0));
    setG({ ...g, step: 'decide', pick: d, shown });
  };
  const finish = (swap) => {
    const pick = swap ? [0, 1, 2].find((x) => x !== g.pick && x !== g.shown) : g.pick;
    const won = pick === g.prize;
    open.current = [1, 1, 1];
    const k = swap ? 'swap' : 'stay';
    setTally((t) => ({ ...t, [k]: [t[k][0] + won, t[k][1] + 1] }));
    setG({ ...g, step: 'done', pick, won, swap });
  };
  const again = () => { open.current = [0, 0, 0]; setTimeout(() => setG(fresh()), 450); setG({ ...g, step: 'closing' }); };
  const many = () => setTally((t) => {
    const n = { stay: [...t.stay], swap: [...t.swap] };
    for (let i = 0; i < 1000; i++) { n.stay[0] += playDoors(false); n.swap[0] += playDoors(true); }
    n.stay[1] += 1000; n.swap[1] += 1000;
    return n;
  });
  const pct = ([w, n]) => (n ? `${Math.round((w / n) * 100)}% of ${n.toLocaleString('en-IN')}` : 'Not tried');
  const note = { pick: 'Pick a door.', decide: `Door ${g.shown + 1} is empty. Stay or switch?`, done: g.won ? 'You win!' : 'Empty. Unlucky!', closing: '' }[g.step];
  return (
    <>
      <View3D label={`Three doors. ${note}`} note={note} width={6.9} camera={{ fov: 35, position: [0, 0.3, 9.4] }}>
        <group rotation={[0.05, -0.12, 0]} position={[0, -1.95, 0]}>
          {[0, 1, 2].map((i) => <Door key={i} index={i} openRef={open} prize={g.prize === i} picked={g.pick === i} position={[(i - 1) * 2.05, 0, 0]} onClick={g.step === 'pick' ? () => { document.body.style.cursor = ''; choose(i); } : undefined} />)}
        </group>
      </View3D>
      <div className="controls">
        {g.step === 'pick' && [0, 1, 2].map((i) => <button key={i} className="btn" onClick={() => choose(i)}>Door {i + 1}</button>)}
        {g.step === 'decide' && <><button className="btn" onClick={() => finish(true)}>Switch to door {[1, 2, 3].find((x) => x - 1 !== g.pick && x - 1 !== g.shown)}</button><button className="btn quiet" onClick={() => finish(false)}>Stay with door {g.pick + 1}</button></>}
        {(g.step === 'done' || g.step === 'closing') && <button className="btn" onClick={again} disabled={g.step === 'closing'}>Play again</button>}
        <button className="btn quiet" onClick={many}>Play 1,000 games each way</button>
      </div>
      <Reads items={[['Wins when staying', pct(tally.stay)], ['Wins when switching', pct(tally.swap)]]} />
    </>
  );
}
