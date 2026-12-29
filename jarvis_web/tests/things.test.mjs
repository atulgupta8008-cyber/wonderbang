import test from 'node:test';
import assert from 'node:assert/strict';
import { THINGS } from '../src/data/things.js';
import { bodyOf, boundsOf, thingFor, tidyThing } from '../src/lib/thing.js';
import { mentions, understand } from '../src/lib/sense.js';
import { normalise } from '../src/lib/recipe.js';
import { editionById, matchEdition } from '../src/data/editions.js';
import { readFileSync } from 'node:fs';
import { behave, modelOf } from '../src/world/making.js';
import { createLife } from '../src/life/life.js';
import { R, createSim } from './helpers.mjs';

test('everything people can ask for is complete, and as big as it looks', () => {
  assert.equal(new Set(THINGS.flatMap((t) => t.names)).size, THINGS.flatMap((t) => t.names).length, 'a name is used twice');
  for (const t of THINGS) { const { half } = boundsOf(t); assert.ok(t.fact.length > 12 && t.fact.length < 175, t.id); assert.ok(Math.max(...half) < 4.2 && Math.max(...half) > 0.5, `${t.id} ${half}`); const g = modelOf(t); g.computeBoundingBox(); const b = g.boundingBox; assert.ok(b.max.x - b.min.x <= half[0] * 2 + 0.9 && b.max.y - b.min.y <= half[1] * 2 + 0.9, `${t.id} is drawn bigger than it is`); }
});
test('names: numbers, plurals and politeness', () => {
  for (const [q, id, n] of [['10 cows', 'cow', 10], ['a piano', 'piano', 1], ['Black Holes', 'black hole', 1], ['please drop 3 buses', 'bus', 3], ['two giant penguins', 'penguin', 2], ['999 cats', 'cat', 24], ['PIZZA!!', 'pizza', 1]]) { const r = thingFor(q); assert.equal(r?.thing.id, id, q); assert.equal(r.count, n, q); }
  for (const q of ['What if the sea were jelly?', 'wibbly thronk', '', '5', 'constructor']) assert.equal(thingFor(q), null, q);
});
test('things built by the AI are made safe', () => {
  const part = (o) => ({ kind: 'box', w: 1, h: 1, d: 1, x: 0, y: 0.5, z: 0, color: '#ff0000', ...o });
  const t = tidyThing({ name: 'Big <i>Thing</i>', parts: [part({ w: 1e9, x: 1e9 }), part({ color: 'url(x)' }), part({ kind: 'script' }), null, part({ h: 'x' })], density: -4, bounce: 9, does: ['hop', 'delete', 'fly'], fact: '<b>Hi</b>' });
  assert.equal(t.parts.length, 3); assert.ok(!/[<>]/.test(t.id + t.fact)); assert.deepEqual(t.does, ['hop', 'fly']); assert.equal(t.e, 0.95); assert.ok(Math.max(...boundsOf(t).half) <= 3.61); assert.ok(bodyOf(t)[1].every(Number.isFinite));
  for (const bad of [null, {}, { name: 'x' }, { name: 'x', parts: [part()] }, { name: '', parts: [part(), part()] }]) assert.equal(tidyThing(bad), null);
});
test('bombs go off, rockets go up, black holes swallow, and it can all be put back', () => {
  const play = (name, seconds) => { const sim = createSim(R, { people: 8, cars: 2 }), life = createLife(sim), told = {}, t = thingFor(name).thing; sim.kinds.x = bodyOf(t); sim.mark(); const b = sim.spawn('x', 8, 9, -14); behave(sim, life, b, t, (k) => { told[k] = 1; }); let top = 0; for (let i = 0; i < seconds * 60; i++) { sim.step(); top = Math.max(top, b.p[1]); } return { sim, b, told, top }; };
  const boom = play('bomb', 5); assert.ok(boom.told.boom && boom.b.gone && boom.sim.tele.moved > 0); assert.ok(play('rocket', 6).top > 40); const hole = play('black hole', 6); assert.ok(hole.sim.tele.lost > 1);
  hole.sim.reset(); assert.ok(hole.sim.normal && !hole.sim.bodies.some((b) => b.kind === 'drop')); assert.ok(hole.sim.bodies.filter((b) => b.kind !== 'blob').every((b) => !b.gone));
});
test('the town understands common questions without any AI, including every one it suggests', () => {
  const hints = readFileSync(new URL('../src/ui/Console.jsx', import.meta.url), 'utf8').match(/const HINTS = \[(.*?)\];/)[1].match(/'([^']+)'/g).map((h) => h.slice(1, -1)); assert.ok(hints.length > 8);
  for (const h of hints) assert.ok(thingFor(h) || understand(h), h);
  for (const [q, id] of [['What if it rained cows?', 'cow'], ['What if it was raining cats and dogs?', 'cat'], ['what if pianos fell from the sky', 'piano'], ['What if spiders were as big as cars?', 'spider']]) assert.equal(understand(q)?.thing?.id, id, q);
  for (const [q, f] of [['What if the lake was lava?', (r) => r.lake.dense === 2.7], ['What if everyone could run like a cheetah?', (r) => r.pace === 4], ['What if there were no trees?', (r) => r.trees === 0], ['What if people were tiny?', (r) => r.people === 0.4], ['What if there was an earthquake?', (r) => r.events[0].do === 'quake']]) { const s = understand(q); assert.ok(s?.recipe && f(normalise(s.recipe)), q); assert.ok(s.title && s.text.length < 130, q); }
  assert.ok(editionById[understand('What if the sea were honey?').edition]); assert.equal(mentions('What if dogs ran the government?').thing.id, 'dog'); assert.equal(mentions('What if there were no cars?'), null);
  for (const q of ['What if gravity switched off?', 'What if it rained for a year?', 'What if I had a time machine?', 'hello']) assert.equal(understand(q), null, q); assert.equal(matchEdition('What if gravity switched off?'), 'no-gravity');
});
