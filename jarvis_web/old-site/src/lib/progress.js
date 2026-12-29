import { useSyncExternalStore } from 'react';
import { ITEMS, byId, dayNumber } from '../data/index.js';

// Progress lives in this browser and, for signed-in people, in their own account.
// answers: id -> [choice, confidence 0-2]; days: day numbers when the daily was played.
const KEY = 'curiosity.progress';
const EMPTY = { answers: {}, days: [], name: '' };
let state = EMPTY;
let loaded = false;
const listeners = new Set();

export const CONFIDENCE = ['Wild guess', 'Fairly sure', 'Certain'];

function load() {
  if (loaded || typeof localStorage === 'undefined') return;
  loaded = true;
  try { state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* start fresh */ }
}
function commit(next) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
  listeners.forEach((l) => l());
}
export const getProgress = () => { load(); return state; };
export const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const useProgress = () => useSyncExternalStore(subscribe, getProgress, () => EMPTY);

export function recordAnswer(id, choice, confidence) {
  const s = getProgress();
  if (s.answers[id]) return; // the first guess is the honest one
  commit({ ...s, answers: { ...s.answers, [id]: [choice, confidence] } });
}
export function recordDaily(day = dayNumber()) {
  const s = getProgress();
  if (!s.days.includes(day)) commit({ ...s, days: [...s.days, day].sort((a, b) => a - b) });
}
export const setName = (name) => commit({ ...getProgress(), name });
export const resetProgress = () => commit(EMPTY);

export function streak(days, today = dayNumber()) {
  const set = new Set(days);
  let d = set.has(today) ? today : today - 1; // today still counts as open
  let n = 0;
  while (set.has(d)) { n++; d--; }
  return n;
}
export function bestStreak(days) {
  let best = 0;
  let run = 0;
  days.forEach((d, i) => { run = i && d === days[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}
/** For each confidence level: how many answers, and how many were right. */
export function calibration(answers) {
  const out = CONFIDENCE.map(() => ({ n: 0, right: 0 }));
  for (const [id, [c, conf]] of Object.entries(answers)) {
    if (!byId[id] || !out[conf]) continue;
    out[conf].n++;
    if (byId[id].a === c) out[conf].right++;
  }
  return out;
}

// ---- compact form for the account: one character per item, one bit per day ----
const CH = '.abcdefghijklmnop';
export function pack({ answers, days }) {
  const a = ITEMS.map((i) => (answers[i.id] ? CH[1 + answers[i.id][0] * 3 + answers[i.id][1]] : '.')).join('').replace(/\.+$/, '');
  const recent = days.slice(-400);
  const d0 = recent[0] ?? 0;
  const set = new Set(recent);
  const span = recent.length ? recent[recent.length - 1] - d0 + 1 : 0;
  let d = '';
  for (let i = 0; i < span; i += 4) d += [0, 1, 2, 3].reduce((v, b) => v | (set.has(d0 + i + b) ? 1 << b : 0), 0).toString(16);
  return { v: 1, a, d0, d };
}
export function unpack(p) {
  const answers = {};
  const days = [];
  if (p?.v !== 1) return { answers, days };
  [...(p.a || '')].forEach((ch, i) => { const k = CH.indexOf(ch) - 1; if (k >= 0 && ITEMS[i]) answers[ITEMS[i].id] = [Math.floor(k / 3), k % 3]; });
  [...(p.d || '')].forEach((h, i) => { for (let b = 0; b < 4; b++) if (parseInt(h, 16) & (1 << b)) days.push(p.d0 + i * 4 + b); });
  return { answers, days };
}
/** Joins progress from another device; guesses already made here win. */
export function mergeProgress(remote) {
  const s = getProgress();
  const r = unpack(remote);
  commit({ ...s, answers: { ...r.answers, ...s.answers }, days: [...new Set([...r.days, ...s.days])].sort((a, b) => a - b) });
}
