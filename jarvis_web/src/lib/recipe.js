import { LAWS, NORMAL, rangeOf } from '../data/laws.js';

// A recipe is the only thing that can change the town. Buttons, editions, cases and the AI all
// produce one, and everything passes through normalise(), so nothing outside these limits gets in.
export const DROPS = ['duck', 'cow', 'ball', 'meteor', 'apple', 'crate', 'fish', 'book', 'snowball', 'car', 'person'];
export const EVENTS = ['jolt', 'quake', 'gust'];
export const PINS = ['people', 'cars', 'duck', 'lake', 'balloon', 'houses', 'trees', 'sky', 'swing', 'birds'];

const num = (v, lo, hi, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, +v)) : d);
const hex = (v) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : '');

export function normalise(raw = {}) {
  const laws = { ...NORMAL };
  for (const l of LAWS) laws[l.id] = num(raw.laws?.[l.id], ...rangeOf(l), l.normal);
  const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
  return {
    laws,
    people: num(raw.people, 0.4, 6, 1),
    duck: num(raw.duck, 0.4, 7, 1),
    cars: num(raw.cars, 0.4, 3, 1),
    trees: num(raw.trees, 0, 3, 1),
    pace: num(raw.pace, 0, 4, 1),
    lake: { color: hex(raw.lake?.color), thick: num(raw.lake?.thick, 0.2, 5000, 1), dense: num(raw.lake?.dense, 0.05, 14, 1) },
    sky: hex(raw.sky),
    ground: hex(raw.ground),
    drops: list(raw.drops, 3).filter((d) => DROPS.includes(d?.what)).map((d) => ({ what: d.what, count: Math.round(num(d.count, 1, 40, 12)), size: num(d.size, 0.4, 7, 1), color: hex(d.color), at: num(d.at, 0, 12, 0.5) })),
    events: list(raw.events, 3).filter((e) => EVENTS.includes(e?.do)).map((e) => ({ do: e.do, at: num(e.at, 0, 12, 0.3) })),
  };
}
export const isNormal = (r) => JSON.stringify(normalise(r)) === JSON.stringify(normalise());
