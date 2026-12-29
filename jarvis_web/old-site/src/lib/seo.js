import { BRAND, TAGLINE, DESCRIPTION, SITE_URL, AUTHOR } from '../brand.js';
import { EXPERIMENTS, QUESTIONS, byId, isExperiment } from '../data/index.js';

const clip = (s, n = 158) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1))}…`);
const PAGES = {
  '/': { title: `${BRAND}: ${TAGLINE}`, description: DESCRIPTION },
  '/today': { title: `Today’s question | ${BRAND}`, description: 'One surprising question a day, the same for everyone. Guess, say how sure you are, and find out why.' },
  '/lab': { title: `Hands-on science and maths experiments | ${BRAND}`, description: `${EXPERIMENTS.length} interactive experiments you can play in your browser: falling feathers, orbits, phantom traffic jams, the three doors puzzle and more.` },
  '/questions': { title: `${QUESTIONS.length} questions that fool your gut | ${BRAND}`, description: 'Why does a mirror swap left and right? Can a diamond burn? Browse surprising questions about space, light, chance, numbers and the body.' },
  '/about': { title: `About ${BRAND}`, description: `Why ${BRAND} asks you to guess first, where it uses AI, what it stores, and how to send feedback.` },
  '/me': { title: `Your progress | ${BRAND}`, description: 'Your streak, your sculpture and how well you know what you know.', noindex: true },
  '/ask': { title: `Ask why | ${BRAND}`, description: 'A patient AI tutor for the questions that need a conversation.', noindex: true },
  '/teach': { title: `Teach it back | ${BRAND}`, description: 'Explain an idea to a curious AI student and see how clear you were.', noindex: true },
  '/admin': { title: `Admin | ${BRAND}`, description: 'Admin', noindex: true },
};
export const NOT_FOUND = { title: `Page not found | ${BRAND}`, description: DESCRIPTION, noindex: true, image: '/og/home.png' };

/** Everything the page head needs for one path. */
export function metaFor(path) {
  if (PAGES[path]) return { ...PAGES[path], path, image: '/og/home.png' };
  const m = path.match(/^\/(lab|q)\/([a-z]+)$/);
  const item = m && byId[m[2]];
  if (!item || isExperiment(item.id) !== (m[1] === 'lab')) return null;
  return {
    path,
    title: `${item.title || clip(item.q, 90)} | ${BRAND}`,
    description: clip(item.title ? `${item.q} Guess, try the experiment, then find out why.` : `Guess first, then find out. ${item.why[0]}`),
    image: `/og/${item.id}.png`,
    item,
  };
}
export const allPaths = () => [...Object.keys(PAGES), ...EXPERIMENTS.map((e) => `/lab/${e.id}`), ...QUESTIONS.map((q) => `/q/${q.id}`)];

export function jsonLd(meta) {
  const site = { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, name: BRAND, url: `${SITE_URL}/`, description: DESCRIPTION, inLanguage: 'en', author: { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.url } };
  const graph = [site];
  if (meta.item) {
    const { item } = meta;
    const lab = isExperiment(item.id);
    graph.push({
      '@type': 'LearningResource', name: item.title || item.q, url: SITE_URL + meta.path, description: meta.description,
      learningResourceType: lab ? 'Interactive experiment' : 'Question and explanation', about: item.topic,
      isAccessibleForFree: true, inLanguage: 'en', isPartOf: { '@id': site['@id'] }, image: SITE_URL + meta.image,
      hasPart: { '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: `${item.opts[item.a]}. ${item.why.join(' ')}` } },
    }, {
      '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: BRAND, item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: lab ? 'Experiments' : 'Questions', item: `${SITE_URL}/${lab ? 'lab' : 'questions'}` },
        { '@type': 'ListItem', position: 3, name: item.title || item.q },
      ],
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
