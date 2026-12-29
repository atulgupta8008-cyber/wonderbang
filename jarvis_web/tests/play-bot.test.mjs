// Plays the game without a screen: every planet has to be fair, finishable and hard to break.
import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { makePlanet } from '../src/play/planets.js';
import { createSim } from '../src/play/sim.js';

const warn = console.warn; console.warn = () => {}; await R.init(); console.warn = warn;
const run = (sim, seconds, each) => { for (let i = 0; i < seconds * 60; i++) { each?.(i); sim.step(); } };

test('a creature left to itself finds food and grows', () => {
  const sim = createSim(R, makePlanet(0, 20451)), c = sim.enter({ name: 'Bot', kind: 'demo' }); run(sim, 25); assert.ok(c.ate > 15, `ate ${c.ate}`); assert.ok(c.r > 0.62, `size ${c.r}`); assert.ok(Math.hypot(...c.p) > sim.planet.R);
});
