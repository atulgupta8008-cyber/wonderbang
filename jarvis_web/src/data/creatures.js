// Words for the creatures people draw.
const NAMES = ['Gerald', 'Kevin', 'Mango', 'Sir Wobble', 'Pickle', 'Nigel', 'Noodle', 'Doris', 'Professor Legs', 'Tofu', 'Brenda', 'Chutney', 'Waffles', 'Gravy', 'Samosa', 'Spud', 'Lord Flop', 'Beans', 'Marjorie', 'Dumpling', 'Clive', 'Biryani', 'Wonky', 'Steve'];
export const nickname = (taken = []) => { const free = NAMES.filter((n) => !taken.includes(n)); return free[Math.floor(Math.random() * free.length)] || 'Another one'; };
export const IDEAS = ['A dog with six legs', 'Your teacher, as a potato', 'A chair that’s had enough', 'A very worried horse', 'The letter K', 'A pizza with feet', 'A snake that swallowed a table', 'Your own hand', 'A teapot on the run', 'A bird that can’t fly and knows it', 'A dinosaur with tiny shoes', 'Just a blob. Blobs are fine.', 'An umbrella with ambitions', 'Half an elephant', 'A cactus in a hurry', 'Something with too many legs'];
/** Which strange place these laws feel like. */
export function whereAre(l) {
  if (l.gravity < 0) return 'a town where everything falls up'; if (l.gravity < 0.04 && l.air < 60) return 'no gravity'; if (l.air > 300) return 'air as thick as water'; if (l.grip < 0.2) return 'a frictionless floor'; if (l.bounce > 0.5) return 'an endlessly bouncy floor';
  if (l.gravity < 0.27) return 'the Moon’s gravity'; if (l.gravity < 0.8) return 'Mars’s gravity'; if (l.gravity > 1.6) return 'Jupiter’s gravity'; if (l.air > 20) return 'very thick air'; if (l.grip > 1.5) return 'a very sticky floor'; if (l.air < 0.1) return 'no air';
  return '';
}
export const birthPaper = (name, tries, speed) => ({
  id: 'born', q: `${name} is alive`, headline: `${name} Learns to Walk`,
  lead: `Residents gathered today as ${name}, who didn’t exist this morning, stood up and went for a walk at ${speed.toFixed(1)} metres a second. It had failed ${Math.max(1, tries - 1).toLocaleString('en')} times first. “Honestly, same,” said a passer-by.`,
  truth: [`Nobody told ${name} how to walk, and there’s no walking animation in this website. ${name}’s muscles began by twitching at random. The computer kept whichever tries got furthest, mixed them, changed them slightly and went again.`, 'Break a law of physics and the old way of moving may stop working, so it has to find a new one. The way you walk is an answer to this planet’s gravity. Somewhere else, you’d move differently too.'],
  real: 'On the Moon, astronauts found that ordinary walking felt awkward, so many of them hopped or loped instead. And in 2022 a robot dog in California taught itself to walk in about an hour, by trying things and falling over.',
  school: ['Evolutionary algorithm', 'Try, keep the best, change it, repeat'],
  briefs: ['Ducks “not threatened” by newcomer, says duck.', 'In 1994 the artist and engineer Karl Sims evolved virtual creatures that taught themselves to swim, walk and jump. Some cheated by simply being tall and falling over.'],
});

/** For anyone who'd rather not draw: a new creature every time. */
export function doodle(r = Math.random) {
  const between = (a, b) => a + (b - a) * r(), c = Math.floor(between(0, 6)), c2 = (c + 1 + Math.floor(r() * 4)) % 6, strokes = [], w = between(30, 44);
  const oval = (x, y, a, b, wob = 0) => Array.from({ length: 27 }, (_, i) => { const t = (i / 26) * 6.2832, k = 1 + wob * Math.sin(t * 3 + a); return [Math.round(x + Math.cos(t) * a * k), Math.round(y + Math.sin(t) * b * k)]; }).flat();
  const bx = between(420, 500), by = between(430, 520), rx = between(140, 270), ry = between(95, 190), floor = Math.min(900, by + ry + between(110, 260)), legs = Math.floor(between(2, 6.4));
  for (let i = 0; i < legs; i++) { const u = legs === 1 ? 0 : (i / (legs - 1)) * 2 - 1, x = bx + u * rx * 0.72, top = by + ry * Math.sqrt(1 - (u * 0.72) ** 2) * 0.8, knee = between(-30, 30); strokes.push({ c, w: w * 1.35, p: [x, top, x + knee, (top + floor) / 2, x + knee * 0.4, floor, x + 34, floor].map(Math.round) }); }
  if (r() < 0.8) { const s = between(-1, 1); strokes.push({ c, w, p: [bx - rx * 0.9, by - 10, bx - rx - 60, by - 60 * s, bx - rx - 100, by - 150 * s].map((v) => Math.round(Math.max(40, v))) }); }
  strokes.push({ c, w, p: oval(bx, by, rx, ry, between(0, 0.06)) });
  const hr = between(70, 120), hx = Math.min(870, bx + rx * between(0.6, 1.05)), hy = Math.max(hr + 60, by - ry * between(0.4, 1.5));
  strokes.push({ c, w: w * 1.7, p: [bx + rx * 0.5, by - ry * 0.3, hx, hy].map(Math.round) }, { c, w, p: oval(hx, hy, hr, hr * between(0.75, 1)) });
  const kind = Math.floor(r() * 4); if (kind === 0) for (const s of [-0.5, 0.5]) strokes.push({ c: c2, w: 30, p: [hx + hr * s, hy - hr * 0.8, hx + hr * s * 1.5, hy - hr - 70].map((v) => Math.round(Math.max(25, v))) }); if (kind === 1) strokes.push({ c: c2, w: 44, p: [hx - hr * 0.7, hy - hr * 0.6, hx - hr * 0.95, hy + hr * 0.5].map(Math.round) }); if (kind === 2) for (const s of [-0.5, 0, 0.5]) strokes.push({ c: c2, w: 34, p: [bx + rx * s, by - ry * 0.95, bx + rx * s - 10, by - ry - 60].map((v) => Math.round(Math.max(25, v))) });
  for (let i = 0, n = Math.floor(between(0, 6)); i < n; i++) { const t = r() * 6.28, k = r() * 0.55, x = Math.round(bx + Math.cos(t) * rx * k), y = Math.round(by + Math.sin(t) * ry * k); strokes.push({ c: c2, w: between(24, 52), p: [x, y, x + 5, y + 3] }); }
  return { strokes, eyes: r() < 0.25 ? [[Math.round(hx - 24), Math.round(hy - 14)], [Math.round(hx + 40), Math.round(hy - 20)]] : [[Math.round(hx + hr * 0.25), Math.round(hy - hr * 0.15)]] };
}
