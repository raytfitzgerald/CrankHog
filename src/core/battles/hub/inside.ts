// What each building is like inside (Ray, 25 December 2026: "the insides of the buildings also need to be unique to
// what they are"). Every room is laid out from the same few tiles (world.ts), so this says what kind of place each one
// is, and the renderer gives each kind its own floor, walls and furniture (features/battles/town/inside.ts): the gyms
// their own arenas, the shops shelves of stock, the cafés a counter and cakes, the forge its furnace and anvil, and so
// on. It also hangs a few things on the walls, which say their piece when you face them. Nothing here changes where
// anyone can walk.

/** The kinds of inside, by what the building is. A gym's is its own (`gym.<tail>`). */
export type InsideKind =
  | 'home'
  | 'shop'
  | 'cafe'
  | 'inn'
  | 'pen'
  | 'post'
  | 'hall'
  | 'track'
  | 'fish'
  | 'forge'
  | 'tea'
  | 'herbs'
  | 'vet'
  | 'boat'
  | 'shells'
  | 'hut'
  | 'gym.yard'
  | 'gym.quay'
  | 'gym.green'
  | 'gym.mill'
  | 'gym.mast'
  | 'gym.quarry'
  | 'gym.flats'
  | 'gym.peak'

const BY_ID: Readonly<Record<string, InsideKind>> = {
  'hub.pen': 'pen',
  'hub.post': 'post',
  'hub.hall': 'hall',
  'hub.track': 'track',
  'hub.cafe': 'cafe',
  'hub.bonk': 'cafe',
  'hub.anchor': 'inn',
  'hub.house.fish': 'fish',
  'hub.forge': 'forge',
  'hub.house.tea': 'tea',
  'hub.house.f2': 'herbs',
  'hub.house.mb4': 'vet',
  'hub.house.mb3': 'boat',
  'hub.house.mb6': 'forge',
  'hub.house.mb9': 'boat',
  'hub.house.q1': 'boat',
  'hub.house.q3': 'shells',
  'hub.house.q4': 'boat',
  'hub.house.sky': 'hut',
  'hub.house.salt': 'hut',
  'hub.house.salt2': 'hut',
}

/** What kind of place a room is inside; null for anywhere outdoors (and caves and the paddock, drawn as outdoors). */
export function insideOf(mapId: string): InsideKind | null {
  const k = BY_ID[mapId]
  if (k) return k
  if (mapId.startsWith('hub.gym.')) {
    // a gym's rooms on the way to its leader (`hub.gym.quay.loft`) look like the gym
    const tail = mapId.slice('hub.gym.'.length).split('.')[0]!
    return (GYM_KINDS as readonly string[]).includes(`gym.${tail}`) ? (`gym.${tail}` as InsideKind) : 'home'
  }
  if (mapId.startsWith('hub.shop.')) return 'shop'
  if (mapId.startsWith('hub.house.')) return 'home'
  return null
}

const GYM_KINDS = ['gym.yard', 'gym.quay', 'gym.green', 'gym.mill', 'gym.mast', 'gym.quarry', 'gym.flats', 'gym.peak'] as const

export type WallBitKind =
  | 'banner'
  | 'clock'
  | 'poster'
  | 'menu'
  | 'nets'
  | 'herbs'
  | 'chart'
  | 'board'
  | 'screen'
  | 'tools'
  | 'scroll'
  | 'map'
  | 'jerseys'
  | 'wheel'
  | 'lifering'
  | 'antenna'
  | 'gears'
  | 'medals'

/** Something hung on the top wall of a room, at column `x`: drawn on the wall, and faced from the floor below it. */
export interface WallBit {
  readonly map: string
  readonly kind: WallBitKind
  readonly x: number
  readonly says?: string
  /** Which of a few looks (a poster's picture, a banner's colour). */
  readonly look?: number
}

const W = (map: string, kind: WallBitKind, x: number, says?: string, look?: number): WallBit => ({
  map,
  kind,
  x,
  ...(says ? { says } : {}),
  ...(look !== undefined ? { look } : {}),
})

export const WALL_BITS: readonly WallBit[] = [
  // the gyms: each leader's banner over the arena, and something of the place
  W('hub.gym.yard', 'banner', 5, 'NELL’S YARD. Underneath, in smaller letters: WIPE YOUR WHEELS.', 0),
  W('hub.gym.yard', 'tools', 9, 'Pitchforks, a rake and a pump. The pump is the only one Nell lets riders touch.'),
  W('hub.gym.quay', 'banner', 5, 'ROOK’S WALL. Nobody has ever moved one of Rook’s crabs on the first try.', 1),
  W('hub.gym.quay', 'lifering', 9, 'A life ring. Rook says it’s for the crabs, who can’t swim either.'),
  W('hub.gym.quay.loft', 'nets', 3, 'Nets hung up to dry. Something in the corner one is still moving.'),
  W('hub.gym.quay.loft', 'lifering', 9, 'A life ring with ROOK painted on it, and under that, NOT A TOY.'),
  W('hub.gym.quay.slip', 'banner', 4, 'THE SLIPWAY. UP THE ROPES, NOT OVER THEM.', 1),
  W('hub.gym.quay.slip', 'nets', 12, 'More nets. Rook buys them faster than anyone can mend them.'),
  W('hub.gym.green', 'banner', 5, 'MAGS. FASTEST ON THE GREEN, 9 YEARS RUNNING. The 9 has been painted over a 3, then a 6.', 2),
  W('hub.gym.green', 'medals', 9, 'Medals on ribbons, all gold. Mags says the silver ones are in a drawer, face down.'),
  W('hub.gym.mill', 'banner', 5, 'OTTO’S MILL. SLOW AND STEADY. The banner has been up so long it sags in the middle.', 3),
  W('hub.gym.mill', 'gears', 9, 'The mill’s old gears. Nothing turns them since the wheel stuck. Otto says he likes them quiet.'),
  W('hub.gym.flats.tunnel', 'chart', 4, 'A chart of wind speeds. The line for WREN goes off the top of the paper and onto the wall.'),
  W('hub.gym.flats.tunnel', 'board', 12, 'A slate: RECORD TIME THROUGH THE TUNNEL. Under it, WREN, many times. Under that, rubbed out a lot, KIT.'),
  W('hub.gym.flats.sails', 'medals', 4, 'Pennants from land yacht races across the flats. The Salt Hog has won most of them, with nobody aboard.'),
  W('hub.gym.flats.sails', 'map', 10, 'A map of the salt flats, the race lines drawn straight across it. Every line ends at Wren’s door.'),
  W('hub.gym.quarry.shed', 'chart', 3, 'A chalk tally: GOOD STONE, RUBBISH, RIDERS. The riders column is all in the rubbish column.'),
  W('hub.gym.quarry.shed', 'tools', 12, 'Picks hung by size, the biggest first. The biggest has BRANNOCK burnt into the handle.'),
  W('hub.gym.quarry.wall', 'board', 3, 'A slate of routes by grade. The hardest, at the top, is called JUST CARRY THE ROCK.'),
  W('hub.gym.quarry.wall', 'medals', 11, 'Climbing medals on nails, and one bike bell. Nobody will say what the bell was for.'),
  W('hub.gym.peak.boots', 'board', 3, 'A slate: BOOTS OFF. CRAMPONS OFF. EXCUSES OFF.'),
  W('hub.gym.peak.boots', 'tools', 6, 'Ice axes on hooks, each with a name burnt in. One just says SPARE. It looks the most used.'),
  W('hub.gym.peak.bunks', 'chart', 4, 'A weather chart for the week. Every day says WIND. Someone has added: AND THEN SOME.'),
  W('hub.gym.peak.lookout', 'map', 3, 'A map of everything you can see from up here, which is everything. Every road ends at the Summit.'),
  W('hub.gym.peak.lookout', 'medals', 10, 'Pennants from every rider who reached the top. There aren’t many. The Warden has dusted them all.'),
  W('hub.gym.yard.hay', 'tools', 3, 'Pitchforks and a hay knife. Dob says the hay knife is for the hay. He looks at you a bit long.'),
  W('hub.gym.yard.hay', 'board', 8, 'A slate: BALES TODAY 40. RIDERS TODAY 3. RIDERS WHO GOT PAST DOB 0. The 0 has been rubbed out a lot.'),
  W('hub.gym.green.run', 'banner', 4, 'MAGS’S GEESE. DO NOT FEED. DO NOT RACE. DO NOT MAKE EYE CONTACT.', 2),
  W('hub.gym.green.run', 'board', 9, 'A board of geese by name: Big Honk, Little Honk, Sir Hissington, and one just called NO.'),
  W('hub.gym.green.maze', 'map', 4, 'A map of the maze. Someone has drawn a line through it in pen, then crossed the line out.'),
  W('hub.gym.green.maze', 'medals', 13, 'Ribbons from the village show: Best hedge, nine years. Mags’s, not Hob’s. Hob is still upset.'),
  W('hub.gym.mill.sacks', 'chart', 3, 'A chalk tally of sacks carried, in fives. It goes round the wall and out of the window.'),
  W('hub.gym.mill.sacks', 'tools', 9, 'Sack hooks, a scoop and a broom. The broom has never once won against the flour.'),
  W('hub.gym.mill.stones', 'banner', 4, 'OTTO’S STONES. GROUND MILLBROOK’S BREAD FOR A HUNDRED YEARS. NOW THEY GRIND RIDERS.', 3),
  W('hub.gym.mill.stones', 'wheel', 10, 'A spare stone dressing pattern, chalked on a board. Furrows and lands, like a wheel with no spokes.'),
  W('hub.gym.mill.gears', 'gears', 7, 'Cogs and shafts, all still. They’d turn if the wheel outside did.'),
  W('hub.gym.mill.gears', 'scroll', 11, 'The mill’s first deed, framed. It says OTTO at the bottom. It is two hundred years old.'),
  W('hub.gym.mast.cable', 'board', 6, 'A whiteboard: SIGNAL STRENGTH BY DAY. Every day the line dips at half past six, when Iris goes out riding.'),
  W('hub.gym.mast.cable', 'screen', 11, 'A monitor showing the door you just came in by. On it, you, looking at a monitor.'),
  W('hub.gym.mast.relay', 'antenna', 2, 'A bent antenna on two nails. A label says ROOK SAT ON IT.'),
  W('hub.gym.mast.relay', 'screen', 8, 'A screen counting down to something. Nobody here will say what.'),
  W('hub.gym.mast', 'screen', 5, 'A wall of screens. Every one of them is showing you, from a different angle.'),
  W('hub.gym.mast', 'antenna', 9, 'A spare antenna. Iris says it picks up the Pen Town café’s card machine.'),
  W('hub.gym.quarry', 'banner', 5, 'BRANNOCK. EVERYTHING HERE IS UPHILL. A chalk arrow underneath points up.', 4),
  W('hub.gym.quarry', 'tools', 9, 'Picks, a sledgehammer and a chain whip. The chain whip is for the bikes. Probably.'),
  W('hub.gym.flats', 'banner', 5, 'WREN. A stopwatch is painted where a face would be.', 5),
  W('hub.gym.flats', 'clock', 9, 'A race clock, stopped at 0:00.00. Wren says that’s how long the last challenger lasted.'),
  W('hub.gym.peak', 'banner', 5, 'THE WARDEN. NOBODY RIDES UP HERE BY ACCIDENT.', 6),
  W('hub.gym.peak', 'map', 9, 'A map of every road up the mountain. Each one ends in the same place: here.'),
  // the shops: what’s for sale up on the wall (over the shelves, which say their own piece)
  ...['town', 'mill', 'quay', 'salt', 'crag', 'peak', 'fern', 'sky'].flatMap((t) => [
    W(`hub.shop.${t}`, 'jerseys', 4),
    W(`hub.shop.${t}`, 'poster', 8, undefined, 0),
  ]),
  // the cafés
  W('hub.cafe', 'menu', 5, 'The menu. FLAT WHITE, OAT FLAT WHITE, CAKE, MORE CAKE. Somebody has added CHAMOIS CREAM in pencil.'),
  W('hub.cafe', 'wheel', 9, 'An old wooden wheel on the wall. Sal says it came off the first bike in Pen Town.'),
  W('hub.bonk', 'menu', 5, 'The menu, mostly flapjack. ANY FLAPJACK, 3 HOGBUCKS. BONKED? FLAPJACK FREE.'),
  W('hub.bonk', 'poster', 9, 'A poster of a rider face down in a field: DON’T LET THIS BE YOU. EAT SOMETHING.', 1),
  W('hub.anchor', 'nets', 5, 'Fishing nets, with a crab still in one. It’s been there for years. They call him Gerald.'),
  W('hub.anchor', 'lifering', 9),
  // everywhere else
  W('hub.pen', 'board', 8, 'Fen’s chalkboard: who ate what, who’s tired, who bit who. Your Hoggeymon are all ticked.'),
  W('hub.post', 'clock', 9),
  W('hub.hall', 'screen', 5, 'The live board: whoever’s in the hall now, and the bouts being fought.'),
  W('hub.hall', 'screen', 9),
  W('hub.hall', 'poster', 13, 'A poster: QUICK BOUTS, ONE MINUTE A TURN. NO TOILET BREAKS.', 2),
  W('hub.track', 'board', 9, 'Coach Ada’s whiteboard: today’s session, in reps, watts and very small writing.'),
  W('hub.track', 'clock', 5, 'A pace clock, the big red hand going round. Ada times everything. Even lunch.'),
  W('hub.house.fish', 'nets', 5, 'Nets hung up to dry. They smell of the sea and, faintly, of crab.'),
  W('hub.forge', 'tools', 5, 'Hammers, tongs, spoke keys and a truing stand, all on their pegs.'),
  W('hub.house.tea', 'scroll', 5, 'A scroll in neat brushwork: STEEP LONGER THAN YOU THINK. RIDE LONGER THAN YOU THINK.'),
  W('hub.house.f2', 'herbs', 5, 'Bunches of herbs drying from the beams. One of them glows a little.'),
  W('hub.house.mb4', 'chart', 5, 'A chart: HOW TO TELL IF YOUR HOGGEYMON IS TIRED. Step one: it is asleep.'),
  W('hub.house.mb3', 'lifering', 5, 'The ferry’s old life ring, kept for luck.'),
  W('hub.house.q1', 'nets', 5, 'A net half mended, the needle still in it.'),
  W('hub.house.q3', 'poster', 5, 'A chart of shells by shape. Most of them look like helmets.', 3),
  W('hub.house.sky', 'map', 5, 'A map of the Frostfall with the hut circled. Under it: YOU ARE HERE. WELL DONE.'),
  W('hub.house.salt', 'board', 5, 'A tally of salt raked, in chalk, going back years. The last few weeks say RODE INSTEAD.'),
]

export const wallBitsOf = (map: string): readonly WallBit[] => WALL_BITS.filter((b) => b.map === map)
