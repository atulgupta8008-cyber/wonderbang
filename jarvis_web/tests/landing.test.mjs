import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { editionById } from '../src/data/editions.js';
import { CAP, LETTERS } from '../src/landing/letters.js';
import { understand } from '../src/lib/sense.js';
import { allPaths } from '../src/lib/seo.js';

const page = readFileSync(new URL('../src/pages/Landing.jsx', import.meta.url), 'utf8'), wordmark = readFileSync(new URL('../src/landing/wordmark.js', import.meta.url), 'utf8');

test('every way out of the front page leads somewhere real', () => {
  const links = [...page.matchAll(/to(?:=|: )['"]([^'"]+)['"]/g)].map((m) => new URL(m[1], 'http://x')); assert.ok(links.length >= 8);
  for (const { pathname, searchParams: q } of links) {
    assert.ok(allPaths().includes(pathname), pathname);
    if (q.has('break')) assert.ok(editionById[q.get('break')], q.get('break'));
    if (q.has('q')) assert.ok(understand(q.get('q')), `the town doesn’t understand “${q.get('q')}” without AI`);
  }
});
test('the 3D letters spell the name, and every one has been cut', () => {
  for (const layout of ['WIDE', 'NARROW']) {
    const lines = JSON.parse(wordmark.match(new RegExp(`const ${layout} = .*lines: (\\[.*\\]) };`))[1].replace(/'/g, '"'));
    assert.equal(lines.flat().map((id) => id[0]).join(''), 'WONDERBANG');
    for (const id of lines.flat()) if (id !== 'O') { const [wide, ...outlines] = LETTERS[id]; assert.ok(wide > 0 && wide < CAP * 2); outlines.forEach((d) => assert.match(d, /^M[-\d ]+([LQ][-\d ]+)+$/)); }
  }
});
