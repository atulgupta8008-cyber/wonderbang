import { useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { cannonPath, circularSpeed, EARTH, CANNON_ALT, formatLength } from '../lib/physics.js';
import { Cannon, Earth, Stars, Trail } from '../three/parts.jsx';
import { Reads, Slider, View3D } from './ui.jsx';

const LIFT = 1.03; // drawn slightly above the surface so the path stays visible
function Shot({ points, onDone }) {
  const ball = useRef(), line = useRef();
  const t = useRef(0);
  const { camera } = useThree();
  const flat = useMemo(() => points.map(([x, y]) => [x * LIFT, y * LIFT]), [points]);
  const done = useRef(false);
  useFrame((_, dt) => {
    t.current = Math.min(points.length - 1, t.current + dt * Math.max(70, points.length / 7));
    const [x, y] = flat[Math.floor(t.current)];
    ball.current.position.set(x, y, 0);
    line.current.children[0].geometry.setDrawRange(0, Math.floor(t.current) + 1);
    const far = Math.max(6.2, Math.hypot(x, y) * 3.9);
    camera.position.z += (far - camera.position.z) * Math.min(1, dt * 3);
    if (t.current >= points.length - 1 && !done.current) { done.current = true; onDone(); }
  });
  return <><group ref={line}><Trail points={flat} /></group><mesh ref={ball}><sphereGeometry args={[0.045, 18, 12]} /><meshBasicMaterial color="#ffffff" /></mesh></>;
}
export default function CannonLab() {
  const [speed, setSpeed] = useState(4);
  const [shots, setShots] = useState([]);
  const [flying, setFlying] = useState(false);
  const live = shots[shots.length - 1];
  const fire = () => {
    const path = cannonPath(speed);
    setShots((s) => [...s.slice(-5), { id: Date.now(), speed, ...path, points: path.pts.map(([x, y]) => [x / EARTH.R, y / EARTH.R]) }]);
    setFlying(true);
  };
  const says = !live || flying ? '' : { lands: 'It lands.', orbits: 'It never lands!', escapes: 'Gone for good.' }[live.outcome];
  return (
    <>
      <View3D label="A cannon on top of the Earth" note={says} camera={{ fov: 32, position: [0, 0, 6.2], far: 200 }}>
        <Stars spread={60} count={500} />
        <Earth rotation={[0.2, 1.2, 0]} />
        <Cannon position={[0, 0.97, 0]} scale={0.8} />
        {shots.slice(0, -1).map((s) => <group key={s.id} scale={LIFT}><Trail points={s.points} color="#ff8ac4" opacity={0.75} /></group>)}
        {live && <Shot key={live.id} points={live.points} onDone={() => setFlying(false)} />}
      </View3D>
      <div className="controls">
        <Slider label="Speed" value={speed} min={1} max={12} step={0.1} onChange={setSpeed} show={`${speed.toFixed(1)} km/s`} />
        <button className="btn" onClick={fire}>Fire</button>
        <button className="btn quiet" onClick={() => setSpeed(Math.round(circularSpeed(EARTH.R + CANNON_ALT) * 10) / 10)}>Set the magic speed</button>
      </div>
      <Reads items={[['Last shot', live ? `${live.speed.toFixed(1)} km/s` : 'None yet'], ['Result', !live ? '–' : flying ? 'In flight' : live.outcome === 'lands' ? `Landed ${formatLength(live.distance * 1000)} away` : live.outcome === 'orbits' ? 'In orbit' : 'Escaped the Earth']]} />
    </>
  );
}
