import { useState } from 'react';
import { BRAND } from '../brand.js';
import { pathOf } from '../data/index.js';

// A challenge link carries the sender's guess and first name in the link itself. Nothing is stored.
export function challengeUrl(item, choice, name) {
  const u = new URL(pathOf(item.id), window.location.origin);
  u.searchParams.set('c', String(choice));
  if (name) u.searchParams.set('by', name.slice(0, 20));
  return u.href;
}
export function readChallenge(item) {
  const p = new URLSearchParams(window.location.search);
  if (!p.has('c')) return null;
  const c = Number(p.get('c'));
  if (!Number.isInteger(c) || !item.opts[c]) return null;
  return { choice: c, by: (p.get('by') || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 20) || 'Your friend' };
}
export function useShare() {
  const [done, setDone] = useState('');
  const share = async (text, url) => {
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: BRAND, text, url }); return; }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setDone('Copied. Paste it to a friend.');
    } catch (e) {
      if (e?.name !== 'AbortError') setDone(url);
    }
  };
  return [share, done];
}
