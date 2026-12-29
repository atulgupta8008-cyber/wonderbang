// Pure models behind the experiments. No drawing, no React, so they can be tested.

export const PLACES = {
  moon: { label: 'Moon', g: 1.62, air: 0 },
  vacuum: { label: 'Earth, no air', g: 9.81, air: 0 },
  earth: { label: 'Earth, with air', g: 9.81, air: 1.2 },
};
export const HAMMER = { mass: 1.32, drag: 0.006 }; // kg, drag area in m²
export const FEATHER = { mass: 0.03, drag: 0.04 };

/** One step of a fall with quadratic drag. y is distance fallen in metres. */
export function fallStep(s, body, place, dt) {
  const a = place.g - (0.5 * place.air * body.drag * s.v * s.v) / body.mass;
  const v = s.v + a * dt;
  return { y: s.y + ((s.v + v) / 2) * dt, v };
}
export function fallTime(body, place, height) {
  let s = { y: 0, v: 0 };
  let t = 0;
  while (s.y < height && t < 60) { s = fallStep(s, body, place, 0.001); t += 0.001; }
  return t;
}

export const PAPER_M = 0.0001;
export const foldThickness = (n) => PAPER_M * 2 ** n;
export function formatLength(m) {
  const f = (x) => (x >= 100 ? Math.round(x).toLocaleString('en-IN') : x.toFixed(x >= 10 ? 1 : 2).replace(/\.?0+$/, ''));
  if (m < 0.01) return `${f(m * 1000)} mm`;
  if (m < 1) return `${f(m * 100)} cm`;
  if (m < 1000) return `${f(m)} m`;
  if (m < 1e9) return `${f(m / 1000)} km`;
  return `${f(m / 1e9)} million km`;
}

export const EARTH = { R: 6371, GM: 398600.4 }; // km, km³/s²
export const CANNON_ALT = 200;
export const circularSpeed = (r) => Math.sqrt(EARTH.GM / r);
export const escapeSpeed = (r) => Math.sqrt((2 * EARTH.GM) / r);
/** Follows a cannonball fired sideways at speed v (km/s). */
export function cannonPath(v, alt = CANNON_ALT) {
  let [x, y, vx, vy] = [0, EARTH.R + alt, v, 0];
  const pts = [[x, y]];
  const acc = (px, py) => { const r3 = Math.hypot(px, py) ** 3; return [(-EARTH.GM * px) / r3, (-EARTH.GM * py) / r3]; };
  const dt = 5;
  let turned = 0;
  let [ax, ay] = acc(x, y);
  for (let i = 0; i < 40000; i++) {
    const before = Math.atan2(x, y);
    x += vx * dt + 0.5 * ax * dt * dt;
    y += vy * dt + 0.5 * ay * dt * dt;
    const [bx, by] = acc(x, y);
    vx += 0.5 * (ax + bx) * dt; vy += 0.5 * (ay + by) * dt;
    [ax, ay] = [bx, by];
    let d = Math.atan2(x, y) - before;
    if (d < -Math.PI) d += 2 * Math.PI;
    turned += d;
    if (i % 4 === 0) pts.push([x, y]);
    const r = Math.hypot(x, y);
    if (r <= EARTH.R) return { pts, outcome: 'lands', distance: EARTH.R * turned, time: i * dt };
    if (turned >= 2 * Math.PI) return { pts, outcome: 'orbits', time: i * dt };
    if (r > EARTH.R * 9) return { pts, outcome: v >= escapeSpeed(EARTH.R + alt) ? 'escapes' : 'orbits', time: i * dt };
  }
  return { pts, outcome: 'orbits' };
}

/** Real pendulum, not the small-angle shortcut. */
export function pendulumStep(s, length, dt, g = 9.81) {
  const w = s.w - (g / length) * Math.sin(s.a) * dt;
  return { w, a: s.a + w * dt };
}
export function pendulumPeriod(length, angle, g = 9.81) {
  let s = { a: angle, w: 0 };
  let t = 0;
  while (s.a > 0) { s = pendulumStep(s, length, 0.0005, g); t += 0.0005; }
  return 4 * t;
}

/** Loudness of two equal tones added with a phase shift, 0 (silent) to 2 (double). */
export const combined = (phase) => Math.abs(2 * Math.cos(phase / 2));

// Cars on a ring road: each driver steers towards the speed that feels safe for the gap ahead.
export const ROAD = 230;
const safeSpeed = (gap) => 5.5 * (Math.tanh((gap - 10) / 4) + Math.tanh(10 / 4));
export function makeRing(n) {
  return Array.from({ length: n }, (_, i) => ({ x: (i * ROAD) / n, v: safeSpeed(ROAD / n) }));
}
export function ringStep(cars, dt, braking = -1) {
  const n = cars.length;
  return cars.map((c, i) => {
    const gap = (cars[(i + 1) % n].x - c.x + ROAD) % ROAD || ROAD;
    let a = 1.3 * (safeSpeed(gap) - c.v);
    if (i === braking) a = -7;
    if (gap < 5.5) a = Math.min(a, -9);
    const v = Math.max(0, c.v + a * dt);
    return { x: (c.x + v * dt) % ROAD, v };
  });
}

export function sharedBirthday(n) {
  let p = 1;
  for (let i = 0; i < n; i++) p *= (365 - i) / 365;
  return 1 - p;
}
export function hasMatch(n, rnd = Math.random) {
  const seen = new Set();
  for (let i = 0; i < n; i++) { const d = Math.floor(rnd() * 365); if (seen.has(d)) return true; seen.add(d); }
  return false;
}

export function playDoors(change, rnd = Math.random) {
  const prize = Math.floor(rnd() * 3);
  const pick = Math.floor(rnd() * 3);
  const closed = [0, 1, 2].filter((d) => d !== pick && d !== prize);
  const opened = closed[Math.floor(rnd() * closed.length)];
  const final = change ? [0, 1, 2].find((d) => d !== pick && d !== opened) : pick;
  return final === prize;
}
