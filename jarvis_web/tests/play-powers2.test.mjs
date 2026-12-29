// Plays the game without a screen: every planet has to be fair, finishable and hard to break.
import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { makePlanet } from '../src/play/planets.js';
import { POWERS } from '../src/play/powers.js';
import { createSim } from '../src/play/sim.js';

const warn = console.warn; console.warn = () => {}; await R.init(); console.warn = warn;
const run = (sim, seconds, each) => { for (let i = 0; i < seconds * 60; i++) { each?.(i); sim.step(); } };

const HALF = 1; // split in two so they can run side by side
for (const [i, power] of Object.keys(POWERS).entries()) if (i % 2 === HALF) test(`${power} works, and nobody ends up inside the planet or lost in space`, () => { const p = makePlanet(1 + i, 20451), sim = createSim(R, p), c = sim.enter({ ai: false, size: 1.2, high: 1 }); run(sim, 1); sim.empower(c, power, {}); let t = 0; run(sim, 7, (k) => { if (k % 50 === 0) c.want = c.f; if (k % 97 === 0) c.jump = true; }); t = Math.hypot(...c.p); assert.ok(Number.isFinite(t) && t > p.R && t < p.R + 45, `${power} on ${p.name}: ${t}`);
});
