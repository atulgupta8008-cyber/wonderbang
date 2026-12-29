import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Object3D } from 'three';
import { makeRing, ringStep, ROAD } from '../lib/physics.js';
import { Reads, Slider, View3D } from './ui.jsx';

const R = 3.1;
const slow = new Color('#e8175d'), fast = new Color('#ffe14d'), mix = new Color(), o = new Object3D();
function Ring({ n, brake, onRead }) {
  const cars = useRef(makeRing(n));
  const body = useRef(), roof = useRef(), jam = useRef();
  const s = useRef({ brake, left: 0, read: 0, t: 0 });
  useLayoutEffect(() => { cars.current = makeRing(n); s.current.left = 0; }, [n]);
  if (s.current.brake !== brake) { s.current.brake = brake; s.current.left = 1.2; }
  useFrame((_, dt) => {
    let left = Math.min(dt, 0.05) * 2.2; // a little faster than real time
    while (left > 0) {
      const d = Math.min(0.02, left);
      cars.current = ringStep(cars.current, d, s.current.left > 0 ? 0 : -1);
      s.current.left -= d; left -= d;
    }
    let low = cars.current[0];
    cars.current.forEach((c, i) => {
      if (c.v < low.v) low = c;
      const a = (c.x / ROAD) * Math.PI * 2;
      o.position.set(Math.cos(a) * R, 0.16, -Math.sin(a) * R); o.rotation.set(0, a, 0); o.updateMatrix();
      body.current.setMatrixAt(i, o.matrix); body.current.setColorAt(i, mix.lerpColors(slow, fast, Math.min(1, c.v / 7)));
      o.position.y = 0.34; o.updateMatrix(); roof.current.setMatrixAt(i, o.matrix);
    });
    for (const m of [body, roof]) { m.current.instanceMatrix.needsUpdate = true; m.current.count = cars.current.length; }
    body.current.instanceColor.needsUpdate = true;
    const jammed = cars.current.reduce((m, c) => Math.max(m, c.v), 0) - low.v > 3;
    jam.current.visible = jammed;
    if (jammed) { const a = (low.x / ROAD) * Math.PI * 2; jam.current.position.set(Math.cos(a) * R * 1.28, 0.55, -Math.sin(a) * R * 1.28); }
    s.current.read += dt;
    if (s.current.read > 0.25) { s.current.read = 0; const v = cars.current.map((c) => c.v * 3.6); onRead([Math.min(...v), Math.max(...v), jammed]); }
  });
  const road = useMemo(() => [R - 0.3, R + 0.3, 96], []);
  return (
    <group rotation={[0.85, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={road} /><meshLambertMaterial color="#12103f" /></mesh>
      <instancedMesh ref={body} args={[undefined, undefined, 26]} frustumCulled={false}><boxGeometry args={[0.26, 0.2, 0.48]} /><meshLambertMaterial /></instancedMesh>
      <instancedMesh ref={roof} args={[undefined, undefined, 26]} frustumCulled={false}><boxGeometry args={[0.2, 0.14, 0.24]} /><meshLambertMaterial color="#ffffff" /></instancedMesh>
      <mesh ref={jam} visible={false} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.16, 0.42, 4]} /><meshLambertMaterial color="#2323e6" /></mesh>
    </group>
  );
}
export default function JamLab() {
  const [n, setN] = useState(22);
  const [brake, setBrake] = useState(0);
  const [[lo, hi, jammed], setRead] = useState([0, 0, false]);
  return (
    <>
      <View3D label="Cars driving around a ring road" note={jammed ? 'Follow the blue marker. That’s the jam.' : brake ? 'Watch the cars behind.' : 'Everyone is happy. Go on, ruin it.'} width={8.2} camera={{ fov: 35, position: [0, 0, 11] }}><Ring n={n} brake={brake} onRead={setRead} /></View3D>
      <div className="controls">
        <Slider label="Cars on the road" value={n} min={8} max={24} step={1} onChange={setN} />
        <button className="btn" onClick={() => setBrake((b) => b + 1)}>Tap one driver’s brakes</button>
      </div>
      <Reads items={[['Slowest car', `${Math.round(lo)} km/h`], ['Fastest car', `${Math.round(hi)} km/h`], ['Track', '230 m around']]} />
    </>
  );
}
