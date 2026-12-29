// Runs the practice sessions: hands brains to the workers, keeps score, and tells the page how it's going.
import { createClass, kin } from './learn.js';

const TEAM = 48;
/** hopeless: laws under which there's nothing to push against, so nobody could learn to move. */
export const hopeless = (l) => (l.gravity < 0.04 || l.grip < 0.03) && l.air < 60;
export function createCoach({ workers = Math.min(4, Math.max(1, (globalThis.navigator?.hardwareConcurrency || 4) - 2)), make = () => new Worker(new URL('./dream.worker.js', import.meta.url), { type: 'module' }) } = {}) {
  const crew = []; let queue = [], now = null, jobs = 0;
  const hire = () => { while (crew.length < workers) { const w = make(); w.onmessage = ({ data }) => { if (data.tick) { if (now && !now.off && now.id === data.id) { now.tick?.(); if (data.film) now.film?.(data.film); } } else crew.find((c) => c.w === w).done?.(data); }; w.onerror = (e) => { e.preventDefault?.(); if (now) { const s = now; now = null; s.end('failed'); next(); } }; crew.push({ w, done: null, knows: new Set() }); } };
  const send = (c, msg) => new Promise((ok) => { c.done = (d) => { if (d.job === msg.job) { c.done = null; ok(d); } }; c.w.postMessage(msg); });

  async function run(s) {
    hire();
    const cls = createClass(s.plan, { seed: s.seed, from: s.from, size: TEAM }); let flat = 0, last = -9;
    while (!s.off) {
      const list = cls.ask(), scores = Array(list.length), n = crew.length;
      await Promise.all(crew.map(async (c, i) => {
        const mine = list.map((g, k) => [g, k]).filter(([, k]) => k % n === i); if (!mine.length) return;
        const plan = c.knows.has(s.id) ? undefined : s.plan; c.knows.add(s.id);
        const r = await send(c, { id: s.id, plan, job: ++jobs, laws: s.laws, seconds: s.laws.gravity < 0.4 || s.laws.air > 300 ? 6.5 : 5, bar: cls.bar, brains: mine.map(([g]) => g), film: true });
        mine.forEach(([, k], j) => { scores[k] = r.scores[j]; });
      }));
      if (s.off) return;
      const best = cls.tell(list, scores);
      flat = best.s > last + Math.max(0.03, Math.abs(last) * 0.025) ? 0 : flat + 1; last = Math.max(last, best.s);
      s.progress({ tries: cls.tries, gen: cls.gen, speed: best.s, brain: best.g });
      if (cls.gen >= 30 || (cls.gen >= 11 && flat >= 6 && best.s > 1) || (cls.gen >= 20 && flat >= 8)) { s.end(best.s > 0.12 ? 'done' : 'stuck'); return; }
    }
  }
  function next() { if (now || !queue.length) return; now = queue.shift(); const s = now; run(s).then(() => { if (now === s) { now = null; next(); } }); }
  return {
    /** Practise until it stops getting better. Returns a function that calls it off. */
    train(s) { s.seed ??= Math.floor(Math.random() * 1e9); queue.push(s); next(); return () => { s.off = true; queue = queue.filter((q) => q !== s); }; },
    forget(id) { crew.forEach((c) => { if (c.knows.delete(id)) c.w.postMessage({ forget: id }); }); },
    close() { queue = []; if (now) now.off = true; now = null; crew.forEach((c) => c.w.terminate()); crew.length = 0; },
    get busy() { return Boolean(now); }, kin,
  };
}
