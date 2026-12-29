import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { FEATHER, HAMMER, PLACES, fallStep } from '../lib/physics.js';
import { Feather, Ground, Hammer } from '../three/parts.jsx';
import { Choice, Reads, View3D } from './ui.jsx';

const HEIGHT = 1.6; // metres, about chest height
const TALL = 3.4; // the same height in scene units

function Drop({ place, run, onLand }) {
  const h = useRef(), f = useRef();
  const s = useRef({});
  if (s.current.run !== run) s.current = { run, t: 0, bodies: [{ y: 0, v: 0 }, { y: 0, v: 0 }], landed: [null, null] };
  useFrame((_, dt) => {
    const c = s.current;
    if (run && c.landed.includes(null)) {
      const n = Math.max(1, Math.round(Math.min(dt, 0.05) / 0.002));
      for (let i = 0; i < n; i++) {
        c.t += 0.002;
        [HAMMER, FEATHER].forEach((b, k) => {
          if (c.landed[k] !== null) return;
          c.bodies[k] = fallStep(c.bodies[k], b, PLACES[place], 0.002);
          if (c.bodies[k].y >= HEIGHT) { c.bodies[k].y = HEIGHT; c.landed[k] = c.t; onLand([...c.landed]); }
        });
      }
    }
    const [a, b] = c.bodies.map((x) => (1 - x.y / HEIGHT) * TALL);
    h.current.position.y = a - 1.35;
    f.current.position.y = b - 1;
    const flutter = PLACES[place].air && run && c.landed[1] === null ? Math.sin(c.t * 9) : 0;
    f.current.position.x = 1.25 + flutter * 0.25;
    f.current.rotation.z = 0.35 + flutter * 0.5;
  });
  return (
    <group rotation={[0.12, -0.18, 0]}>
      <Ground position={[0, -1.6, 0]} craters={place === 'moon'} color={place === 'moon' ? '#b9b6e8' : '#8ff0c0'} />
      <group ref={h} position={[-1.25, 0, 0]}><Hammer /></group>
      <group ref={f}><Feather /></group>
    </group>
  );
}
export default function FeatherLab() {
  const [place, setPlace] = useState('moon');
  const [run, setRun] = useState(0);
  const [land, setLand] = useState([null, null]);
  const pick = (p) => { setPlace(p); setRun(0); setLand([null, null]); };
  const time = (t) => (t === null ? '–' : `${t.toFixed(2)} s`);
  const both = land[0] !== null && land[1] !== null;
  return (
    <>
      <View3D label="A hammer and a feather above the ground" note={both ? (Math.abs(land[0] - land[1]) < 0.01 ? 'Together!' : 'The hammer wins.') : ''} width={6} camera={{ fov: 35, position: [0, 0.9, 10] }}><Drop place={place} run={run} onLand={setLand} /></View3D>
      <div className="controls">
        <Choice label="Where are you?" value={place} onChange={pick} options={Object.entries(PLACES).map(([k, v]) => [k, v.label])} />
        <button className="btn" onClick={() => { setLand([null, null]); setRun((r) => r + 1); }}>{run ? 'Drop again' : 'Drop them'}</button>
      </div>
      <Reads items={[['Hammer', time(land[0])], ['Feather', time(land[1])], ['Dropped from', '1.6 m']]} />
    </>
  );
}
