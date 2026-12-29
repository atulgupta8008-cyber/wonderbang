# Wonderbang

The front page is one long 3D shot that you scroll through: the name, a tiny planet, no gravity, no Sun, a very big duck, a hungry drawing, a bang, and four new planets that lead to the rest of the site.

At `/play`, draw anything and become it. Run round a tiny planet eating everything smaller than you, until you can eat the planet. Then it goes bang, and the next one plays by different physics. The breakable town is at `/town`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Run the site at http://localhost:5173, AI function included |
| `npm run build` | Build the site into `dist/`, with a real HTML file for every page |
| `npm test` | Check the physics, the cases, the AI function and saved progress (about 30 seconds) |
| `node scripts/starter.mjs` | Teach Biscuit, the town’s first creature, to walk again. Needed after changing how bodies move |
| `npm run images` | Retake the newspaper photos and share images in the real town (needs Edge or Chrome) |

## Where things are

- **The front page:** the words are in `src/pages/Landing.jsx`, and `src/landing/` has the 3D. `Scene.js` works out every frame from how far you've scrolled, `wordmark.js` is the letters, and `worlds.js` is the four planets at the end. If the name or font changes, run `python scripts/letters.py`.
- **The planets (`/play`):** `src/play/`. `sim.js` is the rules and physics, `planets.js` makes each planet from its number and the date, `powers.js` is what food does to you, `stuff.js` is everything edible, `puppet.js` makes a drawing run, `band.js` plays the music live, `View.js` and `ground.js` draw it, and `game.js` runs the show. In development, `wonderplay` in the browser console can skip a planet or change your size.
- **Creatures:** `src/life/`. `shape.js` turns a drawing into a body, `body.js` is the soft-body physics, `learn.js` is how they learn, `coach.js` and `dream.worker.js` run the practice in the background, `life.js` lets them live in the town, `skin.js` draws them, and `post.js` packs one into a link. Changing `shape.js`, `body.js` or the format in `post.js` changes creatures people have already saved or shared, so do it before launch or not at all.
- **Things people can drop by name:** `src/data/things.js`. Any other name goes to the AI.
- **Back issues:** `src/data/editions.js`. After adding one, add how long to wait before the photo to `scripts/images.mjs`, then run `npm test` and `npm run images`.
- **Offences on the record:** `src/data/charges.js`. Never rename an `id`, because saved records use them.
- **Daily cases:** `src/data/cases.js`. Everyone gets the same case each day, worked out from the date. Changing the lists changes upcoming cases.
- **The eight laws and their dials:** `src/data/laws.js`.
- **The town:** `src/world/`. `sim.js` is the physics, `Town.js` draws it, `print.js` is the printed-dot look, and `stage.js` connects it to the pages.
- **What the town understands by itself:** `src/lib/sense.js` (raining things, strange lakes, sizes, speeds). It's tried before any AI.
- **The AI (optional):** `api/what-if.js`, the only server code. It's used only if there was an AI key when the site was built. Read "Should you add an AI key?" in `../DEPLOYMENT_GUIDE.md` before adding one to the public site. It fills in a form (which laws change, what falls from the sky, the newspaper story, or the shapes that make up a thing) and everything it returns is limited by `src/lib/recipe.js` and `src/lib/thing.js`.
- **Name and tagline:** `src/brand.js`. **Colours and type:** the top of `src/styles/app.css`.

To put it online, follow `../DEPLOYMENT_GUIDE.md`.
