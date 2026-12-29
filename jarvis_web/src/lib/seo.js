import { BRAND, TAGLINE, DESCRIPTION, SITE_URL, AUTHOR } from '../brand.js';
import { EDITIONS, editionById } from '../data/editions.js';

const clip = (s, n = 158) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1))}…`);
const PAGES = {
  '/': { title: `${BRAND}: tiny planets you can break`, description: DESCRIPTION },
  '/play': { title: `${TAGLINE} Eat a planet | ${BRAND}`, description: 'Draw anything and become it. Run round a tiny planet eating everything smaller than you, until you can eat the planet. Then see what the bang makes next.', image: '/og/play.jpg' },
  '/town': { title: `Toy Town’s physics box | ${BRAND}`, description: 'Break the laws of physics in a tiny town. Switch off gravity, friction, air or the Sun, drop in anything you can name, and put it all back.' },
  '/case': { title: `Today’s case: which law of physics is broken? | ${BRAND}`, description: 'Something is wrong with the town. Run experiments, question the witnesses and work out which law of physics was broken. One new case a day.' },
  '/what-if': { title: `What if? ${EDITIONS.length} ways to break physics | ${BRAND}`, description: 'What if gravity switched off? What if the Sun went out? What if the Earth stopped spinning? Read what really happens, then do it to a tiny town.' },
  '/record': { title: `Your criminal record | ${BRAND}`, description: 'Every offence against physics you’ve been caught committing.', noindex: true },
  '/about': { title: `About ${BRAND}`, description: `What ${BRAND} is for, how the physics works, where it uses AI and what it stores.` },
};
export const NOT_FOUND = { title: `Page not found | ${BRAND}`, description: DESCRIPTION, noindex: true, image: '/og/home.jpg' };

/** Everything the page head needs for one path. */
export function metaFor(path) {
  if (PAGES[path]) return { image: '/og/home.jpg', ...PAGES[path], path };
  const item = path.startsWith('/what-if/') && editionById[path.slice(9)];
  if (!item) return NOT_FOUND;
  return { path, item, title: `${item.q} | ${BRAND}`, description: clip(item.truth[0]), image: `/og/${item.id}.jpg` };
}
export const allPaths = () => [...Object.keys(PAGES), ...EDITIONS.map((e) => `/what-if/${e.id}`)];

export function jsonLd(meta) {
  const site = { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, name: BRAND, url: `${SITE_URL}/`, description: DESCRIPTION, inLanguage: 'en', author: { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.url } };
  const graph = [site];
  if (meta.path === '/') graph.push({ '@type': 'WebApplication', name: BRAND, url: `${SITE_URL}/`, applicationCategory: 'GameApplication', operatingSystem: 'Any', browserRequirements: 'Needs WebGL 2', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, isPartOf: { '@id': site['@id'] } });
  if (meta.item) {
    const { item } = meta;
    graph.push({
      '@type': 'LearningResource', name: item.q, url: SITE_URL + meta.path, description: meta.description, learningResourceType: 'Interactive simulation', about: item.school[0],
      isAccessibleForFree: true, inLanguage: 'en', isPartOf: { '@id': site['@id'] }, image: SITE_URL + meta.image,
      hasPart: { '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.truth.join(' ') } },
    }, {
      '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: BRAND, item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'What if?', item: `${SITE_URL}/what-if` },
        { '@type': 'ListItem', position: 3, name: item.q },
      ],
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
