import { useEffect, useRef, useState } from 'react';
import { EDITIONS } from '../data/editions.js';
import { canUse3D } from '../lib/device.js';
import { hush } from '../lib/sound.js';
import { Link, navigate } from '../lib/router.jsx';
import Icon from '../ui/icons.jsx';

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const px = (el) => el.getBoundingClientRect();
// What you read while the planet misbehaves. tone: is the sky light or dark behind the words?
const SCENES = [
  { id: 'spin', tone: 'night', title: 'Give it a spin.', text: 'This is Toy Town. Drag it round. Poke the ground and see who jumps.' },
  { id: 'gravity', tone: 'pink', title: 'Switch off gravity.', text: 'Up go the cows. Then the cars. Then the skyscrapers, which nobody thought to nail down.', to: '/town?break=no-gravity', go: 'Do this to a town' },
  { id: 'sun', tone: 'dark', title: 'Put out the Sun.', text: 'On Earth, it would be eight minutes before anyone noticed.', to: '/town?break=sun-out', go: 'Turn the lights off' },
  { id: 'duck', tone: 'orange', title: 'Ask for a bigger duck.', text: 'Type what you want and it lands in the town. Nobody checks whether it’s a good idea.', to: '/town?q=giant%20duck', go: 'Release the duck' },
  { id: 'hungry', tone: 'yellow', title: 'Draw something hungry.', text: 'Your scribble gets up and runs. It starts with apples. It doesn’t stop at houses.', to: '/play', go: 'Draw yours' },
];
const DOORS = [
  { to: '/play', title: 'Eat a planet', text: 'Draw anything. Be it. Finish everything on your plate.' },
  { to: '/town', title: 'Break a town', text: 'Eight laws of physics, and a switch for each.' },
  { to: '/case', title: 'Solve a case', text: 'A new one every day. Which law got broken?' },
  { to: '/what-if', title: 'Read the damage', text: `${EDITIONS.length} disasters, and what would really happen.` },
];
const TONES = ['blue', ...SCENES.map((s) => (s.tone === 'night' ? 'blue' : s.tone)), 'pink', 'blue'];
const DARK = new Set(['blue', 'dark']);
const ease = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));

export default function Landing() {
  const root = useRef(), canvas = useRef(), scene = useRef(), [status, setStatus] = useState('loading');
  useEffect(() => {
    let gone = false; const calm = isCalm(), page = root.current, parts = [...page.querySelectorAll(':scope > section')], words = parts.map((p) => p.querySelector('.words')), cells = [...page.querySelectorAll('.door i')];
    let tops = []; const measure = () => { const y = window.scrollY; tops = parts.map((p) => px(p).top + y); };
    const scroll = () => { const y = window.scrollY; let i = 0; while (i < tops.length - 2 && y >= tops[i + 1]) i++; return Math.min(tops.length - 1, Math.max(0, i + (y - tops[i]) / (tops[i + 1] - tops[i]))); };
    const room = () => { const intro = px(words[0]), y = window.scrollY, h = window.innerHeight; return { top: 70, bottom: Math.max(0, h - (intro.top + y)) + 14, width: window.innerWidth }; };
    const slots = () => cells.map((c) => { const r = px(c); return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.width, r.height) }; });
    let tone = ''; const paint = (s) => {
      const now = TONES[Math.min(7, Math.floor(s + (s > 5.5 ? 0.02 : 0.3)))] || 'blue', t = s > 6.02 && s < 6.7 ? 'pink' : s >= 6.7 ? 'blue' : now; if (t !== tone) { tone = t; document.documentElement.dataset.tone = t; document.documentElement.dataset.ink = DARK.has(t) ? 'white' : 'night'; }
      words.forEach((el, i) => { if (!el) return; const v = calm ? (Math.round(s) === i ? 1 : 0) : i === 0 ? 1 - ease(s, 0.06, 0.34) : i === 7 ? ease(s, 6.72, 6.9) : ease(s, i - 0.26, i - 0.06) * (1 - ease(s, i + 0.46, i + 0.62)); if (el.dataset.v !== v.toFixed(2)) { el.dataset.v = v.toFixed(2); el.style.opacity = v; el.classList.toggle('away', v < 0.3); } });
    };
    const fail = () => { if (!gone) setStatus('failed'); };
    const found = (e) => { const i = words.findIndex((w) => w?.contains(e.target)); if (i >= 0 && e.target.matches(':focus-visible') && words[i].style.opacity < 0.9 && scene.current) window.scrollTo(0, tops[i] + (i && i < 7 ? 4 : 0)); }; page.addEventListener('focusin', found); // tabbing to a link takes you to its scene
    measure(); window.addEventListener('resize', measure); const seen = new ResizeObserver(measure); seen.observe(page); const quiet = () => hush(document.hidden); document.addEventListener('visibilitychange', quiet); hush(false);
    if (!canUse3D({ allowReduced: true })) fail(); else Promise.all([import('../landing/Scene.js'), document.fonts?.ready]).then(([{ Scene }]) => { if (gone) return; measure(); scene.current = new Scene(canvas.current, { calm, scroll, room, slots }); scene.current.onFrame = paint; setStatus('ready'); if (import.meta.env.DEV) window.wonderscene = scene.current; }).catch((e) => { console.error(e); fail(); });
    return () => { gone = true; scene.current?.dispose(); scene.current = null; seen.disconnect(); window.removeEventListener('resize', measure); document.removeEventListener('visibilitychange', quiet); delete document.documentElement.dataset.tone; delete document.documentElement.dataset.ink; };
  }, []);
  useEffect(() => { // creatures sent to a friend used to arrive here
    const m = window.location.hash.match(/^#pet=[\w-]+$/); if (m) { window.history.replaceState(null, '', `/play${m[0]}`); window.dispatchEvent(new PopStateEvent('popstate')); }
  }, []);
  const onward = () => root.current.children[2].scrollIntoView({ behavior: isCalm() ? 'auto' : 'smooth' });
  const hot = (i) => () => { if (scene.current) scene.current.hot = i; };
  const enter = (i, to) => (e) => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !scene.current) return; e.preventDefault(); scene.current.enter(i, () => navigate(to)); };
  return (
    <div className={`landing is-${status}`} ref={root}>
      <div className="space" aria-hidden="true"><canvas ref={canvas} /></div>
      <section className="intro">
        <h1 className="name"><span>Wonder</span><span>bang</span></h1>
        <div className="words">
          <p>Tiny planets with real physics. You can break all of it.</p>
          <div className="row"><Link to="/play" className="btn big-btn">Play</Link><button className="btn plain big-btn" onClick={onward}>Fly in<Icon name="gravity" size={22} /></button></div>
        </div>
      </section>
      {SCENES.map((s) => (
        <section key={s.id} className={`scene ${s.id}`} data-tone={s.tone}>
          <div className="pane"><div className="words"><h2>{s.title}</h2><p>{s.text}</p>{s.to && <Link to={s.to} className="btn">{s.go}<Icon name="go" size={20} /></Link>}</div></div>
        </section>
      ))}
      <section className="scene boom" aria-hidden="true" />
      <section className="doors">
        <div className="words">
          <h2>Every bang makes new planets.</h2>
          <ul>{DOORS.map((d, i) => <li key={d.to}><Link to={d.to} className="door" onClick={enter(i, d.to)} onPointerEnter={hot(i)} onPointerLeave={hot(-1)} onFocus={hot(i)} onBlur={hot(-1)}><i /><strong>{d.title}</strong><span>{d.text}</span></Link></li>)}</ul>
        </div>
      </section>
    </div>
  );
}
