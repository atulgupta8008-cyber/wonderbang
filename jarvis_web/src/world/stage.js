// The one running town, shared by the home page and the daily case, and everything that happens around it:
// breaking and mending laws, noticing discoveries, printing the evening paper, asking the AI.
import { useSyncExternalStore } from 'react';
import { LAWS, NORMAL, brokenLaws } from '../data/laws.js';
import { CHARGES, chargeById } from '../data/charges.js';
import { closest, editionById, matchEdition } from '../data/editions.js';
import { dayNumber } from '../data/cases.js';
import { normalise, isNormal } from '../lib/recipe.js';
import { charge, remember } from '../lib/record.js';
import { play, setAir } from '../lib/sound.js';
import { createCoach, hopeless } from '../life/coach.js';
import { attempt, kin } from '../life/learn.js';
import { fits, pack, settle, unpack } from '../life/post.js';
import { mainInk } from '../life/paint.js';
import { birthPaper, nickname, whereAre } from '../data/creatures.js';
import { STARTERS } from '../data/starters.js';
import { thingFor, tidyThing } from '../lib/thing.js';
import { mentions, understand } from '../lib/sense.js';
import { AI } from '../brand.js';

const FRESH = { recipe: normalise(), active: null, broken: false, notes: [], paper: null, edition: null, typed: '', asking: false, error: '', unknown: '', rewinding: false, dark: true };
const HOME = { pets: [], card: null, pad: false }; // creatures outlive whatever happens to the town
let state = { ...FRESH, ...HOME, status: 'off' }; // off | loading | ready | failed
let town = null, run = 0, pokes = 0, noteId = 0, printed = false, sinceChange = 0, watch = 0, solo = false;
const listeners = new Set(), frames = new Set();
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };
const SERVER = { ...FRESH, ...HOME, status: 'off' };
export const useStage = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => SERVER);
export const getStage = () => state;
export const getTown = () => town;
if (import.meta.env?.DEV && typeof window !== 'undefined') window.wonderbang = () => town; // for poking at the town from the console
export const onFrame = (f) => { frames.add(f); return () => frames.delete(f); };

export async function boot(canvas, { calm, able }) {
  const mine = ++run;
  if (!able) { set({ status: 'failed' }); return; }
  set({ status: 'loading' });
  try {
    const { Town } = await import('./Town.js');
    if (mine !== run) return; // the page closed while this was downloading
    town = new Town(canvas, { calm, onSky: (c, light) => { const dark = !light; const s = document.documentElement.style; const hex = `#${c.getHexString()}`; if (hex !== boot.last) { boot.last = hex; s.setProperty('--sky', hex); } if (dark !== state.dark) set({ dark }); } });
    town.onPoke = (b) => { pokes++; play('poke'); if (solo) return; if (b.kind === 'block' || b.kind === 'roof') { if (!state.broken) set({ recipe: normalise({ pace: 1.0001 }), broken: true }); } if (pokes >= 10) found('poke'); };
    town.on((type, d) => { play(type, d); if (type === 'gone') sync(); if (type === 'eat') { found('feed'); note({ pet: d.c.id, title: '', text: `${zoo.get(d.c.id)?.name || 'It'} ate the ${d.b.thing.id}.` }); } });
    town.onPet = (c) => { play('pet'); if (!solo) openCard(c.id); };
    town.onLift = (h) => { play('lift'); if (!state.broken && !town.sim.normal) set({ recipe: normalise({ pace: 1.0001 }), broken: true }); if (!h.pet && (h.b.kind === 'block' || h.b.kind === 'roof')) found('house'); };
    town.onFrame = tick;
    if (!await town.start() || mine !== run) return;
    set({ status: 'ready' }); moveIn();
    if (boot.next) { const go = boot.next; boot.next = null; setTimeout(go, calm ? 200 : 2300); }
  } catch (e) { if (mine !== run) return; console.error(e); set({ status: 'failed' }); }
}
/** Runs now if the town is up, or as soon as it is. */
export const whenReady = (f) => { if (state.status === 'ready') f(); else boot.next = f; };
export function unboot() { run++; coach?.close(); coach = null; zoo.clear(); town?.dispose(); town = null; state = { ...FRESH, ...HOME, status: 'off' }; }

function tick(dt) {
  frames.forEach((f) => f(dt));
  setAir(town.sim.laws.air);
  minds(dt);
  if (solo || !state.broken || town.sim.rewinding) return;
  sinceChange += dt; watch += dt;
  if (watch < 0.2) return;
  watch = 0;
  const s = { sim: town.sim, laws: town.sim.laws, tele: town.sim.tele, lake: town.sim.lake, swing: town.sim.swing, state: town.sim.state, recipe: state.recipe, pokes, typed: state.typed, brokenCount: brokenLaws(town.sim.laws).length };
  for (const c of CHARGES) if (c.id !== 'case' && c.test(s)) found(c.id);
  if (state.notes.some((n) => n.until < town.age)) set({ notes: state.notes.filter((n) => n.until >= town.age) });
  if (!printed && sinceChange > 8.5 && (state.edition || brokenLaws(town.sim.laws).length)) print();
}
const shown = new Set(); // one note per discovery per visit, new or not
export function found(id) {
  if (shown.has(id)) return;
  shown.add(id);
  const c = chargeById[id], isNew = charge(id, dayNumber());
  note({ pin: c.pin, title: c.name, text: c.why, fresh: isNew });
  if (isNew) play('stamp');
}
function note(n) {
  const last = state.notes[state.notes.length - 1], narrow = window.innerWidth <= 900, before = state.notes[state.notes.length - 2], start = Math.max(town.age, last ? last.from + (narrow ? 5 : 1.8) : 0, narrow ? 0 : before?.until || 0); // one at a time on phones, two elsewhere
  set({ notes: [...state.notes.slice(-4), { id: ++noteId, from: start, until: start + (narrow ? 4.9 : 7.5), ...n }] });
}
function print() {
  printed = true;
  const edition = state.edition || closest(state.recipe);
  if (!edition) return;
  const t = town.sim.tele, L = town.sim.lake, facts = [];
  const add = (label, v) => facts.push([label, v]);
  if (t.lostPeople) add('Residents who have left town', t.lostPeople); else if (t.up > 3) add('Residents off the ground', t.up);
  if (t.skids) add(t.skids === 1 ? 'Car off the road' : 'Cars off the road', t.skids);
  if (t.top > 16 && !t.lostPeople) add('Highest anything got', `${Math.round(t.top)} m`);
  if (t.moved > 3) add('Bits of building out of place', t.moved);
  if (L.volume < 0.95) add('Lake remaining', `${Math.round(L.volume * 100)}%`);
  if (Math.abs(town.sim.state.temp - 18) > 6) add('Temperature', `${Math.round(town.sim.state.temp)}°C`);
  if (town.sim.duck.stuck) add('Ducks stuck', 1);
  if (!facts.length) add('Residents baffled', 22);
  set({ paper: { edition, photo: town.photo().toDataURL('image/jpeg', 0.86), facts: facts.slice(0, 3) } });
  play('paper');
}

function go(recipe, more = {}, keep = false) {
  if (!town || solo || town.sim.rewinding) return;
  const r = normalise(recipe);
  if (isNormal(r) && !keep) { fix(); return; }
  if (!state.broken) { shown.clear(); }
  sinceChange = 0; printed = false; town.star = town.car = null;
  town.sim.apply(r);
  set({ recipe: r, broken: true, paper: null, edition: null, error: '', ...more });
}
/** Break one law, or change how badly it's broken. */
export function setLaw(id, value, { crack = false } = {}) {
  if (crack) play('crack');
  const laws = { ...state.recipe.laws, [id]: value };
  // "Pull" is only visible once the ground lets go, so that switch does both.
  if (id === 'pull' && crack) laws.gravity = 0;
  go({ ...state.recipe, laws, events: [], drops: [] }, { active: id, typed: '' }, !crack); // sliding past normal shouldn't end the experiment
}
export function toggleLaw(id) {
  const law = LAWS.find((l) => l.id === id), v = state.recipe.laws[id];
  if (v === law.normal) { setLaw(id, law.breakTo, { crack: true }); return; }
  play('mend');
  const laws = { ...state.recipe.laws, [id]: law.normal }; if (id === 'pull') laws.gravity = NORMAL.gravity;
  go({ ...state.recipe, laws, events: [], drops: [] }, { active: null });
}
export const setActive = (id) => set({ active: id });
export function openEdition(id) { const e = editionById[id]; if (!e) return; closeCard(); play('crack'); go(e.recipe, { edition: e, active: null, typed: '' }); }
export const closePaper = () => set({ paper: null });
export function fix(then) {
  if (!town || !state.broken) { then?.(); return; }
  if (town.sim.rewinding) return;
  set({ rewinding: true, notes: [], paper: null, active: null });
  town.sim.rewind(() => { shown.clear(); set({ ...FRESH, dark: state.dark }); then?.(); });
}
/** Clears the way for something new: if the town is already broken, it rewinds first. */
export function restart(then) { if (state.broken) fix(then); else then(); }

const ERRORS = {
  no: 'The editor won’t print that one. Try a different “what if”.', length: 'Make it a little longer, like “What if the sea were jelly?”', slow: 'The town needs a minute to recover. Try again shortly.',
  off: 'The town can’t picture that one. Try “What if it rained pianos?”, or draw it yourself.', failed: 'The town can’t picture that one right now. Try “What if it rained pianos?”, or draw it yourself.',
};
let turn = 0;
/** Does something the town understood by itself. Says whether there was anything to do. */
function obey(s, q) {
  if (!s) return false;
  if (s.thing) { set({ error: '', unknown: '' }); dropIn(s.thing, s.count, s); found('whatif'); return true; }
  restart(() => { if (s.edition) { openEdition(s.edition); return; } closeCard(); play('crack'); go(s.recipe, { active: null, typed: q }); note({ pin: s.pin, title: s.title, text: s.text }); });
  return true;
}
export async function ask(text) {
  const q = text.trim().replace(/\s+/g, ' ').slice(0, 120), mine = ++turn;
  const known = thingFor(q); if (known) { dropIn(known.thing, known.count); return; } // the town can make this one by itself
  if (q.length < 3) { set({ error: ERRORS.length }); return; }
  if (obey(understand(q), q)) return;
  set({ asking: true, error: '', unknown: '' });
  if (!/\b(what|if|were|was|would|could|no|without|everyone|everything|every)\b/i.test(q) && q.split(' ').length < 6) { // just a word: ask the AI to build one
    let made = { error: 'off' }; if (AI) try { const r = await fetch(`/api/what-if?make=${encodeURIComponent(q)}`); made = await r.json(); } catch { made = { error: 'failed' }; }
    if (mine !== turn || !town || solo) { set({ asking: false }); return; }
    const thing = tidyThing(made.thing); set({ asking: false });
    if (thing) dropIn(thing, 1); else set({ error: made.error === 'no' || made.error === 'slow' ? ERRORS[made.error] : '', unknown: made.error === 'no' || made.error === 'slow' ? '' : q });
    return;
  }
  let out = { error: 'off' };
  if (AI) try { const r = await fetch(`/api/what-if?q=${encodeURIComponent(q)}`); out = await r.json(); } catch { out = { error: 'failed' }; }
  if (mine !== turn || !town) return;
  if (solo) { set({ asking: false }); return; } // they've gone to work on a case instead
  // No AI today? Most questions are close to something the town has already been through.
  const near = (out.error === 'off' || out.error === 'failed') && matchEdition(q);
  if (near) { set({ asking: false }); restart(() => openEdition(near)); return; }
  if (out.error === 'off' || out.error === 'failed') { set({ asking: false }); if (obey(mentions(q), q)) return; }
  if (out.error || !out.paper) { set({ asking: false, error: ERRORS[out.error] || ERRORS.failed }); return; }
  remember(q); closeCard();
  restart(() => {
    play('crack');
    go(out.recipe, { asking: false, typed: q, active: null, edition: { ...out.paper, q, ai: true } });
    (out.notes || []).forEach((n) => note({ pin: n.on, title: '', text: n.text }));
  });
}

// ---- detective mode: the page runs the town itself --------------------------------------------------
export function enterCase(laws) { solo = true; quiet(); set({ ...FRESH, dark: state.dark }); shown.clear(); town.sim.reset(); town.sim.apply({ laws }); town.sort(); }
export function leaveCase() { solo = false; if (!town) return; town.life.away = false; if (!town.sim.normal && !town.sim.rewinding) town.sim.reset(); town.sort(); set({ ...FRESH, dark: state.dark }); }
export function healCase(laws, done) { if (laws) town.sim.apply({ laws }); else town.sim.rewind(done); }

// ---- anything you can name ------------------------------------------------------------------------------
export function dropIn(thing, count = 1, say = {}) {
  if (!town || solo || town.sim.rewinding) return;
  play('pet'); town.drop(thing, count); sinceChange = 0;
  if (!state.broken) { shown.clear(); printed = false; }
  set({ broken: true, error: '', unknown: '', ...(state.broken ? {} : { recipe: normalise({ pace: 1.0001 }) }) });
  if (thing.id === 'black hole') found('hole');
  if (say.text || thing.fact) note({ latest: true, title: say.title || thing.names[0][0].toUpperCase() + thing.names[0].slice(1), text: say.text || thing.fact });
}

// ---- creatures: drawn by people, taught by nobody ---------------------------------------------------------
const zoo = new Map(), MOST = 5, KEEP = 'wonderbang.creatures', NORMALLY = kin(NORMAL), films = new Set(); let coach = null, since = 0;
export const onFilm = (f) => { films.add(f); return () => films.delete(f); };
export const planOf = (id) => { const z = zoo.get(id); return z && { plan: z.pet.plan, corners: z.pet.c.corners }; };
const sync = () => set({ pets: [...zoo.values()].map((z) => ({ id: z.id, name: z.name, status: z.pet.c.gone ? 'gone' : z.status, tries: z.tries, speed: z.speed, curve: z.curve, ink: z.ink, where: z.where, first: z.first, guest: z.guest, taught: z.taught, copes: z.copes, drawing: z.drawing })) });
const save = () => { try { localStorage.setItem(KEEP, JSON.stringify([...zoo.values()].filter((z) => z.first && !z.starter).map(codeOf))); } catch { /* private window: they live as long as the tab does */ } };
const codeOf = (z) => pack({ drawing: z.drawing, name: z.name, brain: z.brains[NORMALLY] });
/** The whole creature as a link. Nothing is uploaded: the drawing and everything it learned are in the address. */
export const linkTo = (id) => `${window.location.origin}/play#pet=${codeOf(zoo.get(id))}`;

function moveIn() { // whoever lived here last time still does
  let mine = []; try { mine = JSON.parse(localStorage.getItem(KEEP) || '[]').map(unpack).filter(Boolean).slice(0, MOST); } catch { /* start fresh */ }
  if (mine.length) mine.forEach((m) => hatch(m, { quick: true })); else STARTERS.forEach((code) => { const s = unpack(code); if (s) hatch(s, { quick: true, starter: true }); });
}
/** Brings a drawing to life. Returns its number, or null if there wasn't enough of it. */
export function hatch({ drawing, name = '', brain = null }, { quick = false, starter = false, guest = false } = {}) {
  if (!town) return null;
  const kept = settle({ drawing, name: name || nickname([...zoo.values()].map((z) => z.name)), brain }); if (!kept) return null;
  const same = guest && [...zoo.values()].find((z) => pack({ drawing: z.drawing }) === pack({ drawing: kept.drawing })); if (same) return same.id; // it already lives here
  const pet = town.adopt(kept.drawing, { quick }); if (!pet) return null;
  if (!quick) for (const z of [...zoo.values()]) if (z.starter || zoo.size >= MOST) { if (z.starter || z === zoo.values().next().value) { if (!z.starter) note({ title: `${z.name} has moved out`, text: 'Only five can live here at once. Send one to a friend and it lives there too.' }); letGo(z.id); } }
  const known = fits(kept.brain, pet.plan), id = pet.c.id;
  const z = { id, name: kept.name, drawing: kept.drawing, pet, ink: mainInk(kept.drawing).ink, status: known ? 'walking' : 'born', tries: 0, speed: 0, curve: [], brains: known ? { [NORMALLY]: kept.brain } : {}, speeds: {}, count: {}, key: '', where: '', first: known, starter, guest, stop: null };
  zoo.set(id, z); since = quick ? 1.2 : -1.2; if (known) { pet.c.body.brain = kept.brain; z.speeds[NORMALLY] = pace(z, kept.brain, NORMAL); z.speed = z.speeds[NORMALLY]; if (kin(town.sim.laws) === NORMALLY) z.key = NORMALLY; }
  sync(); if (known && !starter) save();
  return id;
}
/** Real speed in metres a second, measured over ten seconds in a town of its own. */
function pace(z, brain, laws) { let x = 0; attempt(z.pet.plan, brain, laws, 8, (b, i) => { if (i === 120) x = b.mid[0]; if (i === 479) x = (b.mid[0] - x) / 5.98; }); return Math.max(0, x); }
function minds(dt) { // when the laws change, everyone has to work out how to move all over again
  if (solo || !zoo.size || town.sim.rewinding) return;
  const key = kin(town.sim.laws); if (key !== minds.key) { minds.key = key; since = Math.min(since, 0); }
  since += dt; if (since < 1.1) return;
  for (const z of zoo.values()) if (z.key !== key) study(z, key);
}
function study(z, key) {
  const { gravity, air, grip, bounce } = town.sim.laws, laws = { gravity, air, grip, bounce }, { body } = z.pet.c;
  z.stop?.(); z.stop = null; z.pet.c.limp = false; z.key = key; z.where = whereAre(town.sim.laws);
  if (gravity < 0 || hopeless(laws)) { z.status = 'helpless'; z.pet.c.limp = true; sync(); return; }
  const home = z.brains[NORMALLY] || null;
  if (z.brains[key]) { body.brain = z.brains[key]; z.speed = z.speeds[key]; z.taught = z.count[key] || 0; z.status = 'walking'; sync(); return; }
  z.copes = home && key !== NORMALLY && attempt(z.pet.plan, home, laws) > 1.1 ? pace(z, home, laws) : 0; if (z.copes) body.brain = home; // the old way still works, so it keeps walking while it looks for a better one
  Object.assign(z, { status: 'learning', tries: 0, curve: [], speed: z.copes }); sync();
  coach ||= createCoach();
  z.stop = coach.train({ id: z.id, plan: z.pet.plan, laws, from: home,
    film: (f) => films.forEach((g) => g(z.id, f)), tick: () => { z.tries++; const t = performance.now(); if (t - (z.shown || 0) > 90) { z.shown = t; sync(); } },
    progress: ({ tries, speed, brain }) => { if (!zoo.has(z.id)) return; body.brain = brain; z.tries = Math.max(z.tries, tries); z.speed = Math.max(0, speed); z.curve = [...z.curve, Math.max(0, speed)]; sync(); },
    end: (how) => { z.stop = null; if (!zoo.has(z.id)) return; if (how !== 'done') { z.status = 'stuck'; sync(); return; } z.brains[key] = body.brain; z.speeds[key] = pace(z, body.brain, laws); z.speed = z.speeds[key]; z.status = 'walking'; z.taught = z.count[key] = z.tries; if (!z.first && key === NORMALLY) { z.first = true; if (!z.guest) announce(z); found('alive'); } else if (key !== NORMALLY) found(laws.air > 300 ? 'paddle' : 'relearn'); sync(); save(); play('solved'); } });
}
function announce(z) { // a birth in the family, so naturally it's in the paper
  setTimeout(() => { if (!town || solo || !zoo.has(z.id) || state.paper || town.sim.rewinding) return; printed = true; set({ paper: { edition: { ...birthPaper(z.name, z.tries, z.speed), pet: z.id }, photo: town.photo().toDataURL('image/jpeg', 0.86), facts: [['Tries it took', z.tries.toLocaleString('en')], ['Metres a second', z.speed.toFixed(1)], ['Lessons given', 0]] } }); play('paper'); }, 2600);
}
export function openCard(id) { if (!zoo.has(id)) return; set({ card: id }); if (town) { town.follow = id; } }
export function closeCard() { set({ card: null }); if (town) { town.follow = null; town.focus = null; } }
export function rename(id, name) { const z = zoo.get(id); if (!z) return; z.name = name.replace(/[\p{C}<>]/gu, '').slice(0, 18); sync(); if (z.first) save(); }
export function letGo(id) { const z = zoo.get(id); if (!z) return; z.stop?.(); coach?.forget(id); zoo.delete(id); town?.release(id); if (state.card === id) closeCard(); sync(); save(); }
export const setPad = (pad) => set({ pad });
function quiet() { if (town) { town.life.away = true; town.follow = town.focus = null; } for (const z of zoo.values()) { z.stop?.(); z.stop = null; if (z.status === 'learning') z.key = ''; } state = { ...state, card: null, pad: false }; }
export const portrait = () => town.photo(1, 1000).toDataURL('image/jpeg', 0.9);
