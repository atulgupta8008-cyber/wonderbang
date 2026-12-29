// Checks that breaking a law does what we tell people it does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { broken, of, run } from './helpers.mjs';
import { HALF } from '../src/world/sim.js';

test('sun out: light keeps coming, then it gets cold', () => { const s = broken({ sun: 0 }, 3); assert.ok(s.state.light > 0.95); run(s, 14); assert.ok(s.state.light < 0.05 && s.state.temp < 0, `${s.state.light} ${s.state.temp}`); });
test('mutual pull: the town clumps together', () => { const s = broken({ pull: 1, gravity: 0 }, 14); assert.ok(s.tele.clump < 9, `clump ${s.tele.clump}`); });
test('spin: the edge goes first', () => {
  const s = broken({ spin: 1 }, 2), off = (outer) => of(s, 'person').filter((b) => b.lane > 20 === outer && Math.max(Math.abs(b.p[0]), Math.abs(b.p[2])) > HALF).length;
  assert.ok(off(true) >= 6 && off(false) <= 1, `outer ${off(true)}, inner ${off(false)}`); run(s, 8); assert.ok(s.tele.lost > 40);
});
test('stopping the Earth throws everything one way', () => { const s = broken({}, 8, { events: [{ do: 'jolt', at: 0 }] }); assert.ok(s.tele.lost > 40, `lost ${s.tele.lost}`); });
test('giants cannot hold themselves up', () => { const s = broken({}, 8, { people: 5 }); assert.ok(of(s, 'person').filter((b) => b.crushed).length > 15); });
