import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import Sculpture from './Sculpture.jsx';
import { Lights } from './parts.jsx';
import { ITEMS } from '../data/index.js';

function Turntable({ children, drag }) {
  const ref = useRef();
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useFrame((_, dt) => {
    if (!drag.current.on && !calm) drag.current.a += dt * 0.45;
    ref.current.rotation.y = drag.current.a;
  });
  return <group ref={ref}>{children}</group>;
}
export default function MyShape({ filled }) {
  const pose = useRef({ turn: 0, burst: 0, build: 1 });
  const drag = useRef({ on: false, a: -0.35, x: 0 });
  return (
    <div style={{ height: '100%', cursor: 'grab', touchAction: 'pan-y' }} role="img" aria-label={`A sculpture with ${filled.size} of ${ITEMS.length} slabs lit. Drag to turn it.`}
      onPointerDown={(e) => { drag.current.on = true; drag.current.x = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (drag.current.on) { drag.current.a += (e.clientX - drag.current.x) * 0.01; drag.current.x = e.clientX; } }}
      onPointerUp={() => { drag.current.on = false; }} onPointerCancel={() => { drag.current.on = false; }}>
      <Canvas flat dpr={[1, 2]} camera={{ fov: 30, position: [0, 0.4, 9] }}>
        <Lights />
        <Turntable drag={drag}><Sculpture count={ITEMS.length} pose={pose} filled={filled} /></Turntable>
      </Canvas>
    </div>
  );
}
