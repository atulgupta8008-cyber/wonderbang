// Makes planets. The same number and day always give the same planet, for everyone. Nothing here draws.
import { rng } from '../world/sim.js';
import { stuff } from './stuff.js';
import { SPECIALS } from './powers.js';

export const START = 0.5; // your size when you land, in metres
export const BITE = 0.95; // you can eat anything smaller than this much of you
export const GAIN = 0.28; // how much of what you eat turns into you
const TIERS = [[0.34, 170], [0.68, 84], [1.15, 50], [1.9, 34], [2.9, 19], [4.1, 11]]; // size, how many

// What the planet does to physics. but: how it reads when it's bolted on to somewhere it doesn't belong.
export const TWISTS = {
  none: { line: 'Eat everything.', but: 'again', laws: {} },
  butter: { line: 'Everything’s buttered.', but: 'buttered', laws: { grip: 0.1 } },
  light: { line: 'You weigh a third of what you did.', but: 'floaty', laws: { gravity: 0.3 } },
  rubber: { line: 'The ground is a trampoline.', but: 'bouncy', laws: { bounce: 1 } },
  sea: { line: 'The air’s so thick you can swim in it.', but: 'underwater', laws: { swim: 1, gravity: 0.35 } },
  dark: { line: 'Somebody ate the Sun.', but: 'in the dark', laws: { dark: 1 } },
  pull: { line: 'Food comes to you.', but: 'magnetic', laws: { pull: 1 } },
  small: { line: 'You could throw a ball right round it.', but: 'tiny', laws: { small: 1 } },
  quick: { line: 'Everything’s in a hurry.', but: 'far too fast', laws: { pace: 1.5 } },
};
// stuff: six lists, smallest first. A name can appear in several: a duck the size of a house is still a duck.
export const PLACES = [
  { id: 'town', name: 'Toy Town', twist: 'none', space: '#2323e6', air: '#4a63ff', ground: '#eceaff', patch: '#b9aeff', third: '#35cf9a', ink: '#4b46f2', land: 0, road: true, hues: ['#ff5fa8', '#ffd83a', '#b9aeff', '#ff6a3d', '#35cf9a'], tempo: 112, key: 0, songs: [0, 5, 3, 4],
    stuff: [['apple', 'donut', 'egg', 'money'], ['duck', 'cat', 'football', 'hat'], ['person', 'person', 'dog', 'chair'], ['cow', 'tree', 'car', 'sofa'], ['house', 'tree', 'bus'], ['skyscraper', 'house', 'skyscraper', 'castle']], fly: ['cloud', 'cloud', 'plane', 'helicopter', 'cloud'] },
  { id: 'breakfast', name: 'Breakfast', twist: 'butter', space: '#ff6a3d', air: '#ffb12e', ground: '#ffffff', patch: '#ffc2dd', third: '#ff5fa8', ink: '#e0528f', land: 1, hues: ['#ff5fa8', '#3f8cff', '#35cf9a', '#ffd83a'], tempo: 118, key: 5, songs: [0, 3, 0, 4],
    stuff: [['egg', 'apple', 'donut', 'money'], ['donut', 'banana', 'potato', 'cheese'], ['burger', 'teapot', 'carrot', 'chicken'], ['pizza', 'watermelon', 'cake', 'person'], ['burger', 'cake', 'teapot'], ['watermelon', 'cake', 'donut', 'teapot']], fly: ['egg', 'donut', 'cloud', 'chicken', 'cloud'] },
  { id: 'moon', name: 'Cow Moon', twist: 'light', space: '#0b0a2a', air: '#231f6b', ground: '#ffd83a', patch: '#ffb12e', third: '#fff0a8', ink: '#c9531f', land: 2, hues: ['#ffffff', '#ff5fa8', '#3f8cff', '#b9aeff'], tempo: 100, key: 2, songs: [5, 3, 0, 4],
    stuff: [['cheese', 'egg', 'money'], ['cat', 'cheese', 'robot'], ['astronaut', 'cow', 'cow', 'robot'], ['cow', 'moon', 'astronaut'], ['cow', 'rocket', 'cheese'], ['cow', 'rocket', 'moon', 'robot']], fly: ['saturn', 'ufo', 'comet', 'cow', 'saturn'] },
  { id: 'jungle', name: 'Dino Planet', twist: 'rubber', space: '#d63a1e', air: '#ff7a3d', ground: '#35cf9a', patch: '#1fae7e', third: '#ffd83a', ink: '#0f6f6b', land: 0, hues: ['#ff5fa8', '#ffd83a', '#8fe8c8', '#ff6a3d'], tempo: 124, key: 7, songs: [0, 0, 3, 4],
    stuff: [['egg', 'banana', 'mushroom'], ['frog', 'chicken', 'snake'], ['spider', 'frog', 'cactus', 'snake'], ['t-rex', 'tree', 'giraffe'], ['elephant', 'tree', 't-rex'], ['t-rex', 'tree', 't-rex', 'elephant']], fly: ['dragon', 'cloud', 'dragon', 'cloud', 'chicken'] },
  { id: 'bath', name: 'Bathtime', twist: 'sea', space: '#ff5fa8', air: '#ff93c4', ground: '#3f8cff', patch: '#63a5ff', third: '#ffffff', ink: '#2323e6', land: 3, hues: ['#ffd83a', '#ff5fa8', '#35cf9a', '#ffffff'], tempo: 104, key: 9, songs: [0, 5, 3, 4],
    stuff: [['fish', 'duck', 'egg'], ['duck', 'fish', 'shoe'], ['duck', 'toilet', 'person', 'umbrella'], ['bathtub', 'shark', 'boat', 'duck'], ['whale', 'boat', 'toilet'], ['whale', 'duck', 'lighthouse', 'boat']], fly: ['fish', 'cloud', 'shark', 'whale', 'cloud'] },
  { id: 'bed', name: 'Under the Bed', twist: 'dark', space: '#07061c', air: '#100d38', ground: '#b9aeff', patch: '#8f84e8', third: '#ff5fa8', ink: '#5a4ff0', land: 4, hues: ['#ff5fa8', '#ffd83a', '#3f8cff', '#35cf9a'], tempo: 96, key: 3, songs: [5, 3, 5, 4],
    stuff: [['money', 'book', 'shoe', 'egg'], ['book', 'clock', 'hat', 'cat'], ['ghost', 'lamp', 'chair', 'spider'], ['tv', 'lamp', 'sofa', 'ghost'], ['tv', 'fridge', 'bed', 'piano'], ['lamp', 'tv', 'bed', 'lighthouse']], fly: ['ghost', 'sun', 'ghost', 'moon', 'ghost'] },
  { id: 'party', name: 'The Party', twist: 'quick', space: '#7a1fd1', air: '#b04bff', ground: '#ff5fa8', patch: '#ffd83a', third: '#3f8cff', ink: '#6a1bd0', land: 4, hues: ['#ffd83a', '#3f8cff', '#35cf9a', '#ffffff', '#ff6a3d'], tempo: 128, key: 4, songs: [0, 4, 5, 3],
    stuff: [['money', 'donut', 'egg'], ['hat', 'football', 'drum'], ['robot', 'drum', 'person', 'heart'], ['piano', 'tv', 'drum', 'person'], ['cake', 'piano', 'robot'], ['cake', 'heart', 'drum', 'robot']], fly: ['heart', 'cake', 'heart', 'cloud', 'ufo'] },
  { id: 'space', name: 'Leftovers', twist: 'pull', space: '#0b0a2a', air: '#1b1766', ground: '#ff6a3d', patch: '#d9431b', third: '#ffd83a', ink: '#8a1d6b', land: 2, hues: ['#ffffff', '#ff5fa8', '#ffd83a'], tempo: 108, key: 1, songs: [5, 5, 3, 4],
    stuff: [['meteor', 'money', 'earth'], ['earth', 'meteor', 'moon'], ['moon', 'saturn', 'astronaut', 'earth'], ['sun', 'saturn', 'robot'], ['earth', 'sun', 'rocket'], ['sun', 'saturn', 'earth', 'moon']], fly: ['comet', 'saturn', 'ufo', 'comet', 'moon'] },
  { id: 'wonders', name: 'Holiday', twist: 'small', space: '#0f7fa8', air: '#3fb8d9', ground: '#ffec9a', patch: '#ffd83a', third: '#ff6a3d', ink: '#d9691b', land: 3, hues: ['#ff5fa8', '#ffffff', '#3f8cff', '#35cf9a'], tempo: 115, key: 6, songs: [0, 3, 4, 3],
    stuff: [['money', 'hat', 'shoe'], ['cat', 'snake', 'cactus', 'umbrella'], ['person', 'cactus', 'horse', 'person'], ['elephant', 'car', 'boat'], ['bus', 'pyramid', 'castle'], ['pyramid', 'castle', 'eiffel tower', 'lighthouse']], fly: ['plane', 'cloud', 'plane', 'cloud', 'balloon'] },
  { id: 'farm', name: 'Pigs Fly', twist: 'light', space: '#1a8f6b', air: '#5fd9a8', ground: '#8fe8c8', patch: '#35cf9a', third: '#ffd83a', ink: '#157a72', land: 1, hues: ['#ff5fa8', '#ffd83a', '#ff6a3d', '#ffffff'], tempo: 110, key: 10, songs: [0, 4, 3, 4],
    stuff: [['egg', 'carrot', 'apple'], ['chicken', 'pig', 'sheep', 'potato'], ['sheep', 'pig', 'dog', 'person'], ['horse', 'cow', 'tree'], ['house', 'tree', 'pig'], ['house', 'cow', 'pig', 'chicken']], fly: ['pig', 'pig', 'cow', 'pig', 'ufo'] },
];
const placeById = Object.fromEntries(PLACES.map((p) => [p.id, p]));
const twists = Object.keys(TWISTS).filter((t) => t !== 'none');

/** Which place and which twist planet number n gets on a given day. The first is always Toy Town. */
export function route(n, day = 0) {
  if (n <= 0) return { place: placeById.town, twist: 'none', mixed: false };
  const lap = Math.floor((n - 1) / 9), r = rng(day * 977 + lap * 131 + 5), rest = PLACES.slice(1).map((p) => [r(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), place = rest[(n - 1) % 9];
  if (!lap) return { place, twist: place.twist, mixed: false };
  const q = rng(day * 31 + n * 7919), others = twists.filter((t) => t !== place.twist);
  return { place, twist: others[Math.floor(q() * others.length)], mixed: true };
}

const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const spin = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), x = cross(k, v), d = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };

export function makePlanet(n, day = 0) {
  const { place, twist, mixed } = route(n, day), T = TWISTS[twist], r = rng(n * 48271 + day * 1013 + 17), laws = { gravity: 1, grip: 1, bounce: 0, swim: 0, dark: 0, pull: 0, pace: 1, ...T.laws }, R = laws.small ? 18.5 : 24, crowd = laws.small ? 0.66 : 1;
  const pick = (l) => l[Math.floor(r() * l.length)], items = [], home = [0, 1, 0], road = place.road ? norm([1, 0.18, 0.25]) : null; // the road runs over the top of the planet, past where you land
  const anywhere = () => { const u = r() * 2 - 1, t = r() * 6.2832, q = Math.sqrt(1 - u * u); return [Math.cos(t) * q, u, Math.sin(t) * q]; };
  const wide = (what, size) => { const s = stuff(what), k = size / s.girth; return Math.max(s.half[0], s.half[2]) * k; };
  const free = (at, w, gap = 1.12) => items.every((o) => o.fly || Math.acos(Math.min(1, dot(o.at, at))) * R > (o.w + w) * gap) && !(road && Math.abs(dot(at, road)) * R < 2.6 + w);
  const put = (what, tier, size, at, more = {}) => { const o = { what, tier, r: size, at, yaw: r() * 6.2832, hue: pick(place.hues), w: wide(what, size), ...more }; items.push(o); return o; };
  const sized = (tier) => TIERS[tier][0] * (0.86 + r() * 0.3);
  for (let tier = 5; tier >= 2; tier--) { // big things first, dealt out like cards so every kind turns up
    const n2 = Math.round(TIERS[tier][1] * crowd), kinds = place.stuff[tier]; let made = 0;
    for (let tries = 0; made < n2 && tries < n2 * 60; tries++) {
      const what = kinds[made % kinds.length], size = sized(tier), at = anywhere(), w = wide(what, size);
      if (Math.acos(Math.min(1, at[1])) * R < 5 + tier * 1.7 + w) continue; // leave room to land
      if (at[2] > 0 && at[1] > 0.4 && Math.abs(at[0]) * R < w + 1.8) continue; // and a clear run at the first trail
      if (!free(at, w)) continue;
      put(what, tier, size, at); made++;
    }
  }
  for (const tier of [1, 0]) { // small things come in trails, because following a trail is irresistible
    const n2 = Math.round(TIERS[tier][1] * crowd), kinds = place.stuff[tier]; let made = 0, first = tier === 0;
    for (let tries = 0; made < n2 && tries < 900; tries++) {
      let at = first ? norm([0, 1, 0.09]) : anywhere(); const what = kinds[Math.floor(r() * kinds.length)], len = first ? 14 : tier ? 3 + Math.floor(r() * 4) : 5 + Math.floor(r() * 8), any = norm(cross(at, first ? [1, 0, 0] : anywhere())), bend = first ? 0 : (r() - 0.5) * 0.5; let way = first ? norm(cross(any, at)) : any;
      if (first) way = norm([0 - at[0] * at[2], -at[1] * at[2], 1 - at[2] * at[2]]);
      for (let i = 0; i < len && made < n2; i++) {
        const size = sized(tier), w = wide(what, size), step = (tier ? 2.3 : 1.35) / R;
        if (free(at, w, 1.02)) { put(what, tier, size, at, { yaw: 0 }); made++; }
        way = spin(way, at, bend); const next = norm(at.map((v, k) => v * Math.cos(step) + way[k] * Math.sin(step))); way = norm(way.map((v, k) => v - next[k] * dot(way, next))); at = next;
      }
      first = false;
    }
  }
  if (road) for (let i = 0; i < 7; i++) { const what = i % 3 === 2 ? 'bus' : 'car'; put(what, i % 3 === 2 ? 4 : 3, i % 3 === 2 ? 2.3 : 1.5, home, { fly: { axis: i % 2 ? road : road.map((v) => -v), a: (i / 7) * 6.2832 + r() * 0.4, h: 0, speed: 5 + r() * 2, side: i % 2 ? 1.15 : -1.15 } }); }
  place.fly.forEach((what, i) => put(what, 9, [0.9, 1.5, 2.2, 3, 3.6][i], home, { fly: { axis: anywhere(), a: r() * 6.2832, h: [3.4, 5, 8, 12, 16][i], speed: [3, 3.5, 4.5, 5, 6][i] * (r() < 0.5 ? -1 : 1), side: 0 } }));
  for (let i = 0; i < 6; i++) for (let k = 0; k < 40; k++) { const at = i ? anywhere() : norm([0.02, 1, 0.68]), w = wide(SPECIALS[i], 0.62); if (!free(at, w) && k < 39) continue; put(i ? pick(SPECIALS) : 'balloon', 0, 0.62, at, { special: true, yaw: 0 }); break; }
  const name = mixed ? `${place.name}, but ${T.but}` : place.name;
  return { n, day, place: place.id, twist, name, line: T.line, laws, R, road, items, look: place, goal: laws.small ? 4.1 : 5.2, ladder: ladder(items) };
}
/** The kinds of thing on a planet in the order you'll be able to eat them, and how big you need to be. */
export function ladder(items) {
  const at = {}; for (const o of items) if (!o.special && o.tier < 9) (at[`${o.tier} ${o.what}`] ||= []).push(o.r);
  const best = {}; for (const [k, list] of Object.entries(at)) { const [tier, ...w] = k.split(' '); if (list.length < 2) continue; list.sort((a, b) => a - b); (best[tier] ||= []).push({ what: w.join(' '), tier: +tier, need: list[Math.floor(list.length * 0.3)] / BITE, count: list.length }); }
  const used = new Set(); return Object.keys(best).sort().map((t) => { const l = best[t].sort((a, b) => b.count - a.count), p = l.find((x) => !used.has(x.what)) || l[0]; used.add(p.what); return p; }).filter((x) => x.need > START).sort((a, b) => a.need - b.need);
}
