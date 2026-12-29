import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, Color, MeshLambertMaterial, Object3D } from 'three';
import { buildSlabs } from './shape.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const rand = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const dummy = new Object3D();

/**
 * pose is a mutable object read every frame:
 *   turn  0 = "?", 1 = "!"     burst 0 = whole, 1 = flung apart     build 0..1 = slabs dropped in
 * filled (optional) lists which slabs exist; the others are drawn as faint ghosts.
 */
export default function Sculpture({ count = 34, pose, filled, ...props }) {
  const ref = useRef();
  const layers = useMemo(() => buildSlabs(count), [count]);
  const boxes = useMemo(() => layers.flatMap((l, li) => l.spans.map(([a, b]) => ({ ...l, li, x: (a + b) / 2, w: b - a }))), [layers]);
  const geometry = useMemo(() => new BoxGeometry(1, 1, 1), []);
  // Sides facing you as a "?" are pink, sides facing you as a "!" are yellow.
  const materials = useMemo(() => ['#ffe14d', '#ffe14d', '#ffffff', '#6d6dff', '#ff8ac4', '#ff8ac4'].map((c) => new MeshLambertMaterial({ color: c })), []);
  useLayoutEffect(() => {
    const on = new Color('#ffffff');
    const ghost = new Color('#6a6ad0');
    boxes.forEach((b, i) => ref.current.setColorAt(i, !filled || filled.has(b.li) ? on : ghost));
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [boxes, filled]);

  useFrame(({ clock }) => {
    const { turn = 0, burst = 0, build = 1 } = pose.current;
    const time = clock.elapsedTime;
    boxes.forEach((b, i) => {
      const k = b.li / layers.length;
      const drop = ease(clamp(build * 2.2 - k * 1.2));
      const twist = ease(clamp(turn * 1.7 - (1 - k) * 0.7)) * (Math.PI / 2);
      const spin = burst * (rand(b.li) - 0.5) * 7;
      const a = twist + spin + (1 - drop) * 2.5;
      const far = burst * (2.5 + rand(b.li + 50) * 5);
      const dir = rand(b.li + 90) * Math.PI * 2;
      dummy.position.set(
        Math.cos(a) * b.x + Math.cos(dir) * far,
        b.y + (1 - drop) * (5 + k * 4) + burst * (rand(b.li + 20) - 0.5) * 7 + Math.sin(time * 0.9 + k * 5) * 0.012,
        -Math.sin(a) * b.x + burst * (rand(b.li + 130) - 0.3) * 14,
      );
      dummy.rotation.set(burst * rand(b.li + 7) * 2, a, burst * rand(b.li + 9) * 2);
      dummy.scale.set(b.w, b.h * 0.84, b.depth).multiplyScalar(Math.max(drop, 0.0001));
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <group {...props}><instancedMesh ref={ref} args={[geometry, materials, boxes.length]} frustumCulled={false} /></group>;
}
