import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { EDITIONS, editionById, closest } from '../src/data/editions.js';
import { CHARGES } from '../src/data/charges.js';
import { caseFor, caseFromCode, codeFor, caseNumber, dayNumber, FAULTS, SUSPECTS } from '../src/data/cases.js';
import { LAWS, NORMAL, toDial, fromDial, describe } from '../src/data/laws.js';
import { normalise, isNormal, PINS } from '../src/lib/recipe.js';
import { charge, closeCase, getRecord, merge, resetRecord, streak } from '../src/lib/record.js';
import { swingPeriod } from '../src/world/sim.js';

test('dials: positions and values agree, and normal sits on a mark', () => {
  for (const l of LAWS) { for (const [v] of l.marks) assert.ok(Math.abs(fromDial(l, toDial(l, v)) - v) < 1e-9, l.id); for (let p = 0; p <= 1; p += 0.05) assert.ok(Math.abs(toDial(l, fromDial(l, p)) - p) < 1e-9, l.id); assert.ok(l.marks.some(([v]) => v === l.normal) && l.marks.some(([v]) => v === l.breakTo), l.id); }
  assert.equal(describe(LAWS[0], 0.165), 'Moon');
});
test('recipes: nothing outside the limits gets through', () => {
  assert.ok(isNormal({}) && isNormal(null ?? {}));
  const r = normalise({ laws: { gravity: 999, air: 'x', heat: null, spin: -4 }, people: 1e9, sky: 'url(evil)', drops: [{ what: 'bomb' }, { what: 'cow', count: 9999, size: 99 }], events: [{ do: 'explode' }, { do: 'quake', at: -5 }], lake: { color: '#GGGGGG', thick: 1e9 } });
  assert.equal(r.laws.gravity, 2.53); assert.equal(r.laws.air, 1); assert.equal(r.laws.heat, 18); assert.equal(r.laws.spin, 0); assert.equal(r.people, 6); assert.equal(r.sky, ''); assert.equal(r.lake.color, ''); assert.equal(r.lake.thick, 5000);
  assert.deepEqual(r.drops.map((d) => [d.what, d.count, d.size]), [['cow', 40, 7]]); assert.deepEqual(r.events, [{ do: 'quake', at: 0 }]);
  assert.deepEqual(normalise(r), r);
});
test('editions are complete, linked, and recognised from their own recipe', () => {
  assert.equal(new Set(EDITIONS.map((e) => e.id)).size, EDITIONS.length);
  for (const e of EDITIONS) {
    assert.ok(/^[a-z-]+$/.test(e.id) && e.q.endsWith('?') && e.headline && e.lead && e.truth.length === 2 && e.real && e.school.length === 2 && e.briefs.length === 2, e.id);
    assert.ok(!isNormal(e.recipe), e.id); for (const n of e.next) assert.ok(editionById[n] && n !== e.id, `${e.id} -> ${n}`);
    assert.ok(e.headline.length < 60, e.id);
  }
  for (const id of ['no-gravity', 'upside-down', 'jupiter', 'no-friction', 'no-air', 'thick-air', 'endless-bounce', 'deep-freeze', 'boiling-day', 'sun-out', 'everything-attracts', 'earth-stops', 'fast-spin', 'moon-town', 'giants']) assert.equal(closest(normalise(editionById[id].recipe)).id, id);
});
test('charges are complete', () => { assert.equal(new Set(CHARGES.map((c) => c.id)).size, CHARGES.length); for (const c of CHARGES) assert.ok(c.name && c.hint && c.why && (c.pin === null || PINS.includes(c.pin)) && c.why.length < 110, c.id); });
test('cases: same for everyone, solvable, and never the same twice in a row', () => {
  const start = 20815; assert.equal(caseNumber(start), 1); assert.equal(new Date(start * 864e5).toISOString().slice(0, 10), '2026-12-28'); assert.equal(dayNumber(new Date(2026, 11, 28)), start);
  let last = '';
  for (let d = start; d < start + 200; d++) { const c = caseFor(d); assert.deepEqual(c, caseFor(d)); assert.ok(c.lines.length === 2 && c.lines.every(Boolean) && new Set(c.lines).size === 2); for (const f of c.faults) { const k = f.slice(0, -1); assert.ok(SUSPECTS.includes(k)); assert.ok(f.endsWith('+') ? c.laws[k] > NORMAL[k] : c.laws[k] < NORMAL[k], f); } assert.notEqual(c.faults.join(), last); last = c.faults.join(); }
});
test('cases by link survive the trip, and nonsense is refused', () => {
  for (const f of [['gravity-'], ['gravity-', 'grip+'], ['spin+', 'heat-']]) assert.deepEqual(caseFromCode(codeFor(f, 12345)).faults, f);
  for (const bad of ['', 'x', '01-aa', '99999-1', '<b>', null]) assert.equal(caseFromCode(bad), null);
  assert.ok(Object.keys(FAULTS).length === 10);
});
test('clues are honest: the swing only notices gravity', () => { const n = swingPeriod(NORMAL); for (const l of [{ grip: 0.1 }, { bounce: 1 }, { heat: -30 }, { air: 0 }]) assert.ok(Math.abs(swingPeriod({ ...NORMAL, ...l }) - n) < 0.05); assert.ok(swingPeriod({ ...NORMAL, gravity: 0.38 }) > n * 1.5); });
test('the record: first sighting counts, devices merge', () => {
  resetRecord(); assert.equal(charge('float', 5), true); assert.equal(charge('float', 6), false); closeCase(10, 3, 0, true); closeCase(10, 1, 0, true); assert.deepEqual(getRecord().cases[10], [3, 0, 1]);
  merge({ v: 2, seen: { float: 2, skid: 9, fake: 1 }, cases: { 9: [2, 1, 1], x: 1 }, name: 'Asha' }); assert.deepEqual(getRecord().seen, { float: 2, skid: 9 }); assert.equal(getRecord().name, 'Asha'); assert.equal(streak(getRecord().cases, 11), 2); merge(null); merge({ v: 1, a: '..' }); assert.equal(Object.keys(getRecord().seen).length, 2);
});

test('the AI function: asks correctly, falls back, limits, refuses', async () => {
  const good = { ok: true, laws: { gravity: 5, grip: 1, air: 1, bounce: 0, heat: 18, sun: 1, pull: 0, spin: 0 }, people: 1, cars: 1, duck: 9, trees: 1, pace: 1, lake: { color: '#f0a020', thick: 1, dense: 1 }, sky: '', ground: '', drops: [{ what: 'cow', count: 12, size: 1, color: '', at: 1 }], events: [], notes: [{ on: 'duck', text: 'Hello <script>' }, { on: 'nowhere', text: 'no' }], paper: { headline: 'Cows <b>land</b>', lead: 'They did.', truth: ['One.', 'Two.'], real: 'Yes.', school: { name: 'Falling', formula: 'v = gt' }, briefs: ['a', 'b'] } };
  let mode = 'ok'; const asked = [];
  const srv = createServer((req, res) => { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => { asked.push([req.url, req.headers, JSON.parse(b)]); const g = req.url.includes('generateContent'); if (mode === 'down' || (mode === 'busy' && g)) { res.statusCode = 429; res.end('busy'); return; } const body = mode === 'refuse' ? { ok: false } : good; res.end(JSON.stringify(g ? { candidates: [{ content: { parts: [{ thought: true, text: 'hm' }, { text: JSON.stringify(body) }] } }] } : { choices: [{ message: { content: JSON.stringify(body) } }] })); }); });
  await new Promise((r) => { srv.listen(0, r); }); const base = `http://127.0.0.1:${srv.address().port}`;
  delete process.env.GEMINI_API_KEY; delete process.env.GROQ_API_KEY; process.env.GEMINI_BASE = base; process.env.GROQ_BASE = base;
  const { default: api } = await import('../api/what-if.js'); const ask = async (q, ip = 'a') => { const r = await api.fetch(new Request(`http://x/api/what-if?q=${encodeURIComponent(q)}`, { headers: { 'x-forwarded-for': ip } })); return [r.status, await r.json(), r.headers.get('cache-control')]; };
  const warn = console.warn; console.warn = () => {};
  assert.equal((await ask('What if it rained cows?'))[1].error, 'off');
  process.env.GEMINI_API_KEY = 'test-key'; process.env.GROQ_API_KEY = 'test-key-2';
  const [status, d, cache] = await ask('What if it rained cows?');
  assert.equal(status, 200); assert.equal(d.recipe.laws.gravity, 2.53); assert.equal(d.recipe.duck, 7); assert.equal(d.notes.length, 1); assert.ok(!JSON.stringify(d).includes('<')); assert.match(cache, /s-maxage/); assert.equal(asked[0][1]['x-goog-api-key'], 'test-key'); assert.ok(asked[0][2].generationConfig.responseJsonSchema && !asked[0][0].includes('key'));
  mode = 'busy'; assert.equal((await ask('What if fish could walk?'))[0], 200); assert.match(asked.at(-1)[0], /chat\/completions/); assert.match(asked.at(-3)[0], /3\.5-flash-lite/); assert.match(asked.at(-2)[0], /3\.1-flash-lite/);
  mode = 'refuse'; assert.equal((await ask('something nasty'))[1].error, 'no'); mode = 'down'; const f = await ask('What if x?'); assert.equal(f[0], 502); assert.equal(f[2], 'no-store');
  assert.equal((await ask('a'))[0], 400); assert.equal((await ask('x'.repeat(200)))[0], 400);
  for (let i = 0; i < 9; i++) mode = 'ok', await ask(`What if ${i}?`, 'b'); assert.equal((await ask('What if more?', 'b'))[0], 429); assert.equal((await ask('What if more?', 'c'))[0], 200);
  console.warn = warn; srv.close();
});
