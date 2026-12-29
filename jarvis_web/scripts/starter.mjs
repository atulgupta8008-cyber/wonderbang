// Teaches the town's first creature to walk and saves it in src/data/starters.js.
// Run "node scripts/starter.mjs" again if anything in src/life/ changes how bodies move.
import { writeFileSync } from 'node:fs';
import { makeShape } from '../src/life/shape.js';
import { makePlan } from '../src/life/body.js';
import { attempt, createClass } from '../src/life/learn.js';
import { pack, settle } from '../src/life/post.js';

const NORMAL = { gravity: 1, air: 1, grip: 1, bounce: 0 };
const oval = (x, y, rx, ry = rx, n = 28, a0 = 0) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a0 + (i / n) * 6.2832) * rx, y + Math.sin(a0 + (i / n) * 6.2832) * ry]).flat();
const O = 4, K = 0, Y = 2, line = (c, w, ...p) => ({ c, w, p });
// Biscuit: a long orange dog-shaped thing with yellow feet, a black ear and spots
export const BISCUIT = { name: 'Biscuit', eyes: [[772, 318]], drawing: { eyes: [[772, 318]], strokes: [
  line(O, 40, ...oval(470, 500, 270, 112)), line(O, 40, ...oval(770, 350, 122, 104)), line(O, 60, 660, 460, 700, 420), line(O, 40, 215, 450, 160, 380, 150, 300, 190, 250),
  line(O, 66, 290, 590, 275, 690), line(O, 66, 400, 600, 405, 700), line(O, 66, 560, 600, 555, 700), line(O, 66, 660, 580, 680, 690), line(Y, 66, 275, 740, 300, 742), line(Y, 66, 405, 748, 432, 748), line(Y, 66, 555, 748, 582, 748), line(Y, 66, 682, 742, 708, 740),
  line(K, 56, 690, 280, 655, 350, 650, 420), line(K, 44, 380, 470, 384, 474), line(K, 52, 480, 520, 486, 524), line(K, 38, 560, 460, 563, 463), line(K, 34, 300, 510, 303, 513), line(K, 40, 885, 350, 890, 354)] } };
const kept = settle(BISCUIT), plan = makePlan(makeShape(kept.drawing)); let best = { s: -9 };
const until = Date.now() + (+process.argv[2] || 24) * 1000;
for (let seed = 1; Date.now() < until; seed++) {
  const cls = createClass(plan, { seed, size: 48 });
  while (cls.gen < 20 && Date.now() < until) { const l = cls.ask(); cls.tell(l, l.map((g) => attempt(plan, g, NORMAL, 5, null, cls.bar))); }
  const long = attempt(plan, cls.best.g, NORMAL, 14); console.log(`class ${seed}: ${cls.tries} tries, ${cls.best.s.toFixed(2)}, over 14 s ${long.toFixed(2)}`); if (long > best.s) best = { s: long, g: cls.best.g };
}
const code = pack({ drawing: kept.drawing, name: kept.name, brain: best.g });
writeFileSync(new URL('../src/data/starters.js', import.meta.url), `// The creature that lives in the town before you've drawn one. Made by scripts/starter.mjs: a drawing, and the walk it learned.\nexport const STARTERS = [\n  '${code}',\n];\n`);
console.log(`saved, ${code.length} characters, score ${best.s.toFixed(2)}`);
