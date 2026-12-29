import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { pendulumPeriod, pendulumStep } from '../lib/physics.js';
import { Choice, Reads, Slider, View3D } from './ui.jsx';

const START = { L: 2, m: 30, a: 20 };
const rad = (d) => (d * Math.PI) / 180;
function Swing({ x, p, run, color }) {
  const arm = useRef();
  const s = useRef({});
  const key = `${run}|${p.L}|${p.a}`;
  if (s.current.key !== key) s.current = { key, a: rad(p.a), w: 0 };
  useFrame((_, dt) => {
    if (run) for (let i = 0, n = Math.max(1, Math.round(Math.min(dt, 0.05) / 0.002)); i < n; i++) Object.assign(s.current, pendulumStep(s.current, p.L, 0.002));
    arm.current.rotation.z = s.current.a;
  });
  const len = p.L * 1.05;
  const r = 0.17 + Math.cbrt(p.m) * 0.055;
  return (
    <group position={[x, 2.25, 0]}>
      <mesh><boxGeometry args={[1.5, 0.14, 0.5]} /><meshLambertMaterial color="#ffffff" /></mesh>
      <group ref={arm}>
        {[-0.14, 0.14].map((z) => <mesh key={z} position={[0, -len / 2, z]}><cylinderGeometry args={[0.018, 0.018, len, 6]} /><meshLambertMaterial color="#c9bfff" /></mesh>)}
        <mesh position={[0, -len, 0]}><boxGeometry args={[0.6, 0.08, 0.44]} /><meshLambertMaterial color="#ffffff" /></mesh>
        <mesh position={[0, -len + 0.04 + r, 0]}><sphereGeometry args={[r, 32, 22]} /><meshLambertMaterial color={color} /></mesh>
      </group>
    </group>
  );
}
export default function PendulumLab() {
  const [who, setWho] = useState('B');
  const [set, setSet] = useState({ A: START, B: START });
  const [run, setRun] = useState(0);
  const p = set[who];
  const change = (k) => (v) => setSet({ ...set, [who]: { ...p, [k]: v } });
  const T = (q) => pendulumPeriod(q.L, rad(q.a));
  const [a, b] = [T(set.A), T(set.B)];
  const gap = Math.abs(a - b) / Math.min(a, b);
  const same = set.A.L === set.B.L && set.A.a === set.B.a && set.A.m === set.B.m;
  return (
    <>
      <View3D label="Two swings side by side" note={!run ? 'Change one thing. Then let go.' : same ? 'Two identical swings.' : gap < 0.005 ? 'Still perfectly in step.' : gap < 0.02 ? 'So close!' : 'Out of step.'} width={7} camera={{ fov: 35, position: [0, 0, 11] }}>
        <Swing x={-2} p={set.A} run={run} color="#ff8ac4" /><Swing x={2} p={set.B} run={run} color="#ffe14d" />
      </View3D>
      <div className="controls">
        <Choice label="Which swing?" value={who} onChange={setWho} options={[['A', 'Pink'], ['B', 'Yellow']]} />
        <Slider label="Chain length" value={p.L} min={0.5} max={3.5} step={0.1} onChange={change('L')} show={`${p.L.toFixed(1)} m`} />
        <Slider label="Rider" value={p.m} min={10} max={120} step={5} onChange={change('m')} show={`${p.m} kg`} />
        <Slider label="Push" value={p.a} min={5} max={80} step={5} onChange={change('a')} show={`${p.a}°`} />
        <button className="btn" onClick={() => setRun((r) => r + 1)}>{run ? 'Start together again' : 'Let go'}</button>
      </div>
      <Reads items={[['Pink, one full trip', `${a.toFixed(2)} s`], ['Yellow, one full trip', `${b.toFixed(2)} s`]]} />
    </>
  );
}
