import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/lib/physics.js';
import { ITEMS, QUESTIONS, EXPERIMENTS, dailyQuestion, dayNumber } from '../src/data/index.js';
import { pack, unpack, streak, bestStreak, calibration } from '../src/lib/progress.js';

import { extractVariables } from '../src/tutor/latex.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const rng = (s) => () => ((s = (s * 48271) % 2147483647) / 2147483647);

test('every item is complete and unique', () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  assert.equal(new Set(ITEMS.map((i) => i.q)).size, ITEMS.length);
  for (const i of ITEMS) {
    assert.ok(i.opts.length >= 2 && i.opts.length <= 4 && i.opts[i.a], i.id);
    assert.ok(i.trap && i.why[0] && i.ask && i.topic, i.id);
  }
});
test('right answers are spread across positions', () => {
  const c = [0, 0, 0, 0]; ITEMS.forEach((i) => c[i.a]++);
  assert.ok(Math.max(...c) / ITEMS.length < 0.6, c.join());
});
test('daily question covers the bank once per cycle', () => {
  const d = dayNumber();
  assert.equal(new Set(QUESTIONS.map((_, i) => dailyQuestion(d + i).id)).size, QUESTIONS.length);
});
test('falling', () => {
  near(P.fallTime(P.HAMMER, P.PLACES.moon, 1.6), P.fallTime(P.FEATHER, P.PLACES.moon, 1.6), 1e-9);
  near(P.fallTime(P.HAMMER, P.PLACES.moon, 1.6), Math.sqrt(3.2 / 1.62), 0.003);
  assert.ok(P.fallTime(P.FEATHER, P.PLACES.earth, 1.6) > P.fallTime(P.HAMMER, P.PLACES.earth, 1.6) + 0.1);
});
test('folding facts quoted in the text', () => {
  assert.ok(P.foldThickness(42) / 1000 > 384400 && P.foldThickness(41) / 1000 < 384400);
  assert.ok(P.foldThickness(27) > 8849 && P.foldThickness(26) < 8849);
  near(P.foldThickness(10), 0.1024, 1e-6);
});
test('cannon outcomes', () => {
  const r = P.EARTH.R + P.CANNON_ALT;
  near(P.circularSpeed(r), 7.8, 0.02);
  assert.equal(P.cannonPath(5).outcome, 'lands');
  const orbit = P.cannonPath(P.circularSpeed(r));
  assert.equal(orbit.outcome, 'orbits'); near(orbit.time / 60, 88.4, 1);
  assert.equal(P.cannonPath(10).outcome, 'orbits');
  assert.equal(P.cannonPath(11.2).outcome, 'escapes');
});
test('pendulum', () => {
  near(P.pendulumPeriod(1, 0.05), 2 * Math.PI * Math.sqrt(1 / 9.81), 0.01);
  near(P.pendulumPeriod(4, 0.1) / P.pendulumPeriod(1, 0.1), 2, 0.01);
  assert.ok(P.pendulumPeriod(1, 1.4) / P.pendulumPeriod(1, 0.17) < 1.16);
});
test('sound', () => { near(P.combined(Math.PI), 0, 1e-9); near(P.combined(0), 2, 1e-9); });
test('traffic: jams form when crowded, fade when not, and move backwards', () => {
  const run = (n) => {
    let cars = P.makeRing(n); const jam = [];
    for (let i = 0; i < 9000; i++) {
      cars = P.ringStep(cars, 0.02, i < 60 ? 0 : -1);
      if (i > 5000 && i % 50 === 0) jam.push(cars.reduce((m, c) => (c.v < m.v ? c : m)).x);
    }
    const v = cars.map((c) => c.v); const gaps = cars.map((c, i) => (cars[(i + 1) % n].x - c.x + P.ROAD) % P.ROAD);
    let drift = 0; for (let i = 1; i < jam.length; i++) { let d = jam[i] - jam[i - 1]; if (d > P.ROAD / 2) d -= P.ROAD; if (d < -P.ROAD / 2) d += P.ROAD; drift += d; }
    return { spread: Math.max(...v) - Math.min(...v), minGap: Math.min(...gaps), drift };
  };
  const busy = run(22); const free = run(12);
  assert.ok(busy.spread > 4, `spread ${busy.spread}`); assert.ok(busy.drift < -50, `drift ${busy.drift}`); assert.ok(busy.minGap > 3, `gap ${busy.minGap}`);
  assert.ok(free.spread < 0.3, `free ${free.spread}`);
});
test('chance claims', () => {
  assert.ok(P.sharedBirthday(23) > 0.5 && P.sharedBirthday(22) < 0.5); assert.ok(P.sharedBirthday(57) > 0.99 && P.sharedBirthday(56) < 0.99);
  near(P.sharedBirthday(40), 0.89, 0.005);
  const r = rng(7); let sw = 0, st = 0; for (let i = 0; i < 20000; i++) { sw += P.playDoors(true, r); st += P.playDoors(false, r); }
  near(sw / 20000, 2 / 3, 0.015); near(st / 20000, 1 / 3, 0.015);
  near(0.00099 / (0.00099 + 0.00999), 0.09, 0.001);
  // chance of no run of 6 in 200 tosses, exactly
  let s = [1, 0, 0, 0, 0]; for (let i = 1; i < 200; i++) { const t = s.reduce((a, b) => a + b) / 2; s = [t, s[0] / 2, s[1] / 2, s[2] / 2, s[3] / 2]; }
  const p = 1 - s.reduce((a, b) => a + b); assert.ok(p > 0.95 && p < 0.98, `run ${p}`);
});
test('number claims', () => {
  near(1 / (2 * Math.PI), 0.16, 0.001); near(384400 / 12742, 30, 0.3); near((8.849 / 12742) * 240, 0.17, 0.01);
  near(Math.PI * 81, 254, 1); near(2 * Math.PI * 36, 226, 1);
  let f = 0; for (let i = 2; i <= 52; i++) f += Math.log10(i); near(f, 67.9, 0.05);
  near((6371 / (6371 + 408)) ** 2, 0.88, 0.01); near(38e-6 * 299792, 11.4, 0.1);
});
test('progress packs and unpacks', () => {
  const s = { answers: Object.fromEntries(ITEMS.map((i, k) => [i.id, [k % i.opts.length, k % 3]])), days: [20800, 20801, 20805, 20900] };
  const u = unpack(JSON.parse(JSON.stringify(pack(s))));
  assert.deepEqual(u.answers, s.answers); assert.deepEqual(u.days, s.days);
  assert.deepEqual(unpack(pack({ answers: {}, days: [] })), { answers: {}, days: [] });
});
test('streaks and calibration', () => {
  assert.equal(streak([1, 2, 3], 3), 3); assert.equal(streak([1, 2, 3], 4), 3); assert.equal(streak([1, 2, 3], 5), 0);
  assert.equal(bestStreak([1, 2, 5, 6, 7, 9]), 3);
  assert.deepEqual(calibration({ feather: [1, 2], doors: [0, 2] })[2], { n: 2, right: 1 });
  assert.equal(EXPERIMENTS.length, 8);
});
test('symbols people can tap in an equation', () => {
  assert.deepEqual(extractVariables('F = ma'), ['F', 'm', 'a']);
  assert.deepEqual(extractVariables('F = -kx'), ['F', 'k', 'x']);
  assert.deepEqual(extractVariables('E = \\frac{1}{2} m v^2 \\text{ is the energy}'), ['E', 'm', 'v']);
  assert.deepEqual(extractVariables('\\lambda = \\frac{h}{p}'), ['\\lambda', 'h', 'p']);
  assert.deepEqual(extractVariables('Momentum is p = m v_0'), ['p', 'm', 'v_0']);
});
