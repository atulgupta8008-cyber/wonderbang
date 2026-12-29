import test from 'node:test';
import assert from 'node:assert/strict';
import { makeShape } from '../src/life/shape.js';
import { makePlan } from '../src/life/body.js';
import { attempt, createClass } from '../src/life/learn.js';
import { unpack } from '../src/life/post.js';
import { STARTERS } from '../src/data/starters.js';

const biscuit = unpack(STARTERS[0]), plan = makePlan(makeShape(biscuit.drawing)), NORMAL = { gravity: 1, air: 1, grip: 1, bounce: 0 };
const relearn = (laws, classes, seconds) => { const cls = createClass(plan, { seed: 2, from: biscuit.brain }); while (cls.gen < classes) { const l = cls.ask(); cls.tell(l, l.map((g) => attempt(plan, g, laws, seconds, null, cls.bar))); } return cls.best; };
test('in air as thick as water, a walker works out how to swim, and doesn’t float away', () => {
  const laws = { ...NORMAL, air: 800 }, best = relearn(laws, 6, 6.5); assert.ok(best.s > 0.5, `scores ${best.s}`); let end; attempt(plan, best.g, laws, 10, (b) => { end = [...b.mid]; }); assert.ok(end[0] > 5, `swam ${end[0]} m`); assert.ok(end[1] < 12, `is ${end[1]} m up`);
});
test('on Jupiter it finds a better walk than the one it had', () => { const laws = { ...NORMAL, gravity: 2.53 }, was = attempt(plan, biscuit.brain, laws), best = relearn(laws, 6, 5); assert.ok(best.s > 1.2 && best.s > was, `${was} -> ${best.s}`); });
