// The eight laws you can break. marks are the labelled stops on each dial, in order.
// normal = everyday Earth. breakTo = where one tap sends it.
export const LAWS = [
  { id: 'gravity', name: 'Gravity', normal: 1, breakTo: 0, marks: [[-1, 'Upside down'], [0, 'None'], [0.165, 'Moon'], [0.38, 'Mars'], [1, 'Earth'], [2.53, 'Jupiter']] },
  { id: 'grip', name: 'Friction', normal: 1, breakTo: 0, marks: [[0, 'None'], [0.1, 'Ice'], [1, 'Normal'], [3, 'Sticky']] },
  { id: 'air', name: 'Air', normal: 1, breakTo: 0, marks: [[0, 'None'], [1, 'Normal'], [54, 'Venus'], [800, 'Thick as water']] },
  { id: 'bounce', name: 'Bounce', normal: 0, breakTo: 1, marks: [[0, 'Normal'], [0.6, 'Rubber'], [1, 'Never stops']] },
  { id: 'heat', name: 'Heat', normal: 18, breakTo: 120, marks: [[-180, 'Titan'], [-30, 'Deep freeze'], [18, 'Normal'], [57, 'Hottest day ever'], [120, 'Boiling'], [464, 'Venus']] },
  { id: 'sun', name: 'Sunlight', normal: 1, breakTo: 0, marks: [[0, 'Out'], [0.1, 'Dim'], [1, 'Normal']] },
  { id: 'pull', name: 'Pull', normal: 0, breakTo: 1, marks: [[0, 'Normal'], [0.4, 'Clingy'], [1, 'Planet maker']] },
  { id: 'spin', name: 'Spin', normal: 0, breakTo: 1, marks: [[0, 'Normal'], [0.6, 'Fast'], [1, 'Fairground']] },
];
export const lawById = Object.fromEntries(LAWS.map((l) => [l.id, l]));
export const NORMAL = Object.fromEntries(LAWS.map((l) => [l.id, l.normal]));
export const rangeOf = (l) => [l.marks[0][0], l.marks[l.marks.length - 1][0]];

/** Dial position (0 to 1) for a value: the marks are evenly spaced, so tiny and huge values both fit. */
export function toDial(law, v) {
  const m = law.marks;
  const n = m.length - 1;
  if (v <= m[0][0]) return 0;
  for (let i = 0; i < n; i++) if (v <= m[i + 1][0]) return (i + (v - m[i][0]) / (m[i + 1][0] - m[i][0])) / n;
  return 1;
}
export function fromDial(law, p) {
  const m = law.marks;
  const x = Math.min(1, Math.max(0, p)) * (m.length - 1);
  const i = Math.min(m.length - 2, Math.floor(x));
  return m[i][0] + (m[i + 1][0] - m[i][0]) * (x - i);
}
export const isBroken = (law, v) => Math.abs(v - law.normal) > 1e-6;
export const brokenLaws = (laws) => LAWS.filter((l) => isBroken(l, laws[l.id]));
/** The label under a dial: the nearest mark, or how it compares with normal. */
export function describe(law, v) {
  const hit = law.marks.find(([m]) => Math.abs(m - v) < Math.max(0.004, Math.abs(m) * 0.02));
  if (hit) return hit[1];
  if (law.id === 'heat') return `${Math.round(v)}°C`;
  if (law.normal === 0) return `${Math.round(v * 100)}%`;
  return v < 10 ? `${(v / law.normal).toFixed(2)}× normal` : `${Math.round(v)}× normal`;
}
