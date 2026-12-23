// Act II, Chapter 6: The Sawtooth. Fell's frightened people say the Family's big money goes up the mountain to a farm
// at the top, to a woman called Mother Agathe, and Loin goes up after her with a knife from the barn rack in the crate.
// The climb in three sets of switchbacks, supper, the hairpin with the two crosses, a night on her cot, and in the
// morning the price of supper: her dogs, then Agathe herself, all the way down. Then what he does with her at the
// bottom. Ray's story, r03.md. Flag names and map ids are save keys: never rename one.

import { type MapAdds } from './extend'
import { Painter } from '../../world/paint'
import { type GameMap, type Script, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

/* ---------- the Sawtooth road: the mountain's foot, east of Bramblecross ---------- */
// (the mountain is a cliff face along the top of the road with scree at its foot, the pines thin and dark: from here on
// up, nothing is the valley's farmland)
const road = new Painter(24, 14, 'g')
  .rect(0, 0, 24, 4, 'C').rect(0, 4, 24, 1, 'z').rect(0, 13, 24, 1, 'n').rect(0, 0, 1, 14, 'n').rect(23, 0, 1, 14, 'n')
  .set(1, 4, 'n').set(22, 4, 'n')
  // the road, west back to town and east on toward Gloamwood
  .rect(0, 6, 24, 2, 'p')
  // the Sawtooth itself, up from the waystone, cut into the cliff
  .rect(17, 0, 2, 6, 'p')
  .set(12, 4, 'r').set(20, 4, 'r').set(6, 4, 'r').set(11, 10, 'r').set(21, 9, 'r').rect(12, 5, 3, 1, 'z').set(21, 5, 'z')
  .set(15, 5, 'w').set(20, 5, 's')
  .set(4, 10, 'n').set(8, 11, 'n').set(3, 9, 'n').set(14, 11, 'n').set(18, 10, 'n').set(20, 11, 'n')
  .set(6, 9, 'F').set(16, 10, 'F').set(9, 9, 'z').set(10, 9, 'z')

const MOUNTAIN_TILES = {
  C: T('cliff', false), z: T('scree', true), n: T('pine', false), v: T('drop', false), r: T('rock', false),
}

export const SAWTOOTH_ROAD: GameMap = {
  id: 'sawtooth.road',
  name: 'The Sawtooth road',
  rows: road.rows(),
  legend: {
    ...MOUNTAIN_TILES, g: T('grass', true), p: T('path', true), F: T('flowers', true),
    w: T('waystone', false), s: T('sign', false),
  },
  warps: [
    // three steps in from the town's east edge, so Gristle comes in behind him clear of it
    { x: 0, y: 6, to: { map: 'bramblecross.town', x: 30, y: 9, dir: 'left' } },
    { x: 0, y: 7, to: { map: 'bramblecross.town', x: 30, y: 10, dir: 'left' } },
  ],
  npcs: [
    // at the bottom, her bike against the waystone, waiting for him to decide (beside the stone, not in front of it)
    { id: 'agathe.foot', who: 'agathe', x: 13, y: 6, dir: 'left', keepsFacing: true, when: ['c6-agathe.won', '!c6.choice'], talk: [{ script: 'c6.foot.choice' }] },
    // (round 3) her bike against the waystone while she waits, one of the people on the map, so it can go with her when
    // she takes it (the free way); after the choice it's the decor below, where the knife leaves it
    { id: 'bike.foot', who: 'bike.agathe', x: 14, y: 5, dir: 'right', keepsFacing: true, when: ['c6-agathe.won', '!c6.choice'], talk: [{ script: 'c6.bike' }] },
  ],
  decor: [
    // her bike against the waystone, after the knife (before the choice it's bike.foot, above)
    { who: 'bike.agathe', x: 14, y: 5, dir: 'right', block: true, when: ['c6.choice', '!c6.agathe.free', '!c6.agathe.wardens'] },
  ],
  triggers: [
    // up the Sawtooth: the first switchbacks ridden, or walked once they have been
    ...[17, 18].flatMap((x) => [
      { x, y: 0, script: 'c6.climb.ask', when: ['c6', '!c6.half'] },
      { x, y: 0, script: 'c6.up', when: ['c6.half'] },
    ]),
    // the road on east, to Gloamwood: Chapter 7
    ...[6, 7].flatMap((y) => [
      { x: 23, y, script: 'c6.east.top', when: ['c6.top', '!c6.done'] },
      { x: 23, y, script: 'c6.east', when: ['c6', '!c6.top', '!c6.done'] },
      { x: 23, y, script: 'c6.east.later', when: ['c6.done'] },
    ]),
  ],
  things: [
    { x: 15, y: 5, talk: [{ when: ['c6.agathe.dead'], script: 'c6.waystone.dead' }, { when: ['c6.done'], script: 'c6.waystone.after' }, { script: 'c6.waystone' }] },
    { x: 20, y: 5, talk: [{ script: 'c6.road.sign' }] },
    // (round 2) the bike's lines only where the bike is drawn
    { x: 14, y: 5, talk: [{ when: ['c6.agathe.dead'], script: 'c6.bike.dead' }, { when: ['c6-agathe.won', '!c6.agathe.free', '!c6.agathe.wardens'], script: 'c6.bike' }] },
  ],
}

/* ---------- the hairpin: a third of the way up, the bend with the rail and the two crosses ---------- */
// (past the rail, round the outside of the bend, the mountain stops: the drop, and the valley far down in the haze)
const hairpin = new Painter(22, 16, 'z')
  .rect(0, 0, 14, 5, 'v').rect(0, 0, 3, 16, 'v')
  .rect(16, 0, 6, 5, 'C').rect(21, 0, 1, 16, 'C').rect(3, 15, 19, 1, 'C')
  // up from the foot, round the bend, and on up to the farm
  .rect(4, 8, 2, 8, 'p').rect(4, 6, 12, 2, 'p').rect(14, 0, 2, 6, 'p')
  // the iron rail round the outside of the bend, one run with its corner
  .rect(3, 5, 11, 1, 'f').rect(3, 6, 1, 9, 'f')
  // the two crosses, on the inside of it, in a plot of grass with its corners let go to the scree
  .rect(6, 8, 5, 4, 'g').set(6, 8, 'z').set(10, 8, 'z').set(6, 11, 'z').set(10, 11, 'z').set(7, 9, 'x').set(9, 9, 'x').set(8, 11, 'F')
  // the kidlet's rocks above the road, and the flat one it stands on
  .rect(17, 9, 3, 1, 'r').set(16, 10, 'r').set(18, 10, 'k')
  .set(19, 12, 'r').set(16, 13, 'r').rect(9, 13, 3, 1, 'r').set(12, 12, 'r')
  .set(18, 5, 'o')
  .set(20, 7, 'n').set(19, 14, 'n').set(14, 11, 'n').set(7, 13, 'n')

export const HAIRPIN: GameMap = {
  id: 'sawtooth.hairpin',
  name: 'The hairpin',
  rows: hairpin.rows(),
  legend: {
    ...MOUNTAIN_TILES, g: T('grass', true), p: T('path', true), F: T('flowers', true), f: T('rail', false), x: T('cross', false),
    o: T('trough', false), k: T('slab', true),
  },
  warps: [
    { x: 4, y: 15, to: { map: 'sawtooth.road', x: 17, y: 2, dir: 'down' } },
    { x: 5, y: 15, to: { map: 'sawtooth.road', x: 18, y: 2, dir: 'down' } },
  ],
  npcs: [
    // a wild goat kid on its rock, butting at anything on wheels (gone up the rocks for the evening)
    { id: 'kidlet', who: 'kidlet', x: 18, y: 10, dir: 'left', when: ['c6', '!c6-kidlet.won', '!c6.supper'], talk: [{ when: ['c6-kidlet.lost'], script: 'c6.kidlet.again' }, { script: 'c6.kidlet' }] },
    // after supper, with the lantern, between her two boys
    { id: 'agathe.hairpin', who: 'agathe', x: 8, y: 9, dir: 'up', keepsFacing: true, when: ['c6.supper', '!c6.crosses'], talk: [{ script: 'c6.crosses' }] },
  ],
  decor: [
    // her lantern, set down on the grass by the crosses
    // (round 2) beside the right-hand cross, to her side, not under her; gone once she picks it up again
    { who: 'lantern', x: 10, y: 9, block: true, when: ['c6.supper', '!c6.crosses', '!c6.lantern.up'] },
  ],
  triggers: [
    ...[14, 15].flatMap((x) => [
      { x, y: 0, script: 'c6.climb.ask2', when: ['c6.half', '!c6.top'] },
      { x, y: 0, script: 'c6.to.farm', when: ['c6.top'] },
    ]),
  ],
  things: [
    ...[7, 9].map((x) => ({ x, y: 9, talk: [{ when: ['c6.crosses'], script: 'c6.cross.after' }, { script: 'c6.cross' }] })),
    ...[[3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5], [11, 5], [12, 5], [13, 5], ...[6, 7, 8, 9, 10, 11, 12, 13, 14].map((y) => [3, y])]
      .map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c6.crosses'], script: 'c6.rail.after' }, { script: 'c6.rail' }] })),
    { x: 18, y: 5, talk: [{ script: 'c6.spring' }] },
  ],
}

/* ---------- Agathe's farm, at the top ---------- */
// (rock behind it, the fence along the edge, and past the fence nothing: the drop to the whole valley)
const farm = new Painter(22, 14, 'g')
  .rect(0, 0, 22, 1, 'C').rect(0, 0, 1, 14, 'C').rect(21, 0, 1, 14, 'C').rect(0, 13, 22, 1, 'v')
  // the house, and the barn
  .rect(2, 1, 7, 2, 'R').rect(2, 3, 7, 2, 'H').set(3, 4, 'W').set(7, 4, 'W').set(5, 4, 'D')
  .rect(13, 1, 7, 2, 'B').rect(13, 3, 7, 2, 'H').set(16, 4, 'b')
  .set(10, 3, 'P').set(11, 3, 'P').set(12, 4, 'o')
  // the path from the door down to the gate, and out of it
  .rect(5, 5, 7, 1, 'p').rect(10, 5, 2, 9, 'p')
  .rect(1, 12, 9, 1, 'f').rect(12, 12, 9, 1, 'f').set(10, 12, 'G').set(11, 12, 'G')
  .set(9, 11, 's')
  .rect(14, 6, 6, 2, 'z').rect(1, 9, 3, 3, 'z').set(2, 10, 'r').set(19, 9, 'r').set(18, 11, 'r')
  .set(1, 6, 'n').set(20, 11, 'n').set(1, 1, 'n').set(20, 1, 'n')
  .set(3, 8, 'F').set(17, 9, 'F').set(15, 10, 'F').set(6, 10, 'F')

export const FARM: GameMap = {
  id: 'sawtooth.farm',
  name: 'Agathe’s farm',
  rows: farm.rows(),
  nightLamps: true,
  legend: {
    ...MOUNTAIN_TILES, g: T('grass', true), p: T('path', true), F: T('flowers', true), f: T('fence', false),
    G: T('gate', true), R: T('roof', false), B: T('barnroof', false), H: T('housewall', false), W: T('housewindow', false),
    D: T('housedoor', true), b: T('barndoor', false), P: T('woodpile', false), o: T('trough', false), s: T('sign', false),
  },
  warps: [
    { x: 5, y: 4, to: { map: 'sawtooth.house', x: 6, y: 6, dir: 'up' } },
    // three steps down from the bend, so Gristle comes in behind him on the road
    { x: 10, y: 13, to: { map: 'sawtooth.hairpin', x: 14, y: 2, dir: 'down' } },
    { x: 11, y: 13, to: { map: 'sawtooth.hairpin', x: 15, y: 2, dir: 'down' } },
  ],
  npcs: [
    // at her gate when he comes up, until she's taken him in
    { id: 'agathe.gate', who: 'agathe', x: 11, y: 10, dir: 'left', when: ['c6.top', '!c6.gate'], talk: [{ script: 'c6.gate.again' }] },
    // in the morning, with her bike, the price of supper
    // (round 2) on the grass beside the path, so he meets her from the side and her head is never over his
    { id: 'agathe.yard', who: 'agathe', x: 12, y: 9, dir: 'left', when: ['c6.morning', '!c6-agathe.won'], talk: [{ when: ['c6-agathe.lost'], script: 'c6.agathe.again' }, { when: ['c6.agathe.1'], script: 'c6.agathe.ready' }, { script: 'c6.agathe' }] },
    // home again, if he let her go
    { id: 'agathe.home', who: 'agathe', x: 11, y: 7, dir: 'down', when: ['c6.agathe.free'], talk: [{ when: ['c6.agathe.home.1'], script: 'c6.agathe.home.again' }, { script: 'c6.agathe.home' }] },
    // her dogs, from when they come round the barn to look at him (round 3: a tile clear of the morning bike at 13,9); with her gone, Bell at the gate and Moss by the door (round 5: Bell along the fence from the gate, so Gristle has the tile by Loin's side with a gap)
    { id: 'bell', who: 'bell', x: 15, y: 8, dir: 'left', when: ['c6.gate', '!c6.agathe.wardens', '!c6.agathe.dead'], talk: [{ when: ['c6-agathe.p1.won'], script: 'c6.bell.after' }, { script: 'c6.bell' }] },
    { id: 'moss', who: 'moss', x: 16, y: 10, dir: 'left', wander: 1, when: ['c6.gate', '!c6.agathe.wardens', '!c6.agathe.dead'], talk: [{ when: ['c6-agathe.p1.won'], script: 'c6.moss.after' }, { script: 'c6.moss' }] },
    { id: 'bell.alone', who: 'bell', x: 14, y: 11, dir: 'down', keepsFacing: true, when: ['c6.choice', '!c6.agathe.free'], talk: [{ script: 'c6.bell.alone' }] },
    { id: 'moss.alone', who: 'moss', x: 4, y: 5, dir: 'right', keepsFacing: true, when: ['c6.choice', '!c6.agathe.free'], talk: [{ when: ['c6.moss.fed'], script: 'c6.moss.fed' }, { script: 'c6.moss.alone' }] },
  ],
  decor: [
    // her bike: by her in the yard in the morning, and home with her if he let her go
    { who: 'bike.agathe', x: 13, y: 9, dir: 'left', block: true, when: ['c6.morning', '!c6-agathe.won'] },
    { who: 'bike.agathe', x: 12, y: 7, dir: 'left', block: true, when: ['c6.agathe.free'] },
    // Moss's bowl by the door, with her gone
    { who: 'bowl', x: 4, y: 6, block: true, when: ['c6.choice', '!c6.agathe.free'] },
  ],
  triggers: [
    // down through the gate while she's expecting him: the pot, the dark, the price of supper (c5.east.dusk's way)
    ...[10, 11].map((x) => ({ x, y: 12, script: 'c6.gate.down', when: ['c6.top', '!c6-agathe.won'] })),
  ],
  things: [
    { x: 9, y: 11, talk: [{ script: 'c6.farm.sign' }] },
    ...[3, 7].map((x) => ({ x, y: 4, talk: [{ when: ['c6.choice', '!c6.agathe.free'], script: 'c6.farm.window.empty' }, { when: ['c6.agathe.free'], script: 'c6.farm.window.free' }, { when: ['c6.crosses', '!c6.morning'], script: 'c6.farm.window.night' }, { script: 'c6.farm.window' }] })),
    { x: 16, y: 4, talk: [{ script: 'c6.barn' }] },
    ...[10, 11].map((x) => ({ x, y: 3, talk: [{ script: 'c6.woodpile' }] })),
    { x: 12, y: 4, talk: [{ script: 'c6.pump' }] },
    // (round 2) each with its decor's own when: nothing talks from an empty tile
    { x: 13, y: 9, talk: [{ when: ['c6.morning', '!c6-agathe.won'], script: 'c6.bike.yard' }] },
    { x: 12, y: 7, talk: [{ when: ['c6.agathe.free'], script: 'c6.bike.home' }] },
    { x: 4, y: 6, talk: [{ when: ['c6.choice', '!c6.agathe.free', 'c6.moss.fed'], script: 'c6.bowl.fed' }, { when: ['c6.choice', '!c6.agathe.free'], script: 'c6.bowl' }] },
  ],
}

/* ---------- her kitchen ---------- */
// (the cot against the range, the long table with a chair at each end and her place and his across it, two more chairs
// against the far wall, the photographs on the wall behind her place)
const house = new Painter(14, 9, '.')
  .rect(0, 0, 14, 1, '#').rect(0, 0, 1, 9, '#').rect(13, 0, 1, 9, '#').rect(0, 8, 14, 1, '#')
  .set(4, 0, 'w').set(11, 0, 'w').set(6, 0, 'P').set(7, 0, 'P')
  .set(2, 1, 's').set(3, 1, 's').set(1, 1, 'b').set(1, 2, 'b')
  .rect(5, 4, 3, 1, 'T').set(4, 4, 'c').set(8, 4, 'c')
  .set(12, 1, 'c').set(12, 2, 'c').set(10, 1, 'd')
  .set(6, 8, 'D').set(7, 8, 'D')

/** Where Loin wakes, and goes to bed: on the floor by the cot, looking at it. */
const BY_THE_COT = { map: 'sawtooth.house', x: 2, y: 2, dir: 'left' } as const

export const HOUSE: GameMap = {
  id: 'sawtooth.house',
  name: 'Agathe’s kitchen',
  indoors: true,
  rows: house.rows(),
  legend: {
    '#': T('wall', false), w: T('window', false), P: T('photos', false), '.': T('floor', true), s: T('stove', false), T: T('table', false),
    c: T('chair', false), b: T('bed', false), d: T('dresser', false), D: T('door', true),
  },
  warps: [
    { x: 6, y: 8, to: { map: 'sawtooth.farm', x: 5, y: 6, dir: 'down' } },
    { x: 7, y: 8, to: { map: 'sawtooth.farm', x: 5, y: 6, dir: 'down' } },
  ],
  npcs: [
    { id: 'agathe.house', who: 'agathe', x: 3, y: 2, dir: 'down', when: ['c6.gate', '!c6.supper'], talk: [{ script: 'c6.supper' }] },
    // back from the hairpin, at the table with the lamp, until morning
    { id: 'agathe.night', who: 'agathe', x: 6, y: 3, dir: 'down', across: true, when: ['c6.crosses', '!c6.morning'], talk: [{ when: ['c6.agathe.night.1'], script: 'c6.agathe.night.again' }, { script: 'c6.agathe.night' }] },
  ],
  decor: [
    // her place at the table, under the photographs, and his across from it
    { who: 'chair', x: 6, y: 3, dir: 'down' },
    // his, out for supper; pushed in under the table edge from the night on
    { who: 'chair', x: 6, y: 5, dir: 'up', when: ['!c6.crosses'] },
    { who: 'chair.in', x: 6, y: 5, when: ['c6.crosses'] },
    // the lamp and her cup on the table through the night
    { who: 'lamp.cup', x: 6, y: 4, when: ['c6.crosses', '!c6.morning'] },
    // (round 2) supper on the table, and two bowls out on it if he lets her go home
    { who: 'bowls.l', x: 5, y: 4, when: ['c6.gate', '!c6.crosses'] },
    { who: 'bowls.r', x: 7, y: 4, when: ['c6.gate', '!c6.crosses'] },
    { who: 'bowls.empty', x: 6, y: 4, when: ['c6.agathe.free'] },
  ],
  things: [
    ...[1, 2].map((y) => ({ x: 1, y, talk: [{ when: ['c6.choice', '!c6.agathe.free'], script: 'c6.cot.gone' }, { when: ['c6.morning'], script: 'c6.cot.morning' }, { when: ['c6.crosses'], script: 'c6.sleep' }, { script: 'c6.cot.notyet' }] })),
    ...[2, 3].map((x) => ({ x, y: 1, talk: [{ when: ['c6.choice', '!c6.agathe.free'], script: 'c6.stove.gone' }, { when: ['c6.agathe.free'], script: 'c6.stove.free' }, { when: ['c6.morning'], script: 'c6.stove.morning' }, { when: ['c6.supper'], script: 'c6.stove.after' }, { script: 'c6.stove' }] })),
    ...[6, 7].map((x) => ({ x, y: 0, talk: [{ when: ['c6.choice', '!c6.agathe.free'], script: 'c6.photos.gone' }, { when: ['c6.crosses'], script: 'c6.photos.after' }, { script: 'c6.photos' }] })),
    ...[5, 6, 7].map((x) => ({ x, y: 4, talk: [{ when: ['c6.agathe.free'], script: 'c6.table.free' }, { when: ['c6.crosses', '!c6.morning'], script: 'c6.table.night' }, { when: ['c6.gate', '!c6.supper'], script: 'c6.table.supper' }, { script: 'c6.table' }] })),
    ...[4, 8].map((x) => ({ x, y: 4, talk: [{ script: 'c6.table' }] })),
    ...[1, 2].map((y) => ({ x: 12, y, talk: [{ script: 'c6.chairs.wall' }] })),
    { x: 10, y: 1, talk: [{ script: 'c6.dresser' }] },
    ...[4, 11].map((x) => ({ x, y: 0, talk: [{ when: ['c6.crosses', '!c6.morning'], script: 'c6.window.night' }, { when: ['c6.morning', '!c6-agathe.won'], script: 'c6.window.morning' }, { script: 'c6.window' }] })),
  ],
}

/* ---------- what Chapter 6 adds to Bramblecross: the town once the Sawtooth's done with ---------- */
const DONE = ['c6.done']
export const CHAPTER6_ADDS: Readonly<Record<string, MapAdds>> = {
  'bramblecross.town': {
    hide: { 'corin.town': ['!c6.agathe.wardens'] },
    talk: {
      hollis: [{ when: [...DONE, 'c6.hollis.1'], script: 'c6.hollis.again' }, { when: DONE, script: 'c6.hollis' }],
      bryn: [{ when: [...DONE, 'c6.bryn.1'], script: 'c6.bryn.again' }, { when: DONE, script: 'c6.bryn' }],
      'corin.town': [{ when: [...DONE, 'c6.corin.1'], script: 'c6.corin.again' }, { when: DONE, script: 'c6.corin' }],
      pim: [{ when: DONE, script: 'c6.pim' }],
      'ned.town': [{ when: DONE, script: 'c6.ned' }],
      'ama.town': [{ when: DONE, script: 'c6.ama' }],
    },
    npcs: [
      // walked into town to the post, on the Wardens' way: at its door until Hollis takes her in
      { id: 'agathe.post', who: 'agathe', x: 6, y: 7, dir: 'down', keepsFacing: true, when: ['c6.agathe.wardens', '!c6.done'], talk: [] },
      // (round 2) on the Wardens' way, Corin a few steps along from the post, out of her way and the bike's
      { id: 'corin.post', who: 'corin', x: 11, y: 7, dir: 'left', when: ['c6.agathe.wardens'], talk: [{ when: [...DONE, 'c6.corin.1'], script: 'c6.corin.again' }, { when: DONE, script: 'c6.corin' }] },
    ],
    decor: [
      // the bike she pushed into town, left by the post's door (a row down from the sign, so the two never overlap)
      { who: 'bike.agathe', x: 8, y: 7, dir: 'left', block: true, when: ['c6.agathe.wardens'] },
    ],
    things: [
      { x: 8, y: 6, talk: [{ when: ['c6.agathe.wardens'], script: 'c6.post.sign' }, { when: ['c6.done'], script: 'c6.post.sign.old' }] },
      { x: 6, y: 5, talk: [{ when: ['c6.agathe.wardens'], script: 'c6.post.door' }] },
      { x: 8, y: 7, talk: [{ when: ['c6.agathe.wardens'], script: 'c6.bike.post' }] },
    ],
  },
  'bramblecross.inn': {
    talk: { wenna: [{ when: [...DONE, 'c6.wenna.1'], script: 'c6.wenna.again' }, { when: DONE, script: 'c6.wenna' }] },
  },
  'bramblecross.counting': {
    talk: { fell: [{ when: [...DONE, 'c6.fell.1'], script: 'c6.fell.again' }, { when: DONE, script: 'c6.fell' }] },
  },
}

/* ---------- the scripts ---------- */
// (round 2) a step in through it, so Gristle comes in a length to his side rather than on top of him on the gate
const TO_FARM_GATE = { map: 'sawtooth.farm', x: 10, y: 11, dir: 'up' } as const

export const CHAPTER6_SCRIPTS: Readonly<Record<string, Script>> = {
  // from the Toll Gate's east road, the morning after Chapter 5 (whose last night already said where the money goes)
  'c6.open': [
    { chapter: 6, title: 'The Sawtooth' },
    { set: 'c6' },
    { warp: { map: 'sawtooth.road', x: 3, y: 6, dir: 'right' } },
    { checkpoint: true },
    { fade: 'in' },
    { if: ['c5.bread.morning'], then: [{ narrate: 'Bryn’s two loaves are still warm in the crate. The road out of Bramblecross runs east, and then it goes up.' }], else: [
      { narrate: 'The road out of Bramblecross runs east, and then it goes up.' },
    ] },
    { narrate: 'Everybody he passed on the way out of town looked at the mountain, and then at him, and then somewhere else.' },
    { narrate: 'There’s a knife in the crate. A barn knife, off the rack at Lowfield, from the night. He hasn’t taken it out since. He knows exactly where it is.' },
  ],
  'c6.into': [{ warp: { map: 'sawtooth.road', x: 3, y: 6, dir: 'right' } }],
  'c6.east': [{ narrate: 'The road on east goes into the trees, toward Gloamwood. Not today. The mountain first.' }, { back: true }],
  'c6.east.top': [{ narrate: 'The road on east, into the trees. Not yet. Agathe first.' }, { back: true }],
  'c6.east.later': [{ narrate: 'The road on east, into Gloamwood. Chapter 7 isn’t built yet; this is as far as the story goes for now.' }, { back: true }],
  'c6.waystone': [{ narrate: 'THE SAWTOOTH. HILL FARMS. Under it somebody has cut, deeper and more recently: ALL OF IT UP.' }],
  'c6.waystone.after': [{ narrate: 'THE SAWTOOTH. HILL FARMS. ALL OF IT UP. There’s a scrape on the stone at handlebar height, where she leaned her bike.' }],
  'c6.waystone.dead': [{ narrate: 'THE SAWTOOTH. HILL FARMS. ALL OF IT UP. Her bike is still against it, where she leaned it. Nobody’s come for it.' }],
  'c6.bike': [{ narrate: 'Agathe’s bike, against the waystone. A big heavy frame, painted a long time ago, and the tyres pumped hard this morning.' }],
  'c6.bike.dead': [{ narrate: 'Her bike. The tyres she pumped this morning are still hard. Nobody is going to ride it up the mountain.' }],
  'c6.bike.yard': [{ narrate: 'Agathe’s bike. A big heavy frame, painted a long time ago. The tyres are as hard as she is.' }],
  'c6.bike.home': [{ narrate: 'Her bike, home against the wall. There’s fresh mud on it from the bottom of the mountain.' }],
  'c6.bike.post': [{ narrate: 'Agathe’s bike, against the post’s wall where she left it. Nobody in Bramblecross has touched it.' }],
  'c6.road.sign': [{ narrate: 'NO WARDENS PAST THIS POINT. Nobody’s signed it. Nobody needed to.' }],

  /* the climb */
  'c6.climb.ask': [
    { narrate: 'The Sawtooth goes straight up off the road between the rocks, and then it doesn’t go straight anywhere. Switchbacks, all the way to the top.' },
    { narrate: 'Low gear, low cadence, and hold it. Under 75 rpm. The mountain doesn’t care how fast your legs go round.' },
    { choice: ['Ride the first switchbacks (10 min at 88 to 95 %, under 75 rpm)', 'Not yet'], then: [
      [{ ride: 'c6.climb.1' }],
      [{ narrate: 'Loin looks up at it, and his legs look up at it too, and he steps back off it to think.' }, { back: true }],
    ] },
  ],
  'c6.climb.1.done': [
    { fade: 'out' },
    { set: 'c6.half' },
    { warp: { map: 'sawtooth.hairpin', x: 4, y: 11, dir: 'up' } },
    { checkpoint: true },
    { fade: 'in' },
    { if: ['c6.climb.1.under'], then: [{ narrate: 'He gets there. It isn’t pretty, and nobody saw.' }] },
    { if: ['c6.climb.1.over'], then: [{ narrate: 'He went at the first set as if it had done something to him. The top of it did something back.' }] },
    { narrate: 'A third of the way, about. A hairpin with an iron rail round the outside of it, and past the rail nothing: the valley, a long way down.' },
    { narrate: 'Two wooden crosses on the inside of the bend, the grass cut neat round them.' },
    { narrate: 'Up on the rocks past the spring, something small with horns is watching the bike.' },
  ],
  'c6.up': [{ warp: { map: 'sawtooth.hairpin', x: 4, y: 13, dir: 'up' } }],
  'c6.climb.ask2': [
    { narrate: 'The rest of the Sawtooth: two more sets of switchbacks, steeper. Somewhere up there is a farm.' },
    // (round 2) the kidlet's a one-time chance: over the top, the story doesn't bring him back down this way till it's done
    { if: ['!c6-kidlet.won'], then: [{ narrate: 'Up on the rocks by the bend, the goat kid is still watching the bike. It won’t be on its rock by the time he’s back down this way.' }] },
    { choice: ['Ride the rest of the climb (2 \u00d7 10 min at 88 to 95 %, under 75 rpm)', 'Not yet'], then: [
      [{ ride: 'c6.climb.2' }],
      [{ narrate: 'He stops and gets his breath. The mountain waits. It’s good at that.' }, { back: true }],
    ] },
  ],
  'c6.climb.2.done': [
    { fade: 'out' },
    { if: ['c6.climb.2.under'], then: [{ narrate: 'His legs went somewhere in the second set and haven’t come back.' }] },
    { if: ['c6.climb.2.over'], then: [{ narrate: 'Too hard on the second set. His legs are telling him so, and there’s a third.' }] },
    { narrate: 'The last switchbacks. Above the trees now, just rock and wind, and the road cut into the side of it like somebody did it with a spoon.' },
    { ride: 'c6.climb.3' },
  ],
  'c6.climb.3.done': [
    { fade: 'out' },
    { set: 'c6.top' },
    { warp: TO_FARM_GATE },
    { run: 'c6.gate' },
  ],
  'c6.to.farm': [{ warp: { map: 'sawtooth.farm', x: 10, y: 11, dir: 'up' } }],
  'c6.kidlet': [
    { narrate: 'A goat kid, up on the rocks above the road. All legs. It looks at the bike, lowers its head, and decides it doesn’t like wheels.' },
    { narrate: 'A kidlet climbs, and a spinner glances right off that hard little head. Gristle doesn’t glance off anything: put him on it.' },
    { narrate: 'And Grit’s short up here. When the big move’s out of reach, Push on, and save it for Grind down.' },
    { choice: ['Send your pets in', 'Leave it'], then: [
      [{ run: 'c6.kidlet.go' }],
      [{ narrate: 'The kidlet watches him go with its head down, ready, in case he changes his mind.' }],
    ] },
  ],
  'c6.kidlet.again': [
    { narrate: 'The kidlet is back on its rock, chewing, as if your pets had never been there at all.' },
    { choice: ['Send your pets in again', 'Leave it'], then: [
      [{ run: 'c6.kidlet.go' }],
      [{ narrate: 'It bleats at him. It sounds like a laugh.' }],
    ] },
  ],
  // (round 3) its own script, as the dogs' is, so a reload mid-fight comes back to the fight where it was fought
  'c6.kidlet.go': [{ checkpoint: true }, { fight: 'c6-kidlet', phase: 1 }],
  'c6-kidlet.after': [
    { if: ['c6-kidlet.won'], then: [
      { narrate: 'The kidlet gives up, all at once, and goes off up the rocks in three bounces as if it was leaving anyway.' },
      { walk: 'kidlet', path: ['up', 'up', 'up', 'up'], off: true },
      { narrate: 'Pip, the field mouse and Gristle go up two levels each. That was a proper fight.' },
    ], else: [
      { narrate: 'The kidlet butts your pets off the road one after another, and goes back up on its rock to chew. You can try it again.' },
    ] },
  ],
  'c6.cross': [{ narrate: 'Two wooden crosses on the inside of the bend. No names that he can see. Somebody keeps the grass cut round them, and there are flowers in a jar.' }],
  'c6.cross.after': [{ narrate: 'Tomas. Jude. Cut small into the backs of the bars, where you only see them if you know to look.' }],
  'c6.rail': [{ narrate: 'An iron rail round the outside of the bend. Good work, and newer than the road. Past it the mountain just stops.' }],
  'c6.rail.after': [{ narrate: 'The Family’s rail. A month, she said. Twenty years the Wardens were paid for it, and then a month.' }],
  'c6.spring': [{ narrate: 'Water coming out of the rock into an old trough. It’s so cold it hurts his teeth. Gristle drinks for a long time.' }],

  /* the gate */
  'c6.gate': [
    { checkpoint: true },
    // (the camera up the yard, so the farm is on screen as it's named)
    // (round 2) the farm whole for the first line, roofs and all; then down to the gate, her above the box
    { camera: '10,4' },
    { fade: 'in' },
    { narrate: 'He comes over the top with nothing left in his legs but the anger, and not much of that.' },
    { camera: '10,9' },
    { narrate: 'A farm. A gate. A woman at the gate, enormous, in an apron, with a wooden spoon in her hand, as if she’d heard him coming from halfway down.' },
    { camera: null },
    { narrate: 'She looks at his shoulder. At the pigeon. At the razorback. At him.' },
    { say: 'agathe', text: 'Bloody hell. Sit down before you fall down, you stupid boy.', mood: 1 },
    { say: 'agathe', text: 'No. Don’t talk. Whatever it is, it’ll keep till you’ve eaten. Pot’s on. In.', mood: 0 },
    { walk: 'agathe.gate', to: [[10, 5], [5, 5]], path: ['up'], off: true },
    { set: 'c6.gate' },
    // her dogs, round the side of the barn as the line says
    { come: 'bell', at: [20, 6], dir: 'left' },
    { come: 'moss', at: [20, 7], dir: 'left' },
    { walk: 'bell', to: [[15, 8]], together: true, facing: 'down' },
    { walk: 'moss', to: [[16, 10]], together: true, facing: 'left' },
    { narrate: 'Two old dogs come round the side of the barn to look at him, a ginger one and a grey. The grey one growls at Gristle. Gristle doesn’t blink.' },
  ],
  'c6.gate.again': [{ say: 'agathe', text: 'In, I said.', mood: 0 }],
  // out of the gate again, before she's done with him: turned back, as the town's road was at dusk
  'c6.gate.down': [
    { if: ['c6.crosses', '!c6.morning'], then: [
      { narrate: 'Not in the dark. Not down that bend. It’s had two already.' },
    ], else: [{ if: ['c6.morning'], then: [
      { say: 'agathe', text: 'Where do you think you’re going? Price of supper first. Over here.', mood: 1 },
    ], else: [{ if: ['c6.supper'], then: [
      { narrate: 'Not in the dark.' },
    ], else: [
      { narrate: 'From the house, over the smell of the soup:' },
      { say: 'agathe', text: 'That pot won’t eat itself. In.', mood: 0 },
    ] }] }] },
    { back: true },
  ],

  /* supper */
  'c6.supper': [
    { say: 'agathe', text: 'Sit. Not there, that’s Bell’s. There.', mood: 0 },
    // to the table: her place under the photographs, his across from it
    { walk: 'agathe.house', to: [[6, 3]], together: true, facing: 'down' },
    { walk: 'loin', to: [[6, 5]], path: [], facing: 'up' },
    { wait: 0.3, walks: true },
    { narrate: 'Soup with barley in it, and bread, and then more soup. She doesn’t ask him anything. She watches him eat the way you’d watch a fire you’d just got going.' },
    { say: 'agathe', text: 'You’ve a knife in that crate. Barn knife, by the handle on it. I saw it when you came through my gate.', mood: 0 },
    { say: 'agathe', text: 'Eat your soup.', mood: 0 },
    { narrate: 'Loin eats his soup.' },
    { narrate: 'On the wall behind her there are photographs. Two boys on one bike, the same two boys older, on two.' },
    { choice: ['Ask about the photographs', 'Say nothing'], cancel: null, then: [
      [{ say: 'agathe', text: 'My two. Later. You’ve a mouth full of bread.', mood: 0 }],
      [{ narrate: 'He says nothing. She lets him.' }],
    ] },
    { say: 'agathe', text: 'Fell’s lot sent you, didn’t they. The Family’s big money, up the mountain to Mother Agathe.', mood: 0 },
    { say: 'agathe', text: 'It comes up. Most of it goes back down in soup. You’re not the first stupid boy I’ve fed, and you won’t be the last.', mood: 1 },
    { narrate: 'Loin learns Supper First (3:00 easy, at 65 %). It sharpens him up, so he’s quicker for the next two rounds. It’s on the bike from now on.' },
    { set: 'c6.supper' },
    { set: 'dusk' },
    { say: 'agathe', text: 'Coat. You’ll walk that down or you’ll be sick on my floor.', mood: 0 },
    { fade: 'out' },
    // the evening's gone by the time they're down there: the lantern's all the light there is
    { unset: 'dusk' },
    { set: 'night' },
    { warp: { map: 'sawtooth.hairpin', x: 10, y: 8, dir: 'left' } },
    { run: 'c6.crosses' },
  ],
  'c6.crosses': [
    { checkpoint: true },
    { unset: 'dusk' },
    { set: 'night' },
    { fade: 'in' },
    { narrate: 'She walks him down to the hairpin with a lantern, and stops between the two crosses, and doesn’t say anything for a while.' },
    { say: 'agathe', text: 'Tomas and Jude. Nine years ago this autumn. Both of them, on the one bend, on the one night.', mood: 1 },
    { say: 'agathe', text: 'The Wardens took money to put a rail on this bend for twenty years. Twenty years. Every farm on the mountain paid it.', mood: 1 },
    { say: 'agathe', text: 'The Family put that rail up in a month.', mood: 0 },
    // (round 2) to the path's top row, a row off the rail, so it's behind her shoulders and her hand's on it
    { walk: 'agathe.hairpin', to: [[8, 6]], facing: 'up' },
    // (round 3) the camera a tile up while she's at the rail, so her ears have room under the frame's top
    { camera: '9,7' },
    { narrate: 'She puts her hand on the rail, the way you’d put it on a horse.' },
    { say: 'agathe', text: 'I won’t tell you they’re good. They break legs. They burn barns. They take farms off people who can’t pay, and I’ve done some of it myself, and I’m not sorry enough.', mood: 0 },
    { face: 'agathe.hairpin', dir: 'right' },
    { say: 'agathe', text: 'But they don’t come into a yard at night. And they don’t hang children on hooks. Anyone who tells you they do is selling something.', mood: 1 },
    { say: 'agathe', text: 'Whoever did your lot wanted you up this mountain with that knife. Ask yourself why.', mood: 1 },
    { say: 'loin', text: '...', mood: 2 },
    // (round 2) she picks the lantern up from by the crosses, and goes off up the road with it, before the fade
    // (round 3) to the lantern's side (Loin's on the tile above it), where she bends for it, and carries it off lit
    { camera: null },
    // (round 4) Gristle makes way for her a step, so the lantern in her hand is clear of his head as she bends for it
    { walk: 'pal', path: ['right'], facing: 'left' },
    // (round 5) round in front of him, between the crosses and along under the lantern, never through the tile behind him
    { walk: 'agathe.hairpin', path: ['down', 'down', 'down', 'down', 'right', 'right', 'right', 'up'], facing: 'left' },
    { set: 'c6.lantern.up' },
    { look: 'agathe.hairpin', as: 'agathe.lantern' },
    // (round 4) she goes on up the road and stops a little way up the path with the light, in the picture; Loin (and
    // Gristle after him) follow her a few steps
    // (round 5) the camera eases up with her, held between her and Loin, so she and her light stay in the picture, head
    // and all, through both lines
    { camera: 'agathe.hairpin+10,8' },
    { walk: 'agathe.hairpin', to: [[14, 6]], path: ['up', 'up'], together: true, facing: 'up' },
    { narrate: 'She takes the lantern back up the road ahead of him, slowly.' },
    { wait: 0.6, walks: true },
    { camera: 'agathe.hairpin+12,6' },
    { walk: 'loin', path: ['up', 'right', 'right', 'up'], facing: 'up' },
    { narrate: 'He follows the light.' },
    { wait: 0.4, walks: true },
    { set: 'c6.crosses' },
    { fade: 'out' },
    { warp: BY_THE_COT },
    { fade: 'in' },
    { narrate: 'She’s made up the cot by the stove. She sits at the table with the lamp and a cup of something, and doesn’t go to bed.' },
  ],
  'c6.agathe.night': [
    { say: 'agathe', text: 'Bed. I’m not going to stab you in your sleep, if that’s what you’re waiting for. That was your plan, not mine.', mood: 0 },
    { set: 'c6.agathe.night.1' },
  ],
  'c6.agathe.night.again': [{ narrate: 'Agathe turns the cup round in her hands and looks at the photographs.' }],
  'c6.sleep': [
    { fade: 'out' },
    { narrate: 'He lies on the cot with the crate under it and doesn’t sleep. Then he does.' },
    { narrate: 'He dreams of the barn, the way he always does. This time there’s somebody in it he didn’t notice before, standing at the back, watching. He can’t see the face.' },
    { unset: 'night' },
    { set: 'c6.morning' },
    { warp: BY_THE_COT },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'Morning. The lamp’s out and the cup’s washed up. Through the window, Agathe is out in the yard, pumping her tyres.' },
  ],
  'c6.cot.notyet': [{ narrate: 'A cot by the stove, a folded blanket on the end of it. Somebody’s slept on it a lot of nights, and none of them was her.' }],
  'c6.cot.morning': [{ narrate: 'The blanket’s folded back the way it was. She’ll want it for the next one.' }],
  'c6.cot.gone': [{ narrate: 'The blanket’s folded on the end of the cot. Nobody’s going to be sent up the mountain to sleep on it now.' }],
  'c6.stove': [{ narrate: 'A big black range, and on it a pot that could feed the whole of Lowfield. Could have.' }],
  'c6.stove.after': [{ narrate: 'The pot’s scraped clean and full of water for tomorrow. There’s always a tomorrow up here.' }],
  'c6.stove.morning': [{ narrate: 'The water’s on to boil. She’s been up for hours.' }],
  'c6.stove.free': [{ narrate: 'The range is laid and not lit, the pot on it full of water and barley. Soon, she said.' }],
  'c6.stove.gone': [{ narrate: 'The range is cold. The pot’s still full of the water she put in it for tomorrow.' }],
  'c6.photos': [{ narrate: 'Two boys on one bike, laughing at whoever’s holding the camera. The same two, older, on two bikes, trying not to.' }],
  'c6.photos.after': [{ narrate: 'Tomas and Jude. The older one has her hands. The younger one has her chin, and is pulling a face with it.' }],
  'c6.photos.gone': [{ narrate: 'Tomas and Jude, on their one bike. There’s nobody now to keep the grass cut round them.' }],
  'c6.table': [{ narrate: 'Scrubbed white. Six chairs, four round it and two against the wall, for when there were more of them.' }],
  'c6.table.supper': [{ narrate: 'Two bowls out, and two spoons, and a loaf on the board. She knew he was coming before he did.' }],
  'c6.table.free': [{ narrate: 'Two bowls out on the scrubbed table, and two spoons. As if she knew.' }],
  'c6.table.night': [{ narrate: 'The lamp, turned low, and her cup. Whatever’s in it, she isn’t drinking it.' }],
  'c6.chairs.wall': [{ narrate: 'Two chairs against the wall, dusted. Nobody’s sat in them for nine years.' }],
  'c6.dresser': [{ narrate: 'Plates, a lot of them, all odd. Every one of them somebody’s left behind.' }],
  'c6.window': [{ narrate: 'The yard, the barn, and past the fence nothing at all: the whole valley, small and green and far down.' }],
  // (round 3) the morning, before the price of supper: what the line on waking said is out there
  'c6.window.morning': [{ narrate: 'Agathe is out in the yard beside her bike, pumping the tyres. Bell and Moss watch her do it.' }],
  'c6.window.night': [{ narrate: 'Dark, and a long way down in it a few lights. Bramblecross. Further down, where Lowfield was, nothing.' }],

  /* the yard */
  'c6.farm.sign': [{ narrate: 'AGATHE’S. SOUP. RIDERS WELCOME. Painted under it, smaller, and newer: WARDENS NOT.' }],
  'c6.farm.window': [{ narrate: 'Her kitchen. The range, the long table, the two boys on the wall.' }],
  'c6.farm.window.night': [{ narrate: 'The lamp’s still lit. She’s at the table where he left her, not doing anything.' }],
  'c6.farm.window.empty': [{ narrate: 'The kitchen. The pot on the range, cold. Nobody’s lit the lamp.' }],
  'c6.farm.window.free': [{ narrate: 'The lamp’s not lit yet, and the range isn’t either. Two bowls out on the table, as if she knew.' }],
  'c6.barn': [{ narrate: 'Shut. Through the gap in the boards, a dozen bikes in a row, every one a different size. Guests’.' }],
  'c6.woodpile': [{ narrate: 'Split and stacked, enough for the winter and the one after. She does it herself. You can tell by the size of the logs.' }],
  'c6.pump': [{ narrate: 'A pump and a trough. The water comes up off the mountain colder than the spring.' }],
  'c6.bell': [{ narrate: 'Bell, the ginger one. Old, and slow, and she watches everything you do like she’ll be asked about it later.' }],
  'c6.bell.after': [{ narrate: 'Bell has her chin on her paws. She thumps her tail on the ground, once, which from Bell is a great deal.' }],
  'c6.bell.alone': [{ narrate: 'Bell is at the gate, looking down the road. She doesn’t look round when he comes by. She’s waiting for somebody else.' }],
  'c6.moss': [{ narrate: 'Moss, the grey. Half blind, all shag, and he bites. He growls at Gristle. Gristle looks at him.' }],
  'c6.moss.after': [{ narrate: 'Moss has decided Gristle can stay. He lies down with his back to him, which is how Moss says so.' }],
  // her dogs with her gone: Moss's bowl, his to fill (Agathe's last words on the Wardens' way)
  'c6.moss.alone': [
    { narrate: 'Moss is lying by the door with his bowl. It’s empty, and dry, and he growls at nobody.' },
    { choice: ['Fill his bowl at the pump', 'Leave him'], then: [
      [{ run: 'c6.moss.feed' }],
      [{ narrate: 'Moss watches the gate with his one good eye.' }],
    ] },
  ],
  'c6.moss.feed': [
    { narrate: 'Loin fills the bowl at the pump and carries it back, and puts it down by the door. Moss growls at him, and at the bowl, and then he eats.' },
    { if: ['c6.agathe.wardens'], then: [{ narrate: 'Twice a day, she said. Moss bites.' }] },
    { set: 'c6.moss.fed' },
  ],
  'c6.moss.fed': [{ narrate: 'Moss growls at Loin round a mouthful, which from Moss is thanks.' }],
  'c6.bowl': [{ narrate: 'A tin bowl with MOSS painted on it, empty and dry.' }, { run: 'c6.moss.alone' }],
  'c6.bowl.fed': [{ narrate: 'A tin bowl with MOSS painted on it, licked clean.' }],

  /* the price of supper */
  'c6.agathe': [
    { say: 'agathe', text: 'There he is. Sleep? No. Nobody does, the first night.', mood: 0 },
    { say: 'agathe', text: 'Price of supper. Everybody who comes up my mountain, I ride back down it. Nobody’s told me no yet, and you won’t be the first.', mood: 1 },
    { say: 'agathe', text: 'Bell and Moss want a look at your lot first. They don’t get many visitors who bite back.', mood: 1 },
    { set: 'c6.agathe.1' },
    { run: 'c6.dogs.ask' },
  ],
  // talked to again after Not yet: no second opening, just the dogs
  'c6.agathe.ready': [
    { say: 'agathe', text: 'Ready, then? The dogs first.', mood: 1 },
    { run: 'c6.dogs.ask' },
  ],
  'c6.dogs.ask': [
    { narrate: 'Bell comes out first, and Bell is a climber: a spinner glances off her, so put Gristle on her. Moss is a diesel, and a diesel wears a climber down: save the spinners for Moss.' },
    { narrate: 'Grit comes back two a round, and the big moves need more. When one’s out of reach, Push on, and save it.' },
    { choice: ['Let the dogs have their look (your pets against Bell and Moss)', 'Not yet'], then: [
      [{ run: 'c6.dogs.go' }],
      [{ say: 'agathe', text: 'I’ll be here. I’m always here.', mood: 0 }],
    ] },
  ],
  'c6.dogs.go': [{ checkpoint: true }, { fight: 'c6-agathe', phase: 1 }],
  'c6-agathe.p1': [
    { if: ['c6-agathe.p1.won'], then: [
      { narrate: 'Bell lies down in the yard and puts her chin on her paws. Moss growls at Gristle, once, for form’s sake, and goes and lies down by her.' },
      { say: 'agathe', text: 'Well. They liked you, then.', mood: 1 },
    ], else: [
      // (round 2) told as the fight left them: whoever's still up runs with her
      { if: ['c6-agathe.down.0'], then: [
        { narrate: 'Moss stands over your pets until they stop trying. Bell is lying down already, and thumps her tail at them. Moss will run alongside her all the way down.' },
      ], else: [{ if: ['c6-agathe.down.1'], then: [
        { narrate: 'Bell stands over your pets until they stop trying, and then licks the field mouse, which is worse. Moss is lying down. Bell will run alongside her all the way down.' },
      ], else: [
        { narrate: 'Moss stands over your pets until they stop trying. Bell licks the field mouse, which is worse. They’ll run alongside her all the way down.' },
      ] }] },
      { say: 'agathe', text: 'Never mind. They’ve had longer at it.', mood: 0 },
    ] },
    { say: 'agathe', text: 'Right. Down we go. Keep up, or don’t. I’ll wait at the bottom either way.', mood: 1 },
    { narrate: 'She goes off the gate like the mountain owes her money. Every hairpin she attacks: out of the saddle, round, and gone again, and her legs never drop.' },
    { run: 'c6.agathe.tip' },
    { fight: 'c6-agathe', phase: 2 },
  ],
  'c6.agathe.again': [
    { say: 'agathe', text: 'Again? Good. Price of supper’s not paid till you’re on my wheel at the bottom.', mood: 1 },
    // (the dogs again too, where they had the better of his pets: their look's worth having, as is their liking him)
    { if: ['c6-agathe.p1.lost'], then: [
      { choice: ['The dogs again first (your pets against Bell and Moss)', 'Straight down after her (Agathe, live on the bike)', 'Not yet'], then: [
        [{ say: 'agathe', text: 'Bell. Moss. Have another look at him.', mood: 1 }, { run: 'c6.dogs.go' }],
        [{ run: 'c6.agathe.go' }],
        [{ say: 'agathe', text: 'Have a drink of water. I’ll still be here.', mood: 0 }],
      ] },
    ], else: [
      { choice: ['Go again (Agathe, live on the bike)', 'Not yet'], then: [
        [{ run: 'c6.agathe.go' }],
        [{ say: 'agathe', text: 'Have a drink of water. I’ll still be here.', mood: 0 }],
      ] },
    ] },
  ],
  'c6.agathe.go': [{ narrate: 'She swings a leg over her bike as if it weighs nothing, and it doesn’t, and neither does she.' }, { run: 'c6.agathe.tip' }, { fight: 'c6-agathe', phase: 2 }],
  // (round 2) what she is on the bike, as the dogs' hint says what they are
  'c6.agathe.tip': [{ narrate: 'Agathe is a climber, on the bike as on the mountain: a spinner glances off her, and a diesel wears her down.' }],
  'c6-agathe.after': [
    { if: ['c6-agathe.won'], then: [
      { narrate: 'The last switchback. Loin is on her wheel. He’s been on it since the hairpin, and she knows it, and on the inside of the last bend he goes past her, low, the line her boys would have taken.' },
      { say: 'agathe', text: 'There. That’s the line.', mood: 1 },
      { narrate: 'She comes back up alongside him on the flat at the bottom, breathing hard, grinning.' },
      { say: 'agathe', text: 'There’s a question you haven’t asked, you know. Not once, all the way up and all the way down.', mood: 0 },
      { say: 'agathe', text: 'Who gains, if Lowfield hates the Family?', mood: 1 },
      { narrate: 'He doesn’t ask it. Not yet.' },
      { fade: 'out' },
      { warp: { map: 'sawtooth.road', x: 12, y: 6, dir: 'right' } },
      { run: 'c6.foot' },
    ], else: [
      { fade: 'out' },
      { warp: { map: 'sawtooth.farm', x: 10, y: 10, dir: 'up' } },
      { fade: 'in' },
      { narrate: 'She waits at the bottom an hour, then rides back up the mountain for him as if it were nothing. It isn’t nothing. It’s the Sawtooth.' },
      { if: ['c6-agathe.close'], then: [
        { say: 'agathe', text: 'Again. You were close on the hairpins. Closer than most.', mood: 0 },
      ], else: [
        { say: 'agathe', text: 'Again. You were behind me at the first bend, and you stayed there. Eat more soup.', mood: 0 },
      ] },
      { narrate: 'She’s back in the yard, not even blowing. You can go again.' },
    ] },
  ],

  /* the bottom */
  'c6.foot': [
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'At the foot of the mountain she gets off her bike, and leans it against the waystone, and waits.' },
    { say: 'agathe', text: 'Well. You’ve had your supper, and you’ve got your knife.', mood: 0 },
    { run: 'c6.foot.choice' },
  ],
  'c6.foot.choice': [
    { camera: 'agathe.foot' },
    { narrate: 'Nobody’s coming down the mountain, and nobody’s coming up the road. The Wardens in Bramblecross, or let her go home, or the knife.' },
    { choice: [
      'The Wardens. She lives.',
      'Let her go. She lives.',
      'The knife. She dies.',
    ], cancel: null, then: [
      [
        // (round 3) the ending's flag with the choice, so the waystone's bike (for the knife's ending) never shows beside hers
        { set: 'c6.choice' }, { set: 'c6.agathe.wardens' },
        { narrate: 'He walks her into Bramblecross. She pushes her bike the whole way, and doesn’t say a word.' },
        { fade: 'out' },
        { leave: 'agathe.foot' },
        { leave: 'bike.foot' },
        { camera: null },
        // (the town, at the post's door: the scene ends there, and Bramblecross knows what he's done)
        // (round 2) Loin back on the street, her a step below the door, Corin stood aside for it, the bike right of the door
        { warp: { map: 'bramblecross.town', x: 6, y: 9, dir: 'up' } },
        // (round 2, seen in play) the camera up on the post's door, so she's in the picture when she turns round there
        { camera: '6,7' },
        { fade: 'in' },
        { narrate: 'Hollis looks at her for a long time, and at Loin, and unlocks the back room of the post.' },
        { if: ['c5.brannock.wardens'], then: [{ narrate: 'In the back room, Brannock looks up from his bench. At his hands, and then at her.' }] },
        { walk: 'agathe.post', path: ['up'], facing: 'up' },
        // (round 4) she turns as the line says she does, not a beat after
        { face: 'agathe.post', dir: 'down' },
        { narrate: 'At the door she turns round.' },
        { say: 'agathe', text: 'Somebody feed my dogs. Twice a day. Moss bites.', mood: 0 },
        { walk: 'agathe.post', path: ['up'], off: true },
      ],
      [
        { set: 'c6.choice' }, { set: 'c6.agathe.free' },
        { narrate: 'Loin gets back on his bike. Agathe watches him do it, and nods, as if he’s got a sum right.' },
        { say: 'agathe', text: 'Go on, then. Soup’s on, whenever. Bring the pig.', mood: 1 },
        // (round 3) she takes the bike off the stone and goes with it, along to the foot of the Sawtooth and up it
        { walk: 'agathe.foot', path: ['up'], facing: 'right' },
        // (round 5) the camera on the whole path up, Loin at its foot, so she's seen going all the way up it and off the
        // top of the map; she takes the bike from beside it and goes along the road and up the path with it at her right
        // hand, never in front of her. (Round 6) The bike is end on the whole way, so it keeps to its own tile: off the
        // stone into the road's far side, along it a row under her (her right hand, going east), turned up the path into
        // the column beside her, and up it side by side, as before
        { camera: '15,3' },
        { look: 'bike.foot', as: 'bike.agathe.end' },
        { walk: 'bike.foot', path: ['down'] },
        { walk: 'bike.foot', path: ['down', 'right', 'right', 'right', 'right'], together: true },
        { walk: 'agathe.foot', path: ['down', 'right', 'right', 'right', 'right'], together: true },
        { wait: 0, walks: true },
        { walk: 'bike.foot', path: ['up'] },
        { walk: 'bike.foot', path: ['up', 'up', 'up', 'up', 'up', 'up', 'up', 'up'], together: true, off: true },
        { walk: 'agathe.foot', path: ['up', 'up', 'up', 'up', 'up', 'up', 'up', 'up'], together: true, off: true },
        { narrate: 'She takes her bike off the waystone, and wheels it to the foot of the Sawtooth, and pushes it back up, slowly, the way you’d walk home.' },
        { wait: 0.5, walks: true },
        { fade: 'out' }, { leave: 'agathe.foot' }, { leave: 'bike.foot' }, { fade: 'in' },
        { narrate: 'By the time he looks round, she’s a long way up the first switchbacks, not hurrying.' },
      ],
      [
        { set: 'c6.choice' },
        { narrate: 'He takes the barn knife out of the crate. She doesn’t run, and she doesn’t put her hands up. She looks at him the whole time, the way she watched him eat.' },
        { fade: 'out' },
        { set: 'c6.agathe.dead' },
        { narrate: 'It isn’t quick. She’s a big woman, and she doesn’t make it easy, and she never once looks away.' },
        { narrate: 'Gristle watches all of it. Pip goes up on the waystone and won’t come down to his shoulder for a long time, and when she does, she doesn’t look at him.' },
        { leave: 'agathe.foot' }, { fade: 'in' },
      ],
    ] },
    { camera: null },
    { narrate: 'Loin learns Sawtooth Grind (3:00 at 95 %, under 75 rpm) and Hairpin (40 s at 120 %). They’re on the bike from now on.' },
    { set: 'c6.done' },
    { say: 'gristle', text: '...', mood: 1 },
    { narrate: 'The road runs on east, into the trees. Gloamwood. Whoever gains, they aren’t up a mountain.' },
  ],
  'c6.agathe.home': [
    { say: 'agathe', text: 'Back already? Pot’s not on. It will be.', mood: 1 },
    { say: 'agathe', text: 'Ask yourself the question. Then come and tell me the answer, and I’ll feed you for it.', mood: 0 },
    { set: 'c6.agathe.home.1' },
  ],
  'c6.agathe.home.again': [{ say: 'agathe', text: 'Go on. The mountain’s not going anywhere, and neither am I.', mood: 0 }],

  /* Bramblecross, after */
  'c6.hollis': [
    { if: ['c6.agathe.wardens'], then: [
      { say: 'warden', text: 'She’s in the back. She asked for a pencil and wrote me out her dogs’ names, and what they eat.', mood: 0 },
      { say: 'warden', text: 'Twenty years we were paid for that rail. I’ve read the book. I’ve not written that down either.', mood: 0 },
    ], else: [{ if: ['c6.agathe.dead'], then: [
      { say: 'warden', text: 'There’s a bike against the waystone at the foot of the Sawtooth. A big woman’s bike. Nobody’s been for it.', mood: 0 },
      { narrate: 'He looks at Loin’s hands, and writes nothing down.' },
    ], else: [
      { say: 'warden', text: 'Down off the Sawtooth in one piece. Most aren’t. See anybody up there?', mood: 0 },
      { say: 'loin', text: 'No.' },
      { narrate: 'Hollis writes that down, slowly, as if it might be true.' },
    ] }] },
    { set: 'c6.hollis.1' },
  ],
  'c6.hollis.again': [
    { if: ['c6.agathe.wardens'], then: [{ narrate: 'Hollis has the key to the back room on a string round his neck now. He keeps touching it.' }], else: [
      { narrate: 'Sergeant Hollis looks at the Sawtooth over the roofs, and then at Loin, and then at nothing at all.' },
    ] },
  ],
  'c6.bryn': [
    { if: ['c5.bread.morning'], then: [
      { say: 'bryn', text: 'You’re back. You owe me for two loaves.', mood: 0 },
    ], else: [
      { say: 'bryn', text: 'You’re back, then. Off the Sawtooth in one piece.', mood: 0 },
    ] },
    { if: ['c6.agathe.dead'], then: [
      { narrate: 'She looks at his face for a long time. Then she goes back to her ovens, and finds a great deal to do at them.' },
    ], else: [
      { say: 'bryn', text: 'Pay me when you’re... no. Just pay me. Some day.', mood: 0 },
    ] },
    { set: 'c6.bryn.1' },
  ],
  'c6.bryn.again': [{ narrate: 'Bryn is kneading, hard, and doesn’t look up.' }],
  'c6.corin': [
    { if: ['c6.agathe.wardens'], then: [
      { say: 'corin', text: 'I had a letter for the farm at the top of the Sawtooth. I’ll take it round the back of the post instead, I suppose.', mood: 0 },
    ], else: [
      { say: 'corin', text: 'You went up the Sawtooth and came back down it. I’ve got a letter for the farm at the top. Nobody ever takes those.', mood: 0 },
    ] },
    { set: 'c6.corin.1' },
  ],
  // (round 3) a second talk: short, as everyone else's is
  'c6.corin.again': [
    { if: ['c6.agathe.wardens'], then: [{ say: 'corin', text: 'Round the back. Somebody’ll have to read it to her.', mood: 0 }], else: [
      { narrate: 'Corin turns the letter for the top farm over in his hands, and puts it back at the bottom of the bag.' },
    ] },
  ],
  'c6.pim': [{ narrate: 'Pim wants to ask what’s up the Sawtooth. He looks at Loin’s face, and doesn’t.' }],
  'c6.ned': [{ narrate: 'Ned saw him come in off the Sawtooth road. He puts a pear on the end of the cart and turns it good side out.' }],
  'c6.ama': [{ narrate: 'Ama is folding cloth. She stops when he goes by, and starts again once he’s gone.' }],
  'c6.post.sign.old': [{ narrate: 'THE WARDENS’ POST, BRAMBLECROSS. CLOSED, in old chalk. Nobody’s rubbed it out.' }],
  'c6.post.sign': [{ narrate: 'THE WARDENS’ POST, BRAMBLECROSS. All the old chalk has been rubbed off. Somebody has written, very neatly: OPEN.' }],
  'c6.post.door': [{ narrate: 'Locked. From the back room, a woman’s voice, asking whoever’s there to bring her a proper spoon.' }],
  'c6.wenna': [
    { if: ['c6.agathe.wardens'], then: [
      { say: 'wenna', text: 'Hollis has Mother Agathe in his back room. I’ve taken her a bowl already. It came back with a note about the salt.', mood: 0 },
    ], else: [{ if: ['c6.agathe.dead'], then: [
      { say: 'wenna', text: 'You went up the Sawtooth. You came back down. Don’t tell me anything else.', mood: 0 },
    ], else: [
      { say: 'wenna', text: 'Back down the Sawtooth, and you look fed. That’ll be Agathe. Nobody else in this valley cooks like that.', mood: 0 },
    ] }] },
    { set: 'c6.wenna.1' },
  ],
  'c6.wenna.again': [{ say: 'wenna', text: 'Room’s there if you want it. You don’t look like you’d sleep in it.', mood: 0 }],
  'c6.fell': [
    { if: ['c6.agathe.wardens'], then: [
      { say: 'fell', text: 'The Wardens have the Sawtooth’s money in their back room now. The Family will want to know who put her there, Lowfield.', mood: 0 },
    ], else: [{ if: ['c6.agathe.dead'], then: [
      { say: 'fell', text: 'There’s talk of a bike against the waystone at the foot of the Sawtooth, and nobody on it. The Family will hear that talk too.', mood: 0 },
    ], else: [
      { say: 'fell', text: 'You came down the Sawtooth on your own, and nobody’s heard a word from up there. So she’s still up there.', mood: 0 },
    ] }] },
    { set: 'c6.fell.1' },
  ],
  'c6.fell.again': [{ narrate: 'Fell writes something in the ledger, slowly, and doesn’t look up.' }],

  /* Gristle */
  'c6.gristle.with': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks up the mountain, then at the crate, where the knife is. He’s known it was there since Bramblecross.' }],
  // (round 3) before the Sawtooth's done, in Bramblecross and under its roofs: no mountain to look up at, no "since"
  'c6.gristle.with.town': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks east over the roofs, where the mountain is, and then at the crate, where the knife is.' }],
  'c6.gristle.with.town.twice': [{ narrate: 'Gristle snorts, and keeps his length back.' }],
  'c6.gristle.with.in': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle lies down by the door, where he can see out of it, and keeps one eye on the crate.' }],
  'c6.gristle.with.in.twice': [{ narrate: 'Gristle sighs through his nose.' }],
  'c6.gristle.with.twice': [{ narrate: 'Gristle snorts at the mountain, and keeps his length back.' }],
  'c6.gristle.with.hairpin': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle goes to the rail and looks over it, a long way down. He doesn’t like it, and he keeps looking.' }],
  'c6.gristle.with.hairpin.twice': [{ narrate: 'Gristle sniffs at the crosses, and then leaves them alone.' }],
  'c6.gristle.with.farm': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle keeps one eye on Moss and the other on the kitchen door, where the smell is coming from.' }],
  'c6.gristle.with.farm.twice': [{ narrate: 'Moss growls. Gristle doesn’t even turn his head.' }],
  'c6.gristle.with.night': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle was given a bowl of his own. He ate it, and then he ate Moss’s, and Moss let him.' }],
  'c6.gristle.with.night.twice': [{ narrate: 'Gristle lies down facing the door, the way he does, and doesn’t close his eyes.' }],
  'c6.gristle.with.morning': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle watches Agathe pump her tyres. He looks at her legs, then at Loin’s, as if he’s doing a sum.' }],
  'c6.gristle.with.morning.twice': [{ narrate: 'Gristle stamps. He wants to get going. So, it seems, does she.' }],
  'c6.gristle.with.done': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks back up the Sawtooth, then at Loin, and keeps his length back.' }],
  'c6.gristle.with.done.twice': [{ narrate: 'Gristle snuffles at the road east, into the trees, and doesn’t like it.' }],
  'c6.gristle.with.done.top': [
    { say: 'gristle', text: '...', mood: 0 },
    { if: ['c6.agathe.free'], then: [{ narrate: 'Gristle stands by the kitchen door, where the smell will be, and looks at Loin as if it were his idea to come back.' }], else: [
      { narrate: 'Gristle sniffs at the kitchen door, where there’s no smell now, and comes away.' },
    ] },
  ],
  'c6.gristle.with.done.top.twice': [{ if: ['c6.agathe.free'], then: [{ narrate: 'Moss growls at Gristle from across the yard. Gristle lets him.' }], else: [
    { narrate: 'Moss growls at Gristle from the doorstep. Gristle lets him.' },
  ] }],
  // (round 2) where he is after: indoors, at the bend, in her kitchen, before supper with the pot on
  'c6.gristle.with.done.in': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle lies down by the door, where he can see out of it, and keeps his length back from everyone.' }],
  'c6.gristle.with.done.in.twice': [{ narrate: 'Gristle sighs through his nose.' }],
  'c6.gristle.with.done.hairpin': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle stops by the crosses, and looks at Loin, and then up the road toward the farm.' }],
  'c6.gristle.with.done.hairpin.twice': [{ narrate: 'Gristle keeps well back from the rail.' }],
  'c6.gristle.with.done.house': [{ say: 'gristle', text: '...', mood: 0 }, { if: ['c6.agathe.free'], then: [{ narrate: 'Gristle lies down by the cold range, as if he lived here.' }], else: [
    { narrate: 'Gristle sniffs at the cold range, and at the cot, and lies down by the door.' },
  ] }],
  'c6.gristle.with.done.house.twice': [{ narrate: 'Gristle watches the door.' }],
  'c6.gristle.with.house': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle keeps both eyes on the pot. Nobody has ever cooked anything that smelled like that near him before.' }],
  'c6.gristle.with.house.twice': [{ narrate: 'Gristle sits by the range, as close as he’s allowed, and drools.' }],
  'c6.gristle.with.kidlet': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle is watching the goat kid on its rocks past the spring. He’s been watching it since they came round the bend. He wants a go.' }],
  'c6.gristle.with.kidlet.twice': [{ narrate: 'Gristle paws at the scree, looking at the kid.' }],
}
