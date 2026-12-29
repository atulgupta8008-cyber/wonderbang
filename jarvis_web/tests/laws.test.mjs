// Checks that breaking a law does what we tell people it does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { broken, of, run } from './helpers.mjs';

test('no gravity: people and the lake leave', () => { const s = broken({ gravity: 0 }, 10); assert.ok(s.tele.up > 15, `up ${s.tele.up}`); assert.ok(s.lake.out > 25 && s.lake.volume < 0.2); assert.ok(s.swing.turned > 6.3, `swing ${s.swing.turned}`); });
test('upside-down gravity: everything goes up, the balloon comes down', () => { const s = broken({ gravity: -1 }, 9); assert.ok(s.tele.lostPeople > 15, `lost ${s.tele.lostPeople}`); assert.ok(s.balloon.p[1] < 4, `balloon ${s.balloon.p[1]}`); });
test('no friction: cars miss the corner', () => { const s = broken({ grip: 0 }, 9); assert.ok(s.tele.skids >= 4, `skids ${s.tele.skids}`); assert.ok(s.tele.fallen > 8, `fallen ${s.tele.fallen}`); assert.equal(s.tele.lostBlocks, 0); });
test('no air: balloon and birds fall, the lake boils then freezes', () => { const s = broken({ air: 0 }, 6); assert.ok(s.balloon.p[1] < 4, `balloon ${s.balloon.p[1]}`); assert.ok(s.birds.every((b) => b.mode === 'loose' && b.p[1] < 16), 'birds down'); assert.ok(s.lake.boil > 0.5); run(s, 10); assert.ok(s.lake.ice > 0.6, `ice ${s.lake.ice}`); });
test('air as thick as water: people swim, the duck flies', () => { const s = broken({ air: 800 }, 14); assert.ok(s.tele.duckTop > 12, `duck ${s.tele.duckTop}`); assert.ok(s.tele.personTop > 6, `person ${s.tele.personTop}`); assert.ok(of(s, 'block').every((b) => !b.gone)); });
test('perfect bounce: hops grow', () => { const s = broken({ bounce: 1 }, 14); assert.ok(s.tele.personTop > 9, `person ${s.tele.personTop}`); });
test('freeze and boil', () => { const c = broken({ heat: -30 }, 6); assert.ok(c.lake.ice > 0.6 && c.duck.stuck); const h = broken({ heat: 120 }, 14); assert.ok(h.lake.volume < 0.6, `vol ${h.lake.volume}`); });
