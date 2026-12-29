// What the town understands by itself, with no AI: falling things, strange lakes, odd sizes and speeds.
// Returns { thing, count } to drop, { edition } to open, or { recipe } to apply, with a note to pin up.
import { thingFor } from './thing.js';

const LAKES = [
  [/honey|syrup|treacle/, { edition: 'honey-lake' }],
  [/jelly|jello|slime|custard/, { color: '#35cf9a', thick: 5000, dense: 1.02 }, 'The lake has set', 'Jelly is nearly all water. A little gelatine tangles into a net, and the water can’t get out.'],
  [/lava|magma/, { color: '#ff6a3d', thick: 5000, dense: 2.7 }, 'Swimming is suspended', 'Lava is nearly three times as heavy as you are. You wouldn’t sink. You’d have other problems.'],
  [/mercury|liquid metal/, { color: '#c9cbe8', thick: 1.5, dense: 13.5 }, 'Nobody can get wet', 'Mercury is so heavy that a steel anvil floats in it.'],
  [/chocolate/, { color: '#7a4326', thick: 3000, dense: 1.3 }, 'The best day of the duck’s life', 'Melted chocolate is heavier than you are, so you’d float in it. Getting out is the slow part.'],
  [/milk/, { color: '#ffffff', thick: 2, dense: 1.03 }, 'Bring cereal', 'Milk is mostly water. Tiny drops of fat scatter the light in every direction, so it looks white.'],
  [/\boil\b/, { color: '#e8b923', thick: 80, dense: 0.92 }, 'Lifeguards are worried', 'Oil is lighter than water, so it holds you up less. Most people would sink.'],
];
const SWIMMERS = [{ what: 'person', count: 6, size: 1, at: 1 }, { what: 'crate', count: 6, size: 1.2, at: 1.5 }];
const PEOPLE = /\b(everyone|everybody|people|humans?|we|you|i|they|town)\b/;
const RULES = [
  [/trampoline|bouncy castle/, { edition: 'endless-bounce' }],
  [/\bsun\b.*\b(closer|nearer|hotter|bigger)\b/, { edition: 'boiling-day' }],
  [/slow motion|slower|\bslow\b/, { recipe: { pace: 0.25 }, pin: 'people', title: 'Everyone’s wobbling', text: 'Walking is falling forwards and catching yourself. Do it slowly and you have to balance on one leg.' }],
  [/cheetah|super ?speed|\b(run|walk|move)s?\b.*\b(fast|faster)\b|\bfast(er)?\b/, { recipe: { pace: 4 }, pin: 'people', title: 'Running late, very fast', text: 'Speeding up is only half of it. Twice the speed takes four times the distance to stop.' }, PEOPLE],
  [/\b(tiny|small|smaller|shrank|shrunk|mini)\b/, { recipe: { people: 0.4 }, pin: 'people', title: 'Smaller, and stronger for it', text: 'Shrink, and your weight drops faster than your strength. It’s how ants lift so much.' }, PEOPLE],
  [/\b(giant|huge|enormous|big|bigger)\b.*\bduck|\bduck\b.*\b(giant|huge|enormous|big|bigger)\b/, { recipe: { duck: 6 }, pin: 'duck', title: 'The duck has been promoted', text: 'It still floats. Size doesn’t matter. Being lighter than the water you push aside does.' }],
  [/\b(no|without|lost)\b.*\b(trees|plants|forests)\b/, { recipe: { trees: 0 }, pin: 'houses', title: 'Not a leaf left', text: 'Roughly half the world’s oxygen is made in the sea, by living specks too small to see.' }],
  [/\btrees\b.*\b(giant|huge|tall|taller|big|bigger)\b/, { recipe: { trees: 2.6 }, pin: 'trees', title: 'Bring a longer ladder', text: 'The tallest living tree is about 116 metres. Much higher, and it couldn’t lift water to its own top.' }],
  [/earthquake|ground (shook|shake)/, { recipe: { events: [{ do: 'quake', at: 0.3 }] }, pin: 'houses', title: 'The ground is making waves', text: 'An earthquake travels through rock as waves, the way sound travels through air.' }],
  [/hurricane|tornado|\bwind(y|s)?\b|storm/, { recipe: { events: [{ do: 'gust', at: 0.3 }, { do: 'gust', at: 2.6 }] }, pin: 'trees', title: 'Hold on to your hat', text: 'Wind is air hurrying from where it’s squashed to where it isn’t.' }],
];
const FALLING = /\b(?:rain|hail|snow)(?:ed|s|ing)?\s+(?!on\b|for\b|every)([a-z' -]+)|^(?:what if )?([a-z' -]+?)\s+(?:fell|rained|came|dropped|falls)\b.*\b(?:sky|down)\b/;
const HUGE = /^what if (.+?) (?:were|was|are|got) (?:as (?:big|large|tall) as|giant|huge|enormous|the size of)\b/;

export function understand(text) {
  const q = text.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim();
  const fall = q.match(FALLING), rain = fall && [fall[1] || fall[2], ...(fall[1] || fall[2]).split(/ (?:and|or|on|in|for|instead|all|every|from) /)].map(thingFor).find(Boolean);
  if (rain) return { thing: rain.thing, count: Math.max(18, rain.count) };
  if (/\b(lake|sea|seas|ocean|oceans|water|river|pool)\b/.test(q)) for (const [re, lake, title, note] of LAKES) if (re.test(q)) return lake.edition ? lake : { recipe: { lake, drops: SWIMMERS }, pin: 'lake', title, text: note };
  for (const [re, out, also] of RULES) if (re.test(q) && (!also || also.test(q))) return out;
  const big = q.match(HUGE), huge = big && !PEOPLE.test(big[1]) && thingFor(big[1]);
  if (huge) return { thing: huge.thing, count: 5, title: 'As big as you asked', text: 'Twice the size is eight times the weight, on legs only four times as strong. So nature doesn’t make them like this.' };
  return null;
}

/** A last resort: does the question at least mention something the town can make? */
export function mentions(text) {
  const words = text.toLowerCase().replace(/[^a-z -]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.some((w) => ['no', 'without', 'never', 'nobody', 'stopped', 'disappeared', 'vanished'].includes(w))) return null;
  for (let n = 2; n; n--) for (let i = 0; i + n <= words.length; i++) { const known = thingFor(words.slice(i, i + n).join(' ')); if (known) return { thing: known.thing, count: Math.max(5, known.count) }; }
  return null;
}
