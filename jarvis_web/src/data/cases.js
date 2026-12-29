// The daily case. Someone has quietly changed one or two laws; the player works out which.
import { NORMAL } from './laws.js';

const FIRST_DAY = 20815; // case 1 (28 December 2026), counted in days since 1970
export const dayNumber = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const caseNumber = (day) => day - FIRST_DAY + 1;
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export const SUSPECTS = ['gravity', 'grip', 'air', 'bounce', 'heat', 'spin'];
// Every way a law can be broken in a case: possible values, what people say, and the clue that proves it.
export const FAULTS = {
  'gravity-': { values: [0.165, 0.25, 0.38], name: 'Gravity was turned down', say: ['The swing is so slow that my nephew fell asleep on it.', 'My shopping feels wonderful. My feet keep leaving the pavement.', 'My car went straight on at the corner. The road looked dry to me.', 'I poured the tea and it took its time.'], proof: 'The swing proves it. How long a swing takes depends on gravity and the length of its ropes, and almost nothing else.' },
  'gravity+': { values: [2, 2.5], name: 'Gravity was turned up', say: ['My hat is giving me neck ache.', 'The swing seems to be in a hurry today.', 'I dropped an egg. It was flat before I’d finished saying oops.', 'Everyone’s walking like they’ve had a big lunch.'], proof: 'The swing proves it. Stronger gravity pulls it back sooner, so it keeps quicker time.' },
  'grip-': { values: [0.1, 0.13], name: 'Friction was turned down', say: ['I walked into the shop. I’m still going through it.', 'My car went straight on at the corner. The road looked dry to me.', 'I can’t open this jar. My hand just goes round it.', 'My shoelaces have untied themselves. Twice.'], proof: 'The stone slid too far while the swing kept perfect time. So its weight was normal and the ground wasn’t.' },
  'grip+': { values: [3], name: 'Friction was turned up', say: ['The sliding door no longer lives up to its name.', 'I tried to slide on my knees at the disco. I stopped. My trousers didn’t.', 'I can’t push my chair back from the table.'], proof: 'The stone stopped almost at once while everything fell at its usual speed. Something was holding it harder than usual.' },
  'air-': { values: [0], name: 'The air was taken away', say: ['I shouted at my husband for ten minutes. He says he heard nothing. For once I believe him.', 'My hat didn’t blow off. It fell off, like a brick.', 'The birds are walking.'], proof: 'The hammer and the feather landed together. Only air ever makes them different.' },
  'air+': { values: [40, 54], name: 'The air was thickened', say: ['It isn’t windy, but walking feels like wading.', 'My umbrella won’t come down.', 'My paper plane has been up there since breakfast.', 'The band sounded enormous today.'], proof: 'The feather hung about long after the hammer had landed. Thick air bothers light, wide things most. The bell was deafening, too, because there was more air to carry it.' },
  'bounce+': { values: [0.9, 1], name: 'Bounces stopped losing energy', say: ['I dropped my keys. They came back.', 'My basketball has left me.', 'The postman was over my hedge. I don’t mean leaning.'], proof: 'The ball came back almost to where it was dropped. Real ones lose about half their height on the first bounce.' },
  'heat-': { values: [-15, -30], name: 'The heat was turned down', say: ['My tea has a lid. It’s made of tea.', 'The duck has stopped bobbing and looks cross.', 'I can see what I’m saying.'], proof: 'The thermometer says it plainly, and the lake backs it up.' },
  'heat+': { values: [70, 115], name: 'The heat was turned up', say: ['The ice-cream van is now a soup van.', 'I sat on a bench. I’ve regretted it ever since.', 'Everyone keeps jogging. In this weather!'], proof: 'The thermometer says it plainly, and nobody jogs like that for pleasure.' },
  'spin+': { values: [0.3, 0.36], name: 'The town was set spinning', say: ['I put my ball down and it rolled away from the middle of town. The ground is flat. I checked.', 'I feel drawn to the edge. Of town, I mean.', 'Has anyone else noticed the Sun is lapping us?'], proof: 'The hammer didn’t land straight below where it was dropped. It went one way while the town turned beneath it.' },
};
// When gravity is broken too, it changes how hard the stone presses down, so the clue reads differently.
const TOGETHER = {
  'gravity-,grip+': 'Weak gravity presses the stone down less, so it should have slid for ages. It didn’t. Something was holding on to it.',
  'gravity+,grip-': 'Strong gravity presses the stone down harder, so it should have stopped early. It just kept going, so the ground had to be slippery.',
};
export const proofOf = (f, faults) => (f.startsWith('grip') && TOGETHER[faults.filter((x) => x.startsWith('gravity')).concat(f).join()]) || FAULTS[f].proof;
// Pairs that hide each other: the interesting ones.
const PAIRS = [['gravity-', 'grip+'], ['gravity+', 'grip-'], ['gravity-', 'air-'], ['gravity-', 'bounce+'], ['air+', 'grip-'], ['bounce+', 'air-'], ['heat-', 'gravity-'], ['spin+', 'grip+'], ['heat+', 'grip-'], ['gravity+', 'air+'], ['heat-', 'grip+'], ['bounce+', 'gravity+']];
const SINGLES = Object.keys(FAULTS);
const ORDER = ['gravity-', 'grip-', 'air-', 'bounce+', 'gravity+', 'heat-', 'spin+', 'grip+', 'air+', 'heat+'];

export function lawsFor(faults, pick = () => 0) {
  const laws = { ...NORMAL };
  for (const f of faults) { const v = FAULTS[f].values; laws[f.slice(0, -1)] = v[Math.floor(pick() * v.length)]; }
  return laws;
}
function build(faults, r, more) {
  const lines = faults.length > 1 ? faults.map((f) => FAULTS[f].say[Math.floor(r() * FAULTS[f].say.length)]) : (() => { const s = [...FAULTS[faults[0]].say]; const a = s.splice(Math.floor(r() * s.length), 1)[0]; return [a, s[Math.floor(r() * s.length)]]; })();
  return { faults, laws: lawsFor(faults, r), lines, ...more };
}
/** Everyone gets the same case on the same day. Weekends hide two broken laws. */
export function caseFor(day) {
  const n = caseNumber(day), r = rng(day * 7919 + 13), week = (day + 4) % 7, two = week === 5 || week === 6 || week === 0;
  const list = two ? PAIRS : ORDER, faults = [list[day % list.length]].flat(); // neighbours in these lists always differ
  return build(faults, r, { n, day });
}
/** A case made by a friend, carried in the link: up to two faults plus a number for the wording. */
export function caseFromCode(code) {
  const m = /^([0-9]{1,2})-([a-z0-9]{1,4})$/.exec(code || '');
  if (!m) return null;
  const faults = [...new Set([...m[1]].map((d) => SINGLES[+d]))];
  if (!faults.length || new Set(faults.map((f) => f.slice(0, -1))).size !== faults.length) return null;
  return build(faults, rng(parseInt(m[2], 36)), { code });
}
export const codeFor = (faults, seed) => `${faults.map((f) => SINGLES.indexOf(f)).join('')}-${(seed % 46656).toString(36)}`;

/** The six experiments. read() turns a measurement into words; normal is what an ordinary day gives. */
const s = (v) => `${v.toFixed(1)} s`;
export const TESTS = {
  drop: { name: 'Drop a hammer and a feather', short: 'Drop', normal: 'Hammer 1.3 s, feather 5.5 s, right on target', read: (r) => (r.hammer === undefined ? 'Neither has landed' : `Hammer ${s(r.hammer)}, feather ${r.feather === undefined ? 'still falling' : s(r.feather)}${r.drift > 0.4 ? `. Landed ${r.drift.toFixed(1)} m off target` : ''}`) },
  slide: { name: 'Slide a curling stone', short: 'Slide', normal: 'Stops after 5.0 m', read: (r) => (r.stopped ? `Stops after ${r.distance.toFixed(1)} m` : 'It never stopped') },
  swing: { name: 'Time the swing', short: 'Swing', normal: '4.1 s there and back', read: (r) => (r.period ? `${s(r.period)} there and back` : 'It never came back') },
  bounce: { name: 'Bounce a ball', short: 'Bounce', normal: 'Comes back 46% of the way', read: (r) => (r.back === null ? 'It never came down' : `Comes back ${Math.round(r.back * 100)}% of the way`) },
  ring: { name: 'Ring the bell', short: 'Ring', normal: 'Normal loudness', read: (r) => (r.loud < 0.005 ? 'Total silence' : r.loud < 0.5 ? 'Barely a whisper' : r.loud > 5 ? 'Painfully loud' : 'Normal loudness') },
  heat: { name: 'Read the thermometer', short: 'Warmth', normal: '18°C', read: (r) => `${Math.round(r.temp)}°C` },
};
export const RANKS = [[1, 'Suspiciously good'], [2, 'Brilliant'], [3, 'Sharp'], [4, 'Solid work'], [99, 'Thorough']];
export const rank = (tests) => RANKS.find(([n]) => tests <= n)[1];
