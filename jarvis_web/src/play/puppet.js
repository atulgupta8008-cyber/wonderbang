// Your drawing as a soft body on a treadmill. The planet's physics decides where it goes;
// this decides how it wobbles on the way there. It works in the drawing's own metres, with the floor at zero.
import { DT, createBody, makePlan } from '../life/body.js';
import { makeShape } from '../life/shape.js';
import { dice, guess } from '../life/learn.js';

/** What kind of body this is. Everything comes from the shape, so what you draw really matters. */
export function traitsOf(shape, plan) {
  const [x0, y0, x1, y1] = shape.box, W = (x1 - x0) * shape.unit, H = (y1 - y0) * shape.unit, full = (plan.cells.length * plan.w * plan.h) / (W * H), tall = H / W, low = plan.cells.filter(([, j]) => j === 0).length / shape.nx;
  const c = (v, a, b) => Math.min(b, Math.max(a, v));
  const speed = c(1.18 - full * 0.34 + (low < 0.5 ? 0.12 : 0), 0.86, 1.25), jump = c(0.8 + tall * 0.34, 0.85, 1.6), slam = c(0.6 + full * 0.62, 0.8, 1.35), glide = c((W / H - 1.5) * 0.5, 0, 0.6);
  const says = [[jump - 1.12, 'Long and tall. Jumps for miles.'], [glide - 0.12, 'Wide. Glides like a crisp packet.'], [slam - 1.12, 'A proper lump. Lands like a piano.'], [speed - 1.04, 'Skinny. Runs like it stole something.']].sort((a, b) => b[0] - a[0])[0];
  return { speed, jump, slam, glide, W, H, says: says[0] > 0 ? says[1] : 'Perfectly odd. Good at everything, a bit.' };
}

function cornersOf(plan) { // the eight nodes round each cell
  const key = new Map(); for (let i = 0; i < plan.n; i++) key.set(`${Math.round((plan.rest[i * 3] + plan.cx) / plan.w)},${Math.round((plan.rest[i * 3 + 1] + plan.cy) / plan.h)},${plan.rest[i * 3 + 2] > 0 ? 1 : 0}`, i);
  return Int32Array.from(plan.cells.flatMap(([i, j]) => [0, 1].flatMap((k) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => key.get(`${i + a},${j + b},${k}`)))));
}

export function createPuppet(drawing, { brain = null, seed = 7 } = {}) {
  const shape = makeShape(drawing); if (!shape) return null;
  const plan = makePlan(shape), corners = cornersOf(plan), body = createBody(plan), stand = -plan.low, traits = traitsOf(shape, plan);
  body.brain = brain || guess(plan, dice(seed)); Object.assign(body.laws, { gravity: 1, air: 0, grip: 0.7, bounce: 0 }); body.effort = 0;
  let floor = 0, bad = 0; body.ground = () => floor;
  const girth = Math.sqrt(traits.W * traits.H) / 2; // half its size, on average
  const p = body.p, v = body.v, n = plan.n * 3;
  const all = (x, y, z) => { for (let i = 0; i < n; i += 3) { v[i] += x; v[i + 1] += y; v[i + 2] += z; } };
  return {
    shape, plan, corners, body, drawing, girth, traits, stand,
    /** speed in the drawing's own metres a second; air: feet off the ground; turn: how hard it's steering. */
    step({ speed = 0, air = false, turn = 0 }) {
      const go = 5 * Math.tanh(speed / 11), want = air ? 0.75 : Math.min(1, speed / 3);
      body.effort += (want - body.effort) * 0.12; body.t += DT * Math.min(1.9, Math.max(0, speed / 9 - 0.3)); // little legs, going like the clappers
      floor = air ? -1e6 : 0; body.laws.gravity = air ? 0 : 1; body.heading = 0;
      all((go - body.vel[0]) * 0.22, air ? ((stand - body.mid[1]) * 9 - body.vel[1]) * 0.2 : 0, (-body.vel[2] - turn * 1.6) * 0.18);
      body.step();
      const { mid } = body, dx = mid[0], dz = mid[2]; for (let i = 0; i < n; i += 3) { p[i] -= dx; p[i + 2] -= dz; } mid[0] = mid[2] = 0;
      bad = !Number.isFinite(mid[1]) || body.up[1] < 0.25 || mid[1] > stand * 4 + 6 ? bad + 1 : 0;
      if (bad > 45 || !Number.isFinite(mid[1])) this.reset();
    },
    /** Something swallowed: a lump goes outwards through the body. */
    gulp(k = 1) { const m = body.mid; for (let i = 0; i < n; i += 3) { const x = p[i] - m[0], y = p[i + 1] - m[1], z = p[i + 2] - m[2], l = Math.hypot(x, y, z) || 1; v[i] += (x / l) * 3.2 * k; v[i + 1] += (y / l) * 3.2 * k; v[i + 2] += (z / l) * 5 * k; } },
    land(k) { floor = 0; all(0, -Math.min(15, k), 0); },
    leap(k) { for (let i = 0; i < n; i += 3) v[i + 1] += k * (0.4 + (p[i + 1] / (stand * 2 || 1)) * 0.8); },
    think(b) { if (b?.length === body.brain.length) body.brain = b; },
    reset() { const f = createBody(plan); p.set(f.p); v.fill(0); body.axes(); bad = 0; },
  };
}
