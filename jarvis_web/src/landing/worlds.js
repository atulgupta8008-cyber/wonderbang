// The four small planets at the end of the front page. Each one is a way in to a part of the site.
import * as THREE from 'three';
import { ink, model } from '../world/print.js';
import { groundOf } from '../play/ground.js';
import { PLACES } from '../play/planets.js';
import { stuff } from '../play/stuff.js';
import { facing, flat, norm } from '../play/sim.js';

const R = 24, place = (id) => PLACES.find((p) => p.id === id);
const K = '#12103f', box = (size, at, color, turn) => ({ geo: new THREE.BoxGeometry(...size), at, color, turn });
// A folded newspaper, standing up so you can read it from space.
const PAPER = () => model([box([1.2, 9, 7], [0, 0, 0], '#ffffff'), ...[0.62, -0.62].flatMap((x) => [box([0.1, 1.3, 5.8], [x, 3.2, 0], K), box([0.1, 2.9, 3.2], [x, 0.5, -1.3], '#ff5fa8'), ...[1.6, 0.9, 0.2, -0.5].map((y) => box([0.1, 0.32, 2.2], [x, y, 1.8], K)), ...[-1.9, -2.6, -3.3].map((y) => box([0.1, 0.32, 5.8], [x, y, 0], K))])]);

// Big things first: they take the best spots. Sizes are half the thing's average width; the planet is 24.
const WORLDS = [
  { look: place('breakfast'), stuff: [['cake', 7], ['donut', 6], ['burger', 6], ['watermelon', 5.5], ['pizza', 5.5], ['ice cream', 5], ['teapot', 5.5], ['donut', 5], ['banana', 4.5], ['cheese', 4.5], ['egg', 4], ['cake', 5], ['apple', 4.5]] },
  { look: place('town'), stuff: [['skyscraper', 6.5], ['house', 6], ['castle', 6.5], ['tree', 5.5], ['skyscraper', 5.5], ['lighthouse', 5.5], ['house', 5.5], ['tree', 5], ['bus', 5], ['cow', 4.5], ['house', 5], ['car', 4.5], ['tree', 5]] },
  { look: place('moon'), stuff: [['cow', 6], ['ufo', 6, 9], ['rocket', 6.5], ['cow', 5], ['astronaut', 5], ['cheese', 5.5], ['robot', 5], ['cow', 5.5], ['ufo', 5, 8], ['cheese', 4.5], ['cow', 4.5], ['astronaut', 4.5], ['rocket', 5.5]] },
  { look: { ...place('party'), ground: '#ffc2dd', patch: '#ff5fa8', third: '#ffffff', ink: '#6a1bd0' }, stuff: [['paper', 1.55], ['paper', 1.35], ['book', 5], ['paper', 1.49], ['clock', 5], ['paper', 1.28], ['umbrella', 5], ['paper', 1.42], ['hat', 4.5], ['paper', 1.35], ['book', 4.5], ['paper', 1.49], ['duck', 5]] },
];

/** wrap(what) gives the model of a thing. */
export function createWorlds(wrap) {
  const spent = [], keep = (x) => { spent.push(x); return x; }, mat = keep(ink({ tintable: false })), group = new THREE.Group(), paper = keep(PAPER());
  const worlds = WORLDS.map(({ look, stuff: list }, w) => {
    const spot = new THREE.Group(), ball = new THREE.Group(), geo = keep(new THREE.IcosahedronGeometry(R, 16)), n = geo.attributes.position.count; for (const [k, s] of [['aCol', 3], ['aHue', 1], ['aGlow', 1]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
    const ground = new THREE.Mesh(geo, keep(groundOf({ look }))); ground.receiveShadow = true; ball.add(ground); spot.add(ball); group.add(spot); spot.visible = false;
    list.forEach(([what, size, high = 0], i) => { // spread evenly, like seeds on a sunflower
      const y = 1 - ((i + 0.5) / list.length) * 2, a = i * 2.39996 + w, q = Math.sqrt(1 - y * y), at = [Math.cos(a) * q, y, Math.sin(a) * q], f = flat(norm([Math.sin(i * 7.1), Math.cos(i * 3.3), Math.sin(i * 1.7 + 2)]), at);
      const s = what === 'paper' ? null : stuff(what), k = s ? size / s.girth : size, half = s ? s.half[1] * k : 4.5 * k;
      const m = new THREE.Mesh(s ? keep(wrap(what)) : paper, s?.own ? keep(ink({ color: look.hues[i % look.hues.length], tintable: false })) : mat); m.castShadow = m.receiveShadow = true; m.scale.setScalar(k); m.position.set(...at.map((v) => v * (R + half + high - 0.3))); m.quaternion.set(...facing(f, at)); ball.add(m);
    });
    ball.rotation.set(0.35, w * 1.3, 0.2);
    return { spot, ball, size: 0, v: 0, hot: 0, i: w };
  });
  return { group, worlds, R, dispose() { spent.forEach((x) => x.dispose()); group.removeFromParent(); } };
}
