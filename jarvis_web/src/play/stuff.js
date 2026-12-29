// Everything that can end up inside you: the town's catalogue, plus a few things only planets have.
import { THINGS } from '../data/things.js';
import { boundsOf } from '../lib/thing.js';

const W = '#ffffff', K = '#12103f', P = '#ff5fa8', Y = '#ffd83a', O = '#ff6a3d', M = '#35cf9a', R = '#ff3d4f', L = '#b9aeff', C = '#3f8cff', S = '#c98a5e';
const Q = Math.PI / 2;
export const HUE = 'hue'; // parts in this colour take the colour of the object itself
const more = (id, parts, o = {}) => ({ id, names: [id], parts, rho: 500, mu: 0.6, e: 0.15, does: [], ...o });
const EXTRA = [
  more('person', [['tube', [0.95, 1.1, 0.95], [0, 0.55, 0], HUE], ['ball', [0.95, 0.5, 0.95], [0, 1.08, 0], HUE], ['ball', [0.8, 0.8, 0.8], [0, 1.6, 0], S], ['ball', [0.86, 0.5, 0.86], [-0.05, 1.82, 0], K], ['ball', [0.13, 0.13, 0.13], [0.36, 1.64, 0.15], K], ['ball', [0.13, 0.13, 0.13], [0.36, 1.64, -0.15], K]], { rho: 985, does: ['hop'], says: [520, 900, 0.18], fact: 'You’re about sixty per cent water. The rest is mostly opinions.' }),
  more('duck', [['ball', [3.2, 2.2, 2.7], [0, 1.1, 0], Y], ['cone', [1.3, 1.2, 1.3], [-1.45, 1.7, 0], Y, [0, 0, 0.9]], ['ball', [1.75, 1.75, 1.75], [0.75, 2.5, 0], Y], ['cone', [0.7, 0.8, 0.9], [1.75, 2.4, 0], O, [0, 0, -Q]], ['ball', [0.3, 0.3, 0.3], [1.38, 2.8, 0.42], K], ['ball', [0.3, 0.3, 0.3], [1.38, 2.8, -0.42], K]], { rho: 80, e: 0.45, does: ['hop'], says: [700, 420, 0.16], fact: 'In 1992 a ship lost 28,000 bath toys at sea. Scientists used them to map ocean currents.' }),
  more('cloud', [['ball', [3.4, 2.2, 2.4], [0, 1.2, 0], W], ['ball', [2.4, 1.8, 2], [1.7, 1, 0.2], W], ['ball', [2.2, 1.6, 1.9], [-1.7, 0.95, -0.1], W], ['ball', [1.9, 1.8, 1.8], [0.5, 2.1, 0], W]], { rho: 2, does: ['fly'], fact: 'An ordinary fluffy cloud weighs about as much as a hundred elephants. It’s just very spread out.' }),
  more('chilli', [['cone', [0.8, 2.6, 0.8], [0, 0.4, 0], R, [0, 0, -Q]], ['ball', [0.8, 0.8, 0.8], [-1.25, 0.42, 0], R], ['tube', [0.2, 0.7, 0.2], [-1.75, 0.6, 0], M, [0, 0, 1]]], { fact: 'Chillies aren’t hot. They trick the nerves that detect burning. Birds can’t feel it at all.' }),
  more('lighthouse', [['tube', [2.2, 1.6, 2.2], [0, 0.8, 0], W], ['tube', [2, 1.5, 2], [0, 2.3, 0], R], ['tube', [1.8, 1.5, 1.8], [0, 3.8, 0], W], ['tube', [1.6, 1.5, 1.6], [0, 5.3, 0], R], ['tube', [2.1, 0.2, 2.1], [0, 6.1, 0], K], ['tube', [1.2, 0.9, 1.2], [0, 6.6, 0], Y], ['cone', [1.7, 0.9, 1.7], [0, 7.5, 0], K]], { rho: 900, mu: 0.9, does: ['glow'], fact: 'Lighthouse lenses are carved into rings, so a small lamp can be seen from over thirty kilometres away.' }),
  more('skyscraper', [['box', [3, 7, 3], [0, 3.5, 0], HUE], ...[0, 1, 2, 3, 4].flatMap((i) => [['box', [2.5, 0.65, 3.06], [0, 1 + i * 1.25, 0], K], ['box', [3.06, 0.65, 2.5], [0, 1 + i * 1.25, 0], K]]), ['box', [3.2, 0.3, 3.2], [0, 7.1, 0], W], ['tube', [1, 0.9, 1], [0.6, 7.6, 0.5], W]], { rho: 700, mu: 0.9, does: ['glow'], fact: 'Tall buildings sway in the wind. Some have a giant pendulum near the top to calm them down.' }),
  more('teapot', [['ball', [2.4, 2, 2.4], [0, 1, 0], HUE], ['tube', [0.4, 1.4, 0.4], [1.45, 1.3, 0], HUE, [0, 0, -0.8]], ['ring', [1.5, 0.35, 1.5], [-1.3, 1.1, 0], HUE], ['tube', [1.3, 0.16, 1.3], [0, 1.98, 0], W], ['ball', [0.4, 0.4, 0.4], [0, 2.2, 0], W]], { rho: 700, fact: 'The teapot was one of the first objects ever modelled in 3D graphics. It still turns up in films as a joke.' }),
  more('drum', [['tube', [2.2, 1.5, 2.2], [0, 0.75, 0], HUE], ['tube', [2.26, 0.16, 2.26], [0, 0.1, 0], W], ['tube', [2.26, 0.16, 2.26], [0, 1.42, 0], W], ['tube', [2, 0.06, 2], [0, 1.52, 0], W], ...[0, 1, 2, 3, 4, 5].map((i) => ['box', [0.1, 1.2, 0.1], [Math.cos(i * 1.047) * 1.1, 0.75, Math.sin(i * 1.047) * 1.1], K])], { rho: 200, e: 0.6, says: [150, 60, 0.3], fact: 'Hit a drum harder and it gets louder, but the note stays the same.' }),
  more('lamp', [['tube', [1.3, 0.2, 1.3], [0, 0.1, 0], K], ['tube', [0.16, 2.6, 0.16], [0, 1.4, 0], K], ['cone', [2, 1.5, 2], [0, 3, 0], Y]], { rho: 300, does: ['glow'], fact: 'An old-style light bulb is mostly a heater that happens to glow.' }),
  more('comet', [['ball', [1.4, 1.4, 1.4], [0, 0.7, 0], W], ['cone', [1.3, 3, 1.3], [-1.9, 0.7, 0], C, [0, 0, Q]], ['cone', [0.8, 4, 0.8], [-2.3, 0.7, 0], L, [0, 0, Q]]], { rho: 500, does: ['fly', 'glow'], fact: 'A comet’s tail always points away from the Sun, even when that means flying tail first.' }),
];
const all = new Map([...THINGS, ...EXTRA].map((t) => [t.id, t]));
// Which colour in the catalogue becomes the object's own, so ten houses aren't ten identical houses.
const TINT = { house: Y, car: R, bus: R, balloon: P, hat: P, sofa: P, shoe: R, castle: L, book: '#2323e6', cat: O, robot: '#8f8dbb', tree: M, umbrella: P, train: '#2323e6', fish: O, chair: Y, 'bowling ball': '#2323e6', cake: P, 'ice cream': P, donut: P, mushroom: R, 'beach ball': P, snake: M, boat: '#9a6240', heart: P };
const cache = new Map();
/** Size, shape and habits of a thing at scale 1. girth is the one number that decides who can eat whom. */
export function stuff(id) {
  if (!cache.has(id)) {
    const t = all.get(id); if (!t) throw new Error(`Nobody knows what a ${id} is`);
    const { mid, half } = boundsOf(t), tint = TINT[id];
    const parts = t.parts.map(([kind, size, at, color, turn]) => [kind, size, at, tint && color === tint ? HUE : color, turn]);
    cache.set(id, { id, thing: t, parts, mid, half, girth: Math.cbrt(half[0] * half[1] * half[2]), round: t.parts[0][0] === 'ball' && Math.max(...half) / Math.min(...half) < 1.16, alive: t.does.includes('hop'), scary: t.does.includes('scare'), own: tint || (parts.some((p) => p[3] === HUE) ? P : null) });
  }
  return cache.get(id);
}
export const KINDS = [...all.keys()].filter((id) => !['black hole'].includes(id));
const MANY = { person: 'people', money: 'coins', sheep: 'sheep', fish: 'fish', 't-rex': 'dinosaurs', mushroom: 'mushrooms', bus: 'buses', cactus: 'cacti', 'eiffel tower': 'towers', cheese: 'cheeses', 'ice cream': 'ice creams', dynamite: 'dynamite', dragon: 'dragons', toilet: 'toilets', 'black hole': 'black holes', earth: 'other planets', saturn: 'ringed planets', sun: 'suns', tv: 'tellies', ufo: 'flying saucers', chilli: 'chillies', cloud: 'clouds' };
export const plural = (id) => MANY[id] || (/(s|x|ch|sh)$/.test(id) ? `${id}es` : `${id}s`);
export const one = (id) => (id === 'money' ? 'a coin' : id === 't-rex' ? 'a T. rex' : id === 'ufo' ? 'a UFO' : id === 'tv' ? 'a telly' : id === 'earth' ? 'the Earth' : id === 'sun' ? 'the Sun' : id === 'moon' ? 'the Moon' : id === 'eiffel tower' ? 'the Eiffel Tower' : id === 'saturn' ? 'Saturn' : /^[aeiou]/.test(id) ? `an ${id}` : `a ${id}`);
