// Plays the game without a screen: every planet has to be fair, finishable and hard to break.
import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { START, makePlanet } from '../src/play/planets.js';
import { createSim } from '../src/play/sim.js';

const warn = console.warn; console.warn = () => {}; await R.init(); console.warn = warn;
const run = (sim, seconds, each) => { for (let i = 0; i < seconds * 60; i++) { each?.(i); sim.step(); } };

test('running, jumping, slamming and spitting', () => {
  const sim = createSim(R, makePlanet(0, 20451)), c = sim.enter({ ai: false, high: 1 }), seen = {}; sim.on((t) => { seen[t] = (seen[t] || 0) + 1; }); run(sim, 1); assert.ok(c.on);
  run(sim, 2, () => { c.want = c.f; }); assert.ok(c.go > 3, `speed ${c.go}`); c.want = [0, 0, 0];
  run(sim, 1); let top = 0; c.jump = true; run(sim, 0.5, () => { top = Math.max(top, Math.hypot(...c.p) - sim.planet.R); }); assert.ok(seen.jump === 1 && top > 1.2, `height ${top}`);
  c.jump = true; run(sim, 1); assert.equal(seen.slam, 1); assert.ok(c.ate > 0); const n = c.belly.length; c.spit = true; run(sim, 0.1); assert.equal(c.belly.length, n - 1); assert.equal(seen.spit, 1);
});
test('the bigger creature wins, and losing only costs you a bit', () => {
  const sim = createSim(R, makePlanet(0, 20451)), me = sim.enter({ ai: false, size: 1.4, high: 1 }), small = sim.enter({ size: 0.8, high: 1, at: [0.02, 1, 0], safe: 0 }); let caught = 0; sim.on((t) => { if (t === 'caught') caught++; }); run(sim, 5, () => { me.want = small.p.map((v, i) => v - me.p[i]); }); assert.equal(caught, 1); assert.ok(small.gone && me.r > 1.4);
  const s2 = createSim(R, makePlanet(0, 20451)), you = s2.enter({ ai: false, size: 1, high: 1, safe: 0 }); s2.enter({ size: 2, high: 1, at: [0.05, 1, 0] }); let ouch = 0; s2.on((t) => { if (t === 'ouch') ouch++; }); run(s2, 8); assert.ok(ouch >= 1); assert.ok(!you.gone && you.vol >= START ** 3);
});
