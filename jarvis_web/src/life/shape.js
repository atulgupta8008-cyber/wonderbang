// Turns a drawing into a body: a silhouette, a lattice of soft cells inside it, and the muscles that run through them.
// A drawing is { strokes: [{ c: ink, w: width, p: [x, y, x, y…] }], eyes: [[x, y]…] } on a 1000 by 1000 sheet, y downwards.
export const SHEET = 1000;
export const G = 125; // the sheet is looked at as a 125 by 125 grid
const U = SHEET / G;
const LONG = 7; // metres, the longest side of a finished creature

/** Which grid squares have ink, which are enclosed by it, and which ink encloses them. */
export function look(strokes) {
  const ink = new Int8Array(G * G).fill(-1), at = (x, y) => y * G + x;
  strokes.forEach((s) => {
    const r = Math.max(s.w / 2, U * 1.2) / U, n = s.p.length / 2;
    for (let i = 0; i < Math.max(1, n - 1); i++) {
      const ax = s.p[i * 2] / U, ay = s.p[i * 2 + 1] / U, bx = n > 1 ? s.p[i * 2 + 2] / U : ax, by = n > 1 ? s.p[i * 2 + 3] / U : ay, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y <= Math.min(G - 1, Math.ceil(Math.max(ay, by) + r)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= Math.min(G - 1, Math.ceil(Math.max(ax, bx) + r)); x++) {
        const px = x + 0.5, py = y + 0.5, t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / l2));
        if ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2 <= r * r) ink[at(x, y)] = s.c;
      }
    }
  });
  // Flood in from the edges. Whatever the flood can't reach is inside something.
  const seen = new Uint8Array(G * G), stack = [];
  const visit = (x, y) => { if (x >= 0 && y >= 0 && x < G && y < G && !seen[at(x, y)] && ink[at(x, y)] < 0) { seen[at(x, y)] = 1; stack.push(x, y); } };
  for (let i = 0; i < G; i++) { visit(i, 0); visit(i, G - 1); visit(0, i); visit(G - 1, i); }
  while (stack.length) { const y = stack.pop(), x = stack.pop(); visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1); }
  const fill = new Int8Array(G * G).fill(-1), mask = new Uint8Array(G * G);
  for (let i = 0; i < G * G; i++) mask[i] = ink[i] >= 0 || !seen[i] ? 1 : 0;
  for (let i = 0; i < G * G; i++) { // each enclosed patch takes the colour of most of the ink around it
    if (seen[i] || ink[i] >= 0 || fill[i] >= 0) continue;
    const patch = [i], votes = {}; fill[i] = 99;
    for (let k = 0; k < patch.length; k++) for (const d of [1, -1, G, -G]) { const j = patch[k] + d; if (ink[j] >= 0) votes[ink[j]] = (votes[ink[j]] || 0) + 1; else if (fill[j] < 0 && !seen[j]) { fill[j] = 99; patch.push(j); } }
    const c = +Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0] || 0;
    for (const j of patch) fill[j] = c;
  }
  return { ink, fill, mask };
}

/** Loose pieces get joined to the biggest one by a short bridge, so nothing anyone draws is thrown away. */
function join(mask) {
  for (let guard = 0; guard < 24; guard++) {
    const id = new Int16Array(G * G), parts = [];
    for (let i = 0; i < G * G; i++) {
      if (!mask[i] || id[i]) continue;
      const list = [i]; id[i] = parts.length + 1;
      for (let k = 0; k < list.length; k++) { const x = list[k] % G; for (const d of [1, -1, G, -G]) { const j = list[k] + d; if (j < 0 || j >= G * G || (d === 1 && x === G - 1) || (d === -1 && x === 0)) continue; if (mask[j] && !id[j]) { id[j] = parts.length + 1; list.push(j); } } }
      parts.push(list);
    }
    if (parts.length < 2) return parts[0]?.length || 0;
    parts.sort((a, b) => b.length - a.length);
    const rim = (l) => l.filter((i) => !mask[i + 1] || !mask[i - 1] || !mask[i + G] || !mask[i - G]);
    const A = rim(parts[0]), B = rim(parts[1]); let best = 1e9, p = 0, q = 0;
    for (const a of A) for (const b of B) { const d = (a % G - b % G) ** 2 + (Math.floor(a / G) - Math.floor(b / G)) ** 2; if (d < best) { best = d; p = a; q = b; } }
    if (parts[1].length < 14) { for (const i of parts[1]) mask[i] = 0; continue; } // a speck, not a limb
    const ax = p % G, ay = Math.floor(p / G), bx = q % G, by = Math.floor(q / G), n = Math.ceil(Math.sqrt(best)) + 1;
    for (let i = 0; i <= n; i++) for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const x = Math.round(ax + (bx - ax) * i / n) + u, y = Math.round(ay + (by - ay) * i / n) + v; if (x > 0 && y > 0 && x < G - 1 && y < G - 1) mask[y * G + x] = 1; }
  }
  return 0;
}
/** How far each square is from the edge of the body, in squares. */
export function depths(mask) {
  const d = new Float32Array(G * G), S = Math.SQRT2;
  for (let i = 0; i < G * G; i++) d[i] = mask[i] ? 1e6 : 0;
  const pass = (y0, y1, sy, x0, x1, sx) => { for (let y = y0; y !== y1; y += sy) for (let x = x0; x !== x1; x += sx) { const i = y * G + x; if (!d[i]) continue; const get = (a, b, c) => (a < 0 || b < 0 || a >= G || b >= G ? c : d[b * G + a] + c); d[i] = Math.min(d[i], get(x - sx, y, 1), get(x, y - sy, 1), get(x - sx, y - sy, S), get(x + sx, y - sy, S)); } };
  pass(0, G, 1, 0, G, 1); pass(G - 1, -1, -1, G - 1, -1, -1);
  return d;
}

/** Everything the physics and the learning need to know. Returns null if there's hardly anything there. */
export function makeShape(drawing) {
  const { mask } = look(drawing.strokes);
  if (join(mask) < 60) return null;
  const deep = depths(mask);
  let x0 = G, x1 = 0, y0 = G, y1 = 0, area = 0, mx = 0, thick = 0;
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (mask[y * G + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); area++; mx += x + 0.5; thick = Math.max(thick, deep[y * G + x]); }
  mx /= area;
  // The eyes decide which way is forwards. No eyes? It gets one, high up and towards the right.
  let eyes = (drawing.eyes || []).map(([x, y]) => [x / U, y / U]);
  if (!eyes.length) { let best = -1e9, e; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const d = deep[y * G + x]; if (d < 1.5) continue; const s = Math.min(d, 7) * 1.6 + ((x - x0) / (x1 - x0)) * 9 - ((y - y0) / (y1 - y0)) * 15; if (s > best) { best = s; e = [x + 0.5, y + 0.5]; } } eyes = [e]; }
  const ex = eyes.reduce((s, e) => s + e[0], 0) / eyes.length, flip = ex < mx - (x1 - x0) * 0.04 ? -1 : 1;
  const span = Math.max(x1 - x0, y1 - y0), unit = LONG / span; // metres per square
  // The lattice: about ten cells along the longest side, fewer for chunky drawings.
  const want = Math.min(11, Math.max(5, Math.sqrt(48 / (area / (span * span))))), size = span / want;
  const nx = Math.max(1, Math.round((x1 - x0) / size)), ny = Math.max(1, Math.round((y1 - y0) / size)), sx = (x1 - x0) / nx, sy = (y1 - y0) / ny;
  const on = new Uint8Array(nx * ny), cover = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let c = 0, n = 0;
    for (let y = Math.floor(y0 + j * sy); y < y0 + (j + 1) * sy; y++) for (let x = Math.floor(x0 + i * sx); x < x0 + (i + 1) * sx; x++) { n++; c += mask[Math.min(G - 1, y) * G + Math.min(G - 1, x)]; }
    cover[j * nx + i] = c / n; on[j * nx + i] = c / n > 0.3 ? 1 : 0;
  }
  const ok = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && on[j * nx + i];
  for (let pass = 0; pass < 2; pass++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { // cells that only touch at a corner get a third one to hold on to
    const a = ok(i, j), b = ok(i + 1, j), c = ok(i, j + 1), d = ok(i + 1, j + 1);
    if (a && d && !b && !c) on[cover[j * nx + i + 1] >= cover[(j + 1) * nx + i] ? j * nx + i + 1 : (j + 1) * nx + i] = 1;
    if (b && c && !a && !d) on[cover[j * nx + i] >= cover[(j + 1) * nx + i + 1] ? j * nx + i : (j + 1) * nx + i + 1] = 1;
  }
  for (let guard = 0; guard < 40; guard++) { // and the whole lattice has to hang together
    const id = new Int16Array(nx * ny); let n = 0; const sizes = [];
    for (let s = 0; s < nx * ny; s++) { if (!on[s] || id[s]) continue; id[s] = ++n; const q = [s]; for (let k = 0; k < q.length; k++) { const i = q[k] % nx, j = Math.floor(q[k] / nx); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ok(i + a, j + b) && !id[(j + b) * nx + i + a]) { id[(j + b) * nx + i + a] = n; q.push((j + b) * nx + i + a); } } sizes.push(q.length); }
    if (n <= 1) break;
    let best = -1, pick = -1;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!ok(i, j) && cover[j * nx + i] > best && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ok(i + a, j + b))) { best = cover[j * nx + i]; pick = j * nx + i; }
    if (pick < 0) break; on[pick] = 1;
  }
  const cells = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (ok(i, j)) cells.push([flip > 0 ? i : nx - 1 - i, ny - 1 - j]); // from here on: x forwards, y up
  const w = sx * unit, h = sy * unit, z = Math.min(1.35, Math.max(0.62, thick * unit * 0.72)); // half the depth
  const toBody = (x, y) => [(flip > 0 ? x - x0 : x1 - x) * unit, (y1 - y) * unit];
  return { cells, nx, ny, w, h, z, flip, unit, box: [x0, y0, x1, y1], eyes: eyes.map(([x, y]) => toBody(x, y)), long: LONG, mask, deep, toBody };
}

/** Sorts the cells into muscles: neighbours that work together. */
export function muscles(cells, w, h) {
  const K = Math.min(10, Math.max(3, Math.round(cells.length / 5))), pts = cells.map(([i, j]) => [(i + 0.5) * w, (j + 0.5) * h]);
  const seeds = [pts.reduce((a, b) => (b[1] < a[1] || (b[1] === a[1] && b[0] < a[0]) ? b : a))]; // start at a foot, then always the furthest cell from the rest
  while (seeds.length < K) { let far = -1, p = null; for (const q of pts) { const d = Math.min(...seeds.map((s) => (s[0] - q[0]) ** 2 + (s[1] - q[1]) ** 2)); if (d > far) { far = d; p = q; } } seeds.push(p); }
  let group = [], mid = seeds.map((s) => s.slice());
  for (let r = 0; r < 6; r++) {
    group = pts.map((q) => { let b = 0, bd = 1e9; mid.forEach((s, k) => { const d = (s[0] - q[0]) ** 2 + (s[1] - q[1]) ** 2; if (d < bd) { bd = d; b = k; } }); return b; });
    mid = mid.map((s, k) => { const m = pts.filter((_, i) => group[i] === k); return m.length ? [m.reduce((a, q) => a + q[0], 0) / m.length, m.reduce((a, q) => a + q[1], 0) / m.length] : s; });
  }
  return { group, mid, K };
}
