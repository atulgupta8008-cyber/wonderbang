import { EXPERIMENTS } from './experiments.js';
import { QUESTIONS } from './questions.js';

export { EXPERIMENTS, QUESTIONS };
export const experimentPath = (id) => `/lab/${id}`;
export const questionPath = (id) => `/q/${id}`;
export const isExperiment = (id) => EXPERIMENTS.some((e) => e.id === id);
export const pathOf = (id) => (isExperiment(id) ? experimentPath(id) : questionPath(id));
// Order matters: saved progress is stored by position (experiments first, then questions).
export const ITEMS = [...EXPERIMENTS, ...QUESTIONS];
export const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

// ---- daily question ----
const DAY = 86400000;
const START = Date.UTC(2026, 11, 28) / DAY; // question number 1
/** Whole days since 1970 for the reader's own calendar date. */
export const dayNumber = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
export const dailyNumber = (day) => day - START + 1;
/** Steps through the bank so neighbours differ in topic; every question appears once per cycle. */
export function dailyQuestion(day) {
  const n = QUESTIONS.length;
  let step = 17;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  while (gcd(step, n) !== 1) step += 2;
  return QUESTIONS[((((day - START) * step) % n) + n) % n];
}
