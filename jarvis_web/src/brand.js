// Everything about the brand lives here. SITE_URL comes from Vercel (see vite.config.js);
// canonical links, the sitemap and share links follow it.
export const BRAND = 'Wonderbang';
export const TAGLINE = 'Draw it. Be it.'; // the game's
export const DESCRIPTION =
  'Tiny planets with real physics, and you can break all of it. Switch off gravity, put out the Sun, or draw something hungry and eat the whole planet. Free, no sign-up.';
export const SITE_URL = (import.meta.env?.VITE_SITE_URL || 'http://localhost:5173').replace(/\/$/, '');
export const AUTHOR = { name: 'Atul Gupta', url: 'https://github.com/atulgupta8008-cyber' };
/** Is an AI model switched on for this build? True when there was an AI key while building. */
export const AI = import.meta.env?.VITE_AI === 'on';
