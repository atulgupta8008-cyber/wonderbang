import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Color, Fog } from 'three';
import Sculpture from './Sculpture.jsx';
import { Cannon, Door, Earth, Feather, Ground, Hammer, Lights, Stars, Trail } from './parts.jsx';
import { cannonPath, EARTH } from '../lib/physics.js';

// One camera flight through the whole home page. "shot" = scroll position counted in sections:
// 0 "?", 1 the turn, 2 "!", 3-7 experiments, 8 the shape again.
const GAP = 24;
const NIGHT = '#0c0b2e', BLUE = '#2323e6', PINK = '#ff8ac4', YELLOW = '#ffe14d';
const GROUND = [BLUE, BLUE, BLUE, NIGHT, PINK, YELLOW, NIGHT, BLUE, BLUE].map((c) => new Color(c));
const STOP = [0, 0, 0, 1, 2, 3, 4, 5, 6].map((k) => -k * GAP);
const SIDE = [1, 1, 1, -1, 1, -1, 1, -1, 1]; // which side of the text the object sits on
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const hold = (f) => smooth(clamp((f - 0.22) / 0.56));

function readShot() {
  const els = document.querySelectorAll('.shot');
  const y = window.scrollY;
  for (let i = 0; i < els.length - 1; i++) {
    const a = els[i].offsetTop, b = els[i + 1].offsetTop;
    if (y < b) return i + clamp((y - a) / (b - a));
  }
  return Math.max(0, els.length - 1);
}

function Rig({ shot, pose, endPose }) {
  const { camera, scene, gl, size, setDpr } = useThree();
  const pace = useRef({ slow: 0, frames: 0, sharp: Math.min(1.75, window.devicePixelRatio) });
  useEffect(() => { gl.compile(scene, camera); }, [gl, scene, camera]); // so scenes don't stutter as they first appear
  const aim = useRef({ x: 0, y: 0 });
  const fog = useMemo(() => new Fog(BLUE, 12, 27), []);
  const now = useMemo(() => new Color(BLUE), []);
  useEffect(() => { scene.fog = fog; return () => { scene.fog = null; }; }, [scene, fog]);
  useEffect(() => {
    const move = (e) => { aim.current = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 }; };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);
  useFrame((_, dt) => {
    // Slow device? Draw fewer pixels rather than fewer frames.
    const q = pace.current;
    if (dt < 0.2) { q.frames++; if (dt > 0.024) q.slow++; }
    if (q.frames === 45) {
      if (q.slow > 15 && q.sharp > 0.8) { q.sharp = Math.max(0.8, q.sharp * 0.75); setDpr(q.sharp); }
      q.frames = 0; q.slow = 0;
    }
    const s = shot.current;
    s.now += (readShot() - s.now) * (1 - Math.exp(-Math.min(dt, 0.05) * 7));
    const i = Math.min(Math.floor(s.now), STOP.length - 2);
    const f = hold(s.now - i);
    const tall = size.width < size.height;
    const back = tall ? 12.5 : 9.5;
    const z = STOP[i] + (STOP[i + 1] - STOP[i]) * f;
    const moving = STOP[i] === STOP[i + 1] ? 0 : Math.sin(f * Math.PI);
    camera.position.x += (aim.current.x * 1.1 - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += ((tall ? -1.7 : 0) - aim.current.y * 0.7 + moving * 0.5 - camera.position.y) * Math.min(1, dt * 4);
    camera.position.z = z + back;
    camera.rotation.set(0, -aim.current.x * 0.05, moving * 0.16 * SIDE[i]);
    now.lerpColors(GROUND[i], GROUND[i + 1], smooth(clamp((f - 0.3) / 0.4)));
    gl.setClearColor(now); fog.color.copy(now);
    fog.near = back + 3; fog.far = back + 17;
    pose.current.build = Math.min(1, (pose.current.build || 0) + dt / 1.7);
    pose.current.turn = clamp((s.now - 1.15) / 0.7);
    pose.current.burst = s.now > 2 ? smooth(clamp((s.now - 2.15) / 0.6)) : 0;
    endPose.current.build = smooth(clamp((s.now - 7.3) / 0.7));
  });
  return null;
}

/** Places a scene beside the text and stops drawing it when it is far away. */
function Station({ n, shot, children, scale = 1, small = 0.78 }) {
  const ref = useRef();
  const { size } = useThree();
  const tall = size.width < size.height;
  const x = tall ? 0 : SIDE[n] * Math.min(3, (size.width / size.height) * 1.62);
  useFrame(() => { ref.current.visible = Math.abs(shot.current.now - n) < 1.35 || (n === 2 && shot.current.now < 3.2); });
  return <group ref={ref} position={[x, 0, STOP[n]]} rotation={[0, tall ? 0 : -SIDE[n] * 0.2, 0]} scale={tall ? small : scale}>{children}</group>;
}

function Falling() {
  const h = useRef(), f = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 3.6;
    const drop = Math.min(3.1, 0.5 * 1.62 * Math.max(0, t - 0.4) ** 2);
    h.current.position.y = 1.75 - drop;
    f.current.position.y = 2.1 - drop;
    f.current.rotation.z = 0.35 + (drop < 3.1 ? Math.sin(t * 1.3) * 0.12 : 0);
  });
  return (
    <group rotation={[0.22, -0.1, 0]}>
      <Ground position={[0, -1.55, 0]} scale={0.72} />
      <group ref={h} position={[-0.95, 0, 0]}><Hammer /></group>
      <group ref={f} position={[1, 0, 0]}><Feather /></group>
    </group>
  );
}
function Doors() {
  const open = useRef([0, 0, 0]);
  useFrame(({ clock }) => { const t = clock.elapsedTime % 7; open.current = [t > 1.5 && t < 6 ? 1 : 0, 0, t > 3.5 && t < 6 ? 1 : 0]; });
  return (
    <group rotation={[0.08, 0, 0]} position={[0, -1.6, 0]}>
      {[0, 1, 2].map((i) => <Door key={i} index={i} openRef={open} prize={i === 2} position={[(i - 1) * 2, 0, 0]} />)}
    </group>
  );
}
function Folds() {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime * 2) % 17;
    refs.current.forEach((m, i) => {
      const goal = t > i ? 0.05 * 2 ** i : 0.001;
      m.scale.y += (goal - m.scale.y) * 0.12;
      m.position.y = m.scale.y / 2;
    });
  });
  return (
    <group rotation={[0.16, 0.45, 0]} position={[0, -2.1, 0]}>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} ref={(m) => { if (m) refs.current[i] = m; }} position={[(i - 4) * 0.56, 0, 0]}>
          <boxGeometry args={[0.46, 1, 0.9]} /><meshLambertMaterial color={i === 8 ? '#2323e6' : i % 2 ? '#ffffff' : '#ff8ac4'} />
        </mesh>
      ))}
    </group>
  );
}
function Orbit() {
  const paths = useMemo(() => [4, 6, 7.1, 7.79].map((v) => cannonPath(v).pts.map(([x, y]) => [x / EARTH.R, y / EARTH.R])), []);
  const ball = useRef();
  useFrame(({ clock }) => {
    const p = paths[3];
    const [x, y] = p[Math.floor(clock.elapsedTime * 60) % p.length];
    ball.current.position.set(x * 1.03, y * 1.03, 0);
  });
  return (
    <group scale={1.75} rotation={[0.1, -0.35, -0.12]}>
      <Stars />
      <Earth rotation={[0.2, 1.2, 0]} />
      <Cannon position={[0, 0.97, 0]} />
      {paths.map((p, i) => <group key={i} scale={1.03}><Trail points={p} color={i === 3 ? YELLOW : PINK} /></group>)}
      <mesh ref={ball}><sphereGeometry args={[0.05, 18, 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
    </group>
  );
}
function Wave() {
  // Lengths chosen so each swing does one more trip per 40 seconds than the one before it.
  const arms = useMemo(() => Array.from({ length: 13 }, (_, i) => { const T = 40 / (18 + i); return { w: (2 * Math.PI) / T, L: (9.81 * T * T) / (4 * Math.PI ** 2) * 2.55 }; }), []);
  const refs = useRef([]);
  useFrame(({ clock }) => refs.current.forEach((g, i) => { g.rotation.z = 0.5 * Math.cos(arms[i].w * clock.elapsedTime); }));
  return (
    <group rotation={[0.12, 0.85, 0]} position={[0, 1.9, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.06, 5.2, 12]} /><meshLambertMaterial color="#ffffff" /></mesh>
      {arms.map((a, i) => (
        <group key={i} ref={(g) => { if (g) refs.current[i] = g; }} position={[0, 0, (i - 6) * 0.38]}>
          <mesh position={[0, -a.L / 2, 0]}><cylinderGeometry args={[0.012, 0.012, a.L, 5]} /><meshLambertMaterial color="#c9bfff" /></mesh>
          <mesh position={[0, -a.L, 0]}><sphereGeometry args={[0.19, 28, 18]} /><meshLambertMaterial color={i % 2 ? YELLOW : PINK} /></mesh>
        </group>
      ))}
    </group>
  );
}

export default function Film() {
  const shot = useRef({ now: 0 });
  const pose = useRef({ turn: 0, burst: 0, build: 0 });
  const endPose = useRef({ turn: 1, burst: 0, build: 0 });
  useEffect(() => { shot.current.now = readShot(); }, []);
  return (
    <div className="film-canvas" aria-hidden="true">
      <Canvas flat dpr={[1, 1.75]} camera={{ fov: 35, position: [0, 0, 9.5], near: 0.1, far: 60 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <Rig shot={shot} pose={pose} endPose={endPose} />
        <Lights />
        <Station n={2} shot={shot} small={0.72}><Sculpture pose={pose} rotation={[0.1, 0, 0]} scale={1.18} /></Station>
        <Station n={3} shot={shot} scale={0.86} small={0.72}><Falling /></Station>
        <Station n={4} shot={shot} scale={0.62} small={0.5}><Doors /></Station>
        <Station n={5} shot={shot} scale={0.76} small={0.62}><Folds /></Station>
        <Station n={6} shot={shot}><Orbit /></Station>
        <Station n={7} shot={shot} scale={0.86} small={0.62}><Wave /></Station>
        <Station n={8} shot={shot} small={0.72}><Sculpture pose={endPose} rotation={[0.1, 0, 0]} scale={1.18} /></Station>
      </Canvas>
    </div>
  );
}
