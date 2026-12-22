// Act I, Chapter 1: The loudest house. Loin is shouted awake by four people at once, walks the farm, and rides the
// market haul into Bramblecross with Barnaby, past Brannock and the pig on the chain. Ray's story, r02.md.
// Flag names and map ids are save keys: never rename one.

import { Painter } from '../../world/paint'
import { type GameMap, type Script, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

/* ---------- the farmhouse ---------- */
const house = new Painter(20, 12, '.')
  .rect(0, 0, 20, 1, '#').rect(0, 0, 1, 12, '#').rect(19, 0, 1, 12, '#').rect(0, 11, 20, 1, '#')
  .set(4, 0, 'w').set(10, 0, 'w').set(15, 0, 'w')
  .rect(1, 1, 1, 2, 'b') // Loin's bed
  .rect(17, 1, 1, 2, 'b') // Barnaby's
  .rect(1, 8, 1, 2, 'h') // Hester's, empty: she's on the loft roof
  .rect(7, 1, 2, 1, 'S') // the dresser
  .rect(10, 1, 2, 1, 's') // the stove
  .rect(5, 3, 5, 4, 'r') // the rug
  .rect(6, 4, 3, 2, 'T') // the table
  .set(15, 4, 'c') // Barnaby's chair
  .rect(8, 9, 2, 1, 'k') // the boot rack
  .rect(9, 11, 2, 1, 'D')

export const FARMHOUSE: GameMap = {
  id: 'lowfield.house',
  name: 'The farmhouse',
  indoors: true,
  rows: house.rows(),
  legend: {
    '#': T('wall', false), w: T('window', false), '.': T('floor', true), r: T('rug', true), b: T('bed', false), h: T('bed', false),
    S: T('dresser', false), s: T('stove', false), T: T('table', false), c: T('chair', false), k: T('boots', false), D: T('door', true),
  },
  warps: [
    { x: 9, y: 11, to: { map: 'lowfield.yard', x: 22, y: 6, dir: 'down' } },
    { x: 10, y: 11, to: { map: 'lowfield.yard', x: 22, y: 6, dir: 'down' } },
  ],
  npcs: [
    // in the kitchen until the evening, when he takes his chair out to the beans (tusker.beans)
    { id: 'tusker', who: 'tusker', x: 10, y: 4, dir: 'left', when: ['!c1.slice'], talk: [{ when: ['!c1.tusker'], script: 'c1.tusker' }, { when: ['c1.haul'], script: 'c1.tusker.after' }, { script: 'c1.tusker.again' }] },
    { id: 'marjoram', who: 'marjoram', x: 11, y: 2, dir: 'up', talk: [{ when: ['!c1.told'], script: 'c1.marjoram' }, { when: ['!c1.haul'], script: 'c1.marjoram.go' }, { when: ['c1.slice', '!c2', 'c1.m.eve'], script: 'c1.marjoram.evening2' }, { when: ['c1.slice', '!c2'], script: 'c1.marjoram.evening' }, { script: 'c1.marjoram.after' }] },
    { id: 'barnaby', who: 'barnaby', x: 16, y: 4, dir: 'left', when: ['!c1.told'], talk: [{ when: ['c1.barnaby.1'], script: 'c1.barnaby.reading2' }, { script: 'c1.barnaby.reading' }] },
  ],
  things: [
    { x: 1, y: 1, talk: [{ script: 'c1.bed' }] },
    { x: 1, y: 2, talk: [{ script: 'c1.bed' }] },
    { x: 1, y: 8, talk: [{ script: 'c1.hesterbed' }] },
    { x: 1, y: 9, talk: [{ script: 'c1.hesterbed' }] },
    ...[10, 11].map((x) => ({ x, y: 1, talk: [{ when: ['c1.slice', '!c2'], script: 'c1.stove.evening' }, { script: 'c1.stove' }] })),
    { x: 7, y: 1, talk: [{ script: 'c1.dresser' }] },
    { x: 8, y: 1, talk: [{ script: 'c1.dresser' }] },
    ...[4, 10, 15].map((x) => ({ x, y: 0, talk: [{ when: ['c1.slice', '!c2'], script: 'c1.window.evening' }, { script: 'c1.window' }] })),
    ...[8, 9].map((x) => ({ x, y: 9, talk: [{ when: ['c1.slice', '!c2'], script: 'c1.boots.evening' }, { when: ['c1.told'], script: 'c1.boots.out' }, { script: 'c1.boots' }] })),
    { x: 15, y: 4, talk: [{ when: ['c1.told'], script: 'c1.chair' }, { script: 'c1.chair.reading' }] },
    ...[1, 2].map((y) => ({ x: 17, y, talk: [{ when: ['c1.slice', '!c2'], script: 'c1.barnabybed.evening' }, { script: 'c1.barnabybed' }] })),
    ...[[6, 4], [7, 4], [8, 4], [6, 5], [7, 5], [8, 5]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ script: 'c1.table' }] })),
  ],
  triggers: [{ x: 3, y: 2, script: 'c1.open', when: ['!c1.awake'], once: true }],
  // the book Barnaby left on his chair when he went out to the barn
  decor: [{ who: 'book', x: 15, y: 4, when: ['c1.told'], dy: -5 }],
}

/* ---------- the yard ---------- */
const yard = new Painter(32, 18, 'g')
  .rect(0, 0, 32, 1, 't').rect(0, 0, 1, 18, 't').rect(31, 0, 1, 18, 't')
  // the barn: roof, wall, the big door
  .rect(2, 1, 10, 2, 'K').rect(2, 3, 10, 3, 'B').rect(5, 5, 2, 1, 'o')
  // the house
  .rect(18, 1, 10, 2, 'R').rect(18, 3, 10, 3, 'H').set(20, 4, 'W').set(25, 4, 'W').set(22, 5, 'd')
  // the path from the door to the gate, and the lane beyond
  .rect(22, 6, 1, 5, 'p').rect(15, 10, 8, 1, 'p').rect(15, 11, 1, 7, 'p').rect(5, 6, 2, 1, 'p').rect(6, 7, 1, 3, 'p').rect(6, 10, 10, 1, 'p')
  // the fence along the bottom, the gate on the lane
  .rect(0, 14, 32, 1, 'f').set(15, 14, 'x')
  // the vegetable rows and the beans
  .rect(24, 8, 6, 1, 'v').rect(24, 10, 6, 1, 'v').rect(24, 12, 6, 1, 'v')
  // trees in the corners, flowers by the house
  .rect(1, 15, 3, 3, 't').rect(28, 15, 3, 3, 't').set(19, 6, 'F').set(26, 6, 'F').set(27, 7, 'F').set(1, 9, 't').set(1, 10, 't')
  .rect(9, 6, 2, 1, 'k') // Loin's bike, against the barn (two tiles: the back wheel is in the way too)
  .set(3, 7, 'u') // the scalding tub, cold and covered
  .rect(13, 2, 3, 2, 'L') // the woodpile

export const FARMYARD: GameMap = {
  id: 'lowfield.yard',
  name: 'Lowfield farm',
  rows: yard.rows(),
  legend: {
    g: T('grass', true), p: T('path', true), t: T('tree', false), K: T('barnroof', false), B: T('barnwall', false), o: T('barndoor', true),
    R: T('roof', false), H: T('housewall', false), W: T('housewindow', false), d: T('housedoor', true), f: T('fence', false), x: T('gate', true),
    v: T('beans', false), F: T('flowers', true), k: T('bike', false), u: T('tub', false), L: T('woodpile', false),
  },
  warps: [
    { x: 22, y: 5, to: { map: 'lowfield.house', x: 9, y: 10, dir: 'up' } },
    { x: 5, y: 5, to: { map: 'lowfield.barn', x: 8, y: 9, dir: 'up' } },
    { x: 6, y: 5, to: { map: 'lowfield.barn', x: 9, y: 9, dir: 'up' } },
  ],
  npcs: [
    { id: 'barnaby.yard', who: 'barnaby', x: 12, y: 7, dir: 'left', when: ['c1.told', '!c1.haul'], talk: [{ when: ['c1.haul.asked'], script: 'c1.barnaby.ready.again' }, { script: 'c1.barnaby.ready' }] },
    { id: 'bracken', who: 'bracken', x: 8, y: 9, dir: 'down', wander: 3, when: ['!c1.bracken.barn'], talk: [{ when: ['c1.told', '!c1.haul'], script: 'c1.bracken.near' }, { when: ['c1.home', '!c2', '!c1.loop'], script: 'c1.bracken.near' }, { script: 'c1.bracken' }] },
    { id: 'hester.yard', who: 'hester', x: 18, y: 12, dir: 'up', when: ['c1.home', '!c2'], wander: 2, talk: [{ when: ['c1.hester.1'], script: 'c1.hester.after2' }, { script: 'c1.hester.after' }] },
    // after the loop he goes in to bed, as he says
    { id: 'barnaby.home', who: 'barnaby', x: 14, y: 12, dir: 'right', when: ['c1.home', '!c2', '!c1.loop'], talk: [{ when: ['c1.slice', 'c1.loop.asked'], script: 'c1.loop.ask.again' }, { when: ['c1.slice', '!c2'], script: 'c1.loop.ask' }, { script: 'c1.barnaby.home' }] },
    { id: 'marjoram.yard', who: 'marjoram', x: 16, y: 11, dir: 'down', when: ['c1.home', '!c1.slice'], talk: [{ script: 'c1.marjoram.after' }] },
    // the evening: Tusker in his chair at the bean rows, supervising
    { id: 'tusker.beans', who: 'tusker', x: 23, y: 11, dir: 'down', when: ['c1.slice', '!c2'], talk: [{ when: ['!c1.tusker'], script: 'c1.tusker' }, { when: ['!c1.beans', 'c1.beans.asked'], script: 'c1.beans.ask.again' }, { when: ['!c1.beans'], script: 'c1.beans.ask' }, { when: ['c1.tusker.yard'], script: 'c1.tusker.yard2' }, { script: 'c1.tusker.yard' }] },
    // the hens: everyone's and no one's, never caught
    { id: 'hens', who: 'hens', x: 20, y: 12, dir: 'left', when: ['!c4'], wander: 2, talk: [{ script: 'c1.hens' }] },
  ],
  // his chair, under him
  decor: [{ who: 'chair', x: 23, y: 11, dir: 'down', when: ['c1.slice', '!c2'], dy: -3 }],
  things: [
    { x: 9, y: 6, talk: [{ when: ['!c1.told'], script: 'c1.bike' }, { when: ['!c1.haul'], script: 'c1.bike.full' }, { script: 'c1.bike.after' }] },
    { x: 10, y: 6, talk: [{ when: ['!c1.told'], script: 'c1.bike' }, { when: ['!c1.haul'], script: 'c1.bike.full' }, { script: 'c1.bike.after' }] },
    { x: 3, y: 7, talk: [{ script: 'c1.tub' }] },
    // one state a day: full, the near rows picked for Bramblecross, the far rows too, coming on again
    ...[8, 10, 12].flatMap((y) => [24, 25, 26, 27, 28, 29].map((x) => ({ x, y, talk: [
      { when: ['c4.dawn'], script: 'c4.beans' }, { when: ['c2'], script: 'c2.beans' }, { when: ['c1.beans'], script: 'c1.beans.all' }, { when: ['c1.haul'], script: 'c1.beans.picked' }, { script: 'c1.beans' },
    ] }))),
    // the chalk on the barn wall, either side of the door: the heights, then the scores
    ...[4, 7].map((x) => ({ x, y: 5, talk: [
      { when: ['c4.dawn'], script: 'c4.chalk' }, { when: ['c3-fair.done'], script: 'c3.chalk' }, { when: ['c2-hester.done'], script: 'c2.chalk' }, { script: 'c1.chalk' },
    ] })),
    ...[[13, 2], [14, 2], [15, 2], [13, 3], [14, 3], [15, 3]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c4.dawn'], script: 'c4.woodpile' }, { script: 'c1.woodpile' }] })),
    ...[[19, 6], [26, 6], [27, 7]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c4.dawn'], script: 'c4.flowers' }, { script: 'c1.flowers' }] })),
  ],
  triggers: [
    { x: 15, y: 14, script: 'c1.gate', when: ['!c1.haul'] },
    { x: 15, y: 17, script: 'c1.lane.end' },
    // the bottom field's far edge: it answers, and steps you back
    ...Array.from({ length: 24 }, (_, i) => i + 4).filter((x) => x !== 15).map((x) => ({ x, y: 17, script: 'c1.field.edge' })),
  ],
}

/* ---------- the barn (Ray's note: a way in) ---------- */
const barn = new Painter(18, 11, ':')
  .rect(0, 0, 18, 1, 'P').rect(0, 0, 1, 11, 'P').rect(17, 0, 1, 11, 'P').rect(0, 10, 18, 1, 'P')
  .rect(7, 0, 4, 1, 'J') // the hooks on the beam
  .rect(1, 1, 3, 3, 'Y').rect(1, 4, 2, 1, 'Y') // the hay
  .set(4, 1, 'l') // the loft ladder: Hester's pigeons
  .rect(8, 3, 2, 1, 'Q') // the block
  .rect(14, 1, 3, 1, 'E') // Barnaby's bench
  .rect(13, 7, 3, 1, 'C').set(15, 6, 'C') // the bean crates
  .rect(2, 8, 2, 1, 'Z') // Bracken's bed
  .rect(10, 10, 2, 1, 'N') // the long knives, on the rack by the door
  .rect(8, 10, 2, 1, 'O')

export const BARN: GameMap = {
  id: 'lowfield.barn',
  name: 'The barn',
  indoors: true,
  rows: barn.rows(),
  legend: {
    P: T('plank', false), J: T('hooks', false), ':': T('straw', true), Y: T('hay', false), l: T('ladder', false), Q: T('block', false),
    E: T('bench', false), C: T('crates', false), Z: T('sacks', false), N: T('rack', false), O: T('barndoorin', true),
  },
  warps: [
    { x: 8, y: 10, to: { map: 'lowfield.yard', x: 5, y: 6, dir: 'down' } },
    { x: 9, y: 10, to: { map: 'lowfield.yard', x: 6, y: 6, dir: 'down' } },
  ],
  // the post holding up the middle of the roof, under the hooks, facing the door
  decor: [{ who: 'post', x: 9, y: 5, block: true }],
  // after the evening loop, at his bench, as he said
  npcs: [
    { id: 'barnaby.loop', who: 'barnaby', x: 15, y: 2, dir: 'up', when: ['c1.loop', '!c2'], talk: [{ script: 'c1.barnaby.bench' }] },
    // Bracken padded in after him, and lies at the foot of his bench
    { id: 'bracken.bench', who: 'bracken.lying', x: 14, y: 2, dir: 'right', when: ['c1.bracken.barn', '!c2'], talk: [{ script: 'c1.bracken.bench' }] },
  ],
  things: [
    ...[[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [1, 3], [2, 3], [3, 3], [1, 4], [2, 4]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c4.dawn'], script: 'c4.barn.hay' }, { script: 'c1.barn.hay' }] })),
    { x: 4, y: 1, talk: [{ script: 'c1.barn.ladder' }] },
    ...[7, 8, 9, 10].map((x) => ({ x, y: 0, talk: [{ script: 'c1.barn.hooks' }] })),
    { x: 8, y: 3, talk: [{ script: 'c1.barn.block' }] },
    { x: 9, y: 3, talk: [{ script: 'c1.barn.block' }] },
    ...[14, 15, 16].map((x) => ({ x, y: 1, talk: [{ script: 'c1.barn.bench' }] })),
    ...[[13, 7], [14, 7], [15, 7], [15, 6]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['!c1.haul'], script: 'c1.barn.crates' }, { when: ['c4.dawn'], script: 'c4.barn.crates' }, { when: ['c2'], script: 'c2.barn.crates' }, { when: ['c1.beans'], script: 'c1.barn.crates.full' }, { script: 'c1.barn.crates.after' }] })),
    { x: 2, y: 8, talk: [{ script: 'c1.barn.sacks' }] },
    { x: 3, y: 8, talk: [{ script: 'c1.barn.sacks' }] },
    { x: 9, y: 5, talk: [{ script: 'c1.barn.post' }] },
    { x: 10, y: 10, talk: [{ script: 'c1.barn.rack' }] },
    { x: 11, y: 10, talk: [{ script: 'c1.barn.rack' }] },
  ],
  triggers: [
    { x: 8, y: 9, script: 'c1.barn.in', when: ['!c1.barn'] },
    { x: 9, y: 9, script: 'c1.barn.in', when: ['!c1.barn'] },
  ],
}

/* ---------- the bridge at Bramblecross ---------- */
const bridge = new Painter(24, 13, 'g')
  .rect(0, 0, 24, 1, 't').rect(0, 12, 24, 1, 't').rect(0, 11, 4, 1, 't').rect(20, 11, 4, 1, 't')
  // the river, north to south, and the bridge over it
  .rect(9, 0, 4, 13, '~').rect(9, 4, 4, 1, '=').rect(9, 7, 4, 1, '=').rect(9, 5, 4, 2, 'b')
  // the road from Lowfield in the west to the market in the east
  .rect(0, 5, 9, 2, 'p').rect(13, 5, 11, 2, 'p').rect(17, 7, 1, 4, 'p')
  // Bramblecross: the first houses and the market's stalls
  .rect(15, 1, 4, 2, 'R').rect(15, 3, 4, 1, 'H').set(16, 3, 'W').rect(20, 1, 4, 2, 'R').rect(20, 3, 4, 1, 'H').set(22, 3, 'W')
  .rect(19, 8, 2, 1, 'M').rect(22, 8, 2, 1, 'M').rect(19, 10, 2, 1, 'M')
  .set(7, 3, 's') // the sign
  .set(3, 8, 'F').set(5, 9, 'F').set(14, 9, 'F')

export const BRIDGE: GameMap = {
  id: 'bramblecross.bridge',
  name: 'The bridge at Bramblecross',
  rows: bridge.rows(),
  legend: {
    g: T('grass', true), p: T('path', true), t: T('tree', false), '~': T('water', false), '=': T('bridgerail', false), b: T('bridge', true),
    R: T('roof', false), H: T('housewall', false), W: T('housewindow', false), M: T('stall', false), s: T('sign', false), F: T('flowers', true),
  },
  // the road home
  warps: [
    { x: 0, y: 5, to: { map: 'lowfield.yard', x: 15, y: 13, dir: 'up' } },
    { x: 0, y: 6, to: { map: 'lowfield.yard', x: 15, y: 13, dir: 'up' } },
  ],
  npcs: [
    { id: 'brannock', who: 'brannock', x: 11, y: 5, dir: 'left', keepsFacing: true, talk: [{ when: ['c1.brannock.talked'], script: 'c1.brannock.again' }, { script: 'c1.brannock' }] },
    // on the bridge at Brannock's feet, on the chain
    { id: 'gristle', who: 'gristle', x: 12, y: 5, dir: 'left', talk: [{ when: ['c1.gristle.looked', '!c1.gristle.touched'], script: 'c1.gristle.reach' }, { when: ['c1.gristle.touched'], script: 'c1.gristle.after' }, { script: 'c1.gristle' }] },
    { id: 'barnaby.bridge', who: 'barnaby', x: 6, y: 5, dir: 'right', when: ['c1.haul', '!c1.home'], talk: [{ when: ['c1.bridge.asked'], script: 'c1.barnaby.bridge.again' }, { script: 'c1.barnaby.bridge' }] },
    // Ned Barrow and his cart of pears, past the stalls
    { id: 'ned', who: 'ned', x: 21, y: 9, dir: 'left', when: ['c1.haul', '!c1.home'], talk: [{ when: ['!c1.pear.shared', '!c1.pear.eaten'], script: 'c1.ned' }, { script: 'c1.ned.after' }] },
    { id: 'ama', who: 'ama', x: 21, y: 4, dir: 'down', when: ['c1.haul', '!c1.home'], talk: [{ when: ['c1.ama.1'], script: 'c1.ama.again' }, { script: 'c1.ama' }] },
  ],
  // walking west off the bridge is the road home: the rest of the day plays out
  triggers: [
    { x: 0, y: 5, script: 'c1.home', when: ['c1.haul', '!c1.home'] },
    { x: 0, y: 6, script: 'c1.home', when: ['c1.haul', '!c1.home'] },
    // the road on east, and the path down to the river: somewhere else, not today
    { x: 23, y: 5, script: 'c1.east' },
    { x: 23, y: 6, script: 'c1.east' },
    { x: 17, y: 10, script: 'c1.south' },
    // the rest of the edges: fields to the west, the market round the corner to the east
    ...[1, 2, 3, 4, 7, 8, 9, 10].map((y) => ({ x: 0, y, script: 'c1.west.edge', when: ['!c1.home'] })),
    ...[4, 7, 9, 10].map((y) => ({ x: 23, y, script: 'c1.east.edge' })),
  ],
  things: [
    { x: 7, y: 3, talk: [{ script: 'c1.sign' }] },
    ...[16, 22].map((x) => ({ x, y: 3, talk: [{ script: 'c1.market.window' }] })),
    ...[[19, 8], [20, 8], [22, 8], [23, 8], [19, 10], [20, 10]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ script: 'c1.stall' }] })),
  ],
}

/* ---------- the scripts ---------- */
export const CHAPTER1_SCRIPTS: Readonly<Record<string, Script>> = {
  'c1.open': [
    { chapter: 1, title: 'The loudest house' },
    { narrate: 'Lowfield. Rain, beans, a river and a bridge, at the bottom of a valley where every road runs uphill.' },
    { narrate: 'The farm is at the end of the lane past the bridge. You can hear it before you see it.' },
    { say: 'marjoram', text: 'LOIN.' },
    { say: 'tusker', text: 'LOIN, you lazy little shit. The sun\u2019s been up an hour.', mood: 2 },
    { say: 'barnaby', text: 'Loin.' },
    { say: 'hester', text: 'LOIN! THE SLOW ONE\u2019S STILL ASLEEP! EVERYONE! LOIN\u2019S STILL ASLEEP!', mood: 1 },
    { narrate: 'That last one came from the roof of Old Coyle\u2019s pigeon loft, half a mile away.' },
    { fade: 'in' },
    { set: 'c1.awake' },
    { narrate: 'Loin learns Last One In: 15 seconds, all out, the way you get down the stairs when four people are shouting.' },
  ],
  'c1.bed': [{ narrate: 'Still warm. You could get back in. Four people would kill you.' }],
  'c1.bed.sleep': [
    { narrate: 'Your bed. The day\u2019s done with you, if you\u2019re done with it.' },
    { if: ['!c1.beans'], then: [{ narrate: 'Tusker\u2019s still out at the far rows, waiting for someone to carry the beans.' }] },
    { if: ['!c1.loop'], then: [{ narrate: 'Barnaby\u2019s going round the loop before dark.' }] },
    { choice: ['Sleep', 'Not yet'], start: 1, cancel: 1, then: [[{ run: 'c2.open' }], [{ narrate: 'Not yet.' }]] },
  ],
  'c1.hesterbed': [{ narrate: 'Hester\u2019s bed. Made with hospital corners, to make a point. There\u2019s a pigeon feather on the pillow.' }],
  'c1.stove': [{ narrate: 'Porridge. Marjoram is guarding it.' }],
  'c1.stove.evening': [{ narrate: 'Supper\u2019s pot, scraped clean. Hester scraped it. Hester always scrapes it.' }],
  'c1.dresser': [{ narrate: 'Plates, a cracked jug, and twenty years of Tusker\u2019s race numbers pinned to the back of the cupboard door.' }],
  'c1.marjoram': [
    { say: 'marjoram', text: 'Up. Finally. Your brother\u2019s done the milk, been for a ride, and read half a book.' },
    { say: 'loin', text: 'I was up. I was thinking.' },
    { say: 'marjoram', text: 'Think on the bike. Market haul with Barnaby. Beans in the crate, the crate on your bike.', mood: 0 },
    { say: 'marjoram', text: 'And if Ned gives you a pear, you share it with your brother.', mood: 1 },
    // he leaves the book on his chair (it's there all week) and walks out of the door, not out of the room's air
    { set: 'c1.told' },
    { narrate: 'Barnaby shuts his book, leaves it on his chair, and goes out to the barn without a word.' },
    { walk: 'barnaby', path: ['down', 'down', 'down', 'down', 'down', 'down', 'left', 'left', 'left', 'left', 'left', 'left'] },
    { leave: 'barnaby' },
  ],
  'c1.marjoram.go': [{ say: 'marjoram', text: 'Still here? Barnaby\u2019s at the barn, with your bike, being patient at it. Go.' }],
  'c1.marjoram.evening': [
    { say: 'marjoram', text: 'Wash your hands. Your father\u2019s out at the beans in his chair, telling them about the bridge.', mood: 0 },
    { say: 'marjoram', text: 'Then bed. Big week.' },
    { set: 'c1.m.eve' },
  ],
  'c1.marjoram.evening2': [{ say: 'marjoram', text: 'Hands. I can see them from here.', mood: 1 }, { unset: 'c1.m.eve' }],
  'c1.marjoram.after': [{ say: 'marjoram', text: 'Wash your hands. Your father wants to hear about the bridge. Then he wants to tell you about it.', mood: 0 }],
  'c1.tusker': [
    { say: 'tusker', text: 'Son. Stand there. Did I ever tell you about the Halden Classic?' },
    { choice: ['Every day.', 'No?'], then: [
      [{ say: 'tusker', text: 'Then you know it was robbed from me.', mood: 2 }],
      [{ say: 'tusker', text: 'Liar. Stand there anyway.', mood: 1 }],
    ] },
    { say: 'tusker', text: 'Last year I rode it. Twenty kilometres out, I\u2019m on the front, legs like pistons.' },
    { say: 'tusker', text: 'And if the fucking road hadn\u2019t been wet on the descent I\u2019d have dropped the lot of them.', mood: 2 },
    { say: 'loin', text: 'It wasn\u2019t wet. Barnaby said it wasn\u2019t wet.' },
    { say: 'tusker', text: 'It was wet in my heart, son.', mood: 1 },
    { set: 'c1.tusker' },
  ],
  'c1.tusker.again': [{ say: 'tusker', text: 'Go on, go. Your brother doesn\u2019t wait, and I\u2019m not explaining the descent twice.' }],
  'c1.tusker.after': [{ say: 'tusker', text: 'Brannock? On the bridge? Ha. In my day we\u2019d have had that chain off him and round his neck.', mood: 2 }, { say: 'marjoram', text: 'Tusker.' }, { say: 'tusker', text: 'In a nice way.', mood: 1 }],
  'c1.barnaby.reading': [{ say: 'barnaby', text: '...' }, { say: 'barnaby', text: 'Bike\u2019s by the barn. Mum\u2019s got something to say to you first.' }, { set: 'c1.barnaby.1' }],
  'c1.barnaby.reading2': [{ say: 'barnaby', text: 'Mum. Stove. Go.' }, { narrate: 'He turns a page he hasn\u2019t read.' }],
  'c1.barnaby.ready': [
    { say: 'barnaby', text: 'Ready?' },
    { set: 'c1.haul.asked' },
    { choice: ['Ride the market haul (45 min, Zone 2)', 'Not yet'], then: [
      [{ say: 'barnaby', text: 'Don\u2019t race me up the hill.' }, { ride: 'c1.haul' }],
      [{ say: 'barnaby', text: '...' }],
    ] },
  ],
  'c1.barnaby.ready.again': [
    { say: 'barnaby', text: 'Now?' },
    { choice: ['Ride the market haul (45 min, Zone 2)', 'Not yet'], then: [
      [{ say: 'barnaby', text: 'Don\u2019t race me up the hill.' }, { ride: 'c1.haul' }],
      [{ say: 'barnaby', text: 'The beans aren\u2019t getting younger.' }],
    ] },
  ],
  'c1.bike': [{ narrate: 'Your bike. Barnaby\u2019s old frame, re-painted red, which came out brown. The crate is strapped on the back, empty.' }],
  'c1.bike.full': [{ narrate: 'Somebody\u2019s filled the crate with beans and strapped it down. Barnaby, probably, ten minutes ago.' }],
  'c1.bike.after': [{ narrate: 'Mud to the axles. You\u2019ll clean it tomorrow. You won\u2019t clean it tomorrow.' }],
  'c1.barn.in': [
    { narrate: 'The barn. Hay, dust, oil, and the smell of last autumn, which never quite goes.' },
    { set: 'c1.barn' },
  ],
  'c1.barn.hay': [{ narrate: 'Hay to the rafters. Barnaby stacks it so the bales lock together. Nobody else is allowed to stack it.' }],
  'c1.barn.ladder': [{ narrate: 'The ladder to the loft. Hester\u2019s pigeons mutter up there. She knows every one of them by name, and which ones are liars.' }],
  'c1.barn.hooks': [{ narrate: 'The hooks hang from the beam, clean and oiled. They come down once a year.' }],
  'c1.barn.block': [{ narrate: 'The block. Scrubbed pale. It was Tusker\u2019s grandfather\u2019s, and his grandfather\u2019s before that.' }],
  'c1.barn.post': [{ narrate: 'The post that holds up the middle of the barn. Barnaby\u2019s heights are notched into it too, a year above Tusker\u2019s.' }],
  'c1.barn.rack': [{ narrate: 'The long knives, in a row on the rack by the door, their edges wrapped in oilcloth. For the autumn.' }],
  'c1.barn.bench': [{ narrate: 'Barnaby\u2019s bench. Spokes, a chain soaking in a jar, and a list in his handwriting headed THINGS LOIN HAS BROKEN. It goes onto a second page.' }],
  'c1.barn.crates': [{ narrate: 'Bean crates, stacked and waiting. One of them is for your bike. All of them are heavy.' }],
  'c1.barn.crates.after': [{ narrate: 'Empty crates. Bramblecross took every bean.' }],
  'c1.barn.crates.full': [{ narrate: 'Full again: the far rows, every bean of them, counted in out loud by Tusker. Bramblecross can have these next week.' }],
  'c2.barn.crates': [{ narrate: 'Crates, some full, some empty, some with a badger\u2019s opinion of them scratched on the side. The beans keep coming.' }],
  'c4.barn.crates': [{ narrate: 'The crates are where they were. Nobody has taken the beans to Bramblecross. Nobody is going to.' }],
  'c1.barnaby.bench.twice': [{ say: 'barnaby', text: 'Bed.' }, { narrate: 'He still doesn\u2019t look up.' }],
  'c1.bracken.bench.twice': [{ narrate: 'Her eyes go from you to Barnaby and back. You are not Barnaby. Her tail stays where it is.' }],
  'c1.bracken.bench': [{ narrate: 'Bracken is lying at the foot of Barnaby\u2019s bench, where she can see him and the door at once. Her tail thumps the straw, once. She doesn\u2019t get up.' }],
  'c1.barnaby.bench': [{ narrate: 'Barnaby is at his bench, truing a wheel by lamplight. He doesn\u2019t look up.' }, { say: 'barnaby', text: 'Bed, Loin.' }],
  'c1.barn.sacks': [{ narrate: 'Bracken\u2019s bed: three sacks and somebody\u2019s old jumper. Yours, it turns out.' }],
  'c1.tub': [{ narrate: 'The scalding tub, cold, with a board over it. It comes out once a year.' }],
  'c1.beans': [{ narrate: 'Beans. Hundreds of beans, and every one of them is going to Bramblecross on the back of your bike.' }],
  'c1.bracken.twice': [{ narrate: 'Bracken leans harder. That\u2019s all the conversation you\u2019re getting.' }],
  'c1.bracken': [{ narrate: 'Bracken, Barnaby\u2019s sheepdog, leans her whole weight on your legs and looks past you for Barnaby.' }],
  'c1.bracken.near.twice': [{ narrate: 'Bracken leans harder, still watching Barnaby. That\u2019s all the conversation you\u2019re getting.' }],
  'c1.bracken.near': [{ narrate: 'Bracken, Barnaby\u2019s sheepdog, leans her whole weight on your legs and keeps one eye on Barnaby, in case he goes anywhere without her.' }],
  'c1.gate': [{ say: 'loin', text: 'Not without Barnaby. Or the beans. Or my bike, come to think of it.' }, { warp: { map: 'lowfield.yard', x: 15, y: 13, dir: 'up' } }],
  'c1.lane.end': [{ narrate: 'The lane goes down to the bridge, and the bridge goes to the rest of the valley. Not today.' }, { warp: { map: 'lowfield.yard', x: 15, y: 15, dir: 'up' } }],
  'c1.brannock': [
    { narrate: 'Brannock stands across the bridge and doesn\u2019t move.' },
    { say: 'brannock', text: 'Toll.' }, { say: 'loin', text: 'We paid.' }, { say: 'brannock', text: 'Then keep walking, piglet.', mood: 2 },
    { set: 'c1.brannock.talked' },
  ],
  'c1.brannock.again': [{ say: 'brannock', text: 'You\u2019re still here. Why are you still here.', mood: 1 }, { say: 'loin', text: 'Public bridge.' }, { say: 'brannock', text: 'Not today it isn\u2019t.', mood: 2 }],
  'c1.gristle': [{ narrate: 'The razorback on the chain looks at you. Not at Brannock. At you. For a long time.' }, { set: 'c1.gristle.looked' }],
  'c1.gristle.reach': [
    { narrate: 'He\u2019s still looking. The chain\u2019s worn a ring of bare skin round his neck.' },
    { choice: ['Reach out a hand', 'Leave him'], then: [
      [{ narrate: 'You hold out your hand. He doesn\u2019t bite it. He breathes on it, once, and looks away first.' }, { face: 'gristle', dir: 'left' }, { say: 'brannock', text: 'Hands off the stock, piglet.', mood: 1 }, { set: 'c1.gristle.touched' }],
      [{ narrate: 'You leave him. He watches you go.' }],
    ] },
  ],
  // he doesn't look up: turned to Brannock as he was, whatever side he's talked to from
  'c1.gristle.after': [{ face: 'gristle', dir: 'left' }, { narrate: 'The razorback doesn\u2019t look up this time. His ear turns your way, though.' }],
  'c1.ned': [
    { say: 'ned', text: 'Loin. Here. Go on. Quick, before he looks.' },
    { narrate: 'A pear. The good kind, from last week.' },
    { choice: ['Save half for Barnaby', 'Eat it behind the cart'], cancel: null, then: [
      [{ narrate: 'You cut it with your thumbnail and put the bigger half in your pocket for Barnaby, by accident.' }, { say: 'ned', text: 'Soft. You\u2019re soft, you are.', mood: 0 }, { set: 'c1.pear.shared' }],
      [{ narrate: 'You eat it behind the cart, core and all. It\u2019s the best pear in the valley.' }, { say: 'ned', text: 'Didn\u2019t see a thing.' }, { set: 'c1.pear.eaten' }],
    ] },
  ],
  'c1.ned.after': [{ say: 'ned', text: 'That\u2019s your lot. I\u2019ve got a family to feed. Mostly on pears.' }],
  'c1.ama': [{ say: 'ama', text: 'Arms out. No, out.' }, { narrate: 'She measures you with a ribbon before you can stop her.' }, { say: 'ama', text: 'You\u2019ve grown. Not up.', mood: 0 }, { set: 'c1.ama.1' }],
  'c1.ama.again': [{ say: 'ama', text: 'I\u2019ve got your numbers. I\u2019ll let them out a bit for next year.', mood: 0 }],
  'c1.east': [{ say: 'loin', text: 'The road on to Halden. Dad\u2019s race. Not today; Barnaby\u2019s got the money.' }, { warp: { map: 'bramblecross.bridge', x: 22, y: 5, dir: 'left' } }],
  'c1.south': [
    { if: ['c1.south.seen'], then: [{ narrate: 'The river path. Not today.' }], else: [{ narrate: 'A path down to the river under the bridge. It smells of the Family\u2019s boats. You go back up.' }, { set: 'c1.south.seen' }] },
    { back: true },
  ],
  'c1.field.edge': [{ narrate: 'The bottom field runs down to the river, and the river runs off with the valley. Not today.' }, { back: true }],
  'c1.west.edge': [{ narrate: 'Fields, and then more fields. Home is the road west, with Barnaby.' }, { back: true }],
  'c1.east.edge': [{ narrate: 'The market goes on round the corner. Not today; Barnaby\u2019s got the money.' }, { back: true }],
  'c1.market.window': [{ narrate: 'Shutters, painted Family gold. Somebody inside is counting.' }],
  'c1.barnaby.bridge': [
    { if: ['c1.pear.shared'], then: [{ say: 'barnaby', text: 'You\u2019ve been to Ned\u2019s. I can smell it.' }], else: [
      { if: ['c1.pear.eaten'], then: [{ say: 'barnaby', text: 'You\u2019ve been to Ned\u2019s. You\u2019ve got it down your front.' }], else: [{ say: 'barnaby', text: 'Ned\u2019s cart is past the stalls. Don\u2019t start.' }] },
    ] },
    { set: 'c1.bridge.asked' },
    { run: 'c1.barnaby.bridge.choice' },
  ],
  'c1.barnaby.bridge.again': [{ say: 'barnaby', text: 'Home?' }, { run: 'c1.barnaby.bridge.choice' }],
  'c1.barnaby.bridge.choice': [
    { choice: ['Sell the beans and go home', 'Look round first'], cancel: 1, then: [
      [{ say: 'barnaby', text: 'Come on, then.' }, { run: 'c1.home' }],
      [{ if: ['c1.pig.told'], then: [{ say: 'barnaby', text: 'Quick, then.' }], else: [
        { if: ['c1.gristle.touched'], then: [{ say: 'barnaby', text: 'You touched the pig. Don\u2019t touch the pig again.' }], else: [{ say: 'barnaby', text: 'Don\u2019t touch the pig.' }] },
        { set: 'c1.pig.told' },
      ] }],
    ] },
  ],
  'c1.sign': [{ narrate: 'BRAMBLECROSS. Under it, newer paint: BRIDGE TOLL BY ORDER OF THE FAMILY. Under that, smaller, someone has written a word Marjoram would clip you for.' }],
  'c1.stall': [{ narrate: 'Market stalls. Turnips, rope, and a hog selling one very old cabbage at a price he says is fair.' }],
  'c1.loop.ask': [
    { say: 'barnaby', text: 'Going round the loop before dark. Coming?' },
    { set: 'c1.loop.asked' },
    { run: 'c1.loop.choice' },
  ],
  'c1.loop.ask.again': [{ say: 'barnaby', text: 'Loop?' }, { run: 'c1.loop.choice' }],
  'c1.loop.choice': [
    { choice: ['Ride the evening loop (20 min, easy)', 'Not tonight'], then: [
      [{ say: 'barnaby', text: 'Easy, I said.' }, { ride: 'c1.loop' }],
      [{ say: 'barnaby', text: '...' }],
    ] },
  ],
  'c1.loop.done': [
    { if: ['c1.loop.easy'], then: [{ say: 'barnaby', text: 'That was easy. Good.', mood: 1 }], else: [
      { if: ['c1.loop.under'], then: [{ say: 'barnaby', text: 'That was a walk, not a loop. Easy, I said. Not asleep.' }], else: [{ say: 'barnaby', text: 'That wasn\u2019t easy. That was you racing a hedge.' }] },
    ] },
    { say: 'barnaby', text: 'Bench, then bed. Don\u2019t touch my bench.' },
    // across the yard and in at the barn door to his bench, never fading where he stood (the camera on the two of
    // them, then on Bracken once he's in)
    { camera: 'barnaby.home+bracken' },
    { walk: 'barnaby.home', to: [[6, 5], [5, 5]], off: true },
    // and Bracken gets up and pads in after him: she doesn't let him go anywhere without her
    { walk: 'bracken', to: [[6, 5], [5, 5]], off: true },
    { set: 'c1.bracken.barn' },
    { camera: null },
  ],
  'c1.beans.ask': [
    { say: 'tusker', text: 'Son. The far rows want picking before the rain. I\u2019ll supervise.', mood: 1 },
    { set: 'c1.beans.asked' },
    { run: 'c1.beans.choice' },
  ],
  'c1.beans.ask.again': [{ say: 'tusker', text: 'The far rows, son. The rain won\u2019t wait and neither will I.', mood: 1 }, { run: 'c1.beans.choice' }],
  'c1.beans.choice': [
    { choice: ['Carry beans to the barn (six runs, 7 min, 60 to 120 %)', 'Not tonight'], then: [
      [{ say: 'tusker', text: 'Crate on the bike. Up the rows and back. Six runs. Like I used to.' }, { ride: 'c1.beans' }],
      [{ say: 'tusker', text: 'Your brother would.', mood: 2 }],
    ] },
  ],
  'c1.beans.done': [
    { if: ['c1.beans.fast'], then: [{ say: 'tusker', text: 'Six runs. Not bad. Not Halden, but not bad.', mood: 1 }], else: [{ if: ['c1.beans.over'], then: [{ say: 'tusker', text: 'Six runs. You nearly had the crate off on four of them. Hard isn\u2019t the same as good, son.', mood: 2 }], else: [{ say: 'tusker', text: 'Six runs. Two of them were walks. I counted.', mood: 2 }] }] },
    { narrate: 'Marjoram, from the kitchen window: \u201cBed. The pair of you.\u201d' },
    { if: ['c1.beans.fast'], then: [{ narrate: 'Loin\u2019s Bean Carry gets sharper: six runs with the crate full, and your legs remember. It rides clean from 100 to 120 % now.' }], else: [{ if: ['c1.beans.over'], then: [{ narrate: 'Six runs with the crate full. Bean Carry stays as it was. Steadier, and it would have sharpened.' }], else: [{ narrate: 'Six runs with the crate full. Bean Carry stays as it was. Harder, and it would have sharpened.' }] }] },
  ],
  'c1.beans.picked': [{ narrate: 'The near rows, picked bare for Bramblecross. The far rows are still on, and Tusker has views about them.' }],
  'c1.beans.all': [{ narrate: 'Picked, the far rows too. Tusker counted every bean into the crates, out loud.' }],
  'c2.beans': [{ narrate: 'Beans again, coming on. They never stop. Tusker says that\u2019s the point of beans.' }],
  'c1.chalk': [{ narrate: 'Chalk marks on the barn wall: three children\u2019s heights, year by year. Yours stopped being the tallest four years ago. Hester\u2019s are on tiptoe.' }],
  'c2.chalk': [
    { if: ['c2.hester.beaten'], then: [{ narrate: 'New chalk under the heights: HESTER 5, LOIN 1. Next to the 1, in Hester\u2019s hand: CHAIN.' }], else: [
      { if: ['c2.hester.let'], then: [{ narrate: 'New chalk under the heights: HESTER 6, LOIN 0. Under it, very small: HE LET ME.' }], else: [{ narrate: 'New chalk under the heights: HESTER 6, LOIN 0. The 6 has been gone over three times.' }] },
    ] },
  ],
  'c3.chalk': [{ narrate: 'Under the heights and Hester\u2019s score, in Tusker\u2019s capitals: FAIR. BARNABY. TWENTY.' }],
  'c1.tusker.yard': [
    { say: 'tusker', text: 'Brannock? On the bridge? Ha. In my day we\u2019d have had that chain off him and round his neck.', mood: 2 },
    { narrate: 'From the kitchen window: \u201cTusker.\u201d' },
    { say: 'tusker', text: 'In a nice way.', mood: 1 },
    { set: 'c1.tusker.yard' },
  ],
  'c1.tusker.yard2': [{ say: 'tusker', text: 'Go to bed, son. I\u2019ll tell the beans about the bridge myself. They listen.', mood: 1 }],
  'c1.woodpile': [{ narrate: 'The woodpile. Barnaby split it, so it\u2019s straight. Tusker stacked the top row, so it isn\u2019t.' }],
  'c1.flowers': [{ narrate: 'Marjoram\u2019s marigolds. They keep the flies off the beans, she says. They don\u2019t.' }],
  'c1.hens.twice': [{ narrate: 'The hens have moved a yard to the left. On purpose.' }],
  'c1.hens': [{ narrate: 'The hens. Everyone\u2019s and nobody\u2019s. You\u2019ve never caught one, and neither has Bracken.' }],
  'c1.window': [{ narrate: 'Out of the window: the yard, the barn, and the beans going uphill in rows.' }],
  'c1.window.evening': [{ narrate: 'Out of the window: the yard going gold, and Tusker in his chair at the bean rows, talking to them.' }],
  'c1.boots': [{ narrate: 'Four pairs of boots. Hester\u2019s went before anyone was up. Tusker\u2019s are the muddiest and he hasn\u2019t been out.' }],
  'c1.boots.out': [{ narrate: 'Three pairs of boots. Barnaby\u2019s have gone out to the barn, and Hester\u2019s went at dawn. Tusker\u2019s are still the muddiest.' }],
  'c1.boots.evening': [{ narrate: 'Your boots and Marjoram\u2019s, all muddy now. Everyone else\u2019s are still out on their feet: Tusker\u2019s at the beans, which he will tell you about.' }],
  'c1.chair.reading': [{ narrate: 'Barnaby\u2019s chair. He reads standing up when you\u2019re late, so he can say he\u2019s been standing there an hour.' }],
  'c1.chair': [{ narrate: 'Barnaby\u2019s chair, with his book on it, face down to keep the page. Nobody touches it.' }],
  'c1.barnabybed': [{ narrate: 'Barnaby\u2019s bed. Made before you were up. There\u2019s a training diary under the pillow, and you\u2019re in it, not kindly.' }],
  'c1.barnabybed.evening': [{ narrate: 'Barnaby\u2019s bed, still made. The training diary has a new page. You\u2019re on it.' }],
  'c1.table': [{ narrate: 'The kitchen table, scrubbed white. Tusker\u2019s race numbers have scratched their way into the end he sits at.' }],
  'c1.barnaby.home': [{ say: 'barnaby', text: 'Bike\u2019s filthy.' }, { say: 'loin', text: 'I\u2019ll clean it tomorrow.' }, { say: 'barnaby', text: '...', mood: 1 }],
  'c1.hester.after': [
    { say: 'hester', text: 'Did you see Brannock? Did you fight him? You didn\u2019t, did you. Slow AND scared.', mood: 1 },
    { say: 'loin', text: 'I nearly did.' },
    { say: 'hester', text: 'Nearly.', mood: 2 },
    { set: 'c1.hester.1' },
  ],
  'c1.hester.after2': [{ say: 'hester', text: 'When I\u2019m big I\u2019m going to fight Brannock AND his pig. On the same day. Before breakfast.', mood: 0 }, { unset: 'c1.hester.1' }],
  /** Runs when the haul is ridden. */
  'c1.haul.done': [
    { fade: 'out' },
    { warp: { map: 'bramblecross.bridge', x: 8, y: 5, dir: 'right' } },
    { fade: 'in' },
    { narrate: 'Bramblecross. The bridge. A heavy hog in Family black and gold stands across it, a razorback on a chain at his feet.' },
    { say: 'brannock', text: 'Toll.' },
    { narrate: 'Barnaby pays without a word.' },
    { say: 'loin', text: 'Why did you pay him?' },
    { say: 'barnaby', text: 'The Family keeps the bridge up. That\u2019s that.' },
    { say: 'loin', text: 'That\u2019s cowardice. That\u2019s what that is.' },
    { set: 'c1.toll' },
    { narrate: 'Loin learns Market Haul and Bean Carry: what his legs found on the hills with a crate on the back.' },
  ],
  /** The road home from the bridge: by Barnaby, or by walking west. */
  'c1.home': [
    { fade: 'out' },
    { narrate: 'The beans go to market. You go on about the toll all the way home. Barnaby lets you.' },
    { if: ['c1.pear.shared'], then: [{ narrate: 'Halfway up the valley you give him the bigger half of Ned\u2019s pear. He eats it without a word. That\u2019s thanks, from Barnaby.' }] },
    { if: ['c1.gristle.touched', '!c1.pig.told'], then: [{ say: 'barnaby', text: 'You touched the pig.' }, { say: 'loin', text: 'He let me.' }, { say: 'barnaby', text: '...', mood: 1 }] },
    { if: ['c1.gristle.touched', 'c1.pig.told'], then: [{ say: 'loin', text: 'He let me, though. The pig.' }, { say: 'barnaby', text: '...', mood: 1 }] },
    { if: ['c1.haul.steady'], then: [{ say: 'barnaby', text: 'Good. You rode the hills steady.', mood: 1 }, { narrate: 'You\u2019ll remember that.' }], else: [{ narrate: 'Barnaby says nothing up the last hill home. Not until the yard.' }] },
    { set: 'c1.home' },
    { warp: { map: 'lowfield.yard', x: 15, y: 12, dir: 'up' } },
    { fade: 'in' },
    { say: 'barnaby', text: 'You\u2019d have fought him, would you? Him and the pig on the chain?' },
    { say: 'barnaby', text: 'With your mouth?', mood: 1 },
    { say: 'loin', text: 'With my fucking mouth, yes.' },
    { shake: 0.3 },
    { say: 'marjoram', text: 'Language.' },
    { narrate: 'She clips you round the ear. Then Barnaby.' },
    { say: 'barnaby', text: '...What did I do?' },
    { say: 'marjoram', text: 'You laughed.' },
    { if: ['c1.pear.eaten'], then: [{ say: 'marjoram', text: 'And you\u2019ve got pear down your front. Did you share it?' }, { say: 'loin', text: 'Yes.' }, { say: 'marjoram', text: 'Hm.' }] },
    // up the path and in at the house door while the line's up, as at the gate in Chapter 2
    { camera: 'marjoram.yard' },
    { walk: 'marjoram.yard', to: [[22, 5]], together: true, off: true },
    { narrate: 'She goes back in. Supper, then bed.' },
    { wait: 0, walks: true },
    { camera: null },
    { set: 'c1.slice' },
  ],
}
