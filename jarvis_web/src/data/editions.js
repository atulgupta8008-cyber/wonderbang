// Back issues of The Daily Bang. Each one is a law to break, a front page and the true story behind it.
// school = what this is called in class. next = where curiosity usually goes from here.
export const EDITIONS = [
  {
    id: 'no-gravity', q: 'What if gravity switched off?', law: 'gravity', recipe: { laws: { gravity: 0 } },
    headline: 'Lake leaves town', lead: 'Residents woke to find the lake hovering over the football pitch in large wobbling lumps. “I took one step to the shops,” said a woman drifting past the clouds, “and that was that.”',
    truth: ['Gravity is the only thing holding you, the lake and the air against the ground. Every step you take is a small jump that gravity cancels. Switch it off and one ordinary step never ends.', 'Water has no shape of its own. In a glass it looks flat because gravity pulls it level. With no gravity its surface pulls itself into the tightest shape there is: a ball.'],
    real: 'Astronauts see floating balls of water every day. Gravity up there is still about 90% as strong as on the ground, though. They float because they and their station are falling round the Earth together.',
    school: ['Weight', 'W = mg'], briefs: ['Swing in the park goes round and round. Without gravity to call it back, it has no reason to stop.', 'Chimney smoke gives up on “up”. Hot air only rises because colder, heavier air sinks beneath it.'], next: ['upside-down', 'moon-town'],
  },
  {
    id: 'upside-down', q: 'What if gravity pushed instead of pulled?', law: 'gravity', recipe: { laws: { gravity: -1 } },
    headline: 'Sky “full by lunchtime”', lead: 'The entire town fell upwards at 9.02 this morning. Trees have refused to comment and are holding on. In a baffling twist, the hot-air balloon came down.',
    truth: ['Falling up looks exactly like falling down, filmed the wrong way round: slow at first, then faster every second.', 'The balloon is the giveaway. Balloons don’t rise by magic. The heavier air around them falls into the space underneath and shoves them up. Flip gravity and the same shove points down.'],
    real: 'Nobody has ever seen gravity push. Magnets and electric charges can do both, but every bit of matter anyone has tested only pulls.',
    school: ['Buoyancy (Archimedes’ principle)', 'push = weight of the air moved aside'], briefs: ['Roots declared heroes. Trees grip the soil to stand up to wind, and it turns out it works in this direction too.', 'Birds confused but coping.'], next: ['no-gravity', 'thick-air'],
  },
  {
    id: 'jupiter', q: 'What if we lived in Jupiter’s gravity?', law: 'gravity', recipe: { laws: { gravity: 2.53 } },
    headline: 'Town too tired to complain', lead: 'Everybody’s bag weighs two and a half times more today, and so does everybody. The high-jump final has been moved to a doormat.',
    truth: ['You wouldn’t shrink or get wider, but every part of you would be harder to lift, including your arms, your eyelids and your blood.', 'The heart has the worst job. It has to pump blood up to your brain, and that climb just got two and a half times harder. Stand up too fast and you’d faint.'],
    real: 'Roller coasters press you down this hard for a second or two at the bottom of a dip. You can’t actually stand on Jupiter: it has no ground.',
    school: ['Gravitational field strength', 'g = 24.8 N/kg'], briefs: ['Swing speeds up. Stronger gravity pulls it back sooner, so each swing takes less time.', 'Ducks unaffected. The duck weighs more, but so does the water holding it up.'], next: ['giants', 'moon-town'],
  },
  {
    id: 'no-friction', q: 'What if there were no friction?', law: 'grip', recipe: { laws: { grip: 0 } },
    headline: 'Nobody can stop', lead: 'Five cars missed the same corner this morning. All five drivers say they turned the wheel. Police set off in pursuit and are also unable to stop.',
    truth: ['Turning the wheel doesn’t turn a car. The road does, by pushing sideways on the tyres. No friction means no sideways push, so the car carries on in a straight line, wheels turned, driver screaming.', 'Things don’t need a push to keep moving. They need a push to stop. It took people two thousand years to notice, because on Earth friction is always quietly doing the stopping.'],
    real: 'Voyager 1 has had no engine pushing it along for decades and still covers about 17 kilometres every second. There’s almost nothing out there to slow it down.',
    school: ['Newton’s first law', 'no force, no change'], briefs: ['Shoelaces surrender. A knot is just friction holding hands with itself.', 'Nails slide out of walls. Friction was the only thing keeping them in.'], next: ['earth-stops', 'endless-bounce'],
  },
  {
    id: 'no-air', q: 'What if all the air vanished?', law: 'air', recipe: { laws: { air: 0 } },
    headline: 'Lake boils. It’s still cold.', lead: 'The sky went black at noon with the Sun still shining. The brass band played on, and nobody heard a note. Swimmers report that the lake is boiling but “not even warm”.',
    truth: ['Daylight is blue because air scatters blue light all over the sky. No air, no blue: just a bright Sun in a black sky. Sound is a shiver passing through air, so that goes too.', 'Air presses down on the lake and keeps its water in. Take that lid off and water boils at any temperature. Boiling uses up heat, so the lake chills itself and then freezes over.'],
    real: 'The Moon’s sky is black at midday. In 1971 the astronaut David Scott dropped a hammer and a feather there, and they landed together.',
    school: ['Atmospheric pressure', 'P = F ÷ A'], briefs: ['Balloon now luggage.', 'Birds advised to walk. A wing works by pushing air down, and there isn’t any.'], next: ['thick-air', 'moon-town'],
  },
  {
    id: 'thick-air', q: 'What if air were as thick as water?', law: 'air', recipe: { laws: { air: 800 } },
    headline: 'Man swims to work', lead: 'Commuters abandoned the pavement today and did the breaststroke down the high street. The town’s giant rubber duck was last seen heading for the clouds.',
    truth: ['Water is about 800 times heavier than the same volume of air. Make air that heavy and it holds you up the way a swimming pool does.', 'You’re almost exactly as heavy as the water your body takes the place of. That’s why you nearly float, and why one kick would send you gliding over the rooftops. A hollow rubber duck is far lighter, so up it goes.'],
    real: 'Air on Venus is over 50 times thicker than ours. Soviet landers there let go of their parachutes high up and settled the rest of the way through air that was almost soup.',
    school: ['Density', 'ρ = m ÷ V'], briefs: ['Drivers furious. Top speed on the ring road is now a brisk walk.', 'Football match ends 0–0. The ball won’t come down.'], next: ['titan-town', 'honey-lake'],
  },
  {
    id: 'endless-bounce', q: 'What if nothing ever stopped bouncing?', law: 'bounce', recipe: { laws: { bounce: 1 } },
    headline: 'Postman clears three-storey house', lead: 'It began as a stroll. By the second street the postman was over the hedges. By the third he was over the roofs. Letters are being delivered by whoever he passes.',
    truth: ['Drop a ball and it never quite gets back to your hand. Each bounce turns a little of its movement into sound and warmth. That lost energy is why the world settles down.', 'Take away the loss and every landing hands you back everything you put in. Add one more small step each time, and small steps become enormous leaps.'],
    real: 'The air in your room does this right now. Its molecules hit each other billions of times a second and never run down. If they lost energy at every bounce, the air would settle on the floor like dust.',
    school: ['Conservation of energy', 'energy in = energy out'], briefs: ['Trampoline shop closes. “No point,” says owner, passing overhead.', 'A real rubber ball gets warmer when it bounces. Not by much, but measurably.'], next: ['no-friction', 'moon-town'],
  },
  {
    id: 'deep-freeze', q: 'What if summer were minus thirty?', law: 'heat', recipe: { laws: { heat: -30 } },
    headline: 'Duck stuck', lead: 'The town’s best-loved resident is frozen into the middle of the lake and looks livid. Below him, witnesses say, the fish are “fine, actually”.',
    truth: ['Nearly everything shrinks as it freezes, so the solid sinks. Water does the opposite. It swells, so ice is lighter than water and floats on top.', 'That oddity keeps lakes alive. Ice forms a lid, the lid keeps the cold out, and the deepest water stays at about 4°C all winter with fish still in it.'],
    real: 'In Oymyakon, a village in Siberia, winter often drops below −50°C, and children still go to school.',
    school: ['Anomalous expansion of water', 'densest at 4°C'], briefs: ['Pipes burst across town. Freezing water takes up about 9% more room and will break metal to get it.', 'Snow squeaks underfoot. Below about −10°C you’re hearing ice crystals snap.'], next: ['boiling-day', 'sun-out'],
  },
  {
    id: 'boiling-day', q: 'What if it hit 120 degrees?', law: 'heat', recipe: { laws: { heat: 120 } },
    headline: 'Lake “popping out for a bit”', lead: 'The lake is now mostly a cloud. Residents are running everywhere, on the theory that it makes a breeze. It does not help.',
    truth: ['At 100°C, water molecules have enough energy to shove the air aside and escape as steam. The lake isn’t disappearing. It’s moving into the sky.', 'Your body’s answer to heat is sweat. Each drop that evaporates carries heat off with it, which is why a dry 40°C feels easier than a damp 32°C.'],
    real: 'The top of Everest has so little air pressing down that water boils at about 70°C. You could make tea there, but it would be bad tea.',
    school: ['Latent heat', 'Q = mL'], briefs: ['The hottest air temperature ever recorded is about 57°C, in Death Valley.', 'People sit in saunas hotter than 80°C for fun. Dry air and sweat make it survivable, for a few minutes.'], next: ['deep-freeze', 'no-air'],
  },
  {
    id: 'sun-out', q: 'What if the Sun went out right now?', law: 'sun', recipe: { laws: { sun: 0 } },
    headline: 'Sun gone. Nobody notices for 8 minutes', lead: 'The Sun went out this morning and, for 8 minutes and 20 seconds, everyone carried on sunbathing. Then somebody turned off the sky.',
    truth: ['Sunlight takes 8 minutes and 20 seconds to reach us. You never see the Sun as it is, only as it was. If it vanished, the light already on its way would keep arriving, and nothing in the universe could warn you sooner.', 'Even its pull would last those 8 minutes. Then the Earth would leave its orbit and coast away in a straight line, slowly freezing. Within about a week, most of the surface would be below zero.'],
    real: 'Some of the stars you can see tonight are thousands of light years away. You’re looking at them as they were in ancient times.',
    school: ['Speed of light', 'c = 300,000 km/s'], briefs: ['Moon goes too, a second or two after the Sun. It only ever shone with borrowed light.', 'Creatures around hot vents on the sea floor say they “hadn’t heard”. They’ve never needed the Sun directly.'], next: ['deep-freeze', 'everything-attracts'],
  },
  {
    id: 'everything-attracts', q: 'What if everything pulled on everything?', law: 'pull', recipe: { laws: { pull: 1, gravity: 0 } },
    headline: 'Town becomes planet', lead: 'It started with a lamp-post leaning towards a bus. By noon the whole town had rolled itself into a ball, with the mayor somewhere near the middle.',
    truth: ['This one isn’t made up. Everything really does pull on everything else, including you and your phone. It’s the same gravity that holds you down, but it takes something the size of a planet before you’d notice.', 'We turned it up and switched off the ground’s pull so you can see it work. Lumps attract lumps, bigger lumps attract harder, and it ends as a ball, because a ball is what you get when everything tries to reach the middle.'],
    real: 'You’re standing on the result. The Earth gathered itself together from dust and rock about 4.5 billion years ago. Anything more than about 400 km across tends to pull itself round.',
    school: ['Newton’s law of gravitation', 'F = Gm₁m₂ ÷ r²'], briefs: ['Two people standing a metre apart attract each other about as strongly as three grains of fine sand press on your palm.', 'Personal space abolished.'], next: ['no-gravity', 'fast-spin'],
  },
  {
    id: 'earth-stops', q: 'What if the Earth suddenly stopped spinning?', law: 'spin', recipe: { events: [{ do: 'jolt', at: 0.2 }] },
    headline: 'Earth stops. Town doesn’t.', lead: 'The planet stopped turning at 9.02. Unfortunately, nobody told the houses. Anything not bolted down is now somewhere to the east.',
    truth: ['You’re already moving. The ground at the equator turns at about 1,670 km/h and carries you with it. You don’t feel it because everything around you is doing the same speed.', 'Stop the ground and nothing stops you. The town keeps the speed it had. It’s what happens to a coffee cup on the dashboard when a car brakes, at the speed of a fighter jet.'],
    real: 'It’s the reason for seat belts. In a crash the car stops, and without a belt you’re still doing whatever speed you were doing.',
    school: ['Inertia', 'Newton’s first law'], briefs: ['Wind picks up. The air was moving too.', 'The Earth really is slowing down, by about two thousandths of a second per day each century. The Moon is to blame.'], next: ['fast-spin', 'no-friction'],
  },
  {
    id: 'fast-spin', q: 'What if the world span like a fairground ride?', law: 'spin', recipe: { laws: { spin: 1 } },
    headline: 'Edge of town gone', lead: 'House prices in the centre have tripled. The outskirts have left. “It was a lovely area,” said an estate agent, clinging to a tree.',
    truth: ['Nothing is throwing people off. Everyone is trying to travel in a straight line, and the ground keeps curving away from under them. Only friction can drag them round the bend.', 'The further out you stand, the faster you’re going and the harder it is to hold on. So the edge empties first, and the middle hardly notices.'],
    real: 'The Earth’s spin already makes you about 0.3% lighter at the equator than at the poles. If a day lasted 84 minutes, people there would float.',
    school: ['Circular motion', 'a = ω²r'], briefs: ['Washing machine declares itself “inspired”. It dries clothes the same way.', 'Balloon leaning outwards at an angle that worries people.'], next: ['earth-stops', 'everything-attracts'],
  },
  {
    id: 'moon-town', q: 'What if your town were on the Moon?', law: 'gravity', recipe: { laws: { gravity: 0.165, air: 0 } },
    headline: 'Cars fail to turn up', lead: 'Morning traffic was light in every sense. Drivers touched the brakes at the first bend and simply carried on. Pedestrians, meanwhile, are having the best day of their lives.',
    truth: ['On the Moon you weigh a sixth of what you do here, so every step becomes a long, slow hop. The same goes for the car: tyres only grip because weight presses them into the road.', 'You’d be easier to lift but no easier to stop. Your weight has changed. The amount of you hasn’t. Run at a wall on the Moon and it hurts exactly as much.'],
    real: 'Twelve people have walked there. They found hopping easier than walking, and several of them fell over.',
    school: ['Mass and weight', 'mass stays, weight changes'], briefs: ['Swing takes two and a half times as long to come back.', 'Footprints from 1969 are still there. There’s no wind to blow them away.'], next: ['mars-town', 'no-air'],
  },
  {
    id: 'mars-town', q: 'What if your town were on Mars?', law: 'gravity', recipe: { laws: { gravity: 0.38, air: 0.016, heat: -60 }, sky: '#e8935a', ground: '#d2683a' },
    headline: 'Balloon ride cancelled, for ever', lead: 'The town has relocated to Mars, where the views are orange and the balloon won’t leave the ground. The lake lasted a few minutes.',
    truth: ['Mars has about a third of our gravity and roughly a hundredth of our air. The first makes you a brilliant jumper. The second means a balloon has almost nothing to float on.', 'Water can’t stay liquid there for long. With so little air pressing down it either freezes or boils away, and sometimes manages both.'],
    real: 'A small helicopter called Ingenuity flew on Mars 72 times. To get any lift from such thin air, its blades had to spin about 2,400 times a minute.',
    school: ['Pressure and boiling point', 'less pressure, lower boiling point'], briefs: ['Sunsets on Mars are blue.', 'The tallest volcano on Mars is about two and a half times the height of Everest.'], next: ['titan-town', 'moon-town'],
  },
  {
    id: 'titan-town', q: 'Is there anywhere people could fly?', law: 'air', recipe: { laws: { gravity: 0.138, air: 4.4, heat: -179, sun: 0.55 }, sky: '#d98a1f', ground: '#a86a2c' },
    headline: 'Humans could fly here', lead: 'Good news: the town has moved to Titan, Saturn’s biggest moon, where a person with strap-on wings could fly. Bad news: it’s minus 179 and it rains petrol’s cousin.',
    truth: ['Titan’s air is over four times thicker than ours, and its gravity is weaker than the Moon’s. Flying is a contest between those two, and on Titan your arms would win.', 'It’s so cold that water is as hard as rock. The rivers, rain and lakes there are liquid methane, the gas that burns on a kitchen stove.'],
    real: 'It’s a real place, and we’ve landed on it. The Huygens probe came down by parachute in 2005. NASA is building a car-sized drone, Dragonfly, to go back and fly around.',
    school: ['Lift', 'push air down, go up'], briefs: ['Orange smog all day. The Sun is a dim smudge.', 'Rain falls about as fast as snow does here.'], next: ['thick-air', 'mars-town'],
  },
  {
    id: 'giants', q: 'What if people were five times taller?', law: 'size', recipe: { people: 5 },
    headline: 'Giants arrive, sit down immediately', lead: 'Everyone in town grew to the height of a house and then collapsed with a groan. “My knees,” said a spokesman, from the floor.',
    truth: ['Grow five times taller and you also get five times wider and five times deeper. That makes you 125 times heavier. But your leg bones are only 25 times thicker, so each bit of bone carries five times the load.', 'That’s why an elephant isn’t shaped like a big mouse. Its legs have to be thick pillars. Giants in films would break their legs standing up.'],
    real: 'It works the other way too. An ant can fall from a skyscraper and walk off, because small things have a lot of surface and hardly any weight.',
    school: ['Square–cube law', 'area × 25, weight × 125'], briefs: ['Shoe shops overwhelmed, then flattened.', 'The biggest animal ever, the blue whale, lives in water. Out of it, its own weight would crush it.'], next: ['jupiter', 'honey-lake'],
  },
  {
    id: 'honey-lake', q: 'What if the lake were honey?', law: 'lake', recipe: { duck: 1.6, lake: { color: '#f0a020', thick: 5000, dense: 1.42 }, drops: [{ what: 'person', count: 6, size: 1, at: 1 }, { what: 'apple', count: 14, size: 1.4, at: 1.5 }] },
    headline: 'Swimmers “making good time, for honey”', lead: 'The lake has been replaced with honey. Lifeguards say nobody can sink, and nobody can leave either. Bees are treating it as a national holiday.',
    truth: ['Honey is about 40% heavier than water, so it pushes back harder and you’d float high, like a cork. It’s also thousands of times thicker, so it lets go of you very slowly.', 'Those are two separate things. Heavy decides whether you float. Thick decides how fast you move. Cooking oil is thicker than water, yet it floats on top because it’s lighter.'],
    real: 'You can feel the floating half of this in the Dead Sea, where the water is so salty that you can lie back and read a newspaper.',
    school: ['Density and viscosity', 'heavy isn’t the same as thick'], briefs: ['Duck riding higher than ever.', 'Honey sealed in a jar lasts for years. It’s so short of water that almost nothing can grow in it.'], next: ['thick-air', 'giants'],
  },
];
export const editionById = Object.fromEntries(EDITIONS.map((e) => [e.id, e]));

/** The back issue closest to what someone has just done with the dials. */
export function closest(recipe) {
  const l = recipe.laws;
  if (recipe.events?.some((e) => e.do === 'jolt')) return editionById['earth-stops'];
  const score = {
    'everything-attracts': l.pull * 3, 'fast-spin': l.spin * 2.6, 'no-gravity': l.gravity < 0.1 && l.gravity > -0.1 ? 2.4 : 0, 'upside-down': l.gravity <= -0.1 ? 2.5 : 0,
    'moon-town': l.gravity >= 0.1 && l.gravity < 0.27 ? (l.air < 0.1 ? 2.45 : 1.6) : 0, 'mars-town': l.gravity >= 0.27 && l.gravity < 0.8 ? 1.5 : 0, jupiter: l.gravity > 1.2 ? 1.8 : 0,
    'no-air': l.air < 0.3 ? 2.2 : 0, 'thick-air': l.air > 8 ? 2.2 : 0, 'no-friction': l.grip < 0.5 ? 2.1 : 0, 'endless-bounce': l.bounce * 2, 'sun-out': l.sun < 0.2 ? 2.15 : 0,
    'deep-freeze': l.heat < 2 ? 1.9 : 0, 'boiling-day': l.heat > 40 ? 1.9 : 0, giants: recipe.people > 2.2 ? 2.3 : 0,
  };
  const [id, best] = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return best > 0 ? editionById[id] : null;
}

const WORDS = [['earth-stops', /earth.*(stop|still)|stop.*(spin|turn|rotat)/], ['fast-spin', /spin|rotat|faster.*earth/], ['sun-out', /sun\b.*(out|gone|off|vanish|disappear|die|no)|(no|without).*sun\b|dark/], ['mars-town', /mars/], ['jupiter', /jupiter|heavier|more gravity|double gravity/], ['titan-town', /titan|(people|humans|we|i).*(fly|wings)/], ['moon-town', /(on|to) the moon|low gravity/], ['upside-down', /upside|fall up|revers|push/], ['no-gravity', /gravity|float|weightless/], ['no-friction', /friction|slip|slid|ice rink/], ['thick-air', /thick air|air.*(water|thick)|swim.*air/], ['no-air', /\bair\b|oxygen|vacuum|atmosphere/], ['endless-bounce', /bounc|trampoline|rubber/], ['honey-lake', /honey|syrup|jelly|custard/], ['deep-freeze', /cold|freez|winter|snow|ice/], ['boiling-day', /hot|heat|boil|closer|summer/], ['giants', /giant|tall|huge people|bigger people/], ['everything-attracts', /attract|magnet|black hole|pull/]];
/** The back issue a typed question is about, if any. Used when the AI isn't available. */
export const matchEdition = (q) => WORDS.find(([, re]) => re.test(q.toLowerCase()))?.[0] || null;
