// Act II, Chapter 8: The road company. On the heath past Gloamwood a Warden supply column is held up by Family
// riders; Loin rides into the middle of it, breaks it on his own and chases them across the heath till he falls off.
// Dame Isolde Varr picks him out of the heather and takes him into her road company: formation, drafting, the Warden
// pull, the Fury bar given a number, and a squire-mate, Wren, who talks to him as if he were anybody. Then the
// company's first job with him in it: the Pan, a salt lake where the Dacre twins run drag races for Family money every
// full moon. Ray's story, r03.md. Flag names and map ids are save keys: never rename one.

import { Painter } from '../../world/paint'
import { type GameMap, type Script, type Step, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

const HEATH_TILES = {
  g: T('grass', true), t: T('tallgrass', true), b: T('bracken', false), p: T('path', true), F: T('flowers', true),
  r: T('rock', false), n: T('pine', false), s: T('sign', false), c: T('firering', false), k: T('bike', false),
  // (round 1) the company's rack, a Warden bike standing in it on each tile
  R: T('bikerack', false),
  // (round 3) the heath's own: heather underfoot, gorse in thickets, as the rides draw it
  h: T('heather', true), G: T('gorse', false),
}

/* ---------- the heath road: east out of Gloamwood, and a Warden column stopped across it ---------- */
const heath = new Painter(26, 14, 'g')
  .rect(0, 0, 26, 2, 'b').rect(0, 12, 26, 2, 'b')
  // the road, west back to the wood's far gate and on east toward Halden
  .rect(0, 6, 26, 2, 'p')
  // bracken in clumps and long grass between, the heath's own
  .rect(2, 2, 3, 2, 'b').rect(9, 2, 2, 3, 'b').rect(19, 2, 4, 2, 'b').rect(6, 10, 4, 2, 'b').rect(15, 10, 3, 2, 'b')
  .rect(23, 9, 3, 3, 'b').rect(13, 3, 2, 1, 'b')
  .rect(5, 3, 3, 2, 't').rect(16, 3, 3, 2, 't').rect(1, 9, 4, 2, 't').rect(11, 9, 4, 2, 't').rect(19, 9, 3, 2, 't')
  .set(4, 5, 's').set(8, 9, 'r').set(21, 4, 'r')
  .set(3, 8, 'F').set(12, 4, 'F').set(18, 8, 'F').set(24, 4, 'F')
  // (round 3) heather where he goes over the bars, and more of it, and gorse, about the heath
  .rect(19, 9, 3, 2, 'h').rect(18, 10, 1, 1, 'h').rect(22, 10, 1, 1, 'h').rect(1, 4, 3, 1, 'h').rect(6, 8, 3, 1, 'h')
  .rect(12, 2, 3, 1, 'h').rect(16, 8, 2, 1, 'h').rect(10, 10, 1, 1, 'h').rect(19, 4, 2, 1, 'h')
  .set(5, 9, 'G').set(1, 3, 'G').set(23, 4, 'G').set(13, 10, 'G').set(18, 3, 'G').set(10, 4, 'G')

/** (round 1) The column: two supply carts stopped in the road nose to tail, each over two tiles (its second tile kept clear by a blank). */
const COLUMN = ['c8', '!c8.chase.ridden', '!c8.isolde']
const carts = [[14, 'cart.long.banner'], [17, 'cart.long']].flatMap(([x, who]) => [
  { who: String(who), x: Number(x), y: 6, dx: 8, block: true, when: COLUMN },
  { who: 'blank', x: Number(x) + 1, y: 6, block: true, when: COLUMN },
])

export const HEATH_ROAD: GameMap = {
  id: 'heath.road',
  name: 'The heath',
  rows: heath.rows(),
  legend: HEATH_TILES,
  warps: [
    // back west through the far gate, two steps in from the edge so Gristle has room behind him
    { x: 0, y: 6, to: { map: 'gloamwood.edge', x: 21, y: 6, dir: 'left' } },
    { x: 0, y: 7, to: { map: 'gloamwood.edge', x: 21, y: 7, dir: 'left' } },
  ],
  npcs: [
    // the Family riders across the road, black and gold, one of them doing the talking
    { id: 'heath.rider', who: 'tollrider', x: 12, y: 6, dir: 'left', keepsFacing: true, when: ['c8', '!c8-heath.won'], talk: [{ when: ['c8-heath.lost'], script: 'c8.holdup.again' }, { when: ['c8.holdup.1'], script: 'c8.holdup.short' }, { script: 'c8.holdup' }] },
    { id: 'heath.rider2', who: 'tollrider', x: 13, y: 8, dir: 'left', keepsFacing: true, when: ['c8', '!c8-heath.won'], talk: [{ script: 'c8.rider2' }] },
    // (round 1) at the second cart, on its far side, going through a sack of oats
    { id: 'heath.rider3', who: 'tollrider', x: 17, y: 5, dir: 'down', keepsFacing: true, when: ['c8', '!c8-heath.won'], talk: [{ script: 'c8.rider3' }] },
    // the Wardens' carters, off their carts with their hands where the riders can see them (gone on with the column
    // by the time Loin's in the heather)
    { id: 'carter', who: 'carter', x: 15, y: 8, dir: 'left', keepsFacing: true, when: COLUMN, talk: [{ when: ['c8-heath.won'], script: 'c8.carter.after' }, { when: ['c8-heath.lost'], script: 'c8.carter.lost' }, { script: 'c8.carter' }] },
    { id: 'carter2', who: 'carter', x: 19, y: 8, dir: 'left', keepsFacing: true, when: COLUMN, talk: [{ when: ['c8-heath.won'], script: 'c8.carter.after' }, { when: ['c8-heath.lost'], script: 'c8.carter.lost' }, { script: 'c8.carter2' }] },
    // Dame Isolde, out on the heath where he fell, astride her bike
    { id: 'isolde.heath', who: 'isolde', x: 21, y: 9, dir: 'left', keepsFacing: true, when: ['c8.chase.ridden', '!c8.isolde'], talk: [{ script: 'c8.isolde.again' }] },
  ],
  decor: [
    ...carts,
    // the riders' bike, flung down on the verge: its rider ran, and nobody's come back for it
    // (round 10) a tile east and a little more, behind the rider who talks, so Loin stopped at (11,6) to talk stands clear of it and it stays clear of the cart
    { who: 'bike.dark', x: 12, y: 5, dx: 8, dir: 'left', block: true, when: ['c8', '!c8.isolde'] },
    // Loin's bike, down in the heather where he came off it
    // (round 2) his own: the red frame with the crate on, as he rides it
    { who: 'bike.loin.down', x: 20, y: 10, dir: 'right', block: true, when: ['c8.chase.ridden', '!c8.isolde'] },
    // and Isolde's, the company's blue, with her astride it
    { who: 'bike.warden', x: 21, y: 9, dir: 'left', when: ['c8.chase.ridden', '!c8.isolde'] },
  ],
  triggers: [
    ...[6, 7].flatMap((y) => [
      { x: 25, y, script: 'c8.heath.east', when: ['!c8.isolde'] },
      { x: 25, y, script: 'c8.to.camp', when: ['c8.isolde'] },
    ]),
  ],
  things: [
    { x: 4, y: 5, talk: [{ script: 'c8.heath.sign' }] },
    { x: 8, y: 9, talk: [{ script: 'c8.heath.rock' }] },
    // the carts, while they're there
    ...[14, 15, 17, 18].map((x) => ({ x, y: 6, talk: [{ when: ['!c8.isolde'], script: 'c8.cart' }] })),
    { x: 12, y: 5, talk: [{ when: ['!c8.isolde'], script: 'c8.heath.bike' }] },
  ],
}

/* ---------- the camp: the road company's tents on the heath, an hour east, and the practice road round them ---------- */
const camp = new Painter(26, 16, 'g')
  .rect(0, 0, 26, 1, 'b').rect(0, 15, 26, 1, 'b').rect(0, 0, 1, 16, 'b').rect(25, 0, 1, 16, 'b')
  // the road in from the west, through the camp, and out east toward the Pan
  .rect(0, 7, 26, 2, 'p')
  // the practice road: a loop round the south of the camp, where the company rides its lines
  .rect(3, 11, 20, 1, 'p').rect(3, 11, 1, 3, 'p').rect(22, 11, 1, 3, 'p').rect(3, 13, 20, 1, 'p')
  .rect(4, 12, 18, 1, 't')
  // the rack along the north of the road, the company's blue bikes in it and Loin's at the end; bracken round the edges
  // (round 1: the cook fire is a lit fire with its pot now, dressing on the grass)
  .rect(4, 5, 3, 1, 'R').rect(7, 5, 2, 1, 'k')
  .rect(1, 1, 2, 2, 'b').rect(22, 1, 3, 2, 'b').rect(1, 13, 2, 2, 'b').rect(23, 13, 2, 2, 'b')
  .set(14, 14, 't').set(9, 14, 't').set(20, 3, 't').set(10, 1, 't')
  .set(16, 10, 'F').set(2, 9, 'F').set(23, 10, 'F')
  // (round 3) heather and gorse, the heath's own, in the camp's corners and inside the loop
  .rect(1, 3, 2, 2, 'h').rect(4, 14, 4, 1, 'h').rect(16, 14, 4, 1, 'h').rect(8, 12, 4, 1, 'h').rect(23, 11, 2, 1, 'h')
  .set(24, 3, 'G').set(1, 10, 'G').set(12, 14, 'G').set(24, 12, 'G').set(1, 5, 'G')

/** The company's tents (a tile each), and Isolde's, three tiles wide, in the blue, with the company's banner by it. */
const tents = [[3, 2], [7, 2], [11, 2]].map(([x, y]) => ({ who: 'tent', x: x ?? 0, y: y ?? 0, block: true }))

export const HEATH_CAMP: GameMap = {
  id: 'heath.camp',
  name: 'The road company\u2019s camp',
  rows: camp.rows(),
  legend: HEATH_TILES,
  // (round 2) back west through a fade, as the way in is
  warps: [],
  npcs: [
    // Dame Isolde, outside her tent by the map table, silver-haired, never sitting down (each question a scene of its
    // own through `run`, so closing the page in the ride brings the question back; the long version once, then short)
    { id: 'isolde.camp', who: 'isolde', x: 18, y: 5, dir: 'down', keepsFacing: true, when: ['c8.isolde', '!c8.pan'], talk: [
      { when: ['c8.drills', 'c8.brief.told'], script: 'c8.brief.short' },
      { when: ['c8.drills'], script: 'c8.brief' },
      { when: ['c8.form', 'c8.drills.told'], script: 'c8.drills.short' },
      { when: ['c8.form'], script: 'c8.drills.ask' },
      { when: ['c8.isolde.morning', 'c8.form.told'], script: 'c8.form.short' },
      { when: ['c8.isolde.morning'], script: 'c8.form.ask' },
      { script: 'c8.isolde.camp' },
    ] },
    // and back at the camp after the Pan
    { id: 'isolde.after', who: 'isolde', x: 18, y: 5, dir: 'down', keepsFacing: true, when: ['c8.done'], talk: [{ when: ['c8.isolde.after.1'], script: 'c8.isolde.after.short' }, { script: 'c8.isolde.after' }] },
    // Wren, by the fire, a courier's bag beside her and her boots off: sat at dusk (round 2), up for the line at first light
    { id: 'wren.dusk', who: 'wren.sat', x: 13, y: 10, dir: 'left', when: ['c8.isolde', '!c8.isolde.morning'], talk: [
      { when: ['c8.wren.1'], script: 'c8.wren.again' },
      { script: 'c8.wren' },
    ] },
    { id: 'wren', who: 'wren', x: 13, y: 10, dir: 'left', when: ['c8.isolde.morning', '!c8.pan'], talk: [
      { when: ['c8-wren.won'], script: 'c8.wren.after' },
      { when: ['c8-wren.lost'], script: 'c8.wren.bet.again' },
      { when: ['c8.form'], script: 'c8.wren.bet' },
      { when: ['c8.isolde.morning'], script: 'c8.wren.morning' },
      { when: ['c8.wren.1'], script: 'c8.wren.again' },
      { script: 'c8.wren' },
    ] },
    { id: 'wren.after', who: 'wren', x: 13, y: 10, dir: 'left', when: ['c8.done'], talk: [{ script: 'c8.wren.done' }] },
    // Hask, a squire a year in, polishing a banner pole that doesn't need it (round 1: at the pole)
    { id: 'hask', who: 'squire', x: 14, y: 4, dir: 'right', when: ['c8.isolde'], talk: [{ when: ['c8.done'], script: 'c8.hask.done' }, { when: ['c8.hask.1'], script: 'c8.hask.again' }, { script: 'c8.hask' }] },
    // (round 1) the rest of the company, or two of them: one at the rack, one at the fire with the pot
    { id: 'warden.rack', who: 'company', x: 6, y: 6, dir: 'up', when: ['c8.isolde'], talk: [{ script: 'c8.warden.rack' }] },
    { id: 'warden.fire', who: 'company.2', x: 11, y: 10, dir: 'right', when: ['c8.isolde'], talk: [{ script: 'c8.warden.fire' }] },
    // (round 3) held, the twins in a cart by the road for the night, Ivo at one end talking and Fenn at the other
    { id: 'ivo.cart', who: 'ivo.sat', x: 18, y: 10, dir: 'right', keepsFacing: true, when: ['c8.done', 'c8.twins.held'], talk: [{ script: 'c8.ivo.cart' }] },
    { id: 'fenn.cart', who: 'fenn.tied', x: 21, y: 10, dir: 'left', keepsFacing: true, when: ['c8.done', 'c8.twins.held'], talk: [{ script: 'c8.fenn.cart' }] },
    // (round 4) Ivo's lurcher went west with them, and sits by the wheel; and a Warden a tile off them with their rope,
    // so they look held and not like carters on a break
    { id: 'lurcher.cart', who: 'lurcher', x: 19, y: 11, dir: 'left', keepsFacing: true, when: ['c8.done', 'c8.twins.held'], talk: [{ script: 'c8.lurcher.cart' }] },
    { id: 'warden.cart', who: 'company', x: 23, y: 10, dir: 'left', keepsFacing: true, when: ['c8.done', 'c8.twins.held'], talk: [{ script: 'c8.warden.cart' }] },
  ],
  decor: [
    ...tents,
    { who: 'tent.wide', x: 17, y: 2, block: true },
    { who: 'blank', x: 16, y: 2, block: true },
    { who: 'blank', x: 18, y: 2, block: true },
    { who: 'table.map', x: 19, y: 5, block: true },
    { who: 'banner', x: 20, y: 4, block: true },
    { who: 'banner', x: 15, y: 4, block: true },
    { who: 'cookfire', x: 12, y: 10, block: true },
    // (round 2) Wren's bag and boots by her at dusk; the bowl of oats by Loin's tent after the Pan; and the fan Hask
    // dragged back as evidence, in the held branch
    { who: 'bag', x: 14, y: 10, when: ['c8.isolde', '!c8.isolde.morning'] },
    { who: 'bowl', x: 11, y: 3, when: ['c8.done'] },
    { who: 'fan.side', x: 23, y: 5, block: true, when: ['c8.twins.held'] },
    // (round 3) its sail's tile blocks too; and the twins' cart
    { who: 'blank', x: 23, y: 4, block: true, when: ['c8.twins.held'] },
    { who: 'cart.long', x: 19, y: 10, dx: 8, block: true, when: ['c8.done', 'c8.twins.held'] },
    { who: 'blank', x: 20, y: 10, block: true, when: ['c8.done', 'c8.twins.held'] },
    // (final check) and the rope between Fenn and the Warden: nobody stands on it
    { who: 'blank', x: 22, y: 10, block: true, when: ['c8.done', 'c8.twins.held'] },
  ],
  triggers: [
    ...[7, 8].flatMap((y) => [
      { x: 25, y, script: 'c8.camp.east', when: ['!c8.done'] },
      { x: 25, y, script: 'c8.to.pan', when: ['c8.done'] },
      { x: 0, y, script: 'c8.camp.west' },
    ]),
  ],
  things: [
    { x: 12, y: 10, talk: [{ script: 'c8.fire' }] },
    ...[4, 5, 6, 7, 8].map((x) => ({ x, y: 5, talk: [{ script: 'c8.rack' }] })),
    { x: 20, y: 4, talk: [{ script: 'c8.banner' }] },
    { x: 15, y: 4, talk: [{ script: 'c8.banner' }] },
    ...[16, 17, 18].map((x) => ({ x, y: 2, talk: [{ script: 'c8.tent.big' }] })),
    { x: 19, y: 5, talk: [{ script: 'c8.table' }] },
    ...[4, 5].map((y) => ({ x: 23, y, talk: [{ when: ['c8.twins.held'], script: 'c8.fan.camp' }] })),
  ],
}

/* ---------- the Pan: a dry salt lake under the full moon, a drag strip chalked across it ---------- */
const PAN_TILES = {
  a: T('salt', true), d: T('dunes', false), r: T('rock', false), S: T('startline', true), L: T('lamp', false),
  w: T('stall', false), p: T('path', true),
  // (round 1) rocks out on the salt and the track trodden into it, never grass under either
  o: T('salt.rock', false), q: T('salt.path', true),
}
const pan = new Painter(28, 16, 'a')
  .rect(0, 0, 28, 2, 'd').rect(0, 14, 28, 2, 'd')
  // the track in off the heath, west, trodden into the salt
  .rect(0, 7, 3, 2, 'q')
  // the start line across the strip, the chalk at the finish (round 1), and the lamps either end of both
  .rect(8, 4, 1, 8, 'S').rect(21, 4, 1, 8, 'S')
  .set(8, 3, 'L').set(8, 12, 'L').set(21, 3, 'L').set(21, 12, 'L')
  // Ivo's book: a trestle with a cloth over it
  .rect(3, 3, 3, 1, 'w')
  .set(1, 2, 'o').set(26, 2, 'o').set(25, 13, 'o').set(2, 12, 'o').set(14, 13, 'o')

/** (round 1) The raid: the Wardens riding in off the heath (`c8.raid.in`), and the twins with them till they're gone. */
const RAID = ['c8.raid.in', '!c8.twins.gone']
/** (round 3) The held fan: up till the fade that takes the twins away (no OR in a condition, so two of them). */
const HELD_FAN = [['!c8.fans.gone', '!c8.twins.held'], ['c8.twins.held', '!c8.twins.gone']]
/** (round 3) The Wardens' bikes on the salt: from their ride in to the last fade. */
const RAID_BIKES = [['c8.raid.bikes', '!c8.raid.away'], ['c8.raid.in', '!c8.raid.bikes', '!c8.raid.away']]
/** (round 3) And those that go with the twins, held. */
const RAID_BIKES_GO = RAID_BIKES.flatMap((w) => [[...w, '!c8.twins.held'], [...w, 'c8.twins.held', '!c8.twins.gone']])

export const PAN_FLATS: GameMap = {
  id: 'pan.flats',
  name: 'The Pan',
  rows: pan.rows(),
  legend: PAN_TILES,
  warps: [],
  npcs: [
    // Ivo Dacre at his book, talking; Fenn by his bike at the line, not
    // (final check) gone after `c8.done` too: the old one-scene raid never set `c8.raid.in`, so its done saves have only that
    { id: 'ivo', who: 'ivo', x: 4, y: 4, dir: 'down', keepsFacing: true, when: ['c8.pan', '!c8.raid.in', '!c8.done'], talk: [
      { when: ['c8-twins.lost'], script: 'c8.twins.again' },
      { when: ['c8-twins.p1.won'], script: 'c8.twins.again' },
      { when: ['c8-twins.p1.lost'], script: 'c8.twins.again' },
      { when: ['c8.final.1'], script: 'c8.final.short' },
      { when: ['c8.bracket'], script: 'c8.final.ask' },
      { when: ['c8.ivo.1'], script: 'c8.ivo.again' },
      { script: 'c8.ivo' },
    ] },
    { id: 'fenn', who: 'fenn', x: 10, y: 5, dir: 'left', keepsFacing: true, when: ['c8.pan', '!c8.raid'], talk: [{ when: ['c8-twins.lost'], script: 'c8.fenn.again' }, { when: ['c8.bracket'], script: 'c8.fenn.final' }, { script: 'c8.fenn' }] },
    // their dogs: Ivo's lurcher at the book, and Squall, the whippet, sat at Fenn's back wheel till she's given over
    { id: 'lurcher', who: 'lurcher', x: 6, y: 4, dir: 'down', keepsFacing: true, when: ['c8.pan', '!c8.raid.in', '!c8.done'], talk: [{ script: 'c8.lurcher' }] },
    { id: 'squall', who: 'squall', x: 10, y: 6, dir: 'left', keepsFacing: true, when: ['c8.pan', '!c8.squall.given', '!c8.done'], talk: [{ script: 'c8.squall' }] },
    // Wren, in a black-and-gold cap she got from somewhere, pretending not to know him
    { id: 'wren.pan', who: 'wren.cap', x: 5, y: 9, dir: 'right', when: ['c8.pan', '!c8.raid'], talk: [{ when: ['c8.bracket'], script: 'c8.wren.pan.final' }, { script: 'c8.wren.pan' }] },
    // (round 2) at the raid: sat on the salt with her cap off, writing on the back of a letter
    // (round 9) a tile west and down, (4,10), so the Wardens coming along row 8 and down column 6 pass a clear tile off her
    // (round 11) standing in her cap through the raid's first lines (`c8.raid.up`), walked to her spot and sat down on her
    // own line; she's this one from the scene's end (an old save, never `c8.raid.up`, has her sat as before)
    { id: 'wren.up', who: 'wren.cap', x: 5, y: 9, dir: 'right', when: ['c8.raid.up'], talk: [{ script: 'c8.wren.raid' }] },
    { id: 'wren.raid', who: 'wren.sat', x: 4, y: 10, dir: 'right', when: ['c8.raid', '!c8.raid.up', '!c8.done'], talk: [{ script: 'c8.wren.raid' }] },
    // the Family's crowd, here for the money, till the Wardens come in
    { id: 'pan.rider', who: 'tollrider', x: 15, y: 3, dir: 'down', when: ['c8.pan', '!c8.raid.in', '!c8.done'], talk: [{ script: 'c8.crowd.1' }] },
    { id: 'pan.rider2', who: 'tollrider', x: 17, y: 12, dir: 'up', when: ['c8.pan', '!c8.raid.in', '!c8.done'], talk: [{ script: 'c8.crowd.2' }] },
    { id: 'pan.rider3', who: 'tollrider', x: 2, y: 9, dir: 'right', when: ['c8.pan', '!c8.raid.in', '!c8.done'], talk: [{ script: 'c8.crowd.3' }] },
    // the salt crab, under the start line, which has lost its shell
    { id: 'crab', who: 'crab', x: 8, y: 9, dir: 'down', keepsFacing: true, when: ['c8.pan', '!c8-crab.won'], talk: [{ when: ['c8.raid', '!c8.choice'], script: 'c8.crab.raid' }, { when: ['c8-crab.lost'], script: 'c8.crab.again' }, { when: ['c8.crab.1'], script: 'c8.crab.short' }, { script: 'c8.crab' }] },
    // and after: the Wardens in off the heath, Isolde among them, Ivo sat on the salt with his hands out, his lurcher
    // sat by him to be tied too, Fenn by his bike; talk to any of them, then tell Isolde (round 1)
    // (round 3) facing the twins as she hears them out, and turning to Loin when he talks to her
    { id: 'isolde.pan', who: 'isolde', x: 12, y: 7, dir: 'left', when: ['c8.raid.in', '!c8.done'], talk: [{ when: ['c8.raid.ask'], script: 'c8.raid.choose' }, { script: 'c8.isolde.pan' }] },
    { id: 'ivo.held', who: 'ivo.sat', x: 4, y: 4, dir: 'down', keepsFacing: true, when: RAID, talk: [{ script: 'c8.ivo.held' }] },
    { id: 'lurcher.held', who: 'lurcher', x: 5, y: 5, dir: 'down', keepsFacing: true, when: RAID, talk: [{ script: 'c8.lurcher.held' }] },
    { id: 'fenn.held', who: 'fenn', x: 10, y: 5, dir: 'left', keepsFacing: true, when: ['c8.raid', '!c8.twins.gone'], talk: [{ script: 'c8.fenn.held' }] },
    // (round 2) Fenn's bike, a thing on the map he can wheel away (or a Warden can, as evidence), till the twins go
    { id: 'fenn.bike', who: 'bike.dark', x: 11, y: 5, dir: 'left', keepsFacing: true, when: ['c8.pan', '!c8.twins.gone'], talk: [{ script: 'c8.fenn.bike' }] },
    // (round 2) the company stay till the end of it, and go back west to camp together under the last fade
    { id: 'hask.pan', who: 'squire', x: 17, y: 8, dir: 'left', keepsFacing: true, when: ['c8.raid.in', '!c8.done'], talk: [{ script: 'c8.hask.pan' }] },
    { id: 'warden.pan', who: 'company', x: 7, y: 5, dir: 'right', keepsFacing: true, when: ['c8.raid.in', '!c8.done', '!c8.twins.held'], talk: [{ script: 'c8.warden.pan' }] },
    { id: 'warden.pan2', who: 'company.2', x: 14, y: 8, dir: 'left', keepsFacing: true, when: ['c8.raid.in', '!c8.done', '!c8.twins.held'], talk: [{ script: 'c8.warden.pan' }] },
  ],
  decor: [
    // Ivo's fans at the far end, past the finish: two big wooden sails on frames, a crank behind each, two tiles tall
    // and side on to the strip (round 1); carted off east with the twins if they're fined
    { who: 'fan.side', x: 24, y: 6, block: true, when: ['!c8.fans.gone'] },
    // (round 2) held, Hask drags this one back to camp as evidence; (round 3) gone under the fade that takes the twins
    ...HELD_FAN.map((when) => ({ who: 'fan.side', x: 24, y: 10, block: true, when })),
    // (round 3) the sails overhang the tile above each base: they block too
    { who: 'blank', x: 24, y: 5, block: true, when: ['!c8.fans.gone'] },
    ...HELD_FAN.map((when) => ({ who: 'blank', x: 24, y: 9, block: true, when })),
    // the company's banner, planted on the salt when they ride in, and (round 2) their bikes, dropped at the strip's
    // west end as they come off them at a gallop; all of it gone with them under the last fade
    ...RAID_BIKES.map((when) => ({ who: 'banner', x: 6, y: 6, block: true, when })),
    // (round 3) there only once they've ridden in (`c8.raid.bikes`, or a save from before it, `c8.raid.in`); held, the
    // three who take the twins away take theirs under that fade, and Isolde's stays
    // (round 9) two moved west and down, (2,10) and (4,12), so nothing parked reaches into column 6, the Wardens' way in,
    // nor onto Wren sat at (4,10)
    ...[[3, 6], [2, 10], [4, 12]].flatMap(([x, y]) => RAID_BIKES_GO.map((when) => ({ who: 'bike.warden', x: x ?? 0, y: y ?? 0, dir: 'right' as const, block: true, when }))),
    // (round 12) the first one's back wheel reaches into the tile east of it, (4,6): nobody stands there once the
    // Wardens are in (Gristle trailing Loin up to Ivo had his head in its spokes), till the bike goes
    ...RAID_BIKES_GO.map((when) => ({ who: 'blank.low', x: 4, y: 6, block: true, when: [...when, 'c8.raid.in'] })),
    // (round 10) Isolde's a tile west, (2,11), its bars clear of Wren's lap at (4,10)
    ...RAID_BIKES.map((when) => ({ who: 'bike.warden', x: 2, y: 11, dir: 'right' as const, block: true, when })),
    { who: 'bunting', x: 8, y: 2 },
    // (round 6) Ivo's trestle bare once the twins are gone, as looking at it says
    { who: 'trestle.bare.l', x: 3, y: 3, when: ['c8.twins.gone'] },
    { who: 'trestle.bare', x: 4, y: 3, when: ['c8.twins.gone'] },
    { who: 'trestle.bare.r', x: 5, y: 3, when: ['c8.twins.gone'] },
  ],
  triggers: [
    ...[7, 8].flatMap((y) => [
      { x: 0, y, script: 'c8.pan.west', when: ['!c8.done'] },
      { x: 0, y, script: 'c8.back.camp', when: ['c8.done'] },
      // (round 10) a tile in from the edge, so the line's picture has all of Loin in it
      // (round 11) only stepped onto going east, so coming back west off the edge never sends him back onto it
      { x: 26, y, script: 'c8.east.later', when: ['c8.done'], going: 'right' as const },
      // (round 11) and the very edge says it too, from above or below, sending him back the way he came
      { x: 27, y, script: 'c8.east.edge', when: ['c8.done'] },
      { x: 27, y, script: 'c8.pan.east', when: ['!c8.done'] },
    ]),
  ],
  things: [
    { x: 4, y: 3, talk: [{ script: 'c8.book' }] },
    { x: 3, y: 3, talk: [{ script: 'c8.book' }] },
    { x: 5, y: 3, talk: [{ script: 'c8.book' }] },
    ...[[8, 3], [8, 12], [21, 3], [21, 12]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ script: 'c8.lamp' }] })),
    // (round 4) the sails answer too, as they block
    ...[5, 6].map((y) => ({ x: 24, y, talk: [{ when: ['!c8.fans.gone'], script: 'c8.fans' }] })),
    ...[9, 10].map((y) => ({ x: 24, y, talk: [{ when: ['!c8.fans.gone', '!c8.twins.held'], script: 'c8.fans' }, { when: ['c8.twins.held', '!c8.twins.gone'], script: 'c8.fans' }] })),
  ],
}

/* ---------- the scripts ---------- */
const AT_CAMP = { map: 'heath.camp', x: 16, y: 8, dir: 'up' } as const
const AT_PAN = { map: 'pan.flats', x: 2, y: 7, dir: 'right' } as const

/**
 * (round 3) What a ride says, by how it was really ridden: over the band again and again, twice, once (its
 * `<id>.ahead.<times>` flags), else under it (`<id>.under`, or behind it most of the way), else clean. So no line tells
 * a careful ride the surges it never made.
 */
/** (round 9) `all`: over the band from start to finish (`<id>.ahead.all`), told as one bill, not many; else `often`. */
interface ByRide { readonly all?: readonly Step[]; readonly often: readonly Step[]; readonly twice: readonly Step[]; readonly once: readonly Step[]; readonly under: readonly Step[]; readonly clean: readonly Step[] }
// (round 4) only where the chase really went out over the top early (`c8.chase.even` unset); paced, she draws one
// (extras) a chase pedalled only at a crawl (`c8.chase.crawl`): no surge on it, and nothing ridden with sense either
const YESTERDAY: readonly Step[] = [{ if: ['c8.chase.crawl'], then: [
  { say: 'isolde', text: 'Nothing to show you. Not one surge, today or in the line. And yesterday you went after them at a walk. So this is what one looks like.', mood: 0 },
  { narrate: 'She draws it for him in the margin: a surge, and the hole a few minutes after it, like a bill coming due. His own page is flat as the Pan.' },
], else: [{ if: ['c8.chase.even'], then: [
  { say: 'isolde', text: 'Nothing to show you. Not one surge, today, in the line, or yesterday on the heath. Good. This is what one looks like.', mood: 0 },
  { narrate: 'She draws it for him in the margin: a surge, and the hole a few minutes after it, like a bill coming due. His own page is flat as the Pan.' },
], else: [{ if: ['c8.chase.still'], then: [
  // (round 16) a chase never pedalled: nothing on the heath to show him, and nothing to praise
  { say: 'isolde', text: 'Nothing to show you. Not one surge, today or in the line. And yesterday you never turned a pedal. So this is what one looks like.', mood: 0 },
  { narrate: 'She draws it for him in the margin: a surge, and the hole a few minutes after it, like a bill coming due. His own page is flat as the Pan.' },
], else: [
  { say: 'isolde', text: 'Nothing to show you from today. Not one surge, today or in the line. So look at yesterday. The heath.', mood: 0 },
  // (round 7) a chase ridden flat out to the end had no hole in it: the bill came all at once
  // (round 9) only one that stayed up to the end (`c8.chase.kept`), not one that went out hard and faded or stopped
  // (round 10) the whole heath only where he rode the whole heath (`c8.chase.all`); kept up but stopped, a few minutes
  { if: ['c8.chase.kept', 'c8.chase.all'], then: [
    { narrate: 'And he can see it, when she shows him: the chase across the heath, out over the top from the first turn of the pedals and kept there, the whole heath of it, till the bill came due all at once and put him over the bars. Today\u2019s page is flat as the Pan.' },
  ], else: [{ if: ['c8.chase.kept'], then: [
    { narrate: 'And he can see it, when she shows him: the chase across the heath, out over the top from the first turn of the pedals and kept there, a few minutes of it, till the bill came due all at once and put him over the bars. Today\u2019s page is flat as the Pan.' },
  ], else: [
    { narrate: 'And he can see it, when she shows him: the chase across the heath, all of it out in the first minutes, and the hole after it he fell into, like a bill coming due. Today\u2019s page is flat as the Pan.' },
  ] }] },
] }] }] }]
/** (round 4) The drills ridden under, after a chase with no surge on it (paced, or round 16: never pedalled): today's page. */
const SAVING: readonly Step[] = [
  { say: 'isolde', text: 'You were saving it. For what? Nobody\u2019s going to wait for you where I\u2019m sending you.', mood: 0 },
  { narrate: 'And he can see it, when she shows him: every place she came by him, her line going up the page past his.' },
  // (round 9) a page with no surge of his on it: a lead-in, so "That's your fury" points at something
  { say: 'isolde', text: 'What you spend has a number. So does what you don\u2019t. Same number, the other way.', mood: 0 },
]
/** (round 4) The line's ending for every way but clean. */
const CANT_RIDE: readonly Step[] = [
  { narrate: 'It\u2019s the first time anybody\u2019s spoken to him like a person in a month. Not like the one who lived. Like a squire who can\u2019t ride in a line.' },
]
/** (round 12) The heath opening's camera: a tile, in tiles and a fraction, so the picture's west edge is 8 px in off the map's. */
export const HEATH_OPENING = '9.84,6'
const byRide = (id: string, w: ByRide): Step => {
  const chain: [string, readonly Step[]][] = [[`${id}.ahead.all`, w.all ?? w.often], [`${id}.ahead.often`, w.often], [`${id}.ahead.twice`, w.twice], [`${id}.ahead.once`, w.once], [`${id}.under`, w.under], [`${id}.behind.all`, w.under], [`${id}.behind.often`, w.under]]
  return chain.reduceRight<Step>((rest, [flag, then]) => ({ if: [flag], then, else: [rest] }), { if: [], then: w.clean })
}

export const CHAPTER8_SCRIPTS: Readonly<Record<string, Script>> = {
  // out past Sable's far gate, once the wood's done with
  'c8.open': [
    { chapter: 8, title: 'The road company' },
    { set: 'c8' },
    { warp: { map: 'heath.road', x: 2, y: 6, dir: 'right' } },
    { checkpoint: true },
    // (round 12) framed from the first line a few pixels east of the map's west edge, so the second carter by the far
    // cart (19,8) is whole at the right with Loin and Gristle whole at the left, through all three lines
    { camera: HEATH_OPENING },
    { fade: 'in' },
    { narrate: 'The heath, in the morning: bracken and long grass, and a road across it straight as a rule toward Halden.' },
    { narrate: 'Up the road, two Warden carts stopped nose to tail, the blue and gold banner on the first one hanging limp.' },
    { narrate: 'And Family riders all round them, black and gold, in no hurry. A hold-up.' },
    { camera: null },
  ],
  'c8.into': [{ warp: { map: 'heath.road', x: 2, y: 6, dir: 'right' } }],
  'c8.heath.sign': [{ narrate: 'A milestone with a board nailed to it. HALDEN, 4 DAYS. THE PAN, HALF A DAY. Under it, chalked: NOT BY THIS ROAD YOU WON\u2019T.' }],
  'c8.heath.rock': [{ narrate: 'A grey stone in the long grass, worn smooth on top where riders have sat on it to fix a tyre for a hundred years.' }],
  'c8.cart': [{ narrate: 'A Warden supply cart. Sacks of oats, coils of rope, a crate stencilled HALDEN STORES. Nothing worth a hold-up, unless you\u2019re the Family and it\u2019s the principle.' }],
  'c8.heath.bike': [{ if: ['c8-heath.won'], then: [
    { narrate: 'A black bike, flung down in the bracken. Its rider was off and running before it stopped, and he hasn\u2019t come back for it.' },
  ], else: [
    { narrate: 'A black bike, flung down on the verge, its back wheel still ticking round. Whoever rides it is in no hurry to pick it up.' },
  ] }],
  'c8.heath.east': [
    { if: ['c8-heath.won'], then: [{ narrate: 'The road east. Nobody on it now.' }], else: [{ narrate: 'The column\u2019s in the road, and the Family are all round it.' }] },
    { back: true },
  ],

  /* the hold-up */
  'c8.carter': [
    { say: 'carter', text: 'Keep walking, son. It\u2019s oats. They can have the oats.', mood: 0 },
  ],
  'c8.carter2': [
    { say: 'carter', text: 'Captain\u2019s camped up the road with the company, an hour off. They know it. That\u2019s why it\u2019s now.', mood: 0 },
  ],
  'c8.carter.after': [
    { say: 'carter', text: 'Never seen anybody do that. Never seen anybody want to.', mood: 0 },
  ],
  // (round 1) after they put him in the road, in front of the carter
  'c8.carter.lost': [
    { say: 'carter', text: 'Told you, son. It\u2019s oats. Nobody\u2019s worth a broken head over oats.', mood: 0 },
  ],
  'c8.rider2': [{ say: 'tollrider', text: 'Walk on, pig. This isn\u2019t yours.', mood: 0 }],
  'c8.rider3': [{ narrate: 'He\u2019s going through a sack of oats on the cart, one handful at a time, letting them run out on the road.' }],
  'c8.holdup': [
    { say: 'tollrider', text: 'Road\u2019s shut. Family business. Go round.', mood: 0 },
    { narrate: 'He looks at Loin\u2019s shoulder, where the brand is.' },
    { say: 'tollrider', text: 'Oh, it\u2019s you. Lowfield. We heard you were up the valley with a knife, hunting.', mood: 0 },
    { say: 'tollrider', text: 'You\u2019re a long way from the barn, piggy.', mood: 0 },
    { narrate: 'Loin doesn\u2019t say anything. He doesn\u2019t think about it, either. That\u2019s the trouble.' },
    { set: 'c8.holdup.1' },
    { run: 'c8.holdup.ask' },
  ],
  'c8.holdup.short': [
    { say: 'tollrider', text: 'Still here?', mood: 0 },
    { run: 'c8.holdup.ask' },
  ],
  'c8.holdup.again': [
    { say: 'tollrider', text: 'Back for more. Go on, then.', mood: 0 },
    { run: 'c8.holdup.ask' },
  ],
  // a scene of its own, saved as it starts: closing the page in the fight brings it back to the question
  'c8.holdup.ask': [
    { checkpoint: true },
    { narrate: 'Family road riders: sprinters, every one, all of it in the first few seconds and nothing after. A spinner goes round a sprinter: Bean Carry, every round you can pay for it. Trade sprints with them and you lose by a wheel. Keep going only half works on a sprinter.' },
    { choice: ['Ride into the middle of them (Loin, live on the bike)', 'Not yet'], then: [
      [{ narrate: 'Loin clips in and goes straight at them, into the middle of the column, before anybody\u2019s said go.' }, { fight: 'c8-heath', phase: 2 }],
      [{ narrate: 'He stands in the road and looks at them. They look back. Nobody\u2019s in a hurry.' }],
    ] },
  ],
  'c8-heath.after': [
    { if: ['c8-heath.won'], then: [
      // (round 1) one of them down in the bracken for it, before he gets up and runs
      { look: 'heath.rider2', as: 'tollrider.lying' },
      { narrate: 'One of them goes down in the bracken. Another is off and running before his bike stops. The one who did the talking looks at Loin as if he\u2019s a dog that\u2019s turned.' },
      { say: 'tollrider', text: 'You\u2019re mad. You\u2019re stone mad.', mood: 0 },
      { look: 'heath.rider2', as: 'tollrider' },
      // (round 2) Gristle out on the open road beside Loin, never stood in the cart
      { walk: 'pal', to: [[10, 7], [11, 7], [10, 6], [9, 7]] },
      // away east, all three, round the carters and off the edge of the map before anybody goes
      { walk: 'heath.rider', to: [[25, 7]], off: true, together: true },
      { walk: 'heath.rider2', to: [[25, 9], [25, 8]], off: true, together: true },
      { walk: 'heath.rider3', to: [[25, 5], [25, 4]], off: true, together: true },
      { wait: 0, walks: true },
      { narrate: 'They go east past the carts and off the road onto the open heath, scattering, one of them limping and one running, and nobody goes back for the bike.' },
      { narrate: 'They\u2019ve gone. That should be the end of it. Loin goes after them.' },
      { narrate: 'Go as hard and as long as you can. Stop when you have to.' },
      { choice: ['Chase them (no target, as hard and as long as you can)'], cancel: null, then: [[{ ride: 'c8.chase' }]] },
    ], else: [
      { narrate: 'They come at him from three sides, and the last thing he sees is somebody\u2019s back wheel and then the road.' },
      // (Chapter 8 round 3) by how it was ridden: too easy, nearly, hardly at all, or just beaten
      // (round 6) "round us" only when he did try to go round (a spin move ridden, `c8-heath.spun`)
      { if: ['c8-heath.under', 'c8-heath.spun'], then: [{ say: 'tollrider', text: 'Round us, was it? You want to go round faster than that.', mood: 0 }], else: [
       { if: ['c8-heath.under'], then: [{ say: 'tollrider', text: 'That\u2019s your best? Go round, piggy. Faster.', mood: 0 }], else: [
        // (round 7) gone round every time, over the band every time, and only just beaten: he did go round
        { if: ['c8-heath.close', 'c8-heath.spun.over'], then: [{ say: 'tollrider', text: 'Nearly. You went round, piggy. Then you blew up doing it.', mood: 0 }], else: [
        { if: ['c8-heath.close'], then: [{ say: 'tollrider', text: 'Nearly. Nobody out-sprints the Family, piggy. Go round.', mood: 0 }], else: [
          { if: ['c8-heath.timid'], then: [{ say: 'tollrider', text: 'That it? Go round.', mood: 0 }], else: [
            { say: 'tollrider', text: 'Told you. Go round.', mood: 0 },
          ] },
        ] },
        ] },
       ] },
      ] },
      { narrate: 'They go back to the oats. You can go again.' },
    ] },
  ],
  'c8.chase.done': [
    { fade: 'out' },
    { set: 'c8.sick' },
    { warp: { map: 'heath.road', x: 20, y: 9, dir: 'right' } },
    { checkpoint: true },
    // (round 2) stopped early, he blows up: that's the fall, and Isolde's point
    // (extras) pedalled all the way but at a crawl: gone after at a walk, never the whole heath
    { if: ['c8.chase.crawl'], then: [
      { narrate: 'After them, off the road, into the bracken, at about the pace of a man walking a dog. They\u2019re out of sight in a minute. He keeps on after nothing till the front wheel finds a rut, and he goes over the bars into the heather.' },
    ], else: [{ if: ['c8.chase.all'], then: [
      { narrate: 'Across the heath, off the road, through the bracken, after one of them and then another, till there aren\u2019t any to be after and he\u2019s chasing nothing, and then over the bars into the heather.' },
    ], else: [{ if: ['c8.chase.even'], then: [
      // (round 4) stopped early but never out over the top: no blow-up to tell
      { narrate: 'After them, off the road, into the bracken, a few minutes of it, and then they\u2019re gone and he stops pedalling and the bike doesn\u2019t, and he goes over the bars into the heather.' },
    ], else: [{ if: ['c8.chase.still'], then: [
      // (round 16) never pedalled: he never really got going after them
      { narrate: 'He points the bike after them, off the road, into the bracken, and never really gets going. It rolls a while on its own, then the front wheel finds a rut, and he goes over the bars into the heather.' },
    ], else: [
      { narrate: 'After them, off the road, into the bracken, flat out from the first turn of the pedals, and a few minutes in his legs just go, and he goes over the bars into the heather.' },
    ] }] }] }] },
    { narrate: 'He lies there. The sky goes round. Somewhere a long way off, horns.' },
    { fade: 'in' },
    { run: 'c8.isolde.found' },
  ],
  'c8.isolde.found': [
    { camera: 'isolde.heath' },
    { narrate: 'A rider in Warden blue is looking down at him, stood over her bike. Older than Marjoram was. Silver hair cropped short. A face like the edge of a slate.' },
    { say: 'isolde', text: 'Varr. Dame Isolde Varr. That was my column you put yourself in front of.', mood: 0 },
    // (round 1) how far he really got
    // (extras) and at a crawl, how fast
    { if: ['c8.chase.crawl'], then: [
      { say: 'isolde', text: 'Three of them, on your own, and then after them at a walk. You didn\u2019t catch one. You weren\u2019t going to.', mood: 0 },
    ], else: [{ if: ['c8.chase.all'], then: [
      { say: 'isolde', text: 'Three of them, on your own, and then the whole heath. You didn\u2019t catch one.', mood: 0 },
    ], else: [
      { say: 'isolde', text: 'Three of them, on your own, and then after them. You didn\u2019t catch one. You didn\u2019t get far, either.', mood: 0 },
    ] }] },
    { narrate: 'She looks at his shoulder. Everybody does.' },
    { say: 'isolde', text: 'Lowfield. All of Halden\u2019s heard. You\u2019re the one who lived.', mood: 0 },
    // (round 1) and what she's heard of him since, from the Wardens' own dockets
    { if: ['c5.brannock.wardens'], then: [
      { say: 'isolde', text: 'Brannock came in to the post at Bramblecross roped, with your name on the docket.', mood: 0 },
    ] },
    { if: ['c6.agathe.wardens'], then: [
      { say: 'isolde', text: 'And an old woman off the Sawtooth. Agathe. Your name again.', mood: 0 },
    ] },
    { unset: 'c8.sick' },
    { say: 'loin', text: 'Yes.' },
    { say: 'isolde', text: 'If you go on alone, you\u2019ll be dead in a month. Somebody like that one on the road will get lucky, or you\u2019ll ride into a river in the dark.', mood: 0 },
    { say: 'isolde', text: 'If you come with me, you\u2019ll be dangerous for a lot longer.', mood: 0 },
    { camera: null },
    { run: 'c8.isolde.ask' },
  ],
  'c8.isolde.again': [
    { say: 'isolde', text: 'Well?', mood: 0 },
    { run: 'c8.isolde.ask' },
  ],
  'c8.isolde.ask': [
    { choice: ['Go with her'], cancel: null, then: [[
      // (round 1) Sable's words, if he stayed for them
      { if: ['c7.sable.listened'], then: [
        { narrate: 'He looks at the blue. Somebody was in your yard that night, Sable said. It wasn\u2019t us. Ask yourself who.' },
        { narrate: 'He goes with her anyway.' },
      ] },
      { say: 'loin', text: 'All right.' },
      { say: 'isolde', text: 'Good. Pick your bike up. And the pig, I suppose.', mood: 0 },
      { narrate: 'Gristle looks at her. She looks back. Neither of them blinks first.' },
      { set: 'c8.isolde' },
      { fade: 'out' },
      { warp: AT_CAMP },
      { set: 'dusk' },
      { checkpoint: true },
      { fade: 'in' },
      { narrate: 'The road company\u2019s camp, an hour east along the heath road: tents in a row, bikes in a rack, a cook fire, and a loop of road round it all worn smooth by wheels.' },
      { narrate: 'Twenty Wardens, more or less, in the blue and gold, and every one of them looks up when he comes in.' },
      { say: 'isolde', text: 'Eat something. Sleep. First light, you\u2019re in the line.', mood: 0 },
    ]] },
  ],
  'c8.to.camp': [
    { fade: 'out' },
    { warp: { map: 'heath.camp', x: 1, y: 7, dir: 'right' } },
    { narrate: 'An hour east along the heath road, to the camp.' },
    { fade: 'in' },
  ],

  /* the camp */
  'c8.isolde.camp': [
    { say: 'isolde', text: 'Bed. First light.', mood: 0 },
    { run: 'c8.bed.ask' },
  ],
  // (round 1) a scene of its own through `run`, so its checkpoints hold
  'c8.bed.ask': [
    { checkpoint: true },
    { choice: ['Sleep (till first light)', 'Not yet'], then: [
      [
        { fade: 'out' },
        { unset: 'dusk' },
        { set: 'c8.isolde.morning' },
        // up out of the tent onto the open grass by the road, Gristle on the open side of him (never behind a banner)
        { warp: { map: 'heath.camp', x: 17, y: 7, dir: 'up' } },
        { checkpoint: true },
        { fade: 'in' },
        { narrate: 'He sleeps in a borrowed tent, on a borrowed blanket, with Gristle across the door and Pip on the tent pole, and he doesn\u2019t dream about anything, which is new.' },
        { if: ['mouse'], then: [{ narrate: 'The field mouse sleeps in his boot. He finds out in the morning.' }] },
        { if: ['moth'], then: [{ narrate: 'The lamp moth sits on the lantern all night, glowing back at it.' }] },
        { narrate: 'First light. Somebody\u2019s banging a pan.' },
        { say: 'isolde', text: 'Lowfield. Here. Now.', mood: 0 },
      ],
      [{ say: 'isolde', text: 'Suit yourself. It\u2019ll still be first light.', mood: 0 }],
    ] },
  ],
  'c8.form.ask': [
    // (extras) a chase pedalled at a crawl: she hasn't seen him ride yet either
    { if: ['c8.chase.crawl'], then: [
      { say: 'isolde', text: 'Yesterday on the heath you went after them at a walk. So I don\u2019t know how you ride yet. Get it wrong in a line and you put four people in a ditch.', mood: 0 },
    ], else: [{ if: ['c8.chase.even'], then: [
      { say: 'isolde', text: 'You ride like a man on fire. Yesterday on the heath you rode like one with sense. Pick one. In a line, the fire puts four people in a ditch.', mood: 0 },
    ], else: [{ if: ['c8.chase.still'], then: [
      // (round 16) a chase never pedalled: she hasn't seen him ride yet
      { say: 'isolde', text: 'Yesterday on the heath you never turned a pedal. So I don\u2019t know how you ride yet. Get it wrong in a line and you put four people in a ditch.', mood: 0 },
    ], else: [
      { say: 'isolde', text: 'You ride like a man on fire. That\u2019s fine on your own. In a line it puts four people in a ditch.', mood: 0 },
    ] }] }] },
    { say: 'isolde', text: 'A line is six riders a wheel apart. You take your pull at the front, you swing off, you go to the back and you sit there and recover. Then you come round again. All morning.', mood: 0 },
    { say: 'isolde', text: 'Your wheel is my squire. Wren. Don\u2019t touch it.', mood: 0 },
    { set: 'c8.form.told' },
    { run: 'c8.form.go' },
  ],
  // (round 1) the second time, short
  'c8.form.short': [
    { say: 'isolde', text: 'The line. Wren\u2019s wheel. Don\u2019t touch it.', mood: 0 },
    { run: 'c8.form.go' },
  ],
  'c8.form.go': [
    { checkpoint: true },
    { choice: ['Ride in the line (20 min, your pulls and the rest at 70 to 95 %)', 'Not yet'], then: [
      [{ narrate: 'Six of them out onto the loop, a wheel apart. Wren\u2019s in front of him. He can see the patch on her shorts.' }, { ride: 'c8.form' }],
      [{ say: 'isolde', text: 'The line won\u2019t wait long.', mood: 0 }],
    ] },
  ],
  'c8.form.done': [
    { fade: 'out' },
    { warp: AT_CAMP },
    { fade: 'in' },
    // (round 1) what he really did with her wheel; (round 3) by the ride's own counts, so a line ridden too easy hears
    // that, and a clean one is never told about surges it never made
    byRide('c8.form', {
      often: [{ narrate: 'Again and again, coming off his pull, he half-wheeled her: his front wheel up beside her back one, where it has no business being.' }],
      twice: [{ narrate: 'Twice, coming off his pull, he half-wheeled her: his front wheel up beside her back one, where it has no business being.' }],
      once: [{ narrate: 'Once, coming off his pull, his front wheel crept up beside her back one, where it has no business being. Once. She heard it.' }],
      under: [{ narrate: 'On his pulls he let the line come round him. Sat in, he let a gap open on Wren\u2019s wheel, and she had to look round for him.' }],
      clean: [{ narrate: 'Not once did his front wheel go near hers. A wheel apart, all morning, pull after pull.' }],
    }),
    byRide('c8.form', {
      often: [{ say: 'wren', text: 'Get your fat arse off my line, Lowfield, or I\u2019ll put you in the ditch myself.', mood: 0 }],
      twice: [{ say: 'wren', text: 'Get your fat arse off my line, Lowfield, or I\u2019ll put you in the ditch myself.', mood: 0 }],
      once: [{ say: 'wren', text: 'Get your fat arse off my line, Lowfield, or I\u2019ll put you in the ditch myself.', mood: 0 }],
      under: [{ say: 'wren', text: 'It\u2019s a pull, Lowfield, not a lie-down. Get your fat arse up the front when it\u2019s your turn, or I\u2019ll put you in the ditch myself.', mood: 0 }],
      clean: [{ say: 'wren', text: 'Hm. You held a wheel. Don\u2019t let it go to your fat arse, Lowfield.', mood: 0 }],
    }),
    // (round 4) a clean line gets its own ending: he just held her wheel, and she's just said so
    byRide('c8.form', { often: CANT_RIDE, twice: CANT_RIDE, once: CANT_RIDE, under: CANT_RIDE, clean: [
      { narrate: 'It\u2019s the first time anybody\u2019s spoken to him like a person in a month. Not like the one who lived. Like a squire who held a wheel, once, and had better not get used to it.' },
    ] }),
    { narrate: 'He\u2019s grateful for it. He can\u2019t say so.' },
    byRide('c8.form', {
      often: [{ say: 'isolde', text: 'You went through your pulls like you were chasing somebody. You were chasing nobody. Drills next. Do them better.', mood: 0 }],
      twice: [{ say: 'isolde', text: 'You went through your pulls like you were chasing somebody. You were chasing nobody. Drills next. Do them better.', mood: 0 }],
      once: [{ if: ['c8.form.easy'], then: [{ say: 'isolde', text: 'Better than I thought. Not good. Better.', mood: 0 }], else: [{ say: 'isolde', text: 'Not good. Drills next. Do them better.', mood: 0 }] }],
      under: [{ say: 'isolde', text: 'You sat in like a passenger and took your pulls like one. Drills next. Ride them.', mood: 0 }],
      clean: [{ if: ['c8.form.easy'], then: [{ say: 'isolde', text: 'Better than I thought. Not good. Better.', mood: 0 }], else: [{ say: 'isolde', text: 'Not good. Drills next. Do them better.', mood: 0 }] }],
    }),
    { narrate: 'Loin learns Pace Line (2:00 at 60 %, sat in). It\u2019s on the bike from now on.' },
    { set: 'c8.form' },
    { checkpoint: true },
  ],
  'c8.drills.ask': [
    { say: 'isolde', text: 'Drills. Cadence ladders, standing starts, and then the Warden pull.', mood: 0 },
    { say: 'isolde', text: 'The Warden pull is ten minutes at the front and nobody comes past you. I\u2019ll be on your wheel. Every watt you go over, I write down.', mood: 0 },
    { set: 'c8.drills.told' },
    { run: 'c8.drills.go' },
  ],
  'c8.drills.short': [
    { say: 'isolde', text: 'Ten minutes at the front. Nobody past. I\u2019ll be writing.', mood: 0 },
    { run: 'c8.drills.go' },
  ],
  'c8.drills.go': [
    { checkpoint: true },
    { choice: ['Ride Isolde\u2019s drills (12 min at 90 to 100 %, nobody past)', 'Not yet'], then: [
      [{ ride: 'c8.drills' }],
      [{ say: 'isolde', text: 'When you\u2019re ready. Don\u2019t take all day.', mood: 0 }],
    ] },
  ],
  'c8.drills.done': [
    { fade: 'out' },
    { warp: AT_CAMP },
    { fade: 'in' },
    { camera: 'isolde.camp' },
    { narrate: 'Isolde has his ride written down. All of it, every second, in a little book, in pencil, while she rode with him.' },
    // (round 3) by how the drills were really ridden: surged (shown today's), sat in and came past (told so, and shown
    // the heath), or held (shown this morning's line where it surged, else yesterday's chase, the one surge that's sure)
    byRide('c8.drills', {
      // (round 9) over the whole way: no surges to point at, one bill run up all at once
      all: [
        { say: 'isolde', text: 'Over from the first minute, and you never came back. That isn\u2019t a surge. That\u2019s a bill you ran up all at once. Look.', mood: 0 },
        { narrate: 'And he can see it, when she shows him. His line over hers from the first minute to the last, and the legs going under it, a little more every lap.' },
      ],
      often: [
        { say: 'isolde', text: 'Here. And here. And here. Every time you went over, you paid for it a few minutes later. Look.', mood: 0 },
        { narrate: 'And he can see it, when she shows him. Every surge, and the hole after it, like a bill coming due.' },
      ],
      twice: [
        { say: 'isolde', text: 'Here. And here. Twice you went over, and twice you paid for it a few minutes later. Look.', mood: 0 },
        { narrate: 'And he can see it, when she shows him. Both surges, and the hole after each, like a bill coming due.' },
      ],
      once: [
        { say: 'isolde', text: 'Here. Once you went over, and you paid for it a few minutes later. Look.', mood: 0 },
        { narrate: 'And he can see it, when she shows him. The one surge, and the hole after it, like a bill coming due.' },
      ],
      under: [
        { if: ['c8.drills.behind.all'], then: [
          { say: 'isolde', text: 'I came past you. Again and again. Nobody past, I said, and I came past.', mood: 0 },
        ], else: [{ if: ['c8.drills.behind.twice'], then: [
          { say: 'isolde', text: 'I came past you. Twice. Nobody past, I said, and I came past.', mood: 0 },
        ], else: [{ if: ['c8.drills.behind.once'], then: [
          { say: 'isolde', text: 'I came past you. Once. Nobody past, I said, and I came past.', mood: 0 },
        ], else: [
          { say: 'isolde', text: 'I came past you. Again and again. Nobody past, I said, and I came past.', mood: 0 },
        ] }] }] },
        // (round 4) the heath only where he blew up on it
        // (round 16) and a chase never pedalled had no surge either: today's page, as for one paced
        // (extras) and one at a crawl had none either
        { if: ['c8.chase.even'], then: SAVING, else: [{ if: ['c8.chase.still'], then: SAVING, else: [{ if: ['c8.chase.crawl'], then: SAVING, else: [
          { say: 'isolde', text: 'You were saving it. For what? Look at yesterday. The heath.', mood: 0 },
          // (round 7) and the whole heath of it, where he rode it to the end (round 9: and stayed up, `c8.chase.kept`)
          { if: ['c8.chase.kept', 'c8.chase.all'], then: [
            { narrate: 'And he can see it, when she shows him: the chase across the heath, out over the top from the first turn of the pedals and kept there, the whole heath of it, till the bill came due all at once and put him over the bars.' },
          ], else: [{ if: ['c8.chase.kept'], then: [
            // (round 10) kept up, but stopped a few minutes in
            { narrate: 'And he can see it, when she shows him: the chase across the heath, out over the top from the first turn of the pedals and kept there, a few minutes of it, till the bill came due all at once and put him over the bars.' },
          ], else: [
            { narrate: 'And he can see it, when she shows him: the chase across the heath, all of it out in the first minutes, and the hole after it he fell into, like a bill coming due.' },
          ] }] },
        ] }] }] },
      ],
      clean: [
        // (round 4) held, but she came up level once or twice: said, and never passed over
        { if: ['c8.drills.behind.twice'], then: [
          { say: 'isolde', text: 'Twice I came up level with you. Nearly past. Nearly, twice. Mind that.', mood: 0 },
        ], else: [{ if: ['c8.drills.behind.once'], then: [
          { say: 'isolde', text: 'Once I came up level with you. Nearly past. Nearly. Mind that.', mood: 0 },
        ] }] },
        byRide('c8.form', {
        // (round 9) the line ridden over the band the whole way
        all: [
          { say: 'isolde', text: 'Nothing to show you from today. Not one surge. So look at this morning instead. In the line. Over, the whole way.', mood: 0 },
          { narrate: 'And he can see it, when she shows him: every pull and every turn sat in, over the line, and the legs going under it a little more every time round, like a bill run up all at once. Today\u2019s page is flat as the Pan.' },
        ],
        often: [
          { say: 'isolde', text: 'Nothing to show you from today. Not one surge. So look at this morning instead. In the line. Here, and here, and here.', mood: 0 },
          { narrate: 'And he can see it, when she shows him: every time he went over in the line, and the hole a few minutes after it, like a bill coming due. Today\u2019s page is flat as the Pan.' },
        ],
        twice: [
          { say: 'isolde', text: 'Nothing to show you from today. Not one surge. So look at this morning instead. In the line. Here, and here.', mood: 0 },
          { narrate: 'And he can see it, when she shows him: both times he went over in the line, and the hole a few minutes after each, like a bill coming due. Today\u2019s page is flat as the Pan.' },
        ],
        once: [
          { say: 'isolde', text: 'Nothing to show you from today. Not one surge. So look at this morning instead. In the line. Here. Once. That\u2019s all it takes.', mood: 0 },
          { narrate: 'And he can see it, when she shows him: the one time he went over in the line, and the hole a few minutes after it, like a bill coming due. Today\u2019s page is flat as the Pan.' },
        ],
        under: YESTERDAY,
        clean: YESTERDAY,
      })],
    }),
    { say: 'isolde', text: 'That\u2019s your fury. It isn\u2019t a feeling. It\u2019s a number, and it comes out of your legs. From now on you watch it.', mood: 0 },
    { narrate: 'The Fury bar has a number on it from here on.' },
    { camera: null },
    { narrate: 'Loin learns Warden Pull (10:00 at 95 %). It\u2019s on the bike from now on.' },
    { set: 'c8.drills' },
    { set: 'fury.named' },
    { checkpoint: true },
  ],
  'c8.brief': [
    { say: 'isolde', text: 'The Pan. A salt lake half a day east. The Dacre twins run drag races on it every full moon, for Family money, and the money goes up the valley.', mood: 0 },
    // (round 1) the ledger off Fell's floor, if he read it
    { if: ['c5.shelf.pan'], then: [{ narrate: 'THE PAN. A race fixed four years running. He read it in Fell\u2019s ledger, off the floor.' }] },
    { say: 'isolde', text: 'Tonight\u2019s full. Ride out after noon and you\u2019re there by moonrise. You and Wren go in. You enter, you ride, you win if you can. Wren watches the money.', mood: 0 },
    // (round 1) the hole in it, made the point of it
    { say: 'isolde', text: 'They\u2019ll know you. The brand. Let them. Ivo can\u2019t turn away a draw.', mood: 0 },
    { say: 'isolde', text: 'When the last race is run, we come in. Not before. Whatever happens.', mood: 0 },
    { if: ['!c8-wren.won', '!c8-wren.lost', '!c8.wren.declined'], then: [{ narrate: 'Wren\u2019s by the fire. She\u2019s been wanting a word.' }] },
    { set: 'c8.brief.told' },
    { run: 'c8.brief.go' },
  ],
  'c8.brief.short': [
    { say: 'isolde', text: 'The Pan. Moonrise. Win if you can. We come in after the last race.', mood: 0 },
    { run: 'c8.brief.go' },
  ],
  'c8.brief.go': [
    { checkpoint: true },
    { choice: ['Ride out to the Pan with Wren (tonight)', 'Not yet'], then: [
      [{ run: 'c8.pan.go' }],
      [{ say: 'isolde', text: 'The moon won\u2019t wait.', mood: 0 }],
    ] },
  ],
  'c8.pan.go': [
    { fade: 'out' },
    { set: 'night' },
    { set: 'c8.pan' },
    { warp: AT_PAN },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'The Pan. Flat white salt as far as you can see, cracked into plates, and the full moon on it so bright it throws shadows.' },
    { narrate: 'Lamps either end of a strip chalked across it. A crowd in black and gold. Money going hand to hand.' },
    { camera: 'ivo' },
    { narrate: 'And at a trestle by the line, a man in a waistcoat with a book open in front of him, talking, and not stopping.' },
    { camera: null },
    { say: 'wren.cap', text: 'That\u2019s Ivo. The one by the bike, not talking, that\u2019s Fenn. Thirty years they\u2019ve done this and they\u2019ve never once agreed on anything. Go and put your name down. I don\u2019t know you.', mood: 0 },
  ],
  'c8.camp.east': [
    { if: ['c8.drills'], then: [{ narrate: 'East to the Pan. Isolde sends you, or nobody goes.' }], else: [{ narrate: 'East to the Pan, half a day off. Not yet.' }] },
    { back: true },
  ],
  'c8.fire': [{ narrate: 'The cook fire, and a pot on it that\u2019s been oats every time he\u2019s looked.' }],
  'c8.rack': [{ narrate: 'The company\u2019s bikes, all the same blue, all the same make, every chain clean enough to eat off. His own, on the end, looks like something a dog brought in.' }],
  'c8.banner': [{ narrate: 'The Wardens\u2019 banner: a gold wheel on blue, and under it KEEP THE ROAD. The pole\u2019s been polished till you can see yourself in it.' }],
  'c8.tent.big': [
    { narrate: 'Isolde\u2019s tent. Through the flap: a map of the valley pinned out on a board, every road on it in red ink, and half the red crossed through in black.' },
    // (round 1) and after the Pan, the road Ivo said the race money paid for
    { if: ['c8.done'], then: [{ narrate: 'One more road crossed through, out east to the Pan. In pencil, this time.' }] },
  ],
  // (round 1) her map table, and her little book on it
  // (round 3) the book reads what he really did, both rides; open on the table, or shut once Isolde has shut it
  'c8.table': [{ if: ['c8.drills'], then: [
    { if: ['c8.isolde.after.1'], then: [
      { narrate: 'Isolde\u2019s map table, and her little book on it, shut. He opens it. In pencil: LOWFIELD. Day 1.' },
    ], else: [
      { narrate: 'Isolde\u2019s map table, and her little book on it, open, in pencil. LOWFIELD. Day 1.' },
    ] },
    byRide('c8.form', {
      all: [{ narrate: 'The line: over, every pull and every turn sat in. Pays for it: all at once.' }],
      often: [{ narrate: 'The line: surges, too many to count. Pays for each: yes.' }],
      twice: [{ narrate: 'The line: two surges. Pays for each: yes.' }],
      once: [{ narrate: 'The line: one surge. Pays for it: yes.' }],
      under: [{ narrate: 'The line: no surges. Gaps on Wren\u2019s wheel: plenty. Wren paid for those.' }],
      clean: [{ narrate: 'The line: no surges. Held the wheel.' }],
    }),
    byRide('c8.drills', {
      all: [{ narrate: 'The drills: over, the whole way.' }],
      often: [{ narrate: 'The drills: surges, too many to count.' }],
      twice: [{ narrate: 'The drills: two surges.' }],
      once: [{ narrate: 'The drills: one surge.' }],
      under: [{ narrate: 'The drills: came past him. Nobody past means nobody.' }],
      // (round 4) the near things too, for whoever reads the book after every ride
      clean: [{ if: ['c8.drills.behind.twice'], then: [{ narrate: 'The drills: nobody past. Nearly, twice.' }], else: [
        { if: ['c8.drills.behind.once'], then: [{ narrate: 'The drills: nobody past. Nearly, once.' }], else: [{ narrate: 'The drills: nobody past.' }] },
      ] }],
    }),
    { if: ['c8.twins.held'], then: [{ narrate: 'Under it, in fresher pencil: THE PAN. Held. Nothing after it.' }] },
    { if: ['c8.twins.fined'], then: [{ narrate: 'Under it, in fresher pencil: THE PAN. Fined. Nothing after it.' }] },
  ], else: [
    { narrate: 'Isolde\u2019s map table: the valley pinned out, the roads in red, a pencil, and a little book shut on top of it. Nobody touches the book.' },
  ] }],
  'c8.hask': [
    { say: 'squire', text: 'You can\u2019t have that in camp. The pig. It\u2019s a Family pig. It had a Family chain on it, you can see where.', mood: 0 },
    { narrate: 'Gristle looks at him.' },
    { say: 'squire', text: 'Captain says it stays. I\u2019m only saying.', mood: 0 },
    { narrate: 'He goes back to polishing the banner pole. Somebody shouts \u201cHask!\u201d across the camp, and he pretends not to hear that either.' },
    { set: 'c8.hask.1' },
  ],
  // (round 1) through the day, not the same line all of it
  'c8.hask.again': [{ if: ['c8.drills'], then: [
    { say: 'squire', text: 'Captain wrote you down. She writes everybody down. You got more pages than me.', mood: 0 },
  ], else: [{ if: ['c8.form'], then: [
    { say: 'squire', text: 'Wren says you\u2019ve got a fat arse. She says it about everybody. Mostly about me.', mood: 0 },
  ], else: [{ if: ['c8.isolde.morning'], then: [
    // (extras) and in the morning, not dusk's line again
    { say: 'squire', text: 'It looked at me all night. Through the tent.', mood: 0 },
  ], else: [
    { say: 'squire', text: 'It\u2019s still looking at me.', mood: 0 },
  ] }] }] }],
  // (round 1) he was there: what he saw, not what he heard
  // (round 5) said once, then only what he's doing
  'c8.hask.done': [
    { if: ['c8.hask.done.1'], then: [], else: [
      { if: ['c8.twins.held'], then: [
        { say: 'squire', text: 'I had to drag a fan back. Half the night across the heath, Fenn\u2019s bike in one hand and the fan in the other. It\u2019s evidence. I still don\u2019t know of what.', mood: 0 },
      ], else: [
        { say: 'squire', text: 'I untied Ivo. Captain made me. He shook my hand. I didn\u2019t like it.', mood: 0 },
      ] },
      { set: 'c8.hask.done.1' },
    ] },
    // (round 2) the bowl found once, then he's still not looking at it
    { if: ['c8.hask.oats'], then: [
      { narrate: 'Hask is still not looking at the bowl.' },
    ], else: [
      { narrate: 'There\u2019s a bowl of oats by Loin\u2019s tent that nobody put there. Gristle has already found it. Hask is looking very hard at the banner.' },
      { set: 'c8.hask.oats' },
    ] },
  ],
  'c8.fan.camp': [{ narrate: 'One of Ivo\u2019s fans, dragged half the night across the heath and stood up by the camp\u2019s edge. A label tied to the crank, in Hask\u2019s hand: EVIDENCE.' }],
  // (round 1) the rest of the company
  // (extras) once at each stage, then a short line (`.1` flags, one a stage)
  'c8.warden.rack': [{ if: ['c8.done'], then: [{ if: ['c8.warden.rack.done.1'], then: [
    { say: 'company', text: 'Pool\u2019s still open. My money\u2019s on the pig.', mood: 0 },
  ], else: [
    { say: 'company', text: 'Heard about the Pan. And the dog. There\u2019s a pool on which of your two bites Hask first.', mood: 0 },
    // (round 3) the held twins, here on their way to Halden
    { if: ['c8.twins.held'], then: [{ say: 'company', text: 'The twins are by the cart. Ivo\u2019s still talking. Fenn asked after the dog.', mood: 0 }] },
    { set: 'c8.warden.rack.done.1' },
  ] }], else: [{ if: ['c8.form'], then: [{ if: ['c8.warden.rack.form.1'], then: [
    { say: 'company', text: 'Twice. I\u2019ve still got the gravel to show for it.', mood: 0 },
  ], else: [
    { say: 'company', text: 'You\u2019ll get the hang of the line. Wren put me in a ditch my first week. Twice.', mood: 0 },
    { set: 'c8.warden.rack.form.1' },
  ] }], else: [{ if: ['c8.warden.rack.1'], then: [
    { say: 'company', text: 'Still not touching them? Good.', mood: 0 },
  ], else: [
    { say: 'company', text: 'Lowfield. Don\u2019t touch the bikes. Don\u2019t touch anything.', mood: 0 },
    { set: 'c8.warden.rack.1' },
  ] }] }] }],
  // (round 3) the held twins in a cart at camp for the night, on their way to Halden
  // (round 4) once, then short, as everyone else at camp is
  'c8.ivo.cart': [{ if: ['c8.ivo.cart.1'], then: [
    { narrate: 'Ivo is explaining the Pan road to the cart\u2019s wheel. The wheel isn\u2019t arguing.' },
  ], else: [
    { say: 'ivo', text: 'Lowfield! Come to see the exhibit? Four days to Halden. I\u2019ll talk the whole way. Somebody will have to write it down.', mood: 0 },
    { say: 'ivo', text: 'By spring. Every stone.', mood: 0 },
    { set: 'c8.ivo.cart.1' },
  ] }],
  // (round 4) the held twins' dog, and the Warden with their rope
  'c8.lurcher.cart': [{ narrate: 'Ivo\u2019s lurcher, sat by the cart\u2019s wheel, much better at waiting than its owner. It\u2019s had practice now.' }],
  // (extras) once, then short
  'c8.warden.cart': [{ if: ['c8.warden.cart.1'], then: [
    { say: 'company', text: 'Fourth time. He\u2019s got to the fans.', mood: 0 },
  ], else: [
    { say: 'company', text: 'Their rope\u2019s round my wrist till Halden. I\u2019ve heard about the Pan road three times. He\u2019s started on the fourth.', mood: 0 },
    { set: 'c8.warden.cart.1' },
  ] }],
  'c8.fenn.cart': [{ if: ['c8.fenn.cart.1'], then: [
    { narrate: 'Fenn is looking at the cart\u2019s wheel and nothing else.' },
  ], else: [
    { say: 'fenn', text: 'Is she eating?', mood: 0 },
    { narrate: 'Loin looks round. Squall is sat against Gristle on the cold side, chewing something of Gristle\u2019s. Fenn sees it. He doesn\u2019t say anything else.' },
    { set: 'c8.fenn.cart.1' },
  ] }],
  // (extras) once at each stage, then a short line
  'c8.warden.fire': [{ if: ['c8.done'], then: [{ if: ['c8.warden.fire.done.1'], then: [
    { say: 'company.2', text: 'That was the bottom. The dog had it.', mood: 0 },
  ], else: [
    { say: 'company.2', text: 'Oats. Again. Here, there\u2019s a bit in the bottom for the dog.', mood: 0 },
    { set: 'c8.warden.fire.done.1' },
  ] }], else: [{ if: ['c8.isolde.morning'], then: [{ if: ['c8.warden.fire.morning.1'], then: [
    { say: 'company.2', text: 'Still oats. Still an order.', mood: 0 },
  ], else: [
    { say: 'company.2', text: 'Oats. Eat them. Captain says it\u2019s an order, and she means it.', mood: 0 },
    { set: 'c8.warden.fire.morning.1' },
  ] }], else: [{ if: ['c8.warden.fire.1'], then: [
    { say: 'company.2', text: 'Over there. Go on.', mood: 0 },
  ], else: [
    { say: 'company.2', text: 'Oats. Take them and sit over there.', mood: 0 },
    { set: 'c8.warden.fire.1' },
  ] }] }] }],

  /* Wren */
  // (round 1) guarded at first: she sizes him up and goes back to her boots, so the line's words are the first
  'c8.wren': [
    { narrate: 'A squire by the fire, a courier\u2019s bag beside her and her boots off. She looks him up and down, brand and all, and goes back to her boots.' },
    { say: 'wren', text: 'Wren. I carry letters, when I\u2019m not here being shouted at. Line\u2019s at first light.', mood: 0 },
    { set: 'c8.wren.1' },
  ],
  'c8.wren.again': [{ narrate: 'Wren doesn\u2019t look up from her boots.' }, { say: 'wren', text: 'First light.', mood: 0 }],
  // (round 1) it is first light
  'c8.wren.morning': [{ say: 'wren', text: 'Line\u2019s now. Don\u2019t half-wheel me.', mood: 0 }, { set: 'c8.wren.1' }],
  // (round 2) short once she's been turned down
  'c8.wren.bet': [{ if: ['c8.wren.declined'], then: [
    // (extras) and asked again, short
    { say: 'wren', text: 'Still want that bet?', mood: 0 },
    { run: 'c8.wren.ask' },
  ], else: [
    { say: 'wren', text: 'A bet. Loop gate to the fire. Standing start. If I win you do my washing-up for a week.', mood: 0 },
    { say: 'wren', text: 'If you win, I do yours. You won\u2019t.', mood: 0 },
    { run: 'c8.wren.ask' },
  ] }],
  'c8.wren.bet.again': [
    { say: 'wren', text: 'The plates are by the bucket. Or go again. Double or nothing.', mood: 0 },
    { run: 'c8.wren.ask' },
  ],
  'c8.wren.ask': [
    { checkpoint: true },
    // (round 3) her own shape: she comes with everything saved, so her first hit lands before Loin's moved
    // (round 4) said as the fight plays it: a round on his wheel first, then the Breakaway (sims in c8round4)
    // (extras) the how-to the first time she offers it, not on every offer after
    { if: ['c8.wren.told'], then: [], else: [
      { narrate: 'Wren\u2019s a courier: she rides easy a round, saving it, and then her Breakaway lands before you\u2019ve moved. Take it on a guard: Hedge Line holds two rounds, so open with it, or put it up when she looks ready to go. Then she\u2019s spent, and a spinner goes round her: Bean Carry, every round you can pay for it.' },
      { set: 'c8.wren.told' },
    ] },
    { choice: ['Race her (Loin, live on the bike)', 'Not now'], then: [
      [{ fight: 'c8-wren', phase: 2 }],
      // (extras) turned down a second time, a line of her own
      // (extras) and a third time, and every time after, shorter still
      [{ if: ['c8.wren.declined.2'], then: [
        { say: 'wren', text: 'Course not.', mood: 0 },
      ], else: [{ if: ['c8.wren.declined'], then: [
        { say: 'wren', text: 'Thought not. Twice now.', mood: 0 },
        { narrate: 'She shrugs and goes back to her bag.' },
        { set: 'c8.wren.declined.2' },
      ], else: [{ say: 'wren', text: 'Thought not.', mood: 0 }] }] }, { set: 'c8.wren.declined' }],
    ] },
  ],
  'c8-wren.after': [
    { if: ['c8-wren.won'], then: [
      { say: 'wren', text: '...', mood: 0 },
      // (round 1) double or nothing, won: they're square
      { if: ['c8.wren.owed'], then: [
        { say: 'wren', text: 'Fine. We\u2019re even. Don\u2019t tell anybody.', mood: 0 },
        { unset: 'c8.wren.owed' },
        { set: 'c8.wren.even' },
      ], else: [
        { say: 'wren', text: 'Fine. A week. Don\u2019t tell anybody.', mood: 0 },
      ] },
      { narrate: 'Everybody already knows. Half the company was watching.' },
      { narrate: 'Loin learns Standing Start (12 s all out, from a standstill). It\u2019s on the bike from now on.' },
    ], else: [
      // (round 4) by how it was ridden: her start taken on a guard or full in the face, then ridden too easy or not
      { if: ['c8-wren.guarded', 'c8-wren.under'], then: [
        { say: 'wren', text: 'You saw it coming. Then you rode like it hadn\u2019t.', mood: 0 },
      ], else: [{ if: ['c8-wren.guarded'], then: [
        { say: 'wren', text: 'You had my start covered. After that you let me go.', mood: 0 },
      ], else: [{ if: ['c8-wren.under'], then: [
        { say: 'wren', text: 'You took my start full in the face, and then you sat up. Everybody falls for the first bit.', mood: 0 },
      ], else: [
        { say: 'wren', text: 'You took my start full in the face. Everybody does.', mood: 0 },
      ] }] }] },
      { say: 'wren', text: 'Bucket\u2019s round the back of the cook fire. Hot water if you\u2019re quick.', mood: 0 },
      { set: 'c8.wren.owed' },
      { narrate: 'You can go again.' },
    ] },
  ],
  'c8.wren.after': [{ if: ['c8.wren.even'], then: [
    { say: 'wren', text: 'We\u2019re square. Don\u2019t get used to it.', mood: 0 },
  ], else: [
    { say: 'wren', text: 'Your plates are going to be very clean this week. Half the company\u2019s already asked to watch.', mood: 0 },
  ] }],
  // (round 1) and after the Pan: the letter she wrote it on, and what she thinks of the choice
  // (round 2) once, then short
  'c8.wren.done': [{ if: ['c8.wren.done.1'], then: [
    { say: 'wren', text: 'Bridgewater next. I\u2019ll show you the bridges. Try not to fall off any.', mood: 0 },
  ], else: [
    { say: 'wren', text: 'I wrote down what Ivo said. All of it. Somebody should have.', mood: 0 },
    { if: ['c8.twins.held'], then: [
      { say: 'wren', text: 'He\u2019ll say it all again in Halden. Louder. With a crowd.', mood: 0 },
    ], else: [
      { say: 'wren', text: 'You heard him. Next moon. Bigger fans.', mood: 0 },
    ] },
    { say: 'wren', text: 'It\u2019s on the back of a letter for Bridgewater. I\u2019ll deliver it anyway. They can read both sides.', mood: 0 },
    { set: 'c8.wren.done.1' },
  ] }],

  /* the Pan */
  // (round 2) once the Wardens are in, it's theirs to say
  'c8.pan.west': [
    { if: ['c8.raid'], then: [
      { say: 'company', text: 'Nobody moves, Lowfield. Captain\u2019s waiting on you.', mood: 0 },
    ], else: [
      { say: 'wren.cap', text: 'Not till it\u2019s done. That\u2019s the job.', mood: 0 },
    ] },
    { back: true },
  ],
  'c8.fenn.bike': [{ narrate: 'Fenn\u2019s bike. Black, old, every bolt on it shining, and not a mark on the frame in thirty years. He\u2019d sooner you didn\u2019t look at it.' }],
  'c8.camp.west': [
    { fade: 'out' },
    { warp: { map: 'heath.road', x: 23, y: 6, dir: 'left' } },
    { narrate: 'Back along the heath road, an hour west.' },
    { fade: 'in' },
  ],
  'c8.pan.east': [{ narrate: 'Salt, flat and white, all the way to the hills. Nothing out there but the moon.' }, { back: true }],
  'c8.lamp': [
    { narrate: 'A lamp on a pole, turned up high, its glass black with smoke on one side. Moths round it. Not the friendly kind.' },
    // (round 8) the lamp moth from the Gloamwood, along in the crate, has a look and thinks better of it
    // (round 9) once: after that the lamps are only lamps
    { if: ['moth', '!c8.lamp.moth'], then: [{ narrate: 'The lamp moth climbs up out of the crate, looks at them a long while, and goes back in.' }, { set: 'c8.lamp.moth' }] },
  ],
  // (round 4) gone with the twins once it's over: the Wardens' evidence, held, or Ivo's to carry home, fined
  'c8.book': [{ if: ['c8.done', 'c8.twins.held'], then: [
    { narrate: 'The trestle. Nothing on it but the rings where Ivo\u2019s cup stood. The Wardens took the book.' },
  ], else: [{ if: ['c8.done'], then: [
    { narrate: 'The trestle, bare. Ivo took his book with him. It\u2019s lighter now.' },
  ], else: [
    { narrate: 'Ivo\u2019s book. Names down one side, sums down the other, and a column in red that\u2019s only ever going up.' },
  ] }] }],
  'c8.fans': [{ narrate: 'One of Ivo\u2019s fans: a big wooden frame, six sails of slats on a hub, the wind coming through the gaps, a crank behind it for whoever he\u2019s paid to turn it. Pointed straight down the strip.' }],
  'c8.lurcher': [{ narrate: 'Ivo\u2019s lurcher. Long, rough, grey, and much better at waiting than its owner.' }],
  // (round 4) in the raid she's watching Fenn, not the line
  'c8.squall': [{ if: ['c8.raid'], then: [
    { narrate: 'Squall hasn\u2019t moved from Fenn\u2019s wheel. She\u2019s watching Fenn now, not the line.' },
  ], else: [
    { narrate: 'A whippet, white with a fawn ear, sat close against Fenn\u2019s back wheel, shivering. She watches the line the way Fenn does.' },
  ] }],
  'c8.crowd.1': [{ say: 'tollrider', text: 'Ivo\u2019s fans are going tonight. Somebody\u2019s going to win the wrong way and find out.', mood: 0 }],
  'c8.crowd.2': [{ say: 'tollrider', text: 'Fenn hasn\u2019t lost a final in nine years. Don\u2019t ask him about the tenth.', mood: 0 }],
  'c8.crowd.3': [{ narrate: 'He\u2019s counting a fist of coins and getting a different number every time.' }],
  // (extras) once, then short
  'c8.wren.pan': [{ if: ['c8.wren.pan.1'], then: [
    { say: 'wren.cap', text: 'Still don\u2019t know you.', mood: 0 },
  ], else: [
    { narrate: 'Wren, in a black-and-gold cap she got from somewhere, looks straight through him.' },
    { say: 'wren.cap', text: 'Do I know you? I don\u2019t know you. Put your name down. Ivo.', mood: 0 },
    { set: 'c8.wren.pan.1' },
  ] }],
  'c8.wren.pan.final': [{ say: 'wren.cap', text: 'He\u2019s put the fans on. I watched him. Every third heat. Don\u2019t look at me.', mood: 0 }],
  'c8.wren.raid': [{ narrate: 'Wren has the cap off and a letter out, and she\u2019s writing on the back of it, small, as fast as Ivo talks.' }],
  // (extras) once, then short
  'c8.fenn': [{ if: ['c8.fenn.1'], then: [
    { narrate: 'Fenn doesn\u2019t look up from his chain. He points at Ivo with his chin.' },
  ], else: [
    { narrate: 'Fenn Dacre. Ivo\u2019s twin, which you can see if you look, and nothing like him, which you can see straight off. Lean as a whip. He doesn\u2019t look up from his chain.' },
    { say: 'fenn', text: 'Put your name down with him. I don\u2019t do the talking.', mood: 0 },
    { set: 'c8.fenn.1' },
  ] }],
  'c8.fenn.final': [{ say: 'fenn', text: 'You\u2019re in the final. Good. I was bored.', mood: 0 }],
  // (round 1) after he's had you once
  // (round 5) and calls his brother over, so the rematch is offered from whichever twin he goes to
  'c8.fenn.again': [
    // (round 9) he kept going into them already: the other heats are what's missing
    { if: ['c8-twins.fans.kept', '!c8-twins.fans.sprinted', '!c8-twins.fans.spun'], then: [
      { say: 'fenn', text: 'Ivo. He wants another go. Do something when they\u2019re off this time, Lowfield.', mood: 0 },
    ], else: [
      { say: 'fenn', text: 'Ivo. He wants another go. Keep going when the fans come on this time, Lowfield.', mood: 0 },
    ] },
    { run: 'c8.twins.again' },
  ],
  'c8.ivo': [
    { say: 'ivo', text: 'A new face! New legs! A pig, no less, with a pig, no less, and a pigeon.', mood: 0 },
    // (round 1) a word for each of them, as Ivo would
    { if: ['mouse'], then: [{ say: 'ivo', text: 'And is that a mouse? It is a mouse!', mood: 0 }] },
    { if: ['moth'], then: [{ say: 'ivo', text: 'And a moth. A moth! What a night.', mood: 0 }] },
    { narrate: 'And then he stops talking, which nobody on the Pan has seen before. He\u2019s looking at Loin\u2019s shoulder.' },
    { say: 'ivo', text: 'The one who lived. On my salt. Odds, ladies and gentlemen! Odds!', mood: 0 },
    { say: 'ivo', text: 'Three rounds, drag races, short and nasty, four minutes easy between. Win your three and you meet my brother in the final. Nobody wins the final. Entry\u2019s a crown.', mood: 0 },
    { walk: 'wren.pan', near: 'loin' },
    { narrate: 'Wren walks past behind Loin and a crown is in his hand. He never felt her do it.' },
    { walk: 'wren.pan', to: [[5, 9], [4, 9], [6, 9]], facing: 'right' },
    { set: 'c8.ivo.1' },
    { run: 'c8.bracket.ask' },
  ],
  'c8.ivo.again': [
    { say: 'ivo', text: 'Back again! Changed your mind? Changed it back? Ride, then.', mood: 0 },
    { run: 'c8.bracket.ask' },
  ],
  'c8.bracket.ask': [
    { checkpoint: true },
    { choice: ['Ride the bracket (15 min: three drags with the easy between at 55 to 80 %)', 'Not yet'], then: [
      [{ narrate: 'Up to the chalk. Somebody counts. The salt\u2019s so flat the wheels hum.' }, { ride: 'c8.bracket' }],
      [{ say: 'ivo', text: 'Take your time! Nobody else does!', mood: 0 }],
    ] },
  ],
  'c8.bracket.done': [
    { fade: 'out' },
    { warp: { map: 'pan.flats', x: 7, y: 7, dir: 'right' } },
    { set: 'c8.bracket' },
    { checkpoint: true },
    { fade: 'in' },
    // (round 1) ridden badly, he still gets through, by nothing at all
    // (round 6) the drags judged on their own: a clean win needs them sprinted (`c8.bracket.sat`, any sat up in)
    { if: ['c8.bracket.won', '!c8.bracket.sat'], then: [
      { narrate: 'Round one, twelve seconds. A boy from the hill farms, who looked at Loin\u2019s shoulder on the line and was a length down before he looked back.' },
      { narrate: 'Round two, fifteen. A Family rider with a gold tooth, who swore the whole way.' },
      { narrate: 'Round three, twenty. A woman who\u2019d won the last two moons, and stopped smiling halfway down the strip.' },
      { narrate: 'The crowd\u2019s gone quiet. Money they didn\u2019t expect to lose is changing hands.' },
    ], else: [{ if: ['c8.bracket.won', '!c8.bracket.sat.all'], then: [
      // (round 7) the easy minutes ridden well and only some drags sat up in: each round told by its own drag
      // (`c8.bracket.sat.1` to `.3`), the sprinted ones clean, the sat ones squeakers
      { if: ['c8.bracket.sat.1'], then: [
        { narrate: 'Round one, twelve seconds. A boy from the hill farms, beaten by a tyre.' },
      ], else: [
        { narrate: 'Round one, twelve seconds. A boy from the hill farms, who looked at Loin\u2019s shoulder on the line and was a length down before he looked back.' },
      ] },
      { if: ['c8.bracket.sat.2'], then: [
        { narrate: 'Round two, fifteen. A Family rider with a gold tooth, beaten by a hair, swearing the whole way.' },
      ], else: [
        { narrate: 'Round two, fifteen. A Family rider with a gold tooth, who swore the whole way.' },
      ] },
      { if: ['c8.bracket.sat.3'], then: [
        { narrate: 'Round three, twenty. A woman who\u2019d won the last two moons, beaten on the line by the width of the chalk.' },
      ], else: [
        { narrate: 'Round three, twenty. A woman who\u2019d won the last two moons, and stopped smiling halfway down the strip.' },
      ] },
      { if: ['c8.bracket.sat.most'], then: [
        { narrate: 'Ivo is delighted. He\u2019s never seen anybody nearly lose two he\u2019d already won.' },
      ], else: [
        { narrate: 'Ivo is delighted. He\u2019s never seen anybody nearly lose one he\u2019d already won.' },
      ] },
      { run: 'c8.bracket.why' },
    ], else: [
      // every round spoiled: every drag sat up in, or the easy minutes between ridden wrong (Fury or cold)
      { narrate: 'Round one, twelve seconds. A boy from the hill farms, beaten by a tyre.' },
      { narrate: 'Round two, fifteen. A Family rider with a gold tooth, beaten by less, swearing the whole way.' },
      { narrate: 'Round three, twenty. A woman who\u2019d won the last two moons, beaten on the line by the width of the chalk.' },
      { narrate: 'Ivo is delighted. He\u2019s never seen anybody win so badly, three times.' },
      { run: 'c8.bracket.why' },
    ] }] },
    { run: 'c8.final.ask' },
  ],
  /**
   * (round 6) Why he only just won, by how it was ridden: the easy minutes between (the band, drags left out) and the
   * drags on their own. The Fury line only for easy minutes ridden over; sat up in the drags, the slack line; the easy
   * minutes ridden too easy with the drags sprinted, cold legs. Never one that says the opposite of the other.
   */
  'c8.bracket.why': [
    { if: ['c8.bracket.over'], then: [{ run: 'c8.bracket.fury' }], else: [
      // (round 8) cold easy minutes spoil every round, so with only some drags sat up in the cold line still tells it,
      // the drags sat up in said besides; every drag sat up in is the slack line's
      { if: ['c8.bracket.sat', '!c8.bracket.sat.all', 'c8.bracket.under'], then: [{ run: 'c8.bracket.cold' }], else: [
      { if: ['c8.bracket.sat', '!c8.bracket.sat.all', 'c8.bracket.behind.all'], then: [{ run: 'c8.bracket.cold' }], else: [
      { if: ['c8.bracket.sat'], then: [{ run: 'c8.bracket.slack' }], else: [
        { if: ['c8.bracket.under'], then: [{ run: 'c8.bracket.cold' }], else: [
          { if: ['c8.bracket.ahead.all'], then: [{ run: 'c8.bracket.fury' }], else: [
            { if: ['c8.bracket.behind.all'], then: [{ run: 'c8.bracket.cold' }], else: [
              { if: ['c8.bracket.ahead.often', '!c8.bracket.behind.often'], then: [{ run: 'c8.bracket.fury' }], else: [
                { if: ['c8.bracket.behind.often', '!c8.bracket.ahead.often'], then: [{ run: 'c8.bracket.cold' }] },
              ] },
            ] },
          ] },
        ] },
      ] },
      ] }] },
    ] },
  ],
  'c8.bracket.fury': [
    { narrate: 'He went at every easy minute between like it was a drag, the Fury bar up in the red, and had nothing on the line for any of them.' },
    { narrate: 'Wren doesn\u2019t look at him. He can feel her not looking. From now on you watch it, Isolde said. He didn\u2019t.' },
  ],
  'c8.bracket.slack': [
    { if: ['c8.bracket.sat.all'], then: [{ narrate: 'He sat up in every drag, as if he was saving it for something, and nearly found out what.' }],
      // (round 7) counted: two of the three, or the one
      else: [{ if: ['c8.bracket.sat.most'], then: [{ narrate: 'He sat up in two of the three drags when the lamp dropped, as if he was saving it for something, and nearly found out what.' }],
        else: [{ narrate: 'He sat up in a drag when the lamp dropped, as if he was saving it for something, and nearly found out what.' }] }] },
    { narrate: 'Wren doesn\u2019t look at him. She doesn\u2019t need to.' },
  ],
  // (round 6) the drags sprinted, the easy minutes between ridden too easy: cold legs on the line
  'c8.bracket.cold': [
    { narrate: 'He rode the easy minutes so easy he went cold, and every lamp dropped on dead legs. The sprints came from nowhere, late.' },
    // (round 8) and the drags he sat up in on top, counted, when only some were
    { if: ['c8.bracket.sat', '!c8.bracket.sat.all'], then: [{ if: ['c8.bracket.sat.most'], then: [{ narrate: 'And he sat up in two of the drags besides.' }], else: [{ narrate: 'And he sat up in one of them besides.' }] }] },
    { narrate: 'Wren doesn\u2019t look at him. Four minutes easy, Ivo said. Not four minutes asleep.' },
  ],
  'c8.final.ask': [
    { say: 'ivo', text: 'A final! My brother, ladies and gentlemen, nine years unbeaten, and a pig.', mood: 0 },
    { say: 'ivo', text: 'But first: the dogs. It\u2019s tradition. I just made it up. My lurcher and Fenn\u2019s Squall, against whatever you\u2019ve got in that crate.', mood: 0 },
    { say: 'fenn', text: 'Leave the dogs out of it, Ivo.', mood: 0 },
    { say: 'ivo', text: 'I never leave anything out of it.', mood: 0 },
    { set: 'c8.final.1' },
    { run: 'c8.dogs.ask' },
  ],
  // (round 1) the second time, short
  'c8.final.short': [
    { say: 'ivo', text: 'The dogs, then! Bets are still open!', mood: 0 },
    { run: 'c8.dogs.ask' },
  ],
  // a scene of its own, saved as it starts
  'c8.dogs.ask': [
    { checkpoint: true },
    // (round 1) the spinners Loin really has, and the truth about Gristle
    { if: ['moth'], then: [
      { narrate: 'A lurcher and a whippet: sprinters both, all speed off the line and nothing for long. A spinner goes round a sprinter: send in Pip and the lamp moth, and keep them in. Gristle can grind them down, slowly, but their jumps cut him deep. A spinner does it quicker.' },
    ], else: [{ if: ['mouse'], then: [
      { narrate: 'A lurcher and a whippet: sprinters both, all speed off the line and nothing for long. A spinner goes round a sprinter: send in Pip and the field mouse, and keep them in. Gristle can grind them down, slowly, but their jumps cut him deep. A spinner does it quicker.' },
    ], else: [
      { narrate: 'A lurcher and a whippet: sprinters both, all speed off the line and nothing for long. A spinner goes round a sprinter: send in Pip, and keep her in. Gristle can grind them down, slowly, but their jumps cut him deep. A spinner does it quicker.' },
    ] }] },
    { choice: ['Set your pets on the dogs (your pets against two sprinters)', 'Not yet'], then: [
      [{ fight: 'c8-twins', phase: 1 }],
      [{ say: 'ivo', text: 'Nerves! Lovely. Take a minute. Bets are still open.', mood: 0 }],
    ] },
  ],
  'c8-twins.p1': [
    { if: ['c8-twins.p1.won'], then: [
      { narrate: 'The dogs come back to the line with their heads down. Squall goes straight to Fenn and sits against his leg, and he puts his hand on her without looking.' },
    ], else: [
      { narrate: 'The dogs run rings round your pets till there\u2019s nothing left to run round. The crowd loves it. Ivo\u2019s writing.' },
      { if: ['c8-twins.down.1'], then: [], else: [{ narrate: 'Squall will run alongside Fenn, at his wheel, the way she always does.' }] },
      { if: ['c8-twins.down.0'], then: [], else: [{ narrate: 'Ivo\u2019s lurcher will run alongside his brother.' }] },
    ] },
    { say: 'fenn', text: 'Heat after heat, twenty-five seconds, till one of us can\u2019t. Go when the lamp drops.', mood: 0 },
    { run: 'c8.fenn.tip' },
    { fight: 'c8-twins', phase: 2 },
  ],
  // (round 1) the fans are real: heat two of every three, into the wind
  // (round 3) one tip either way: hitting first isn't a plan against Fenn (a sim in c8round3 checks the one given)
  'c8.fenn.tip': [
    { narrate: 'Fenn is a sprinter, the best on the Pan: everything in the first few seconds. A spinner goes round a sprinter: Bean Carry. And every third heat is into Ivo\u2019s fans, from the second on: a sprint or a spin only half lands into that wind, and a diesel move counts twice. Keep going into it.' },
  ],
  'c8.twins.again': [
    { say: 'ivo', text: 'Again? Again! He wants it again! The crowd wants it again! I want your money again!', mood: 0 },
    { if: ['c8-twins.p1.lost'], then: [
      { choice: ['The dogs again first (your pets against two sprinters)', 'Straight to the final (Fenn, live on the bike)', 'Not yet'], then: [
        [{ checkpoint: true }, { fight: 'c8-twins', phase: 1 }],
        [{ run: 'c8.final.go' }],
        [{ say: 'ivo', text: 'Take your time.', mood: 0 }],
      ] },
    ], else: [
      { choice: ['The final again (Fenn, live on the bike)', 'Not yet'], then: [
        [{ run: 'c8.final.go' }],
        [{ say: 'ivo', text: 'Take your time.', mood: 0 }],
      ] },
    ] },
  ],
  'c8.final.go': [{ checkpoint: true }, { narrate: 'Back to the chalk. Fenn\u2019s already there.' }, { run: 'c8.fenn.tip' }, { fight: 'c8-twins', phase: 2 }],
  'c8-twins.after': [
    { if: ['c8-twins.won'], then: [
      // (round 1) heat two as it was ridden
      { if: ['c8-twins.fans.kept'], then: [
        // (round 3) whichever heats the fans came on
        { narrate: 'Heat after heat, and the fans, and every time into them Loin keeps going and Fenn sits up. The last heat, Loin by a length.' },
      ], else: [
        { narrate: 'Heat after heat, and the fans, the wind off the sails like a wall, and neither of them gets anywhere in it. The last heat, Loin by a length.' },
      ] },
      { if: ['c8-twins.p1.lost'], then: [{ narrate: 'Every heat, Squall ran alongside Fenn and never once left his wheel.' }] },
      { say: 'ivo', text: 'My fans! Both of them!', mood: 0 },
      { narrate: 'Nine years. The crowd doesn\u2019t make a sound.' },
      { say: 'fenn', text: 'Hm.', mood: 0 },
      { narrate: 'And then, over the salt from the west, horns.' },
      { run: 'c8.raid' },
    ], else: [
      // (round 1) Fenn's words from how it was ridden: the fans, close, sat in, or done in heat one
      { if: ['c8-twins.close', 'c8-twins.fans.sprinted'], then: [
        { say: 'fenn', text: 'Close. You sprinted into the fans. Nobody sprints into the fans.', mood: 0 },
      ], else: [{ if: ['c8-twins.close', 'c8-twins.fans.spun'], then: [
        // (round 2) a spin into the wind is its own mistake, said as one
        { say: 'fenn', text: 'Close. You spun your legs into the fans. Half of nothing is nothing.', mood: 0 },
      ], else: [{ if: ['c8-twins.close'], then: [
        // (round 3) whichever heat it was
        { if: ['c8-twins.fans.kept'], then: [
          { say: 'fenn', text: 'Close. You had me into the fans. Not in the others.', mood: 0 },
        ], else: [
          { say: 'fenn', text: 'Close. You had me for a heat or two. Not for long enough.', mood: 0 },
        ] },
      ], else: [{ if: ['c8-twins.timid'], then: [
        { say: 'fenn', text: 'You sat behind me the whole way. I don\u2019t race people who sit.', mood: 0 },
      ], else: [{ if: ['c8-twins.fans.sprinted'], then: [
        { say: 'fenn', text: 'You sprinted into the fans. Into them. Ask Ivo what they\u2019re for.', mood: 0 },
      ], else: [{ if: ['c8-twins.fans.spun'], then: [
        { say: 'fenn', text: 'You spun into the fans. Pretty legs. The wind didn\u2019t care.', mood: 0 },
      ], else: [{ if: ['c8-twins.fans.kept'], then: [
        { say: 'fenn', text: 'You kept going into the fans. Good. Now do something in the other heats.', mood: 0 },
      ], else: [
        { say: 'fenn', text: 'Heat one and you were done. Go when the lamp drops, and keep going.', mood: 0 },
      ] }] }] }] }] }] }] },
      { narrate: 'Ivo\u2019s writing in his book, happier than ever. You can go again.' },
    ] },
  ],
  // (round 1) staged as its lines say, and stopped at Isolde's question: hear the twins out, then tell her
  // (round 1) staged as its lines say, and stopped at Isolde's question: hear the twins out, then tell her
  // (round 2) Loin a tile off Squall; the company come in sight off their bikes before the words; Wren's cap off
  'c8.raid': [
    { fade: 'out' },
    { set: 'c8.raid' },
    // (round 11) Wren still stood in her cap as the Wardens come in
    { set: 'c8.raid.up' },
    { warp: { map: 'pan.flats', x: 9, y: 7, dir: 'right' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'Horns, closer. A line of riders in blue, flat out across the salt, banners up.' },
    // (round 3) they ride in under the fade, and stand by their bikes at the strip's west end when it lifts
    { fade: 'out' },
    { set: 'c8.raid.bikes' },
    // (round 4) pulled up in a loose arc, each by their own bike and two rows apart, never a column of heads; Isolde in
    // front of them
    { come: 'warden.pan', at: [4, 6], dir: 'right' },
    // (round 9) the second a tile up and west, over his own bike at (2,10) and two clear of Wren at (4,10)
    // (round 10) on the track at (1,8), never on the crowd rider's tile (2,9) before he goes
    { come: 'warden.pan2', at: [1, 8], dir: 'right' },
    { come: 'isolde.pan', at: [6, 8], dir: 'right' },
    { come: 'hask.pan', at: [3, 8], dir: 'right' },
    { fade: 'in' },
    { narrate: 'The Wardens are off their bikes at the end of the strip, and the crowd goes every way at once across the salt.' },
    { walk: 'pan.rider', to: [[27, 3], [27, 4]], off: true, together: true },
    { walk: 'pan.rider2', to: [[27, 12], [27, 11]], off: true, together: true },
    { walk: 'pan.rider3', to: [[0, 12], [0, 11]], off: true, together: true },
    // (round 11) Wren a tile back out of the Wardens' way, still on her feet in the cap
    { walk: 'wren.up', path: ['left', 'down'], facing: 'right', together: true },
    // (round 4) by their own ways: Isolde along row 10, two rows clear of Loin, never across the tile under him; Hask
    // after her; the Wardens behind them round the banner and Wren
    // (round 5) the first a row further up, out from behind Gristle
    // (round 10) up and along row 5 under the trestle, never down through Gristle at Loin's back (7,7)
    { walk: 'warden.pan', path: ['up', 'right', 'right', 'right'], facing: 'right', together: true },
    // (round 5) and the second a clear tile off Wren, never half over her
    // (round 6) and down past the start line to (7,11), two rows clear of the crab (8,9), behind Isolde along column 7
    // (round 7) and on, two behind Hask along row 10, up to (14,8): east of the line, two tiles clear of everyone and off
    // every walk, above the dialogue box
    // (round 8) all three down column 6 and along row 11, a tile clear of the crab (8,9) every step, never brushing its
    // shell or claws; the same tiles at the end, so the map and old saves agree
    // (round 9) the second along row 8 behind Hask and down column 6, two tiles clear of Wren sat at (4,10), past no
    // parked bike (moved west and down), and along row 11 under the crab as before
    // (round 10) from (1,8) along row 8, still two behind Hask
    { walk: 'warden.pan2', path: ['right', 'right', 'right', 'right', 'right', 'down', 'down', 'down', ...Array<'right'>(8).fill('right'), 'up', 'up', 'up'], facing: 'left', together: true },
    { walk: 'isolde.pan', path: ['down', 'down', 'down', ...Array<'right'>(6).fill('right'), 'up', 'up', 'up', 'up'], facing: 'left', together: true },
    { walk: 'hask.pan', path: ['right', 'right', 'right', 'down', 'down', 'down', ...Array<'right'>(11).fill('right'), 'up', 'up', 'up'], facing: 'left', together: true },
    { wait: 0, walks: true },
    { set: 'c8.raid.in' },
    { camera: 'ivo.held' },
    // (round 12) and they sit as it says, on the line that says it: Ivo in his sat look where he stood, the lurcher a
    // step down and along to its spot beside him, so the scene's end swaps each for its held self on the same tile
    { look: 'ivo', as: 'ivo.sat' },
    { walk: 'lurcher', path: ['down', 'left'], facing: 'down', together: true },
    { narrate: 'The twins don\u2019t run. Ivo sits down on the salt and puts his hands out to be tied as if he\u2019s done it before. His lurcher sits down beside him to be tied too. Fenn won\u2019t leave his bike.' },
    { say: 'ivo', text: 'You! Pig! Look at you.', mood: 0 },
    { say: 'ivo', text: 'A jumped-up pig-farm orphan with a dead family and a borrowed bike. Riding for the Wardens.', mood: 0 },
    { say: 'ivo', text: 'You know what the race money paid for? The Pan road. That road you came in on. Every stone of it. The Wardens haven\u2019t paid for a road in this valley since before you were born, and they never will.', mood: 0 },
    { say: 'ivo', text: 'It\u2019ll be gone by spring. Remember I said so.', mood: 0 },
    { camera: null },
    // (round 11) and she sits down on her own line, cap off, never before it
    { look: 'wren.up', as: 'wren.sat' },
    { unset: 'c8.raid.up' },
    { narrate: 'Wren has sat down on the salt with her cap off and is writing it down, every word, in the back of a letter she was meant to deliver.' },
    { camera: 'isolde.pan' },
    { say: 'isolde', text: 'Your race, Lowfield. Your call. A test.', mood: 0 },
    { say: 'isolde', text: 'I can have them held, the pair of them, and taken to Halden. Or I can fine them every crown in that book and let them go home.', mood: 0 },
    { say: 'isolde', text: 'Hear them out, if you want. Then come and tell me.', mood: 0 },
    { camera: null },
    { set: 'c8.raid.ask' },
  ],
  'c8.raid.choose': [{ run: 'c8.raid.ask' }],
  // (round 1) a scene of its own: the call, and Squall given over after it, with Fenn's own reason in each
  // (round 1) a scene of its own: the call, and Squall given over after it, with Fenn's own reason in each
  // (round 2) Squall walks to Gristle's side wherever he is and becomes the one following him in the same frame; the
  // twins are led off west between the Wardens (held) or go off east, Hask untying Ivo first (fined), Fenn's bike with
  // them either way; and the company ride back to camp under the last fade, their bikes and banner with them
  'c8.raid.ask': [
    { checkpoint: true },
    { if: ['c8.raid.roads.again'], then: [{ unset: 'c8.raid.roads.again' }], else: [{ say: 'isolde', text: 'Well, Lowfield?', mood: 0 }] },
    // (round 5) and what Ivo told him to ask, before he answers
    { choice: ['Have them held', 'Fine them and let them go', 'Who pays for the roads?', 'Not yet'], then: [
      [
        { set: 'c8.choice' }, { set: 'c8.twins.held' },
        { say: 'loin', text: 'Hold them.' },
        { say: 'isolde', text: 'Halden, then.', mood: 0 },
        { say: 'ivo', text: 'By spring! Every stone!', mood: 0 },
        { narrate: 'Fenn holds out Squall\u2019s lead. He doesn\u2019t look at Loin.' },
        { say: 'fenn', text: 'She\u2019s no good in a cell. Look after her. She likes the cold side of the bed.', mood: 0 },
        { walk: 'squall', near: 'pal' },
        { leave: 'squall', now: true },
        { set: 'squall' }, { set: 'c8.squall.given' },
        { narrate: 'Squall comes with you, and goes and sits against Gristle, on the cold side, and Gristle lets her.' },
        { walk: 'hask.pan', to: [[12, 5], [12, 4], [11, 4]], facing: 'left' },
        { say: 'squire', text: 'The bike as well, Captain? Evidence.', mood: 0 },
        // (round 22) stood up still roped, hands tied in front and no book (the Wardens have it), and Fenn roped the same
        // (extras) on a line that says so, framed on the pair of them, so his wrists aren't roped by nobody
        { camera: 'ivo.held+fenn.held' },
        { look: 'ivo.held', as: 'ivo.tied' },
        { look: 'fenn.held', as: 'fenn.tied' },
        { narrate: 'A Warden ropes Fenn\u2019s wrists. He lets them.' },
        // (extras) and the camera goes with Ivo as he's led off, so he's seen go, head and all; back to Loin once he's gone
        // (c8x1) on the pair still: once Ivo's off the edge the shot holds where he went and comes along with Fenn,
        // never sat on the empty spot
        // (round 3) each on a row of his own: Ivo along the top, his lurcher a tile behind him, Fenn below
        { walk: 'warden.pan', to: [[0, 6]], off: true, together: true },
        { walk: 'ivo.held', path: ['left', 'left', 'left', 'left'], off: true, together: true },
        { walk: 'lurcher.held', path: ['up', 'left', 'left', 'left', 'left', 'left'], off: true, together: true },
        { walk: 'fenn.held', path: ['left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left'], off: true, together: true },
        { walk: 'warden.pan2', to: [[0, 9]], off: true, together: true },
        { wait: 0, walks: true },
        { camera: null },
        // and Hask pushing Fenn's bike, a tile behind it, step for step
        { walk: 'fenn.bike', path: ['left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left'], off: true, together: true },
        { walk: 'hask.pan', path: ['left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left'], off: true, together: true },
        { wait: 0, walks: true },
        { narrate: 'They take the twins away west across the salt, roped, to the camp for the night and Halden after, Ivo talking the whole way and Fenn not at all, and Hask behind with Fenn\u2019s bike, holding it as if it might go off.' },
        { fade: 'out' },
        { set: 'c8.twins.gone' },
        { fade: 'in' },
      ],
      [
        { set: 'c8.choice' }, { set: 'c8.twins.fined' },
        { say: 'loin', text: 'Fine them. Let them go home.' },
        { narrate: 'Isolde looks at him a long moment. Then at Ivo. Then she nods to Hask.' },
        { camera: 'ivo.held' },
        { walk: 'hask.pan', to: [[3, 4], [3, 5], [4, 5]], toward: 'ivo.held' },
        { narrate: 'Hask unties Ivo as if it hurts him.' },
        { look: 'ivo.held', as: 'ivo' },
        { say: 'ivo', text: 'Well. Well, well.', mood: 0 },
        { narrate: 'For once, that\u2019s all he says.' },
        { camera: null },
        { walk: 'squall', near: 'pal' },
        { leave: 'squall', now: true },
        { set: 'squall' }, { set: 'c8.squall.given' },
        { narrate: 'Squall gets up from Fenn\u2019s wheel, goes and sits against Gristle, on the cold side, and Gristle lets her. Fenn holds out the lead. Squall doesn\u2019t look at it.' },
        { say: 'fenn', text: 'She\u2019s picked. Cold side of the bed.', mood: 0 },
        { narrate: 'He drops the lead on the salt.' },
        // (round 3) Fenn wheeling his bike, a tile behind it along the top row, clear of Isolde; then Ivo, his
        // lurcher two tiles behind him, never on his tile
        { walk: 'fenn.bike', path: ['up', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'], off: true, together: true },
        { walk: 'fenn.held', path: ['right', 'up', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'], off: true, together: true },
        { wait: 0, walks: true },
        // (extras) the camera goes with Ivo off east, so he's seen go, then back to Loin
        // (c8x1) and his lurcher two tiles behind him: the shot holds at the edge till the dog's off too, then eases back
        { camera: 'ivo.held+lurcher.held' },
        { walk: 'ivo.held', path: ['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'], off: true, together: true },
        { walk: 'lurcher.held', path: ['left', 'up', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'], off: true, together: true },
        { wait: 0, walks: true },
        { camera: null },
        { narrate: 'The twins have gone off east across the salt with their book empty. Fenn, wheeling his bike, looked back once. Not at Loin. At Squall.' },
        { fade: 'out' },
        { set: 'c8.fans.gone' },
        { set: 'c8.twins.gone' },
        { fade: 'in' },
        { narrate: 'By the time anybody looks, the fans have gone after them on a cart, Ivo\u2019s voice coming back over the salt long after you can\u2019t see him.' },
        // (round 4) and what it says
        { say: 'ivo', text: 'Bigger fans, Lowfield! Next moon!', mood: 0 },
        { walk: 'hask.pan', to: [[11, 9], [12, 9], [13, 9]], facing: 'up' },
      ],
      [{ run: 'c8.raid.roads' }],
      [{ say: 'isolde', text: 'Take your time. They\u2019re not going anywhere.', mood: 0 }, { say: 'ivo', text: 'I might!', mood: 0 }],
    ] },
    { if: ['c8.choice', '!c8.done'], then: [
      { narrate: 'Loin learns Drag Race (25 s at 150 %) and Into the Wind (3:00 at 95 %, into it). They\u2019re on the bike from now on.' },
      { set: 'c8.done' },
      { checkpoint: true },
      { if: ['mouse'], then: [{ narrate: 'The field mouse looks at the whippet, and moves to the very bottom of the crate.' }] },
      { narrate: 'With Squall there are more of them than a fight has room for. Whoever sits one out rides on the crate\u2019s edge and watches.' },
      { say: 'gristle', text: '...', mood: 1 },
      { narrate: 'Gristle pretends not to have noticed who\u2019s sat against him.' },
      { say: 'isolde', text: 'Back to camp. Don\u2019t be long. Bridgewater next. Wren\u2019s from there. She\u2019ll show you the bridges.', mood: 0 },
      { fade: 'out' },
      { leave: 'isolde.pan' }, { leave: 'wren.raid' }, { leave: 'hask.pan' }, { leave: 'warden.pan' }, { leave: 'warden.pan2' },
      { set: 'c8.raid.away' },
      { fade: 'in' },
      { narrate: 'The company ride back west to camp, their banner rolled. Isolde leaves him the salt. Wren leaves him a look.' },
      // (round 3) a crab only while there's one
      { if: ['c8-crab.won'], then: [{ narrate: 'The Pan\u2019s empty, and the moon\u2019s on it.' }], else: [{ narrate: 'The Pan\u2019s empty, and the moon\u2019s on it, and a crab.' }] },
    ] },
  ],
  // (round 5) the question Ivo put in his mouth: answered once, and the call asked again
  'c8.raid.roads': [
    { if: ['c8.raid.roads'], then: [
      { say: 'isolde', text: 'I told you. Nobody. Your call, Lowfield.', mood: 0 },
      // (round 7) and the call comes straight after, with no second "Well, Lowfield?"
      { set: 'c8.raid.roads.again' },
    ], else: [
      { if: ['c8.ivo.roads'], then: [{ narrate: 'Ivo sits up on the salt, delighted. He\u2019s been waiting all night for this.' }] },
      { say: 'isolde', text: 'Halden, once. Now nobody.', mood: 0 },
      { say: 'isolde', text: 'Ask me again when you\u2019ve seen Bridgewater.', mood: 0 },
      { say: 'ivo', text: 'Nobody! You heard her! Write that down, girl!', mood: 0 },
      { narrate: 'Wren already has.' },
      { set: 'c8.raid.roads' },
    ] },
    { run: 'c8.raid.ask' },
  ],
  // (round 2) while the call waits, the crab knows better
  // (round 11) met now, so after the raid it isn't found for the first time all over again
  'c8.crab.raid': [{ narrate: 'The crab\u2019s keeping its head down while the Wardens are here. Sensible.' }, { set: 'c8.crab.1' }],
  'c8.isolde.pan': [{ say: 'isolde', text: 'Your race.', mood: 0 }],
  // (no longer said on the Pan: she goes back to camp with the company; kept for any save mid-scene)
  'c8.isolde.pan.after': [{ say: 'isolde', text: 'Back to camp. Don\u2019t be long. Bridgewater next. Wren\u2019s from there. She\u2019ll show you the bridges.', mood: 0 }],
  // (round 1) the test's aftermath: one line per branch, and she never says which was right
  'c8.isolde.after': [
    { if: ['c8.twins.held'], then: [
      { say: 'isolde', text: 'Halden will make an example of the talker and forget the quiet one. You knew that.', mood: 0 },
    ], else: [
      // (round 4) a clear cost of letting them go, as the held line is
      { say: 'isolde', text: 'The fine goes to Halden. Not one crown of it comes back to a road. You knew that.', mood: 0 },
    ] },
    // (round 6) and if he asked her who pays for the roads, she hasn't forgotten
    // (round 7) held, the answer is Ivo's own: he paid for them, and now nobody will
    { if: ['c8.raid.roads', 'c8.twins.held'], then: [{ say: 'isolde', text: 'You asked me who pays for the roads. Ivo did. Now nobody will.', mood: 0 }] },
    { if: ['c8.raid.roads', '!c8.twins.held'], then: [{ say: 'isolde', text: 'You asked me who pays for the roads. Now you know one answer.', mood: 0 }] },
    { narrate: 'She doesn\u2019t say which was the right one. She writes something in her little book, and shuts it.' },
    // (round 7) she said Wren's from there on the salt already
    { say: 'isolde', text: 'Bridgewater, at first light.', mood: 0 },
    { set: 'c8.isolde.after.1' },
  ],
  'c8.isolde.after.short': [{ say: 'isolde', text: 'Bridgewater, next. Get some sleep.', mood: 0 }],
  'c8.ivo.held': [
    // (round 6) once she's answered the roads question, he has it in writing, and says so; talked to again, short
    { if: ['c8.raid.roads'], then: [
      { if: ['c8.ivo.roads.heard'], then: [
        { say: 'ivo', text: 'Nobody. Put it on a fan.', mood: 0 },
      ], else: [
        { say: 'ivo', text: 'You asked her! Nobody, she said. Nobody! Halden once, and now nobody, and I\u2019m the one sat on the salt.', mood: 0 },
        { say: 'ivo', text: 'I\u2019ll have that painted on a fan. Wren\u2019s got it in writing.', mood: 0 },
        { set: 'c8.ivo.roads.heard' },
      ] },
    ], else: [{ if: ['c8.ivo.held.1'], then: [
      // (extras) once, then short
      { say: 'ivo', text: 'Go on. Ask her. I\u2019m not going anywhere. Apparently.', mood: 0 },
    ], else: [
      { say: 'ivo', text: 'Don\u2019t look at me like that. I\u2019m the only honest man on this salt. I write it all down.', mood: 0 },
      { say: 'ivo', text: 'Ask your Captain who paid for her roads. Go on. Ask her.', mood: 0 },
      { set: 'c8.ivo.held.1' },
    ] }] },
    { set: 'c8.ivo.roads' },
  ],
  // (extras) once, then short
  'c8.fenn.held': [{ if: ['c8.fenn.held.1'], then: [
    { narrate: 'Fenn\u2019s hand is still on the saddle. He\u2019s said his piece.' },
  ], else: [
    { narrate: 'Fenn has a hand on his bike\u2019s saddle and doesn\u2019t take it off. Squall is sat against his wheel.' },
    { say: 'fenn', text: 'Ivo talks. I race. Whatever she does with us, it\u2019s your race. You won it.', mood: 0 },
    { set: 'c8.fenn.held.1' },
  ] }],
  // (round 11) its own line here: Ivo is the one waiting quietly now, so the waiting joke is kept for the Pan and the cart
  'c8.lurcher.held': [{ narrate: 'Ivo\u2019s lurcher sits beside Ivo with its paws together, the only one of the pair not talking.' }],
  'c8.hask.pan': [{ say: 'squire', text: 'Captain says nobody touches the fans. They\u2019re evidence. I don\u2019t know of what.', mood: 0 }],
  'c8.warden.pan': [{ say: 'company', text: 'Nobody moves. That means you as well, Lowfield. Captain\u2019s waiting on you.', mood: 0 }],
  // (round 3) the half-day crossings said, under the fade
  'c8.back.camp': [
    { fade: 'out' },
    { warp: { map: 'heath.camp', x: 23, y: 8, dir: 'left' } },
    { narrate: 'Half the night back across the heath, under the moon, to the camp.' },
    { fade: 'in' },
  ],
  'c8.to.pan': [
    { fade: 'out' },
    { warp: { map: 'pan.flats', x: 2, y: 8, dir: 'right' } },
    { narrate: 'East to the Pan again, half the night across the heath, the salt white under the moon at the end of it.' },
    { fade: 'in' },
  ],
  // (Chapter 9) east off the Pan, over the hills to Bridgewater: the chapter's opening the first time, the square after
  'c8.east.later': [{ if: ['c9'], then: [{ run: 'c9.into' }], else: [{ run: 'c9.open' }] }],
  'c8.east.edge': [{ run: 'c8.east.later' }],

  /* the salt crab */
  'c8.crab': [
    { narrate: 'Under the chalk of the start line, something scuttles. A crab, white as the salt, that\u2019s lost its shell somewhere and is furious about it.' },
    { narrate: 'It waves its claws at Pip. It waves its claws at everybody.' },
    { set: 'c8.crab.1' },
    { run: 'c8.crab.ask' },
  ],
  'c8.crab.short': [{ narrate: 'The crab\u2019s still under the line, waving.' }, { run: 'c8.crab.ask' }],
  'c8.crab.again': [{ narrate: 'The crab\u2019s back under the line, claws up. It\u2019s never going to stop.' }, { run: 'c8.crab.ask' }],
  'c8.crab.ask': [
    { checkpoint: true },
    { narrate: 'A salt crab is a climber: slow, stubborn, and it doesn\u2019t let go. A spinner\u2019s strikes skate off its claws. Put Gristle on it, climber to climber, and grind it down; Push on when he\u2019s tired.' },
    { choice: ['Have a go at it (your pets, if they want it)', 'Leave it be'], then: [
      [{ fight: 'c8-crab', phase: 1 }],
      [{ narrate: 'Loin leaves it waving.' }],
    ] },
  ],
  'c8-crab.after': [
    { if: ['c8-crab.won'], then: [
      { walk: 'crab', path: ['down', 'down'], off: true },
      { wait: 0, walks: true },
      { narrate: 'The crab gives up, sideways, and goes off across the salt to look for a shell somewhere it isn\u2019t bothered.' },
      { if: ['moth'], then: [{ set: 'c8.crab.moth' }] },
      { if: ['squall'], then: [{ set: 'c8.crab.squall' }] },
      { narrate: 'Every one of them goes up a level, Gristle too.' },
    ], else: [
      { narrate: 'It doesn\u2019t let go. Not of anything. In the end your pets do.' },
    ] },
  ],

  /* Gristle */
  'c8.gristle.with': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks up the road at the black and gold, and his bristles go up along his back.' }],
  'c8.gristle.with.twice': [{ narrate: 'Gristle paws the road.' }],
  'c8.gristle.with.heath': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle sniffs where the Family riders stood, and snorts, and looks east.' }],
  'c8.gristle.with.heath.twice': [{ narrate: 'Gristle is chewing a bit of bracken, not very interested.' }],
  // (round 13) from first light on, the night's been had: he did lie across the door
  'c8.gristle.with.camp': [{ say: 'gristle', text: '...', mood: 0 }, { if: ['c8.isolde.morning'], then: [
    { narrate: 'Gristle lay across the tent door all night. Every Warden who got up had to step over him.' },
  ], else: [
    { narrate: 'Gristle doesn\u2019t like the Wardens and the Wardens don\u2019t like Gristle. He\u2019ll lie down across the tent door anyway.' },
  ] }],
  'c8.gristle.with.camp.twice': [{ narrate: 'Gristle watches Hask polish the banner pole, and Hask can feel it.' }],
  'c8.gristle.with.pan': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle sniffs the salt, sneezes, and looks offended.' }],
  'c8.gristle.with.pan.twice': [{ narrate: 'Gristle keeps an eye on the lurcher. The lurcher keeps an eye on Gristle.' }],
  'c8.gristle.with.done': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Squall is sat against Gristle on the cold side. Gristle is pretending not to have noticed.' }],
  'c8.gristle.with.done.twice': [{ narrate: 'Gristle moves a step. Squall moves with him.' }],
  // (round 1) back at the wood's edge once the heath's been taken up: the horns were days ago
  'c8.gristle.with.edge': [{ say: 'gristle', text: '...', mood: 0 }, { if: ['squall'], then: [
    { narrate: 'Gristle looks back at the trees, then east over the heath, and Squall looks where he looks.' },
  ], else: [
    { narrate: 'Gristle looks back at the trees, then east over the heath, toward the Wardens\u2019 camp, and snorts.' },
  ] }],
  'c8.gristle.with.edge.twice': [{ narrate: 'Gristle sniffs the road east, where the company\u2019s wheels have been.' }],
}
