import { useSyncExternalStore } from 'react';
import { CHARGES, chargeById } from '../data/charges.js';

// Everything the site remembers about someone. It lives in this browser and, if they sign in, in their own account.
// seen: charge id -> day found. cases: day -> [experiments used, wrong accusations, solved].
const KEY = 'wonderbang.record';
const EMPTY = { v: 2, seen: {}, cases: {}, asked: [], name: '' };
let state = EMPTY;
let loaded = false;
const listeners = new Set();

function clean(o) {
  const num = (v) => (Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  if (o?.v !== 2) return EMPTY;
  return {
    v: 2,
    seen: Object.fromEntries(Object.entries(o.seen || {}).filter(([k]) => chargeById[k]).map(([k, d]) => [k, num(d)])),
    cases: Object.fromEntries(Object.entries(o.cases || {}).filter(([k, c]) => /^\d+$/.test(k) && Array.isArray(c)).slice(-400).map(([k, c]) => [k, [num(c[0]), num(c[1]), c[2] ? 1 : 0]])),
    asked: (Array.isArray(o.asked) ? o.asked : []).filter((q) => typeof q === 'string').slice(0, 12).map((q) => q.slice(0, 120)),
    name: String(o.name || '').slice(0, 20),
  };
}
function load() {
  if (loaded || typeof localStorage === 'undefined') return;
  loaded = true;
  try { state = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { /* start fresh */ }
}
function commit(next) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: keep it in memory */ }
  listeners.forEach((l) => l());
}
export const getRecord = () => { load(); return state; };
export const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const useRecord = () => useSyncExternalStore(subscribe, getRecord, () => EMPTY);

/** Returns true the first time. */
export function charge(id, day) {
  const s = getRecord();
  if (s.seen[id] !== undefined) return false;
  commit({ ...s, seen: { ...s.seen, [id]: day } });
  return true;
}
export function closeCase(day, tests, wrong, solved) { const s = getRecord(); if (!s.cases[day]) commit({ ...s, cases: { ...s.cases, [day]: [tests, wrong, solved ? 1 : 0] } }); }
export function remember(q) { const s = getRecord(); commit({ ...s, asked: [q, ...s.asked.filter((a) => a.toLowerCase() !== q.toLowerCase())].slice(0, 12) }); }
export const setName = (name) => commit({ ...getRecord(), name: name.slice(0, 20) });
export const resetRecord = () => commit(EMPTY);
export const pack = (s) => clean(s);
/** Joins the record from another device. The earliest sighting and the first attempt at a case win. */
export function merge(remote) {
  const s = getRecord(), r = clean(remote);
  const seen = { ...r.seen }; for (const [k, d] of Object.entries(s.seen)) seen[k] = Math.min(d, seen[k] ?? d);
  commit({ ...s, seen, cases: { ...s.cases, ...r.cases }, asked: [...new Set([...s.asked, ...r.asked])].slice(0, 12), name: s.name || r.name });
}
export function streak(cases, today) { let d = cases[today] ? today : today - 1, n = 0; while (cases[d]) { n++; d--; } return n; }
export function sentence(seen) { // the running joke on the poster
  const n = Object.keys(seen).length;
  return n === 0 ? 'Nothing. Yet.' : n < 5 ? 'Petty offences against physics' : n < 12 ? 'Repeated offences against physics' : n < 22 ? 'A spree of offences against physics' : n < CHARGES.length ? 'Being a menace to physics' : 'Absolutely everything';
}
