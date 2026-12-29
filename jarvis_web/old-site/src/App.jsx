import { lazy, Suspense, useEffect } from 'react';
import { RouterProvider, usePath, Link } from './lib/router.jsx';
import { metaFor, NOT_FOUND } from './lib/seo.js';
import { isExperiment } from './data/index.js';
import { SITE_URL, BRAND } from './brand.js';
import Logo from './components/Logo.jsx';
import { AuthProvider } from './auth/auth.jsx';
import Home from './pages/Home.jsx';
import Today from './pages/Today.jsx';
import { Lab, Questions } from './pages/Browse.jsx';
import { ExperimentPage, QuestionPage } from './pages/Item.jsx';
import Me from './pages/Me.jsx';
import About from './pages/About.jsx';

const Tutor = lazy(() => import('./tutor/Tutor.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const TOPIC_FIELD = { Space: 'night', Light: 'yellow', Chance: 'pink', Numbers: 'yellow', Body: 'pink', Life: 'lilac', Matter: 'lilac', Motion: 'blue', Electricity: 'blue', Earth: 'blue', History: 'pink', Machines: 'blue' };
const FIELD = { '/': 'blue', '/today': 'blue', '/lab': 'pale', '/questions': 'yellow', '/me': 'night', '/about': 'pink', '/ask': 'lilac', '/teach': 'yellow', '/admin': 'pale' };

function setHead(meta) {
  document.title = meta.title;
  const set = (sel, attr, v) => document.head.querySelector(sel)?.setAttribute(attr, v);
  set('meta[name="description"]', 'content', meta.description);
  set('link[rel="canonical"]', 'href', SITE_URL + (meta.path || '/'));
  set('meta[name="robots"]', 'content', meta.noindex ? 'noindex' : 'index, follow, max-image-preview:large');
}
function Page({ path, meta }) {
  if (!meta) return <div className="wrap stack"><h1>Nothing here. Wrong guess?</h1><p className="lead">This page doesn’t exist, but there are plenty of good questions that do.</p><Link className="btn" to="/questions">Browse the questions</Link></div>;
  if (meta.item) return isExperiment(meta.item.id) ? <ExperimentPage key={path} item={meta.item} /> : <QuestionPage key={path} item={meta.item} />;
  const wait = <div className="wrap"><h1>{path === '/ask' ? 'Ask why' : path === '/teach' ? 'Teach it back' : 'Admin'}</h1></div>;
  return {
    '/': () => <Home />, '/today': () => <Today />, '/lab': () => <Lab />, '/questions': () => <Questions />, '/me': () => <Me />, '/about': () => <About />,
    '/ask': () => <Suspense fallback={wait}><Tutor key="ask" mode="ask" /></Suspense>,
    '/teach': () => <Suspense fallback={wait}><Tutor key="teach" mode="teach" /></Suspense>,
    '/admin': () => <Suspense fallback={wait}><Admin /></Suspense>,
  }[path]();
}
function Shell() {
  const path = usePath();
  const meta = metaFor(path);
  const field = meta?.item ? meta.item.field || TOPIC_FIELD[meta.item.topic] : FIELD[path] || 'blue';
  useEffect(() => { setHead(meta || NOT_FOUND); }, [meta]);
  const nav = (to, label, cls) => <Link to={to} className={cls} aria-current={path === to ? 'page' : undefined}>{label}</Link>;
  const desk = path === '/ask' || path === '/teach';
  return (
    <div className={`page f-${field} ${path === '/' ? 'home' : ''}`}>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <Link to="/" aria-label={`${BRAND} home`}><Logo /></Link>
        <nav aria-label="Main">{nav('/today', 'Today')}{nav('/lab', 'Lab')}{nav('/questions', 'Questions')}{nav('/ask', 'Ask')}{nav('/teach', 'Teach')}{nav('/me', 'Me')}</nav>
      </header>
      <main id="main"><Page path={path} meta={meta} /></main>
      {!desk && (
        <footer className="foot f-night after">
          <p className="big" aria-hidden="true">{BRAND}</p>
          <nav className="foot-links" aria-label="Footer">{nav('/today', 'Today’s question')}{nav('/lab', 'The lab')}{nav('/questions', 'All questions')}{nav('/ask', 'Ask why')}{nav('/teach', 'Teach it back')}{nav('/me', 'My sculpture')}{nav('/about', 'About')}<Link to="/about#feedback">Feedback</Link></nav>
        </footer>
      )}
    </div>
  );
}
export default function App({ path }) {
  return <RouterProvider path={path}><AuthProvider><Shell /></AuthProvider></RouterProvider>;
}
