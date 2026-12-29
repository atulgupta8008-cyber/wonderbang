// Checks that the town obeys real physics, and that breaking a law does what we tell people it does.
import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { createSim, swingPeriod, loop, loopLength, HALF } from '../src/world/sim.js';
import { NORMAL } from '../src/data/laws.js';

const warn = console.warn; console.warn = () => {}; await R.init(); console.warn = warn;
const near = (a, b, tol, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} is not within ${tol} of ${b}`);
const run = (sim, seconds) => { for (let i = 0; i < seconds * 60; i++) sim.step(); };
const broken = (laws, seconds, more = {}) => { const sim = createSim(R); sim.apply({ laws, ...more }); run(sim, seconds); return sim; };
const measure = (sim, name) => { let out; sim.tests[name]((r) => { out = r; }); for (let i = 0; i < 700 && !out; i++) sim.step(); return out; };
const of = (sim, kind) => sim.bodies.filter((b) => b.kind === kind);

test('the road loop is continuous and closed', () => {
  const n = loopLength(19); let prev = loop(19, 0);
  for (let s = 0.1; s <= n + 0.1; s += 0.1) { const p = loop(19, s); assert.ok(Math.hypot(p.x - prev.x, p.z - prev.z) < 0.11, `gap at ${s}`); near(Math.hypot(p.dx, p.dz), 1, 1e-9); prev = p; }
});
test('an ordinary minute: nothing falls over and nobody leaves', () => {
  const sim = createSim(R); run(sim, 60);
  for (const b of of(sim, 'block')) near(Math.hypot(...b.p.map((v, i) => v - b.home.p[i])), 0, 0.15, 'block moved');
  assert.equal(of(sim, 'car').filter((b) => b.mode !== 'drive').length, 0, 'cars on the road');
  assert.equal(of(sim, 'person').filter((b) => b.mode !== 'walk' || b.p[1] > 1.9).length, 0, 'people walking');
  assert.ok(sim.duck.p[1] > -0.6 && sim.duck.p[1] < 1.4, `duck floats at ${sim.duck.p[1]}`);
  near(sim.balloon.p[1], 17, 1.5, 'balloon height');
});
test('experiments on a normal day match the textbook', () => {
  const sim = createSim(R);
  const d = measure(sim, 'drop'); near(d.hammer, Math.sqrt((2 * 8.75) / 9.81), 0.06, 'hammer'); assert.ok(d.feather > 4 && d.feather < 7, `feather ${d.feather}`); assert.ok(d.drift < 0.1);
  const s = measure(sim, 'slide'); near(s.distance, 49 / (2 * 0.5 * 9.81), 0.4, 'slide'); assert.ok(s.stopped);
  const b = measure(sim, 'bounce'); near(b.back, 0.72 ** 2, 0.08, 'bounce');
  near(swingPeriod(NORMAL), 2 * Math.PI * Math.sqrt(4 / 9.81), 0.1, 'swing');
});
test('experiments with broken laws', () => {
  const moon = createSim(R); moon.apply({ laws: { gravity: 0.165, air: 0 } });
  const d = measure(moon, 'drop'); near(d.hammer, d.feather, 0.06, 'tie'); near(d.hammer, Math.sqrt((2 * 8.75) / (9.81 * 0.165)), 0.1, 'moon fall');
  near(swingPeriod({ ...NORMAL, gravity: 0.165, air: 0 }) / swingPeriod({ ...NORMAL, air: 0 }), 1 / Math.sqrt(0.165), 0.02, 'swing ratio');
  assert.equal(swingPeriod({ ...NORMAL, gravity: 0 }), null);
  const slick = createSim(R); slick.apply({ laws: { grip: 0 } }); assert.equal(measure(slick, 'slide').stopped, false);
  const springy = createSim(R); springy.apply({ laws: { bounce: 1 } }); assert.ok(measure(springy, 'bounce').back > 0.85);
});
