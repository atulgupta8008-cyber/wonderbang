import { StrictMode } from 'react';
import { prerender } from 'react-dom/static';
import App from './App.jsx';
export { metaFor, NOT_FOUND, allPaths, jsonLd } from './lib/seo.js';
export { BRAND, SITE_URL, DESCRIPTION } from './brand.js';

export async function render(path) {
  const { prelude } = await prerender(<StrictMode><App path={path} /></StrictMode>);
  return new Response(prelude).text();
}
