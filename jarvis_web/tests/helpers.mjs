// Shared by the physics tests. Each test file runs in its own process, side by side.
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { createSim } from '../src/world/sim.js';

const warn = console.warn; console.warn = () => {}; await R.init(); console.warn = warn;
export const near = (a, b, tol, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} is not within ${tol} of ${b}`);
export const run = (sim, seconds) => { for (let i = 0; i < seconds * 60; i++) sim.step(); };
export const broken = (laws, seconds, more = {}) => { const sim = createSim(R); sim.apply({ laws, ...more }); run(sim, seconds); return sim; };
export const of = (sim, kind) => sim.bodies.filter((b) => b.kind === kind);

export { R, createSim };
