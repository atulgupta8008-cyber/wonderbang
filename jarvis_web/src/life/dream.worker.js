// Practice happens here, off to one side, so the town never stutters.
import { attempt } from './learn.js';
import { DT } from './body.js';

const plans = new Map();
self.onmessage = ({ data: d }) => {
  if (d.plan) plans.set(d.id, d.plan);
  if (d.forget) { plans.delete(d.forget); return; }
  if (!d.brains) return;
  const plan = plans.get(d.id), scores = [];
  d.brains.forEach((g, i) => {
    if (i || !d.film) { scores.push(attempt(plan, g, d.laws, d.seconds, null, d.bar)); self.postMessage({ id: d.id, tick: 1 }); return; }
    const shots = []; // the first of each batch is filmed, for the dream strip
    scores.push(attempt(plan, g, d.laws, d.seconds, (b, k) => { if (k % 4) return; const f = new Float32Array(plan.n); for (let j = 0, o = 0; j < plan.n; j++) if (plan.rest[j * 3 + 2] > 0) { f[o++] = b.p[j * 3]; f[o++] = b.p[j * 3 + 1]; } shots.push(f); }));
    self.postMessage({ id: d.id, tick: 1, film: { shots, every: 4 * DT, score: scores[0] } });
  });
  self.postMessage({ id: d.id, job: d.job, scores });
};
