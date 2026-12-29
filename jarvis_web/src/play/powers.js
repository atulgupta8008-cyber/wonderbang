// You are what you eat. Each of these foods breaks a law of physics, but only for you.
export const POWERS = {
  float: { word: 'Weightless', food: ['balloon', 'cloud'], time: 8, note: 12 },
  rocket: { word: 'Rocket', food: ['rocket', 'chilli', 'comet'], time: 5.5, note: 7 },
  magnet: { word: 'Magnetic', food: ['magnet'], time: 8, note: 5 },
  bouncy: { word: 'Bouncy', food: ['trampoline', 'beach ball'], time: 8, note: 9 },
  huge: { word: 'Huge', food: ['mushroom'], time: 8, note: 0 },
  slow: { word: 'Time’s gone slow', food: ['clock'], time: 7, note: -5 },
  slick: { word: 'No friction', food: ['ice cream', 'penguin', 'snowman'], time: 8, note: 4 },
  hole: { word: 'Black hole', food: ['black hole'], time: 5, note: -12 },
  boom: { word: 'Boom', food: ['bomb', 'dynamite'], time: 0.1, note: -7 },
  lift: { word: 'No gravity', food: ['ufo'], time: 7, note: 14 },
};
export const SPECIALS = ['balloon', 'chilli', 'magnet', 'trampoline', 'mushroom', 'clock', 'ice cream', 'black hole', 'bomb', 'ufo', 'rocket', 'dynamite', 'comet', 'beach ball'];
export const powerOf = Object.fromEntries(Object.entries(POWERS).flatMap(([id, p]) => p.food.map((f) => [f, id])));
