// Rewinding must put every brick, car and person back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { R, createSim, near, of, run } from './helpers.mjs';
import { HALF } from '../src/world/sim.js';

for (const laws of [{ air: 800 }, { pull: 1, gravity: 0 }]) test(`rewinding puts everything back: ${JSON.stringify(laws)}`, () => {
  const s = createSim(R); run(s, 2); s.apply({ laws, people: 2, drops: [{ what: 'cow', count: 6 }] }); run(s, 9);
  let done = false; s.rewind(() => { done = true; }); for (let i = 0; i < 400 && !done; i++) s.advance(1 / 60);
  assert.ok(done && s.normal); run(s, 12);
  for (const b of of(s, 'block')) near(Math.hypot(...b.p.map((v, i) => v - b.home.p[i])), 0, 0.2, 'block');
  assert.equal(of(s, 'person').filter((b) => b.mode === 'walk' && b.s === 1).length, 22); assert.equal(of(s, 'car').filter((b) => b.mode === 'drive').length, 5); assert.equal(of(s, 'drop').length, 0);
  assert.ok(Math.abs(s.duck.p[0]) < HALF);
});
