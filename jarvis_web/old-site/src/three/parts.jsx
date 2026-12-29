import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, ExtrudeGeometry, IcosahedronGeometry, Float32BufferAttribute, Shape, BufferGeometry, Vector3 } from 'three';

export function Lights() {
  return <><hemisphereLight args={['#ffffff', '#a9a9ff', 2.3]} /><directionalLight position={[3, 5, 9]} intensity={1.3} /></>;
}
const Mat = (p) => <meshLambertMaterial {...p} />;

export function Hammer(props) {
  return (
    <group {...props}>
      <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.07, 0.09, 1.3, 14]} /><Mat color="#ff8ac4" /></mesh>
      <mesh><boxGeometry args={[0.95, 0.36, 0.36]} /><Mat color="#eef0ff" /></mesh>
      <mesh position={[0.52, 0, 0]}><boxGeometry args={[0.14, 0.44, 0.44]} /><Mat color="#c9bfff" /></mesh>
    </group>
  );
}
export function Feather(props) {
  const geo = useMemo(() => {
    const s = new Shape();
    s.moveTo(0, -0.75);
    s.bezierCurveTo(0.42, -0.35, 0.34, 0.45, 0.04, 0.85);
    s.bezierCurveTo(-0.3, 0.5, -0.36, -0.3, 0, -0.75);
    const g = new ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 20 });
    const p = g.attributes.position; // a gentle curl
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.35 * p.getX(i) ** 2 + 0.12 * p.getY(i) ** 2);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group {...props}>
      <mesh geometry={geo}><meshLambertMaterial color="#ffe14d" side={2} /></mesh>
      <mesh position={[0, -0.12, 0.05]} rotation={[0.04, 0, 0]}><cylinderGeometry args={[0.012, 0.022, 1.85, 6]} /><Mat color="#ffffff" /></mesh>
    </group>
  );
}
const CRATERS = [[-2.2, 0.9, 0.5], [1.9, 1.2, 0.7], [2.9, -0.8, 0.4], [-1.2, -1.6, 0.45], [0.6, -2.1, 0.6], [-3.1, -0.9, 0.35], [0.3, 2.2, 0.4]];
export function Ground({ color = '#b9b6e8', craters = true, ...props }) {
  return (
    <group {...props}>
      <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[4.4, 4, 0.5, 64]} /><Mat color={color} /></mesh>
      {craters && CRATERS.map(([x, z, r]) => (
        <mesh key={x} position={[x, 0.005, z]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r * 0.72, r, 32]} /><Mat color="#8f8bd0" /></mesh>
      ))}
    </group>
  );
}
export function Prize(props) {
  const ref = useRef();
  useFrame((_, dt) => { ref.current.rotation.y += dt * 1.6; });
  return (
    <group ref={ref} {...props}>
      <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.26, 0.14, 1.1, 6]} /><Mat color="#ffe14d" /></mesh>
      <mesh position={[0, -0.5, 0]}><octahedronGeometry args={[0.24]} /><Mat color="#ffe14d" /></mesh>
    </group>
  );
}
/** A roll-up door. open is read each frame from openRef.current[index], 0..1 */
export function Door({ openRef, index, prize, picked, onClick, ...props }) {
  const hinge = useRef();
  useFrame((_, dt) => {
    const goal = 1 - (openRef.current[index] || 0) * 0.95;
    hinge.current.scale.y += (goal - hinge.current.scale.y) * Math.min(1, dt * 5);
  });
  const H = 3, W = 1.5;
  return (
    <group {...props} onClick={onClick} onPointerOver={onClick && (() => { document.body.style.cursor = 'pointer'; })} onPointerOut={onClick && (() => { document.body.style.cursor = ''; })}>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (W / 2 + 0.09), H / 2, 0]}><boxGeometry args={[0.18, H + 0.18, 0.5]} /><Mat color={picked ? '#ffe14d' : '#ffffff'} /></mesh>)}
      <mesh position={[0, H + 0.09, 0]}><boxGeometry args={[W + 0.36, 0.18, 0.5]} /><Mat color={picked ? '#ffe14d' : '#ffffff'} /></mesh>
      <mesh position={[0, H / 2, -0.9]}><boxGeometry args={[W, H, 0.06]} /><Mat color="#12103f" /></mesh>
      {prize && <Prize position={[0, 1.25, -0.42]} scale={0.95} />}
      <group ref={hinge} position={[-W / 2, H, 0.12]}><group position={[0, -H / 2, 0]}>
        <mesh position={[W / 2, 0, 0]}><boxGeometry args={[W, H, 0.1]} /><Mat color="#2323e6" /></mesh>
        {[0.72, -0.72].map((y) => <mesh key={y} position={[W / 2, y, 0.06]}><boxGeometry args={[W * 0.68, 1.05, 0.05]} /><Mat color="#4a4aff" /></mesh>)}
        <mesh position={[W / 2, -1.36, 0.1]}><boxGeometry args={[0.5, 0.09, 0.1]} /><Mat color="#ffe14d" /></mesh>
      </group></group>
    </group>
  );
}
export function Earth({ radius = 1, ...props }) {
  const geo = useMemo(() => {
    const g = new IcosahedronGeometry(1, 40);
    const p = g.attributes.position;
    const sea = new Color('#4a4aff'), land = new Color('#8ff0c0'), ice = new Color('#ffffff');
    const col = [];
    const v = new Vector3();
    const n = (a, b, c) => Math.sin(a * 2.1 + b * 1.3 + 0.8) + Math.sin(b * 2.7 - c * 1.9 + 2) + Math.sin(c * 3.1 + a * 1.7) + 0.45 * Math.sin(a * 7 + c * 5) + 0.35 * Math.sin(b * 9 - a * 6);
    for (let i = 0; i < p.count; i += 3) {
      v.set(0, 0, 0);
      for (let j = 0; j < 3; j++) v.add(new Vector3().fromBufferAttribute(p, i + j));
      v.divideScalar(3);
      const c = Math.abs(v.y) > 0.93 ? ice : n(v.x * 1.4, v.y * 1.4, v.z * 1.4) > 0.75 ? land : sea;
      for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    return g;
  }, []);
  return <mesh geometry={geo} scale={radius} {...props}><meshLambertMaterial vertexColors /></mesh>;
}
export function Cannon(props) {
  return (
    <group {...props}>
      <mesh position={[0, 0.12, 0]}><coneGeometry args={[0.17, 0.3, 7]} /><Mat color="#c9bfff" /></mesh>
      <mesh position={[0.05, 0.29, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.035, 0.05, 0.2, 14]} /><Mat color="#ff8ac4" /></mesh>
    </group>
  );
}
/** A line through [x, y] points in the xy plane. */
export function Trail({ points, color = '#ffe14d', opacity = 1 }) {
  const geo = useMemo(() => new BufferGeometry().setFromPoints(points.map(([x, y]) => new Vector3(x, y, 0))), [points]);
  return <line geometry={geo}><lineBasicMaterial color={color} transparent opacity={opacity} /></line>;
}
export function Stars({ count = 260, spread = 26 }) {
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const r = (i) => { const s = Math.sin(i * 91.7) * 9301.13; return s - Math.floor(s) - 0.5; };
    g.setAttribute('position', new Float32BufferAttribute(Array.from({ length: count }, (_, i) => [r(i) * spread, r(i + 999) * spread * 0.8, -5 + r(i + 5000) * 10]).flat(), 3));
    return g;
  }, [count, spread]);
  return <points geometry={geo}><pointsMaterial color="#ffffff" size={0.055} fog={false} /></points>;
}
