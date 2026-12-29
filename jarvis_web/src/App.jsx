import { useEffect, useRef, useState } from 'react';
import { RouterProvider, usePath, Link } from './lib/router.jsx';
import { AuthProvider } from './auth/auth.jsx';
import { metaFor } from './lib/seo.js';
import { useRecord } from './lib/record.js';
import { canUse3D } from './lib/device.js';
import { arm, hush, setSound, soundOn } from './lib/sound.js';
import { boot, getTown, unboot, useStage } from './world/stage.js';
import { dayNumber } from './data/cases.js';
import { editionById } from './data/editions.js';
import Logo from './ui/Logo.jsx';
import Icon from './ui/icons.jsx';
import Landing from './pages/Landing.jsx';
import Home from './pages/Home.jsx';
import Play from './pages/Play.jsx';
import Case from './pages/Case.jsx';
import { Archive, Issue } from './pages/WhatIf.jsx';
import Record from './pages/Record.jsx';
import About from './pages/About.jsx';
import NotFound from './pages/NotFound.jsx';

const LIVE = ['/town', '/case']; // pages with the running town behind them

function Backdrop({ live }) {
  const canvas = useRef();
  const [wanted, setWanted] = useState(false);
  useEffect(() => { if (live) setWanted(true); }, [live]);
  useEffect(() => {
    if (!wanted) return undefined;
    boot(canvas.current, { calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches, able: canUse3D({ allowReduced: true }) });
    return unboot;
  }, [wanted]);
  const { status } = useStage();
  useEffect(() => { const t = getTown(); if (t) { t.paused = !live; t.last = performance.now(); } hush(!live); }, [live, status]);
  useEffect(() => { const f = () => hush(document.hidden || !live); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, [live]);
  if (!wanted) return null;
  return <div className={`backdrop ${live && status === 'ready' ? 'on' : ''}`} aria-hidden="true"><canvas ref={canvas} /></div>;
}
function Sound() {
  const [on, setOn] = useState(true);
  useEffect(() => { setOn(soundOn()); return arm(); }, []);
  return <button className="round" aria-pressed={on} aria-label="Sound" title={on ? 'Sound on' : 'Sound off'} onClick={() => { setSound(!on); setOn(!on); }}><Icon name={on ? 'on' : 'off'} size={20} /></button>;
}
function Header({ path }) {
  const { seen, cases } = useRecord();
  const [day, setDay] = useState(0);
  useEffect(() => setDay(dayNumber()), [path]);
  const count = Object.keys(seen).length, item = (to, long, short, extra) => <Link to={to} aria-current={path === to || path.startsWith(`${to}/`) ? 'page' : undefined}><span className="long">{long}</span><span className="short">{short}</span>{extra}</Link>;
  return (
    <header className="top">
      <Link to="/" className="home" aria-label="Wonderbang, home"><Logo /></Link>
      <nav aria-label="Main">
        {item('/play', 'Play', 'Play')}
        {item('/town', 'The town', 'Town')}
        {item('/case', 'Today’s case', 'Case', day && !cases[day] ? <i className="dot" title="Not solved yet" /> : null)}
        {item('/what-if', 'Back issues', 'Papers')}
        {item('/record', 'Your record', 'Record', count ? <b>{count}</b> : null)}
      </nav>
      <Sound />
    </header>
  );
}
function Footer() {
  return (
    <footer className="bottom">
      <Link to="/play">Play</Link><Link to="/town">The town</Link><Link to="/case">Today’s case</Link><Link to="/what-if">Back issues</Link><Link to="/record">Your record</Link><Link to="/about">About</Link>
    </footer>
  );
}
function Shell() {
  const path = usePath(), live = LIVE.includes(path), { dark, status } = useStage();
  const first = useRef(true);
  useEffect(() => {
    document.title = metaFor(path).title;
    if (first.current) { first.current = false; return; }
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [path]);
  useEffect(() => { document.documentElement.classList.toggle('live', live && status !== 'failed'); }, [live, status]);
  const issue = path.startsWith('/what-if/') && editionById[path.slice(9)];
  if (path === '/play') return <div className="site playing"><main id="main" tabIndex={-1}><Play /></main><header className="top"><Link to="/" className="home" aria-label="Wonderbang, home"><Logo /></Link><Sound /></header></div>;
  if (path === '/') return <div className="site fronted"><a className="skip" href="#main">Skip to content</a><Header path={path} /><main id="main" tabIndex={-1}><Landing /></main><Footer /></div>;
  return (
    <div className={`site ${live ? 'stage' : 'reading'} ${live && !dark ? 'light-sky' : ''}`}>
      <a className="skip" href="#main">Skip to content</a>
      <Backdrop live={live} />
      <Header path={path} />
      <main id="main" tabIndex={-1}>
        {path === '/town' ? <Home /> : path === '/case' ? <Case /> : path === '/what-if' ? <Archive /> : issue ? <Issue key={issue.id} e={issue} /> : path === '/record' ? <Record /> : path === '/about' ? <About /> : <NotFound />}
      </main>
      {!live && <Footer />}
    </div>
  );
}
export default function App({ path }) { return <RouterProvider path={path}><AuthProvider><Shell /></AuthProvider></RouterProvider>; }
