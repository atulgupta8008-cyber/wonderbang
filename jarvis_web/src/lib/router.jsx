import { createContext, useContext, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

// A very small router: the current path, and links that change it without a page load.
const PathContext = createContext(null);
const listeners = new Set();
const subscribe = (l) => {
  listeners.add(l);
  window.addEventListener('popstate', l);
  return () => { listeners.delete(l); window.removeEventListener('popstate', l); };
};
export const cleanPath = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p) || '/';
const current = () => cleanPath(window.location.pathname);

export function RouterProvider({ path, children }) {
  const live = useSyncExternalStore(subscribe, current, () => path ?? current());
  return <PathContext.Provider value={live}>{children}</PathContext.Provider>;
}
export const usePath = () => useContext(PathContext);

export function navigate(to) {
  const go = () => {
    window.history.pushState(null, '', to);
    listeners.forEach((l) => l());
    window.scrollTo(0, 0);
  };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (document.startViewTransition && !calm) document.startViewTransition(() => flushSync(go));
  else go();
}

export function Link({ to, onClick, ...rest }) {
  const click = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={click} {...rest} />;
}
