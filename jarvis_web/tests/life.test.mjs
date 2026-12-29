import test from 'node:test';
import assert from 'node:assert/strict';
import { makeShape } from '../src/life/shape.js';
import { makePlan, genomeSize, createBody } from '../src/life/body.js';
import { attempt, createClass } from '../src/life/learn.js';
import { fits, pack, settle, unpack } from '../src/life/post.js';
import { hopeless } from '../src/life/coach.js';
import { doodle, nickname, birthPaper } from '../src/data/creatures.js';
import { STARTERS } from '../src/data/starters.js';

export const NORMAL = { gravity: 1, air: 1, grip: 1, bounce: 0 };
const ring = (x, y, a, b = a) => Array.from({ length: 25 }, (_, i) => [x + Math.cos(i / 24 * 6.2832) * a, y + Math.sin(i / 24 * 6.2832) * b]).flat();
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const DOG = { strokes: [{ c: 1, w: 34, p: ring(480, 480, 230, 110) }, { c: 1, w: 34, p: ring(760, 340, 100, 85) }, ...[330, 425, 560, 655].map((x) => ({ c: 1, w: 34, p: [x, 560, x, 765] }))], eyes: [[790, 330]] };

test('any drawing becomes one connected body, however odd', () => {
  const odd = { dot: [{ c: 0, w: 62, p: [500, 500] }], line: [{ c: 0, w: 18, p: [20, 500, 980, 510] }], tall: [{ c: 0, w: 18, p: [500, 20, 500, 980] }], pieces: [{ c: 0, w: 34, p: ring(200, 200, 90) }, { c: 2, w: 34, p: ring(800, 800, 90) }, { c: 3, w: 34, p: ring(200, 820, 60) }], full: Array.from({ length: 20 }, (_, i) => ({ c: 1, w: 62, p: [20, 20 + i * 50, 980, 20 + i * 50] })) };
  for (const [name, strokes] of Object.entries(odd)) {
    const s = makeShape({ strokes, eyes: [] }); if (name === 'dot' && !s) continue; assert.ok(s, name);
    const plan = makePlan(s), seen = new Set([0]), todo = [0]; while (todo.length) { const n = todo.pop(); for (let i = 0; i < plan.m; i++) for (const [a, b] of [[plan.a[i], plan.b[i]], [plan.b[i], plan.a[i]]]) if (a === n && !seen.has(b)) { seen.add(b); todo.push(b); } }
    assert.equal(seen.size, plan.n, `${name} is in pieces`); assert.ok(plan.cells.length <= 130 && plan.K >= 3, `${name}: ${plan.cells.length} cells`);
    const b = createBody(plan); for (let i = 0; i < 240; i++) b.step(); assert.ok(b.p.every(Number.isFinite), name); assert.ok(b.mid[1] > 0 && b.mid[1] < 8, `${name} rests at ${b.mid[1]}`);
  }
  assert.equal(makeShape({ strokes: [{ c: 0, w: 10, p: [500, 500] }], eyes: [] }), null); assert.equal(makeShape({ strokes: [], eyes: [] }), null);
});
test('it walks the way it’s looking', () => { assert.equal(makeShape(DOG).flip, 1); assert.equal(makeShape({ ...DOG, eyes: [[300, 400]] }).flip, -1); });
test('practice makes better: far better than the first tries, and it can keep it up', () => {
  const plan = makePlan(makeShape(DOG)), cls = createClass(plan, { seed: 4 }); let first = null;
  while (cls.gen < 9) { const l = cls.ask(), s = l.map((g) => attempt(plan, g, NORMAL, 5, null, cls.bar)); first ??= s.reduce((a, b) => a + b, 0) / s.length; cls.tell(l, s); }
  assert.ok(cls.best.s > first * 2, `an average first try scores ${first}, the best ${cls.best.s}`); assert.ok(cls.best.s > 1.2, `after ${cls.tries} tries: ${cls.best.s}`);
  let low = 1; attempt(plan, cls.best.g, NORMAL, 12, (b, i) => { if (i > 60) low = Math.min(low, b.up[1]); }); assert.ok(low > 0.2, `stayed upright (${low})`);
  assert.equal(attempt(plan, cls.best.g, NORMAL), attempt(plan, cls.best.g, NORMAL), 'the same brain does the same thing twice');
});
test('Biscuit still knows how to walk', () => { for (const code of STARTERS) { const s = unpack(code), plan = makePlan(makeShape(s.drawing)); assert.ok(fits(s.brain, plan), 'body changed: run node scripts/starter.mjs'); assert.ok(attempt(plan, s.brain, NORMAL, 10) > 1.2, 'Biscuit forgot: run node scripts/starter.mjs'); } });
test('creatures survive the trip through a link, walk and all', () => {
  const plan0 = makePlan(makeShape(settle({ drawing: DOG }).drawing)), cls = createClass(plan0, { seed: 2 }); for (let k = 0; k < 4; k++) { const l = cls.ask(); cls.tell(l, l.map((g) => attempt(plan0, g, NORMAL))); }
  const code = pack({ drawing: settle({ drawing: DOG }).drawing, name: 'Señor <b>Legs', brain: cls.best.g }), back = unpack(code); assert.match(code, /^[\w-]+$/); assert.ok(code.length < 1400, `${code.length} characters`); assert.ok(!/[<>]/.test(back.name));
  const plan = makePlan(makeShape(back.drawing)); assert.equal(plan.n, plan0.n); assert.equal(back.brain.length, genomeSize(plan)); assert.ok(attempt(plan, back.brain, NORMAL) > cls.best.s * 0.6, 'walks nearly as well after the trip');
  assert.equal(pack(unpack(pack(back))), pack(back)); for (const bad of ['', 'x', '!!!', 'AQ', code.slice(0, 40), null, undefined, 'AAAAAAAA']) assert.equal(unpack(bad), null, String(bad));
});
test('“Draw one for me” always makes something that can live', () => { for (let i = 1; i < 40; i++) { const d = doodle(seeded(i * 7919)); assert.ok(d.strokes.every((s) => s.p.every((v) => Number.isFinite(v) && v >= 0 && v <= 1000)), `doodle ${i} leaves the paper`); const s = makeShape(settle({ drawing: d }).drawing); assert.ok(s && s.cells.length > 6, `doodle ${i}`); } });
test('small things', () => { assert.ok(hopeless({ gravity: 0, grip: 1, air: 1 }) && hopeless({ gravity: 1, grip: 0, air: 1 }) && !hopeless({ gravity: 0, grip: 0, air: 800 })); assert.ok(nickname().length > 1); assert.ok(birthPaper('Kev', 576, 2).headline.includes('Kev')); });
