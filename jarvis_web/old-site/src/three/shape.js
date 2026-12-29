// The Wonderbang shape: a stack of slabs that reads "?" from the front and "!" from the side.
// Each layer is (the ?'s spans at that height) crossed with (the !'s depth at that height).
const CY = 0.75, OUT = 1.15, IN = 0.55, STEM = 0.3;
const DOT = [-1.9, -1.3], BODY = [-0.95, 1.9];

function inQuestion(x, y) {
  if (y < DOT[1]) return Math.abs(x) <= STEM;
  const r = Math.hypot(x, y - CY);
  if (r <= OUT && r >= IN && !(x < 0 && y < CY)) return true;
  return Math.abs(x) <= STEM && y <= CY - IN;
}
const halfDepth = (y) => (y < DOT[1] ? STEM : 0.24 + (0.24 * (y - BODY[0])) / (BODY[1] - BODY[0]));

export function buildSlabs(n) {
  const tall = DOT[1] - DOT[0] + BODY[1] - BODY[0];
  const nDot = Math.max(1, Math.round((n * (DOT[1] - DOT[0])) / tall));
  const layers = [];
  for (const [[lo, hi], count] of [[DOT, nDot], [BODY, n - nDot]]) {
    const h = (hi - lo) / count;
    for (let i = 0; i < count; i++) {
      const y = lo + h * (i + 0.5);
      const spans = [];
      let from = null;
      for (let x = -1.2; x <= 1.21; x += 0.01) {
        const inside = inQuestion(x, y);
        if (inside && from === null) from = x;
        if (!inside && from !== null) { spans.push([from, x]); from = null; }
      }
      layers.push({ y, h, depth: halfDepth(y) * 2, spans });
    }
  }
  return layers;
}
