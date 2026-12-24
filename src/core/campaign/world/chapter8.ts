// Act II, Chapter 8: The road company. On the heath past Gloamwood a Warden supply column is held up by Family
// riders; Loin rides into the middle of it, breaks it on his own and chases them across the heath till he falls off.
// Dame Isolde Varr picks him out of the heather and takes him into her road company: formation, drafting, the Warden
// pull, the Fury bar given a number, and a squire-mate, Wren, who talks to him as if he were anybody. Then the
// company's first job with him in it: the Pan, a salt lake where the Dacre twins run drag races for Family money every
// full moon. Ray's story, r03.md. Flag names and map ids are save keys: never rename one.

import { Painter } from '../../world/paint'
import { type GameMap, type Script, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

const HEATH_TILES = {
  g: T('grass', true), t: T('tallgrass', true), b: T('bracken', false), p: T('path', true), F: T('flowers', true),
  r: T('rock', false), n: T('pine', false), s: T('sign', false), c: T('firering', false), k: T('bike', false),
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
    { id: 'heath.rider3', who: 'tollrider', x: 17, y: 5, dir: 'right', keepsFacing: true, when: ['c8', '!c8-heath.won'], talk: [{ script: 'c8.rider3' }] },
    // the Wardens' carters, off their carts with their hands where the riders can see them
    { id: 'carter', who: 'carter', x: 15, y: 8, dir: 'left', keepsFacing: true, when: ['c8', '!c8.isolde'], talk: [{ when: ['c8-heath.won'], script: 'c8.carter.after' }, { script: 'c8.carter' }] },
    { id: 'carter2', who: 'carter', x: 18, y: 8, dir: 'left', keepsFacing: true, when: ['c8', '!c8.isolde'], talk: [{ when: ['c8-heath.won'], script: 'c8.carter.after' }, { script: 'c8.carter2' }] },
    // Dame Isolde, out on the heath where he fell, with her horse-length of a bike behind her
    { id: 'isolde.heath', who: 'isolde', x: 21, y: 9, dir: 'left', keepsFacing: true, when: ['c8.chase.ridden', '!c8.isolde'], talk: [{ script: 'c8.isolde.again' }] },
  ],
  decor: [
    // the column: two supply carts stopped in the road, nose to tail
    { who: 'cart', x: 15, y: 6, dir: 'right', block: true, when: ['c8', '!c8.isolde'] },
    { who: 'cart', x: 18, y: 7, dir: 'right', block: true, when: ['c8', '!c8.isolde'] },
    { who: 'banner', x: 16, y: 5, block: true, when: ['c8', '!c8.isolde'] },
    // the riders' bikes, flung down on the verge
    { who: 'bike.dark', x: 11, y: 5, dir: 'left', block: true, when: ['c8', '!c8-heath.won'] },
    // Loin's bike, down in the heather where he came off it
    { who: 'bike.rider.down', x: 20, y: 10, dir: 'right', block: true, when: ['c8.chase.ridden', '!c8.isolde'] },
    // and Isolde's, stood on the heath behind her
    { who: 'bike.dark', x: 22, y: 9, dir: 'left', block: true, when: ['c8.chase.ridden', '!c8.isolde'] },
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
    { x: 15, y: 6, talk: [{ when: ['!c8.isolde'], script: 'c8.cart' }] },
    { x: 18, y: 7, talk: [{ when: ['!c8.isolde'], script: 'c8.cart' }] },
  ],
}

/* ---------- the camp: the road company's tents on the heath, a day east, and the practice road round them ---------- */
const camp = new Painter(26, 16, 'g')
  .rect(0, 0, 26, 1, 'b').rect(0, 15, 26, 1, 'b').rect(0, 0, 1, 16, 'b').rect(25, 0, 1, 16, 'b')
  // the road in from the west, through the camp, and out east toward the Pan
  .rect(0, 7, 26, 2, 'p')
  // the practice road: a loop round the south of the camp, where the company rides its lines
  .rect(3, 11, 20, 1, 'p').rect(3, 11, 1, 3, 'p').rect(22, 11, 1, 3, 'p').rect(3, 13, 20, 1, 'p')
  .rect(4, 12, 18, 1, 't')
  // the bikes in their rack along the north of the road, the cook fire, and bracken round the edges
  .rect(4, 5, 4, 1, 'k').set(12, 10, 'c')
  .rect(1, 1, 2, 2, 'b').rect(22, 1, 3, 2, 'b').rect(1, 13, 2, 2, 'b').rect(23, 13, 2, 2, 'b')
  .set(14, 14, 't').set(9, 14, 't').set(20, 3, 't').set(10, 1, 't')
  .set(16, 10, 'F').set(2, 9, 'F').set(23, 10, 'F')

/** The company's tents (two tiles wide, a tile high), and Isolde's, bigger, with the company's banner by it. */
const tents = [[3, 2], [7, 2], [11, 2]].map(([x, y]) => ({ who: 'tent', x: x ?? 0, y: y ?? 0, block: true }))

export const HEATH_CAMP: GameMap = {
  id: 'heath.camp',
  name: 'The road company\u2019s camp',
  rows: camp.rows(),
  legend: HEATH_TILES,
  warps: [
    { x: 0, y: 7, to: { map: 'heath.road', x: 23, y: 6, dir: 'left' } },
    { x: 0, y: 8, to: { map: 'heath.road', x: 23, y: 7, dir: 'left' } },
  ],
  npcs: [
    // Dame Isolde, outside her tent with the map table, silver-haired, never sitting down
    { id: 'isolde.camp', who: 'isolde', x: 18, y: 5, dir: 'down', keepsFacing: true, when: ['c8.isolde', '!c8.pan'], talk: [
      { when: ['c8.drills'], script: 'c8.brief' },
      { when: ['c8.form'], script: 'c8.drills.ask' },
      { when: ['c8.isolde.morning'], script: 'c8.form.ask' },
      { script: 'c8.isolde.camp' },
    ] },
    // and back at the camp after the Pan
    { id: 'isolde.after', who: 'isolde', x: 18, y: 5, dir: 'down', keepsFacing: true, when: ['c8.done'], talk: [{ script: 'c8.isolde.after' }] },
    // Wren, by the fire, a courier's bag over her shoulder and her boots off
    { id: 'wren', who: 'wren', x: 13, y: 10, dir: 'left', when: ['c8.isolde', '!c8.pan'], talk: [
      { when: ['c8-wren.won'], script: 'c8.wren.after' },
      { when: ['c8-wren.lost'], script: 'c8.wren.bet.again' },
      { when: ['c8.form'], script: 'c8.wren.bet' },
      { when: ['c8.wren.1'], script: 'c8.wren.again' },
      { script: 'c8.wren' },
    ] },
    { id: 'wren.after', who: 'wren', x: 13, y: 10, dir: 'left', when: ['c8.done'], talk: [{ script: 'c8.wren.done' }] },
    // Hask, a squire a year in, polishing a banner pole that doesn't need it
    { id: 'hask', who: 'squire', x: 9, y: 6, dir: 'down', when: ['c8.isolde'], talk: [{ when: ['c8.done'], script: 'c8.hask.done' }, { when: ['c8.hask.1'], script: 'c8.hask.again' }, { script: 'c8.hask' }] },
  ],
  decor: [
    ...tents,
    { who: 'tent.big', x: 17, y: 2, block: true },
    { who: 'banner', x: 20, y: 4, block: true },
    { who: 'banner', x: 15, y: 4, block: true },
  ],
  triggers: [
    ...[7, 8].flatMap((y) => [
      { x: 25, y, script: 'c8.camp.east', when: ['!c8.done'] },
      { x: 25, y, script: 'c8.to.pan', when: ['c8.done'] },
    ]),
  ],
  things: [
    { x: 12, y: 10, talk: [{ script: 'c8.fire' }] },
    ...[4, 5, 6, 7].map((x) => ({ x, y: 5, talk: [{ script: 'c8.rack' }] })),
    { x: 20, y: 4, talk: [{ script: 'c8.banner' }] },
    { x: 15, y: 4, talk: [{ script: 'c8.banner' }] },
    { x: 17, y: 2, talk: [{ script: 'c8.tent.big' }] },
  ],
}

/* ---------- the Pan: a dry salt lake under the full moon, a drag strip chalked across it ---------- */
const PAN_TILES = {
  a: T('salt', true), d: T('dunes', false), r: T('rock', false), S: T('startline', true), L: T('lamp', false),
  w: T('stall', false), p: T('path', true),
}
const pan = new Painter(28, 16, 'a')
  .rect(0, 0, 28, 2, 'd').rect(0, 14, 28, 2, 'd')
  // the track in off the heath, west
  .rect(0, 7, 3, 2, 'p')
  // the start line across the strip, and the lamps either end of it and at the finish
  .rect(8, 4, 1, 8, 'S')
  .set(8, 3, 'L').set(8, 12, 'L').set(21, 3, 'L').set(21, 12, 'L')
  // Ivo's book: a trestle with a cloth over it
  .rect(3, 3, 3, 1, 'w')
  .set(1, 2, 'r').set(26, 2, 'r').set(25, 13, 'r').set(2, 12, 'r').set(14, 13, 'r')

export const PAN_FLATS: GameMap = {
  id: 'pan.flats',
  name: 'The Pan',
  rows: pan.rows(),
  legend: PAN_TILES,
  warps: [],
  npcs: [
    // Ivo Dacre at his book, talking; Fenn by his bike at the line, not
    { id: 'ivo', who: 'ivo', x: 4, y: 4, dir: 'down', keepsFacing: true, when: ['c8.pan', '!c8.raid'], talk: [
      { when: ['c8-twins.lost'], script: 'c8.twins.again' },
      { when: ['c8-twins.p1.won'], script: 'c8.twins.again' },
      { when: ['c8-twins.p1.lost'], script: 'c8.twins.again' },
      { when: ['c8.bracket'], script: 'c8.final.ask' },
      { when: ['c8.ivo.1'], script: 'c8.ivo.again' },
      { script: 'c8.ivo' },
    ] },
    { id: 'fenn', who: 'fenn', x: 10, y: 5, dir: 'left', keepsFacing: true, when: ['c8.pan', '!c8.raid'], talk: [{ when: ['c8.bracket'], script: 'c8.fenn.final' }, { script: 'c8.fenn' }] },
    // their dogs: Ivo's lurcher at the book, and Squall, the whippet, sat at Fenn's back wheel
    { id: 'lurcher', who: 'lurcher', x: 6, y: 4, dir: 'down', keepsFacing: true, when: ['c8.pan', '!c8.raid'], talk: [{ script: 'c8.lurcher' }] },
    { id: 'squall', who: 'squall', x: 10, y: 6, dir: 'left', keepsFacing: true, when: ['c8.pan', '!c8.raid'], talk: [{ script: 'c8.squall' }] },
    // Wren, in a borrowed black-and-gold cap, pretending not to know him
    { id: 'wren.pan', who: 'wren', x: 5, y: 10, dir: 'right', when: ['c8.pan', '!c8.done'], talk: [{ when: ['c8.bracket'], script: 'c8.wren.pan.final' }, { script: 'c8.wren.pan' }] },
    // the Family's crowd, here for the money
    { id: 'pan.rider', who: 'tollrider', x: 15, y: 3, dir: 'down', when: ['c8.pan', '!c8.raid'], talk: [{ script: 'c8.crowd.1' }] },
    { id: 'pan.rider2', who: 'tollrider', x: 17, y: 12, dir: 'up', when: ['c8.pan', '!c8.raid'], talk: [{ script: 'c8.crowd.2' }] },
    { id: 'pan.rider3', who: 'tollrider', x: 2, y: 10, dir: 'right', when: ['c8.pan', '!c8.raid'], talk: [{ script: 'c8.crowd.3' }] },
    // the salt crab, under the start line, which has lost its shell
    { id: 'crab', who: 'crab', x: 8, y: 9, dir: 'down', keepsFacing: true, when: ['c8.pan', '!c8-crab.won'], talk: [{ when: ['c8-crab.lost'], script: 'c8.crab.again' }, { when: ['c8.crab.1'], script: 'c8.crab.short' }, { script: 'c8.crab' }] },
    // and after: the Wardens, Isolde among them, and the twins sat on the salt with their hands tied
    { id: 'isolde.pan', who: 'isolde', x: 12, y: 7, dir: 'left', keepsFacing: true, when: ['c8.raid'], talk: [{ when: ['c8.done'], script: 'c8.isolde.pan.after' }, { script: 'c8.isolde.pan' }] },
    { id: 'ivo.held', who: 'ivo', x: 15, y: 9, dir: 'left', keepsFacing: true, when: ['c8.raid', '!c8.twins.gone'], talk: [{ script: 'c8.ivo.held' }] },
    { id: 'fenn.held', who: 'fenn', x: 16, y: 9, dir: 'left', keepsFacing: true, when: ['c8.raid', '!c8.twins.gone'], talk: [{ script: 'c8.fenn.held' }] },
    { id: 'hask.pan', who: 'squire', x: 17, y: 8, dir: 'left', keepsFacing: true, when: ['c8.raid', '!c8.twins.gone'], talk: [{ script: 'c8.hask.pan' }] },
  ],
  decor: [
    // Ivo's fans at the far end, past the finish: two big wooden sails on frames, a crank behind each
    { who: 'fan', x: 23, y: 6, block: true },
    { who: 'fan', x: 23, y: 9, block: true },
    { who: 'bike.dark', x: 11, y: 5, dir: 'left', block: true, when: ['c8.pan', '!c8.raid'] },
    { who: 'bunting', x: 8, y: 2 },
  ],
  triggers: [
    ...[7, 8].flatMap((y) => [
      { x: 0, y, script: 'c8.pan.west', when: ['!c8.done'] },
      { x: 0, y, script: 'c8.back.camp', when: ['c8.done'] },
      { x: 27, y, script: 'c8.east.later', when: ['c8.done'] },
      { x: 27, y, script: 'c8.pan.east', when: ['!c8.done'] },
    ]),
  ],
  things: [
    { x: 4, y: 3, talk: [{ script: 'c8.book' }] },
    { x: 3, y: 3, talk: [{ script: 'c8.book' }] },
    { x: 5, y: 3, talk: [{ script: 'c8.book' }] },
    ...[[8, 3], [8, 12], [21, 3], [21, 12]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ script: 'c8.lamp' }] })),
  ],
}

/* ---------- the scripts ---------- */
const AT_CAMP = { map: 'heath.camp', x: 16, y: 8, dir: 'up' } as const
const AT_PAN = { map: 'pan.flats', x: 2, y: 7, dir: 'right' } as const

export const CHAPTER8_SCRIPTS: Readonly<Record<string, Script>> = {
  // out past Sable's far gate, once the wood's done with
  'c8.open': [
    { chapter: 8, title: 'The road company' },
    { set: 'c8' },
    { warp: { map: 'heath.road', x: 2, y: 6, dir: 'right' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'The heath, in the morning: bracken and long grass, and a road across it straight as a rule toward Halden.' },
    { narrate: 'Up the road, two Warden carts stopped nose to tail, the blue and gold banner on the first one hanging limp.' },
    { camera: 'heath.rider' },
    { narrate: 'And Family riders all round them, black and gold, in no hurry. A hold-up.' },
    { camera: null },
  ],
  'c8.into': [{ warp: { map: 'heath.road', x: 2, y: 6, dir: 'right' } }],
  'c8.heath.sign': [{ narrate: 'A milestone with a board nailed to it. HALDEN, 4 DAYS. THE PAN, 1. Under it, chalked: NOT BY THIS ROAD YOU WON’T.' }],
  'c8.heath.rock': [{ narrate: 'A grey stone in the long grass, worn smooth on top where riders have sat on it to fix a tyre for a hundred years.' }],
  'c8.cart': [{ narrate: 'A Warden supply cart. Sacks of oats, coils of rope, a crate stencilled HALDEN STORES. Nothing worth a hold-up, unless you’re the Family and it’s the principle.' }],
  'c8.heath.east': [
    { if: ['c8-heath.won'], then: [{ narrate: 'The road east. Nobody on it now.' }], else: [{ narrate: 'The column’s in the road, and the Family are all round it.' }] },
    { back: true },
  ],

  /* the hold-up */
  'c8.carter': [
    { say: 'carter', text: 'Keep walking, son. It’s oats. They can have the oats.', mood: 0 },
  ],
  'c8.carter2': [
    { say: 'carter', text: 'Captain’s half a day behind us with the company. They know it. That’s why it’s now.', mood: 0 },
  ],
  'c8.carter.after': [
    { say: 'carter', text: 'Never seen anybody do that. Never seen anybody want to.', mood: 0 },
  ],
  'c8.rider2': [{ say: 'tollrider', text: 'Walk on, pig. This isn’t yours.', mood: 0 }],
  'c8.rider3': [{ narrate: 'He’s going through a sack of oats on the cart, one handful at a time, letting them run out on the road.' }],
  'c8.holdup': [
    { say: 'tollrider', text: 'Road’s shut. Family business. Go round.', mood: 0 },
    { narrate: 'He looks at Loin’s shoulder, where the brand is.' },
    { say: 'tollrider', text: 'Oh, it’s you. Lowfield. We heard you were up the valley with a knife, hunting.', mood: 0 },
    { say: 'tollrider', text: 'You’re a long way from the barn, piggy.', mood: 0 },
    { narrate: 'Loin doesn’t say anything. He doesn’t think about it, either. That’s the trouble.' },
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
    { narrate: 'Family road riders: sprinters, every one, all of it in the first few seconds and nothing after. A spinner goes round a sprinter: Bean Carry. Or hit first, harder: Ambush.' },
    { choice: ['Ride into the middle of them (Loin, live on the bike)', 'Not yet'], then: [
      [{ narrate: 'Loin clips in and goes straight at them, into the middle of the column, before anybody’s said go.' }, { fight: 'c8-heath', phase: 2 }],
      [{ narrate: 'He stands in the road and looks at them. They look back. Nobody’s in a hurry.' }],
    ] },
  ],
  'c8-heath.after': [
    { if: ['c8-heath.won'], then: [
      { narrate: 'One of them goes down in the bracken. Another is off and running before his bike stops. The one who did the talking looks at Loin as if he’s a dog that’s turned.' },
      { say: 'tollrider', text: 'You’re mad. You’re stone mad.', mood: 0 },
      // up on their bikes and away east, all three, past the carts
      { walk: 'heath.rider', path: ['up', 'right', 'right', 'right'], off: true, together: true },
      { walk: 'heath.rider2', path: ['right', 'right', 'right'], off: true, together: true },
      { walk: 'heath.rider3', path: ['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'], off: true, together: true },
      { wait: 0, walks: true },
      { narrate: 'They go east up the road and off it, onto the open heath, flat out, scattering.' },
      { narrate: 'They’ve gone. That should be the end of it. Loin goes after them.' },
      { narrate: 'Go as hard and as long as you can. Stop when you have to.' },
      { choice: ['Chase them (no target, as hard and as long as you can)'], cancel: null, then: [[{ ride: 'c8.chase' }]] },
    ], else: [
      { narrate: 'They come at him from three sides, and the last thing he sees is somebody’s back wheel and then the road.' },
      { say: 'tollrider', text: 'Told you. Go round.', mood: 0 },
      { narrate: 'They go back to the oats. You can go again.' },
    ] },
  ],
  'c8.chase.done': [
    { fade: 'out' },
    { set: 'c8.sick' },
    { warp: { map: 'heath.road', x: 20, y: 9, dir: 'right' } },
    { checkpoint: true },
    { narrate: 'Across the heath, off the road, through the bracken, after one of them and then another, till there aren’t any to be after and he’s chasing nothing, and then over the bars into the heather.' },
    { narrate: 'He lies there. The sky goes round. Somewhere a long way off, horns.' },
    { fade: 'in' },
    { run: 'c8.isolde.found' },
  ],
  'c8.isolde.found': [
    { camera: 'isolde.heath' },
    { narrate: 'A rider in Warden blue is looking down at him, straddling her bike. Older than Marjoram was. Silver hair cropped short. A face like the edge of a slate.' },
    { say: 'isolde', text: 'Varr. Dame Isolde Varr. That was my column you put yourself in front of.', mood: 0 },
    { say: 'isolde', text: 'Three of them, on your own, and then the whole heath. You didn’t catch one.', mood: 0 },
    { narrate: 'She looks at his shoulder. Everybody does.' },
    { say: 'isolde', text: 'Lowfield. All of Halden’s heard. You’re the one who lived.', mood: 0 },
    { unset: 'c8.sick' },
    { say: 'loin', text: 'Yes.' },
    { say: 'isolde', text: 'If you go on alone, you’ll be dead in a month. Somebody like that one on the road will get lucky, or you’ll ride into a river in the dark.', mood: 0 },
    { say: 'isolde', text: 'If you come with me, you’ll be dangerous for a lot longer.', mood: 0 },
    { camera: null },
    { run: 'c8.isolde.ask' },
  ],
  'c8.isolde.again': [
    { say: 'isolde', text: 'Well?', mood: 0 },
    { run: 'c8.isolde.ask' },
  ],
  'c8.isolde.ask': [
    { choice: ['Go with her'], cancel: null, then: [[
      { say: 'loin', text: 'All right.' },
      { say: 'isolde', text: 'Good. Pick your bike up. And the pig, I suppose.', mood: 0 },
      { narrate: 'Gristle looks at her. She looks back. Neither of them blinks first.' },
      { set: 'c8.isolde' },
      { fade: 'out' },
      { warp: AT_CAMP },
      { set: 'dusk' },
      { checkpoint: true },
      { fade: 'in' },
      { narrate: 'The road company’s camp, a day east on the heath: tents in a row, bikes in a rack, a cook fire, and a loop of road round it all worn smooth by wheels.' },
      { narrate: 'Twenty Wardens, more or less, in the blue and gold, and every one of them looks up when he comes in.' },
      { say: 'isolde', text: 'Eat something. Sleep. First light, you’re in the line.', mood: 0 },
    ]] },
  ],
  'c8.to.camp': [
    { fade: 'out' },
    { warp: { map: 'heath.camp', x: 1, y: 7, dir: 'right' } },
    { fade: 'in' },
  ],

  /* the camp */
  'c8.isolde.camp': [
    { say: 'isolde', text: 'Bed. First light.', mood: 0 },
    { choice: ['Sleep (till first light)', 'Not yet'], then: [
      [
        { fade: 'out' },
        { unset: 'dusk' },
        { set: 'c8.isolde.morning' },
        { checkpoint: true },
        { fade: 'in' },
        { narrate: 'He sleeps in a borrowed tent, on a borrowed blanket, with Gristle across the door and Pip on the tent pole, and he doesn’t dream about anything, which is new.' },
        { narrate: 'First light. Somebody’s banging a pan.' },
        { say: 'isolde', text: 'Lowfield. Here. Now.', mood: 0 },
      ],
      [{ say: 'isolde', text: 'Suit yourself. It’ll still be first light.', mood: 0 }],
    ] },
  ],
  'c8.form.ask': [
    { say: 'isolde', text: 'You ride like a man on fire. That’s fine on your own. In a line it puts four people in a ditch.', mood: 0 },
    { say: 'isolde', text: 'A line is six riders a wheel apart. You take your pull at the front, you swing off, you go to the back and you sit there and recover. Then you come round again. All morning.', mood: 0 },
    { say: 'isolde', text: 'Your wheel is Varr’s squire. Wren. Don’t touch it.', mood: 0 },
    { checkpoint: true },
    { choice: ['Ride in the line (20 min, your pulls and the rest at 70 to 95 %)', 'Not yet'], then: [
      [{ narrate: 'Six of them out onto the loop, a wheel apart. Wren’s in front of him. He can see the patch on her shorts.' }, { ride: 'c8.form' }],
      [{ say: 'isolde', text: 'The line won’t wait long.', mood: 0 }],
    ] },
  ],
  'c8.form.done': [
    { fade: 'out' },
    { warp: AT_CAMP },
    { fade: 'in' },
    { narrate: 'Twice, coming off his pull, he half-wheeled her: his front wheel up beside her back one, where it has no business being.' },
    { say: 'wren', text: 'Get your fat arse off my line, Lowfield, or I’ll put you in the ditch myself.', mood: 0 },
    { narrate: 'It’s the first time anybody’s spoken to him like a person in a month. Not like the one who lived. Like a squire who can’t hold a wheel.' },
    { narrate: 'He’s grateful for it. He can’t say so.' },
    { if: ['c8.form.easy'], then: [
      { say: 'isolde', text: 'Better than I thought. Not good. Better.', mood: 0 },
    ], else: [
      { say: 'isolde', text: 'You went through your pulls like you were chasing somebody. You were chasing nobody. Again tomorrow.', mood: 0 },
    ] },
    { narrate: 'Loin learns Pace Line (2:00 at 60 %, sat in). It’s on the bike from now on.' },
    { set: 'c8.form' },
    { checkpoint: true },
  ],
  'c8.drills.ask': [
    { say: 'isolde', text: 'Drills. Cadence ladders, standing starts, and then the Warden pull.', mood: 0 },
    { say: 'isolde', text: 'The Warden pull is ten minutes at the front and nobody comes past you. I’ll be on your wheel. If I come past, you start again.', mood: 0 },
    { checkpoint: true },
    { choice: ['Ride Isolde’s drills (12 min at 90 to 100 %, nobody past)', 'Not yet'], then: [
      [{ ride: 'c8.drills' }],
      [{ say: 'isolde', text: 'When you’re ready. Don’t take all day.', mood: 0 }],
    ] },
  ],
  'c8.drills.done': [
    { fade: 'out' },
    { warp: AT_CAMP },
    { fade: 'in' },
    { camera: 'isolde.camp' },
    { narrate: 'Isolde has his ride written down. All of it, every second, in a little book, in pencil, while she sat on his wheel.' },
    { say: 'isolde', text: 'Here. And here. And here. Every time you went over, you paid for it twenty minutes later. Look.', mood: 0 },
    { narrate: 'And he can see it, when she shows him. Every surge, and the hole after it, like a bill coming due.' },
    { say: 'isolde', text: 'That’s your fury. It isn’t a feeling. It’s a number, and it comes out of your legs. From now on you watch it.', mood: 0 },
    { narrate: 'The Fury bar has a number on it from here on.' },
    { camera: null },
    { narrate: 'Loin learns Warden Pull (10:00 at 95 %). It’s on the bike from now on.' },
    { set: 'c8.drills' },
    { set: 'fury.named' },
    { checkpoint: true },
  ],
  'c8.brief': [
    { say: 'isolde', text: 'The Pan. A salt lake a day east. The Dacre twins run drag races on it every full moon, for Family money, and the money goes up the valley.', mood: 0 },
    { say: 'isolde', text: 'Tonight’s full. You and Wren go in. You enter, you ride, you win if you can. Wren watches the money.', mood: 0 },
    { say: 'isolde', text: 'When the last race is run, we come in. Not before. Whatever happens.', mood: 0 },
    { if: ['c8-wren.won'], then: [], else: [{ narrate: 'Wren’s by the fire. She’s been wanting a word.' }] },
    { checkpoint: true },
    { choice: ['Ride out to the Pan with Wren (tonight)', 'Not yet'], then: [
      [{ run: 'c8.pan.go' }],
      [{ say: 'isolde', text: 'The moon won’t wait.', mood: 0 }],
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
    { say: 'wren', text: 'That’s Ivo. The one by the bike, not talking, that’s Fenn. Thirty years they’ve done this and they’ve never once agreed on anything. Go and put your name down. I don’t know you.', mood: 0 },
  ],
  'c8.camp.east': [
    { if: ['c8.drills'], then: [{ narrate: 'East to the Pan. Isolde sends you, or nobody goes.' }], else: [{ narrate: 'East to the Pan, a day off. Not yet.' }] },
    { back: true },
  ],
  'c8.fire': [{ narrate: 'The cook fire, and a pot on it that’s been oats every time he’s looked.' }],
  'c8.rack': [{ narrate: 'The company’s bikes, all the same blue, all the same make, every chain clean enough to eat off. His own looks like something a dog brought in.' }],
  'c8.banner': [{ narrate: 'The Wardens’ banner: a gold wheel on blue, and under it KEEP THE ROAD. The pole’s been polished till you can see yourself in it.' }],
  'c8.tent.big': [{ narrate: 'Isolde’s tent. Through the flap: a map of the valley pinned out on a board, every road on it in red ink, and half the red crossed through in black.' }],
  'c8.hask': [
    { say: 'squire', text: 'You can’t have that in camp. The pig. It’s a Family pig. It had a Family chain on it, you can see where.', mood: 0 },
    { narrate: 'Gristle looks at him.' },
    { say: 'squire', text: 'Captain says it stays. I’m only saying. I’m Hask. I do the banners.', mood: 0 },
    { set: 'c8.hask.1' },
  ],
  'c8.hask.again': [{ say: 'squire', text: 'It’s still looking at me.', mood: 0 }],
  'c8.hask.done': [{ say: 'squire', text: 'I heard you won it. The whole bracket. I heard Wren made money.', mood: 0 }],

  /* Wren */
  'c8.wren': [
    { say: 'wren', text: 'You’re the Lowfield one. Wren. Bridgewater. I carry letters, mostly, when I’m not here being shouted at.', mood: 0 },
    { say: 'wren', text: 'Everybody’s going to look at you like you’ll fall over. I’m not going to. You look fine. You look like you need a wash.', mood: 0 },
    { narrate: 'She goes back to her boots.' },
    { set: 'c8.wren.1' },
  ],
  'c8.wren.again': [{ say: 'wren', text: 'Line’s at first light. Don’t half-wheel me.', mood: 0 }],
  'c8.wren.bet': [
    { say: 'wren', text: 'A bet. Loop gate to the fire. Standing start. If I win you do my washing-up for a week.', mood: 0 },
    { say: 'wren', text: 'If you win, I do yours. You won’t.', mood: 0 },
    { run: 'c8.wren.ask' },
  ],
  'c8.wren.bet.again': [
    { say: 'wren', text: 'The plates are by the bucket. Or go again. Double or nothing.', mood: 0 },
    { run: 'c8.wren.ask' },
  ],
  'c8.wren.ask': [
    { checkpoint: true },
    { narrate: 'Wren’s a sprinter, a courier’s sprint: all of it at once, off the line. A spinner goes round a sprinter, and the first hit counts.' },
    { choice: ['Race her (Loin, live on the bike)', 'Not now'], then: [
      [{ fight: 'c8-wren', phase: 2 }],
      [{ say: 'wren', text: 'Thought not.', mood: 0 }],
    ] },
  ],
  'c8-wren.after': [
    { if: ['c8-wren.won'], then: [
      { say: 'wren', text: '...', mood: 0 },
      { say: 'wren', text: 'Fine. A week. Don’t tell anybody.', mood: 0 },
      { narrate: 'Everybody already knows. Half the company was watching.' },
      { narrate: 'Loin learns Standing Start (12 s all out, from a standstill). It’s on the bike from now on.' },
    ], else: [
      { say: 'wren', text: 'Bucket’s round the back of the cook tent. Hot water if you’re quick.', mood: 0 },
      { narrate: 'You can go again.' },
    ] },
  ],
  'c8.wren.after': [{ say: 'wren', text: 'My plates are very clean these days. It’s been noticed.', mood: 0 }],
  'c8.wren.done': [{ say: 'wren', text: 'I wrote down what Ivo said. All of it. Somebody should have.', mood: 0 }],

  /* the Pan */
  'c8.pan.west': [
    { say: 'wren', text: 'Not till it’s done. That’s the job.', mood: 0 },
    { back: true },
  ],
  'c8.pan.east': [{ narrate: 'Salt, flat and white, all the way to the hills. Nothing out there but the moon.' }, { back: true }],
  'c8.lamp': [{ narrate: 'A lamp on a pole, turned up high, its glass black with smoke on one side. Moths round it. Not the friendly kind.' }],
  'c8.book': [{ narrate: 'Ivo’s book. Names down one side, sums down the other, and a column in red that’s only ever going up.' }],
  'c8.lurcher': [{ narrate: 'Ivo’s lurcher. Long, rough, grey, and much better at waiting than its owner.' }],
  'c8.squall': [{ narrate: 'A whippet, white with a fawn ear, sat close against Fenn’s back wheel, shivering. She watches the line the way Fenn does.' }],
  'c8.crowd.1': [{ say: 'tollrider', text: 'Ivo’s fans are going tonight. Somebody’s going to win the wrong way and find out.', mood: 0 }],
  'c8.crowd.2': [{ say: 'tollrider', text: 'Fenn hasn’t lost a final in nine years. Don’t ask him about the tenth.', mood: 0 }],
  'c8.crowd.3': [{ narrate: 'He’s counting a fist of coins and getting a different number every time.' }],
  'c8.wren.pan': [
    { narrate: 'Wren, in a black-and-gold cap she got from somewhere, looks straight through him.' },
    { say: 'wren', text: 'Do I know you? I don’t know you. Put your name down. Ivo.', mood: 0 },
  ],
  'c8.wren.pan.final': [{ say: 'wren', text: 'He’s put the fans on. I watched him. Heat two. Don’t look at me.', mood: 0 }],
  'c8.fenn': [
    { narrate: 'Fenn Dacre. Ivo’s twin, which you can see if you look, and nothing like him, which you can see straight off. Lean as a whip. He doesn’t look up from his chain.' },
    { say: 'fenn', text: 'Put your name down with him. I don’t do the talking.', mood: 0 },
  ],
  'c8.fenn.final': [{ say: 'fenn', text: 'You’re in the final. Good. I was bored.', mood: 0 }],
  'c8.ivo': [
    { say: 'ivo', text: 'A new face! New legs! A pig, no less, with a pig, no less, and a pigeon. What a night. Name?', mood: 0 },
    { say: 'loin', text: '...' },
    { say: 'ivo', text: 'Doesn’t matter. Nobody remembers the names. They remember the money.', mood: 0 },
    { say: 'ivo', text: 'Three rounds, drag races, short and nasty, four minutes easy between. Win your three and you meet my brother in the final. Nobody wins the final. Entry’s a crown.', mood: 0 },
    { narrate: 'Wren walks past behind Loin and a crown is in his hand. He never felt her do it.' },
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
      [{ narrate: 'Up to the chalk. Somebody counts. The salt’s so flat the wheels hum.' }, { ride: 'c8.bracket' }],
      [{ say: 'ivo', text: 'Take your time! Nobody else does!', mood: 0 }],
    ] },
  ],
  'c8.bracket.done': [
    { fade: 'out' },
    { warp: { map: 'pan.flats', x: 7, y: 7, dir: 'right' } },
    { set: 'c8.bracket' },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'Round one, twelve seconds. A boy from the hill farms, who looked at Loin’s shoulder on the line and was a length down before he looked back.' },
    { narrate: 'Round two, fifteen. A Family rider with a gold tooth, who swore the whole way.' },
    { narrate: 'Round three, twenty. A woman who’d won the last two moons, and stopped smiling halfway down the strip.' },
    { narrate: 'The crowd’s gone quiet. Money they didn’t expect to lose is changing hands.' },
    { run: 'c8.final.ask' },
  ],
  'c8.final.ask': [
    { say: 'ivo', text: 'Well! Well, well. A final. My brother, ladies and gentlemen, nine years unbeaten, and a pig.', mood: 0 },
    { say: 'ivo', text: 'But first: the dogs. It’s tradition. I just made it up. My lurcher and Fenn’s Squall, against whatever you’ve got in that crate.', mood: 0 },
    { say: 'fenn', text: 'Leave the dogs out of it, Ivo.', mood: 0 },
    { say: 'ivo', text: 'I never leave anything out of it.', mood: 0 },
    { run: 'c8.dogs.ask' },
  ],
  // a scene of its own, saved as it starts
  'c8.dogs.ask': [
    { checkpoint: true },
    { narrate: 'A lurcher and a whippet: sprinters both, all speed off the line and nothing for long. A spinner goes round a sprinter: Pip and the lamp moth. Gristle’s too slow to catch them and they barely scratch him.' },
    { choice: ['Set your pets on the dogs (your pets against two sprinters)', 'Not yet'], then: [
      [{ fight: 'c8-twins', phase: 1 }],
      [{ say: 'ivo', text: 'Nerves! Lovely. Take a minute. Bets are still open.', mood: 0 }],
    ] },
  ],
  'c8-twins.p1': [
    { if: ['c8-twins.p1.won'], then: [
      { narrate: 'The dogs come back to the line with their heads down. Squall goes straight to Fenn and sits against his leg, and he puts his hand on her without looking.' },
    ], else: [
      { narrate: 'The dogs run rings round your pets till there’s nothing left to run round. The crowd loves it. Ivo’s writing.' },
      { if: ['c8-twins.down.1'], then: [], else: [{ narrate: 'Squall will run alongside Fenn.' }] },
      { if: ['c8-twins.down.0'], then: [], else: [{ narrate: 'Ivo’s lurcher will run alongside his brother.' }] },
    ] },
    { say: 'fenn', text: 'Three heats. Twenty-five seconds. Go when the lamp drops.', mood: 0 },
    { run: 'c8.fenn.tip' },
    { fight: 'c8-twins', phase: 2 },
  ],
  'c8.fenn.tip': [
    { narrate: 'Fenn is a sprinter, the best on the Pan: everything in the first few seconds. A spinner goes round a sprinter: Bean Carry. Hit first: Ambush, Standing Start. And in heat two, Ivo’s fans: a headwind for anybody winning the wrong way. Keep going into it.' },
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
  'c8.final.go': [{ checkpoint: true }, { narrate: 'Back to the chalk. Fenn’s already there.' }, { run: 'c8.fenn.tip' }, { fight: 'c8-twins', phase: 2 }],
  'c8-twins.after': [
    { if: ['c8-twins.won'], then: [
      { narrate: 'Heat one, Fenn by half a wheel. Heat two into the fans, the wind coming off the sails like a wall, and Loin keeps going into it and Fenn sits up. Heat three, Loin by a length.' },
      { narrate: 'Nine years. The crowd doesn’t make a sound.' },
      { say: 'fenn', text: 'Hm.', mood: 0 },
      { narrate: 'And then, over the salt from the west, horns.' },
      { run: 'c8.raid' },
    ], else: [
      { if: ['c8-twins.close'], then: [
        { say: 'fenn', text: 'Close. You looked at the fans. Don’t look at the fans.', mood: 0 },
      ], else: [
        { if: ['c8-twins.timid'], then: [
          { say: 'fenn', text: 'You sat behind me the whole way. I don’t race people who sit.', mood: 0 },
        ], else: [
          { say: 'fenn', text: 'You went before the lamp. Twice. Go when it drops.', mood: 0 },
        ] },
      ] },
      { narrate: 'Ivo’s writing in his book, happier than ever. You can go again.' },
    ] },
  ],
  'c8.raid': [
    { fade: 'out' },
    { set: 'c8.raid' },
    { warp: { map: 'pan.flats', x: 10, y: 7, dir: 'right' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'The Wardens come in off the heath in a line, at a gallop on their bikes, banners up, and the crowd goes every way at once across the salt.' },
    { narrate: 'Not the twins. Ivo sits down on the salt and puts his hands out to be tied as if he’s done it before. Fenn won’t leave his bike.' },
    { say: 'ivo', text: 'You! Pig! Look at you.', mood: 0 },
    { say: 'ivo', text: 'A jumped-up pig-farm orphan with a dead family and a borrowed sword. Riding for the Wardens.', mood: 0 },
    { say: 'ivo', text: 'You know what the race money paid for? The Pan road. That road you came in on. Every stone of it. The Wardens haven’t paid for a road in this valley since before you were born, and they never will.', mood: 0 },
    { say: 'ivo', text: 'It’ll be gone by spring. Remember I said so.', mood: 0 },
    { narrate: 'Wren is writing it down, every word, in the back of a letter she was meant to deliver.' },
    { narrate: 'Fenn holds out Squall’s lead. He doesn’t look at Loin.' },
    { say: 'fenn', text: 'She’s no good in a cell. Look after her. She likes the cold side of the bed.', mood: 0 },
    { narrate: 'Squall comes with you.' },
    { camera: 'isolde.pan' },
    { say: 'isolde', text: 'Your race, Lowfield. Your call. A test.', mood: 0 },
    { say: 'isolde', text: 'I can have them held, the pair of them, and taken to Halden. Or I can fine them every crown in that book and let them go home.', mood: 0 },
    { choice: ['Have them held', 'Fine them and let them go'], cancel: null, then: [
      [
        { set: 'c8.choice' }, { set: 'c8.twins.held' },
        { say: 'loin', text: 'Hold them.' },
        { say: 'isolde', text: 'Halden, then.', mood: 0 },
        { say: 'ivo', text: 'By spring! Every stone!', mood: 0 },
      ],
      [
        { set: 'c8.choice' }, { set: 'c8.twins.fined' },
        { say: 'loin', text: 'Fine them. Let them go home.' },
        { narrate: 'Isolde looks at him a long moment. Then at Ivo. Then she nods to Hask, who unties them as if it hurts him.' },
        { say: 'ivo', text: 'Well. Well, well.', mood: 0 },
        { narrate: 'For once, that’s all he says.' },
      ],
    ] },
    { camera: null },
    { fade: 'out' },
    { set: 'c8.twins.gone' },
    { fade: 'in' },
    { if: ['c8.twins.held'], then: [
      { narrate: 'They take the twins west across the salt, roped, Ivo talking the whole way and Fenn not at all.' },
    ], else: [
      { narrate: 'The twins go off east across the salt with their book empty and Ivo’s fans on a cart behind them, and Fenn looks back once. Not at Loin. At Squall.' },
    ] },
    { narrate: 'Loin learns Drag Race (25 s at 150 %) and Into the Wind (3:00 at 95 %, into it). They’re on the bike from now on.' },
    { set: 'c8.done' },
    { checkpoint: true },
    { say: 'gristle', text: '...', mood: 1 },
    { narrate: 'Squall goes and sits against Gristle, on the cold side, and Gristle lets her.' },
  ],
  'c8.isolde.pan': [{ say: 'isolde', text: 'Your race.', mood: 0 }],
  'c8.isolde.pan.after': [{ say: 'isolde', text: 'Back to camp. Bridgewater next, when the next chapter’s built. Wren’s from there. She’ll show you the bridges.', mood: 0 }],
  'c8.isolde.after': [{ say: 'isolde', text: 'Bridgewater, next. When the next chapter’s built.', mood: 0 }],
  'c8.ivo.held': [{ say: 'ivo', text: 'Don’t look at me like that. I’m the only honest man on this salt. I write it all down.', mood: 0 }],
  'c8.fenn.held': [{ say: 'fenn', text: 'Cold side of the bed.', mood: 0 }],
  'c8.hask.pan': [{ say: 'squire', text: 'Captain says nobody touches the fans. They’re evidence. I don’t know of what.', mood: 0 }],
  'c8.back.camp': [
    { fade: 'out' },
    { warp: { map: 'heath.camp', x: 23, y: 8, dir: 'left' } },
    { fade: 'in' },
  ],
  'c8.to.pan': [
    { fade: 'out' },
    { warp: { map: 'pan.flats', x: 2, y: 8, dir: 'right' } },
    { fade: 'in' },
  ],
  'c8.east.later': [{ narrate: 'Bridgewater is past the hills. Chapter 9 isn’t built yet; this is as far as the story goes for now.' }, { back: true }],

  /* the salt crab */
  'c8.crab': [
    { narrate: 'Under the chalk of the start line, something scuttles. A crab, white as the salt, and soft: it’s lost its shell, and it’s furious about it.' },
    { narrate: 'It waves its claws at Pip. It waves its claws at everybody.' },
    { set: 'c8.crab.1' },
    { run: 'c8.crab.ask' },
  ],
  'c8.crab.short': [{ narrate: 'The crab’s still under the line, waving.' }, { run: 'c8.crab.ask' }],
  'c8.crab.again': [{ narrate: 'The crab’s back under the line, claws up. It’s never going to stop.' }, { run: 'c8.crab.ask' }],
  'c8.crab.ask': [
    { checkpoint: true },
    { narrate: 'A salt crab is a climber: slow, hard, and it doesn’t let go. Spinners only tickle it. Put Gristle on it, climber to climber.' },
    { choice: ['Have a go at it (your pets, if they want it)', 'Leave it be'], then: [
      [{ fight: 'c8-crab', phase: 1 }],
      [{ narrate: 'Loin leaves it waving.' }],
    ] },
  ],
  'c8-crab.after': [
    { if: ['c8-crab.won'], then: [
      { walk: 'crab', path: ['down', 'down'], off: true },
      { wait: 0, walks: true },
      { narrate: 'The crab gives up, sideways, and goes off across the salt to look for a shell somewhere it isn’t bothered.' },
      { if: ['moth'], then: [{ set: 'c8.crab.moth' }] },
      { if: ['squall'], then: [{ set: 'c8.crab.squall' }] },
      { narrate: 'Every pet with him goes up a level.' },
    ], else: [
      { narrate: 'It doesn’t let go. Not of anything. In the end your pets do.' },
    ] },
  ],

  /* Gristle */
  'c8.gristle.with': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks up the road at the black and gold, and his bristles go up along his back.' }],
  'c8.gristle.with.twice': [{ narrate: 'Gristle paws the road.' }],
  'c8.gristle.with.heath': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle sniffs where the Family riders stood, and snorts, and looks east.' }],
  'c8.gristle.with.heath.twice': [{ narrate: 'Gristle is chewing a bit of bracken, not very interested.' }],
  'c8.gristle.with.camp': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle doesn’t like the Wardens and the Wardens don’t like Gristle. He lies down across the tent door anyway.' }],
  'c8.gristle.with.camp.twice': [{ narrate: 'Gristle watches Hask polish the banner pole, and Hask can feel it.' }],
  'c8.gristle.with.pan': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle sniffs the salt, sneezes, and looks offended.' }],
  'c8.gristle.with.pan.twice': [{ narrate: 'Gristle keeps an eye on the lurcher. The lurcher keeps an eye on Gristle.' }],
  'c8.gristle.with.done': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Squall is sat against Gristle on the cold side. Gristle is pretending not to have noticed.' }],
  'c8.gristle.with.done.twice': [{ narrate: 'Gristle moves a step. Squall moves with him.' }],
}
