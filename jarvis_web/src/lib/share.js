import { useState } from 'react';
import { BRAND } from '../brand.js';

/** Shares with the phone's own share sheet, or copies the link. */
export function useShare() {
  const [done, setDone] = useState('');
  const share = async (text, url, file) => {
    try {
      const touch = window.matchMedia('(pointer: coarse)').matches;
      if (file && touch && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${text} ${url}` }); return; }
      if (navigator.share && touch) { await navigator.share({ title: BRAND, text, url }); return; }
      if (file) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setDone(file ? 'Picture saved and link copied.' : 'Copied. Paste it to a friend.');
    } catch (e) { if (e?.name !== 'AbortError') setDone(url); }
  };
  return [share, done];
}
/** Draws the front page as a picture, ready to post. */
export async function frontPage({ headline, q, photo }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  await document.fonts.load('900 60px "Anybody Variable"');
  x.fillStyle = '#ffc2dd'; x.fillRect(0, 0, W, H); x.fillStyle = '#12103f'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const font = (px, stretch) => { x.font = `900 ${px}px "Anybody Variable"`; if ('fontStretch' in x) x.fontStretch = stretch; };
  font(104, 'expanded'); while (x.measureText('The Daily Bang').width > W - 100) font(parseInt(x.font.match(/(\d+)px/)[1], 10) - 4, 'expanded'); x.fillText('The Daily Bang', W / 2, 138);
  x.fillRect(50, 170, W - 100, 8); x.fillRect(50, 184, W - 100, 3);
  let size = 170, lines; do { size -= 6; font(size, 'condensed'); lines = []; let l = ''; for (const w of headline.split(' ')) { const t = l ? `${l} ${w}` : w; if (x.measureText(t).width > W - 100) { lines.push(l); l = w; } else l = t; } lines.push(l); } while (size > 60 && (lines.length > 2 || lines.some((l) => x.measureText(l).width > W - 100)));
  let y = 200 + size * 0.86; for (const l of lines) { x.fillText(l, W / 2, y); y += size * 0.94; }
  const top = y - size * 0.62, room = H - top - 170, img = new Image(); img.src = photo; await img.decode();
  const k = Math.max((W - 100) / img.width, room / img.height), sw = (W - 100) / k, sh = room / k; x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 50, top, W - 100, room);
  font(44, 'normal'); let f = 44; while (x.measureText(q).width > W - 100 && f > 22) { f -= 2; font(f, 'normal'); } x.fillText(q, W / 2, H - 92); font(30, 'normal'); x.fillText(window.location.host, W / 2, H - 40);
  return new Promise((r) => { c.toBlob((b) => r(new File([b], 'the-daily-bang.png', { type: 'image/png' })), 'image/png'); });
}
