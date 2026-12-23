// Act II, Chapter 5: The bridge. Eight days up the valley road, Loin comes back to Bramblecross on market day and rides
// straight at Brannock: his yard dogs, his toll-riders, Gristle, then the man himself, through the market, up the river
// road and into the ditch at the bottom of the hill. Then the counting house, and Tobin Fell, who says the brand isn't
// theirs. Ray's story, r03.md. Flag names and map ids are save keys: never rename one.

import { type MapAdds } from './extend'
import { Painter } from '../../world/paint'
import { type GameMap, type Script, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

/** Where each of the counting house's four shelves of ledgers is, by the flag searching it leaves. */
const SHELVES = [
  { flag: 'c5.shelf.halden', xs: [2, 3, 4], script: 'c5.shelf.halden' },
  { flag: 'c5.shelf.pan', xs: [5, 6, 7], script: 'c5.shelf.pan' },
  { flag: 'c5.shelf.sawtooth', xs: [8, 9, 10], script: 'c5.shelf.sawtooth' },
  { flag: 'c5.shelf.valley', xs: [11, 12, 13], script: 'c5.shelf.valley' },
] as const

/** Where each shelf's ledgers end up on the floor, a row out from it (row 3; the Pan's off Fell's stool). */
const LEDGER_HEAPS = [3, 7, 9, 11] as const

/** After the stew and before bed: the town shut up for the night. */
const NIGHT_IN_TOWN = ['c5.stew', '!c5.done']

/** The bits of wall the door guard sits down on after the fight, the first clear one: two along to the left of the door, else along the wall. */
export const DOORGUARD_SEATS = [11, 14, 16, 10, 17, 12] as const
/**
 * Where his hat lies until the morning, and when: on the seat the after-scene marked (c5.doorguard.seat.<x>), or two
 * along to the left of the door for a save from before seats were marked (left, with no seat).
 */
export const HAT_SPOTS: readonly (readonly [number, readonly string[]])[] = [
  ...DOORGUARD_SEATS.map((x) => [x, ['c5.doorguard.left', `c5.doorguard.seat.${x}`, '!c5.done']] as const),
  [11, ['c5.doorguard.left', ...DOORGUARD_SEATS.map((x) => `!c5.doorguard.seat.${x}`), '!c5.done']],
]

/* ---------- Bramblecross: the main street, the square, and the road down to the river ---------- */
const town = new Painter(34, 22, 'g')
  .rect(0, 0, 34, 1, 't').rect(0, 21, 34, 1, 't').rect(0, 0, 1, 22, 't').rect(33, 0, 1, 22, 't')
  // along the top: the Wardens' post, the counting house, the bakery and the Toll Gate
  .rect(2, 2, 6, 2, 'R').rect(2, 4, 6, 2, 'H').set(3, 5, 'W').set(6, 5, 'd')
  .rect(10, 2, 8, 2, 'R').rect(10, 4, 8, 2, 'H').set(11, 5, 'W').set(14, 5, 'W').set(16, 5, 'W').set(13, 5, 'D')
  .rect(20, 2, 5, 2, 'R').rect(20, 4, 5, 2, 'H').set(21, 5, 'W').set(23, 5, 'd')
  .rect(26, 2, 6, 2, 'R').rect(26, 4, 6, 2, 'H').set(27, 5, 'W').set(31, 5, 'W').set(29, 5, 'D')
  .set(8, 6, 's').set(32, 6, 's').set(15, 6, 's')
  // the street, west to the bridge and east to the Sawtooth road
  .rect(0, 9, 34, 2, 'p')
  // the square, its stalls, and the horse trough
  .rect(2, 11, 15, 8, 'c').set(4, 13, 'M').set(5, 13, 'M').set(8, 13, 'M').set(9, 13, 'M').set(12, 13, 'M').set(13, 13, 'M')
  .set(9, 17, 'o')
  // the river road, down to the ditch
  .rect(20, 11, 1, 11, 'p')
  .set(24, 14, 't').set(28, 16, 't').set(30, 12, 't').set(23, 18, 't').set(26, 19, 't').set(31, 18, 't')
  .set(1, 7, 'F').set(18, 7, 'F').set(19, 8, 'F').set(25, 7, 'F')

export const TOWN: GameMap = {
  id: 'bramblecross.town',
  name: 'Bramblecross',
  rows: town.rows(),
  legend: {
    g: T('grass', true), t: T('tree', false), p: T('path', true), c: T('cobble', true), F: T('flowers', true),
    R: T('roof', false), H: T('housewall', false), W: T('housewindow', false), d: T('shutdoor', false), D: T('housedoor', true),
    M: T('stall', false), s: T('sign', false), o: T('trough', false),
  },
  warps: [
    // (three steps in off the bridge's east edge, so Gristle comes in straight behind him a length off, clear of the
    // edge and of the way back over, as he does at every other exit)
    { x: 0, y: 9, to: { map: 'bramblecross.bridge', x: 20, y: 5, dir: 'left' } },
    { x: 0, y: 10, to: { map: 'bramblecross.bridge', x: 20, y: 6, dir: 'left' } },
    // (two steps in, so Gristle comes in straight behind him a length off, clear of the door; the inn's table leaves
    // room for only one, so there he stands just inside the door, straight behind Loin, until Loin moves off)
    { x: 13, y: 5, to: { map: 'bramblecross.counting', x: 7, y: 6, dir: 'up' } },
    { x: 29, y: 5, to: { map: 'bramblecross.inn', x: 6, y: 6, dir: 'up' } },
    // three steps down the lane, so Gristle comes in behind him on the road, a length off and fully in sight, never in
    // the gap in the tree line at the top of the screen
    { x: 20, y: 21, to: { map: 'bramblecross.ditch', x: 11, y: 3, dir: 'down' } },
  ],
  npcs: [
    // the Wardens' post: the sergeant on the step, Corin with his satchel
    { id: 'hollis', when: ['c5'], who: 'warden', x: 4, y: 6, dir: 'down', talk: [{ when: ['c5.done', 'c5.hollis.morning.1'], script: 'c5.hollis.again' }, { when: ['c5.done'], script: 'c5.hollis' }, { when: ['c5.stew', 'c5.hollis.1'], script: 'c5.hollis.night' }, { when: ['c5.hollis.1'], script: 'c5.hollis.again' }, { script: 'c5.hollis' }] },
    { id: 'corin.town', when: ['c5'], who: 'corin', x: 7, y: 7, dir: 'left', talk: [{ when: ['c5.done'], script: 'c5.corin.morning' }, { when: ['c5.stew', 'c5.corin.1'], script: 'c5.corin.night' }, { when: ['c5.corin.1'], script: 'c5.corin.again' }, { script: 'c5.corin' }] },
    // in front of the counting house door, until he's moved
    // (walked off down the street and back is a new visit: his first line for it again, not "Still here?")
    { id: 'doorguard', who: 'doorguard', x: 13, y: 6, dir: 'down', newVisitAfter: 3, when: ['!c5-counting-house.won'], talk: [{ when: ['c5-counting-house.lost'], script: 'c5.doorguard.again' }, { script: 'c5.doorguard' }] },
    { id: 'bryn', when: ['c5'], who: 'bryn', x: 22, y: 6, dir: 'down', talk: [{ when: ['c5.done', 'c5.bread.morning'], script: 'c5.bryn.morning.after' }, { when: ['c5.done'], script: 'c5.bryn' }, { when: ['c5.stew', 'c5.bread'], script: 'c5.bryn.night' }, { when: ['c5.bread'], script: 'c5.bryn.after' }, { script: 'c5.bryn' }] },
    { id: 'pim', when: ['c5'], who: 'pim', x: 18, y: 8, dir: 'left', wander: 2, keepOff: [[13, 6], [20, 11]], talk: [{ when: ['c5.done'], script: 'c5.pim.morning' }, { when: ['c5.stew', 'c5.pim.1'], script: 'c5.pim.night' }, { when: ['c5.pim.1'], script: 'c5.pim.again' }, { script: 'c5.pim' }] },
    // the market, through which Brannock went first and Loin after him
    { id: 'ned.town', when: ['c5'], who: 'ned', x: 6, y: 15, dir: 'up', talk: [{ when: ['c5.done', 'c5.pear'], script: 'c5.ned.morning' }, { when: ['c5.stew', 'c5.pear'], script: 'c5.ned.night' }, { when: ['c5.pear'], script: 'c5.ned.after' }, { script: 'c5.ned' }] },
    { id: 'ama.town', when: ['c5'], who: 'ama', x: 11, y: 15, dir: 'up', talk: [{ when: ['c5.done', 'c5.ama.1'], script: 'c5.ama.morning' }, { when: ['c5.stew', 'c5.ama.1'], script: 'c5.ama.night' }, { when: ['c5.ama.1'], script: 'c5.ama.again' }, { script: 'c5.ama' }] },
  ],
  // what the chase left on the square, until the morning
  decor: [
    // (the middle one in the gutter over a stall, not over the gap between two, where Gristle waits with it
    // behind his head)
    ...[[5, 14], [8, 12], [14, 16]].map(([x, y]) => ({ who: 'pears.gutter', x: x ?? 0, y: y ?? 0, when: ['c5', '!c5.done'] })),
    // (the bolt by Ama's stall she folds up by nightfall: on the board under her shutters, as her night line says)
    { who: 'cloth.trodden', x: 12, y: 14, when: ['c5', '!c5.stew'] },
    { who: 'cloth.trodden', x: 7, y: 17, when: ['c5', '!c5.done'] },
    // after the stew, the town shut up for the night as everyone's lines say: Ned's cart (the stall west of him) under
    // its sheet, the other stalls shuttered, the bakery's window dark (never lit with the rest: DARK_WINDOWS)
    ...[4, 5].map((x) => ({ who: 'stall.sheeted', x, y: 13, when: NIGHT_IN_TOWN })),
    ...[8, 9, 12, 13].map((x) => ({ who: 'stall.shut', x, y: 13, when: NIGHT_IN_TOWN })),
    { who: 'window.dark', x: 21, y: 5, when: NIGHT_IN_TOWN },
    // the door guard's hat, left on the bit of wall where he sat once he's gone (c5.doorguard.left), until the morning:
    // on the seat he took (c5.doorguard.seat.<x>), or by the door on a save from before the seats were kept
    // (in the way, as the ledger heaps are: lying at the wall's foot on its tile, and nobody stands on it,
    // so nobody is ever seen wearing it; it lies flat, so nobody steps aside for it either: LOW_DECOR)
    ...HAT_SPOTS.map(([x, when]) => ({ who: 'hat.dropped', x, y: 6, block: true, when })),
  ],
  triggers: [
    // the road on east goes up the Sawtooth: Chapter 6
    ...[9, 10].flatMap((y) => [
      { x: 33, y, script: 'c5.east.later', when: ['c5.done'] },
      { x: 33, y, script: 'c5.east.dusk', when: ['c5.ledgers', '!c5.done'] },
      { x: 33, y, script: 'c5.east', when: ['!c5.ledgers'] },
    ]),
  ],
  things: [
    { x: 8, y: 6, talk: [{ when: ['c5.done'], script: 'c5.post.sign.morning' }, { script: 'c5.post.sign' }] },
    { x: 32, y: 6, talk: [{ script: 'c5.inn.sign' }] },
    { x: 15, y: 6, talk: [{ script: 'c5.counting.sign' }] },
    { x: 6, y: 5, talk: [{ when: ['c5.done'], script: 'c5.post.door.morning' }, { script: 'c5.post.door' }] },
    { x: 23, y: 5, talk: [{ when: ['c5.done'], script: 'c5.bakery.door.morning' }, { when: ['c5.stew'], script: 'c5.bakery.door.stew' }, { when: ['c5.bread'], script: 'c5.bakery.door.bread' }, { script: 'c5.bakery.door' }] },
    { x: 9, y: 17, talk: [{ script: 'c5.trough' }] },
    // each house's windows their own line (the Wardens' post, the counting house, the bakery, the Toll Gate)
    ...([[3, 'c5.window'], [11, 'c5.window.counting'], [14, 'c5.window.counting'], [16, 'c5.window.counting'], [21, 'c5.window.bakery'], [27, 'c5.window.inn'], [31, 'c5.window.inn']] as const)
      .map(([x, script]) => ({ x, y: 5, talk: [{ when: ['c5.done'], script: 'c5.window.morning' }, ...(script === 'c5.window.counting' ? [{ when: ['c5.ledgers'], script: 'c5.window.counting.dusk' }] : []),
        ...(script === 'c5.window.bakery' ? [{ when: ['c5.stew'], script: 'c5.window.bakery.night' }] : []), { script }] })),
    ...[[4, 13], [5, 13], [8, 13], [9, 13], [12, 13], [13, 13]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c5.done'], script: 'c5.stall.morning' }, { when: ['c5.stew'], script: 'c5.stall.night' }, { script: 'c5.stall' }] })),
    // his hat, where it lies (over the window behind it, as the pears are over their stall)
    // (one thing a tile: looked at from below or along the wall)
    ...DOORGUARD_SEATS.map((x) => ({ x, y: 6, talk: HAT_SPOTS.filter(([at]) => at === x).map(([, when]) => ({ when, script: 'c5.hat' })) })),
  ],
}

/* ---------- the counting house ---------- */
const counting = new Painter(16, 10, '.')
  .rect(0, 0, 16, 1, '#').rect(0, 0, 1, 10, '#').rect(15, 0, 1, 10, '#').rect(0, 9, 16, 1, '#')
  .set(4, 0, 'w').set(11, 0, 'w')
  // four bays of ledgers, each with an upright at its end and its name on a brass plate (SHELVES)
  .rect(2, 1, 12, 1, 'L').set(2, 1, 'K').set(5, 1, 'K').set(8, 1, 'K').set(11, 1, 'K').set(3, 1, 'P').set(6, 1, 'P').set(9, 1, 'P').set(12, 1, 'P')
  .rect(5, 4, 3, 1, 'T').set(14, 3, 'S').set(14, 4, 'S').rect(6, 6, 4, 2, 'r')
  .set(1, 6, 'x')
  .set(7, 9, 'D').set(8, 9, 'D')

export const COUNTING: GameMap = {
  id: 'bramblecross.counting',
  name: 'The counting house',
  indoors: true,
  rows: counting.rows(),
  legend: {
    '#': T('wall', false), w: T('window', false), '.': T('floor', true), r: T('rug', true), L: T('shelf', false), T: T('table', false),
    K: T('shelf.bay', false), P: T('shelf.plaque', false),
    c: T('chair', false), S: T('pigeonholes', false), x: T('strongbox', false), D: T('door', true),
  },
  warps: [
    // two steps out from the door, so Gristle comes out behind him and stands on the step, a length off, clear of the door
    // (the first time out after the door guard's beaten, a line closing his thread: he's gone from the step; never
    // the morning after, which a save from before the line came in could otherwise reach first)
    ...[7, 8].map((x) => ({ x, y: 9, to: { map: 'bramblecross.town', x: 13, y: 8, dir: 'down' as const }, arrive: { script: 'c5.doorguard.gone', when: ['c5-counting-house.won', '!c5.doorguard.gone', '!c5.done'] } })),
  ],
  npcs: [
    // sat at his desk on his stool, the pen still in his hand, finishing his line: talked to across the desk
    { id: 'fell', who: 'fell', x: 6, y: 3, dir: 'down', keepsFacing: true, across: true, talk: [{ when: ['c5.done'], script: 'c5.fell.morning' }, { when: ['c5.stew'], script: 'c5.fell.bed' }, { when: ['c5.ledgers', 'c5.fell.after.1'], script: 'c5.fell.after.again' }, { when: ['c5.ledgers'], script: 'c5.fell.after' }, { when: ['c5.shelf.any'], script: 'c5.fell.again' }, { when: ['c5.fell.told'], script: 'c5.fell.shelves.again' }, { when: ['c5.fell'], script: 'c5.fell.shelves' }, { script: 'c5.fell' }] },
  ],
  things: [
    ...SHELVES.flatMap((s) => s.xs.map((x) => ({ x, y: 1, talk: [{ when: ['!c5.fell'], script: 'c5.fell' }, { when: ['c5.done'], script: 'c5.shelf.morning' }, { when: [s.flag], script: 'c5.shelf.done' }, { script: s.script }] }))),
    ...[5, 6, 7].map((x) => ({ x, y: 4, talk: [{ when: ['c5.done'], script: 'c5.desk.morning' }, { when: ['c5.ledgers'], script: 'c5.desk.after' }, { script: 'c5.desk' }] })),
    { x: 1, y: 6, talk: [{ when: ['c5.done'], script: 'c5.strongbox.morning' }, { when: ['c5.ledgers'], script: 'c5.strongbox.after' }, { script: 'c5.strongbox' }] },
    ...[3, 4].map((y) => ({ x: 14, y, talk: [{ when: ['c5.done'], script: 'c5.cabinet.morning' }, { when: ['c5.ledgers'], script: 'c5.cabinet.after' }, { script: 'c5.cabinet' }] })),
  ],
  decor: [
    // the desk Loin split; each shelf's ledgers on the floor in front of it once searched; the hour he tore the room
    // apart (the strongbox forced, ledgers everywhere); all put back by the morning
    // (a stool, no back: nothing over his head)
    { who: 'stool', x: 6, y: 3, dir: 'down', block: true },
    // (split at the blow; a save from before the blow's flag has it from the end of the scene)
    { who: 'desk.split', x: 6, y: 4, when: ['c5.desk.split'] },
    { who: 'desk.split', x: 6, y: 4, when: ['c5.fell', '!c5.desk.split'] },
    // (at the foot of the shelves, up against them, so Loin searching stands in front of the heap, never in it; and
    // gaps in the bay itself where its ledgers came out)
    // (the Pan's off its middle, which is over Fell's head at the desk)
    // (a row out from the shelves, never on the tiles in front of them where Loin reads and Gristle stands, and in the
    // way: nobody stands on a heap of ledgers)
    ...SHELVES.map((sh, i) => ({ who: ['ledgers.floor', 'ledgers.floor.2', 'ledgers.floor.3'][i % 3] ?? 'ledgers.floor', x: LEDGER_HEAPS[i] ?? sh.xs[1], y: 3, block: true, when: [sh.flag, '!c5.done'] })),
    ...SHELVES.flatMap((sh, i) => sh.xs.map((x, k) => ({ who: `shelf.gaps.${((i + k) % 3) + 1}`, x, y: 1, when: [sh.flag, '!c5.done'] }))),
    { who: 'strongbox.open', x: 1, y: 6, when: ['c5.ledgers', '!c5.done'] },
    ...([[3, 5, 'ledgers.floor.3'], [11, 6, 'ledgers.floor'], [12, 3, 'ledgers.floor.pile'], [4, 8, 'ledgers.floor.3'], [9, 7, 'ledgers.floor.pile']] as const)
      // (in the way, as the shelves' heaps are: nobody stands in the books; the two that were one small book, a pile
      // of them, so the tile they block looks taken)
      .map(([x, y, who]) => ({ who, x, y, dir: x % 2 ? 'right' as const : 'down' as const, block: true, when: ['c5.ledgers', '!c5.done'] })),
  ],
}

/* ---------- the Toll Gate ---------- */
const inn = new Painter(14, 9, '.')
  .rect(0, 0, 14, 1, '#').rect(0, 0, 1, 9, '#').rect(13, 0, 1, 9, '#').rect(0, 8, 14, 1, '#')
  .set(3, 0, 'w').set(10, 0, 'w')
  .set(6, 1, 's').set(7, 1, 's')
  // the bar, and its end up to the back wall, so behind it is Wenna's: she's talked to across it
  .rect(1, 3, 4, 1, 'T').set(4, 2, 'T').set(4, 1, 'T')
  .rect(6, 5, 2, 1, 'T').set(5, 5, 'c').set(8, 5, 'c')
  .set(12, 1, 'b').set(12, 2, 'b')
  .rect(9, 2, 2, 1, 'r')
  .set(6, 8, 'D').set(7, 8, 'D')

export const INN: GameMap = {
  id: 'bramblecross.inn',
  name: 'The Toll Gate',
  indoors: true,
  rows: inn.rows(),
  legend: {
    '#': T('wall', false), w: T('window', false), '.': T('floor', true), r: T('rug', true), s: T('stove', false), T: T('table', false),
    c: T('chair', false), b: T('bed', false), D: T('door', true),
  },
  warps: [
    // (two steps out, as from the counting house: Gristle stands in front of the door, never in it)
    { x: 6, y: 8, to: { map: 'bramblecross.town', x: 29, y: 8, dir: 'down' } },
    { x: 7, y: 8, to: { map: 'bramblecross.town', x: 29, y: 8, dir: 'down' } },
  ],
  npcs: [
    { id: 'wenna', who: 'wenna', x: 2, y: 2, dir: 'down', across: true, talk: [{ when: ['c5.done'], script: 'c5.wenna.morning' }, { when: ['c5.stew'], script: 'c5.wenna.after' }, { when: ['c5.ledgers'], script: 'c5.wenna.stew' }, { when: ['c5.wenna.1'], script: 'c5.wenna.again' }, { script: 'c5.wenna' }] },
    { id: 'jem', who: 'jem', x: 9, y: 4, dir: 'left', when: ['!c5.done'], talk: [{ when: ['c5.jem.1'], script: 'c5.jem.again' }, { script: 'c5.jem' }] },
  ],
  things: [
    ...[1, 2].map((y) => ({ x: 12, y, talk: [{ when: ['c5.done'], script: 'c5.bed.morning' }, { when: ['c5.stew'], script: 'c5.sleep' }, { when: ['c5.ledgers'], script: 'c5.bed.wenna' }, { script: 'c5.bed.notyet' }] })),
    ...[6, 7].map((x) => ({ x, y: 1, talk: [{ script: 'c5.hearth' }] })),
    ...[6, 7].map((x) => ({ x, y: 5, talk: [{ script: 'c5.inn.table' }] })),
    // the bar's end, up to the back wall (its front is Wenna's: she answers across it)
    ...[1, 2, 3].map((y) => ({ x: 4, y, talk: [{ script: 'c5.inn.bar' }] })),
    ...[3, 10].map((x) => ({ x, y: 0, talk: [{ when: ['c5.done'], script: 'c5.inn.window.morning' }, { when: ['c5.ledgers'], script: 'c5.inn.window' }, { script: 'c5.inn.window.day' }] })),
  ],
}

/* ---------- the river road and the ditch at the bottom of the hill ---------- */
const ditch = new Painter(24, 16, 'g')
  .rect(0, 0, 24, 1, 't').rect(0, 15, 24, 1, 't').rect(0, 0, 1, 16, 't').rect(23, 0, 1, 16, 't')
  .rect(19, 0, 4, 15, '~')
  // the road down the hill between its hedges, then out across the bottom to the ditch
  .rect(10, 1, 1, 8, 'h').rect(13, 1, 1, 8, 'h').rect(11, 0, 2, 12, 'p')
  .rect(8, 12, 8, 2, 'x')
  .set(3, 3, 't').set(6, 6, 't').set(2, 10, 't').set(16, 4, 't').set(17, 9, 't').set(4, 13, 't')
  .set(5, 2, 'F').set(15, 7, 'F').set(7, 11, 'F').set(17, 13, 'F')

export const DITCH: GameMap = {
  id: 'bramblecross.ditch',
  name: 'The river road',
  rows: ditch.rows(),
  legend: {
    g: T('grass', true), t: T('tree', false), p: T('path', true), h: T('hedge', false), '~': T('water', false), x: T('ditch', true), F: T('flowers', true),
  },
  warps: [
    // (three steps up the river road, so Gristle comes in behind him on it, clear of the screen's bottom edge)
    { x: 11, y: 0, to: { map: 'bramblecross.town', x: 20, y: 18, dir: 'up' } },
    { x: 12, y: 0, to: { map: 'bramblecross.town', x: 20, y: 18, dir: 'up' } },
  ],
  npcs: [
    { id: 'brannock.ditch', who: 'brannock.down.asleep', x: 12, y: 12, dir: 'down', keepsFacing: true, when: ['c5-brannock.won', '!c5.choice'], talk: [{ script: 'c5.ditch.brannock' }] },
    { id: 'gristle.ditch', who: 'gristle', x: 13, y: 12, dir: 'left', keepsFacing: true, when: ['c5-brannock.won', '!gristle'], talk: [{ when: ['c5.unclipped'], script: 'c5.gristle.stays' }, { script: 'c5.ditch.gristle' }] },
  ],
  decor: [{ who: 'bike.rider.down', x: 9, y: 12, dir: 'left', when: ['c5-brannock.won'], block: true, dy: 4 }],
  triggers: [
    // a mile up the road
    { x: 11, y: 3, script: 'c5.gristle.follows', when: ['c5.unclipped', '!gristle'] },
    { x: 12, y: 3, script: 'c5.gristle.follows', when: ['c5.unclipped', '!gristle'] },
  ],
  things: [
    { x: 9, y: 12, talk: [{ script: 'c5.ditch.bike' }] },
    ...[8, 10, 11, 12, 13, 14, 15].map((x) => ({ x, y: 13, talk: [{ script: 'c5.ditch.stones' }] })),
  ],
}

/* ---------- what Chapter 5 adds to the bridge ---------- */
const BEFORE_DOGS = ['c5', '!c5-toll-dogs.won']

export const CHAPTER5_ADDS: Readonly<Record<string, MapAdds>> = {
  'bramblecross.bridge': {
    npcs: [
      // Brannock's yard dogs, loose on the road where it comes down to the bridge
      { id: 'yarddog.1', who: 'yarddog', x: 6, y: 5, dir: 'left', when: BEFORE_DOGS, talk: [{ script: 'c5.dogs.look' }] },
      { id: 'yarddog.2', who: 'yarddog', x: 6, y: 6, dir: 'left', when: BEFORE_DOGS, talk: [{ script: 'c5.dogs.look' }] },
      // his two toll-riders, across the far end of the bridge, so nobody gets by without paying
      // one at the end of the bridge, one a length behind him on the road: never stacked into one two-headed rider
      { id: 'tollrider.1', who: 'tollrider', x: 13, y: 6, dir: 'left', when: ['c5', '!c5-toll-riders.won'], talk: [{ script: 'c5.tollrider' }] },
      { id: 'tollrider.2', who: 'tollrider', x: 14, y: 5, dir: 'left', when: ['c5', '!c5-toll-riders.won'], talk: [{ script: 'c5.tollrider' }] },
      // Quill, by the sign, writing it down
      { id: 'quill.c5', who: 'quill', x: 8, y: 4, dir: 'down', when: ['c5'], talk: [{ when: ['c5.done'], script: 'c5.quill.morning' }, { when: ['c5.quill.after.1'], script: 'c5.quill.after.again' }, { when: ['c5-brannock.won'], script: 'c5.quill.after' }, { when: ['c5.quill.1'], script: 'c5.quill.again' }, { script: 'c5.quill' }] },
    ],
    talk: {
      brannock: [{ when: ['c5', 'c5-toll-riders.won'], script: 'c5.brannock.again' }, { when: ['c5', 'c5.brannock.asked'], script: 'c5.brannock.asked' }, { when: ['c5'], script: 'c5.brannock' }],
      gristle: [{ when: ['c5'], script: 'c5.gristle.bridge' }],
    },
    hide: { brannock: ['!c5-brannock.won'], gristle: ['!c5-brannock.won'] },
    triggers: [
      // the dogs meet him wherever he comes down to the river
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((y) => ({ x: 4, y, script: 'c5.dogs', when: BEFORE_DOGS })),
      // not home: there's nothing there
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((y) => ({ x: 0, y, script: 'c5.west', when: ['c5'] })),
      // over the bridge, once it's his to cross; until then, not round Brannock (and never Act I's road on to Halden)
      { x: 23, y: 5, script: 'c5.to.town', when: ['c5-brannock.won'] },
      { x: 23, y: 6, script: 'c5.to.town', when: ['c5-brannock.won'] },
      ...[5, 6].flatMap((y) => [{ x: 13, y, script: 'c5.not.round', when: ['c5', '!c5-brannock.won'] }, { x: 23, y, script: 'c5.not.round', when: ['c5', '!c5-brannock.won'] }]),
      ...[4, 7, 9, 10].map((y) => ({ x: 23, y, script: 'c5.east.edge', when: ['c5'] })),
      { x: 17, y: 10, script: 'c5.south', when: ['c5'] },
    ],
    things: [
      { x: 7, y: 3, talk: [{ when: ['c5-brannock.won'], script: 'c5.sign.after' }, { when: ['c5'], script: 'c5.sign' }] },
      ...[16, 22].map((x) => ({ x, y: 3, talk: [{ when: ['c5', 'c5-brannock.won'], script: 'c5.market.window.after' }, { when: ['c5'], script: 'c5.market.window' }] })),
      ...[[19, 8], [20, 8], [22, 8], [23, 8], [19, 10], [20, 10]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c5', 'c5.done'], script: 'c5.stall.bridge.morning' }, { when: ['c5', 'c5-brannock.won'], script: 'c5.stall.bridge.after' }, { when: ['c5'], script: 'c5.stall.bridge' }] })),
    ],
  },
}

/* ---------- the scripts ---------- */
const ALL_SHELVES = SHELVES.map((s) => s.flag)

export const CHAPTER5_SCRIPTS: Readonly<Record<string, Script>> = {
  // from the end of Act I's card
  'c5.open': [
    { chapter: 5, title: 'The bridge' },
    { set: 'c5' },
    { warp: { map: 'bramblecross.bridge', x: 1, y: 5, dir: 'right' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'Eight days up the valley road and back down it, the long way round, sleeping in hedges. He hasn’t eaten properly since the barn, and he doesn’t notice.' },
    { narrate: 'Pip flew on ahead from the bridge the day he left, and was waiting for him at the top of the valley. She walks at his heel now, and won’t look at him. The field mouse hasn’t come out of the crate since Lowfield.' },
    { narrate: 'Bramblecross, on market day. The toll is still on the bridge. So is Brannock.' },
  ],
  'c5.west': [{ narrate: 'Back down the valley is Lowfield. There’s nothing there now but what he left in the top field.' }, { back: true }],
  'c5.east.edge': [{ narrate: 'Houses, and the backs of the market. The way into town is the road, over the bridge.' }, { back: true }],
  'c5.south': [{ narrate: 'The path down to the water. Loin isn’t here for the river.' }, { back: true }],
  'c5.not.round': [
    { narrate: 'Brannock lets the chain swing out across the planks in front of the wheel, and Gristle’s head comes up. Nobody crosses this bridge round Brannock. Through him, or not at all.' },
    { back: true },
  ],
  // (two steps in off the edge, so Gristle comes in behind him a length off, not at the screen's edge)
  'c5.to.town': [{ warp: { map: 'bramblecross.town', x: 3, y: 9, dir: 'right' } }],
  'c5.sign': [{ narrate: 'BRAMBLECROSS. BRIDGE TOLL BY ORDER OF THE FAMILY. Somebody’s word under it, the one Marjoram would clip you for, has been painted over. Someone’s painted it back.' }],
  'c5.sign.after': [{ narrate: 'BRIDGE TOLL BY ORDER OF THE FAMILY. Quill has drawn a line through TOLL in ink, very neatly, with a ruler.' }],
  'c5.market.window': [{ narrate: 'Shutters, Family gold. Everybody behind them is watching the bridge.' }],
  'c5.stall.bridge': [{ narrate: 'Nobody’s selling. Everybody on the market side has found a reason to stand still and look at the bridge.' }],
  'c5.stall.bridge.after': [{ narrate: 'Somebody’s selling again. Nobody’s charging a toll to get to them. People keep stopping on the planks, just to stand there.' }],
  'c5.stall.bridge.morning': [{ narrate: 'Market’s up early. Half of it is talking about the bridge, and stops when it sees who’s come back over it.' }],
  'c5.market.window.after': [{ narrate: 'The shutters are open again. The faces behind them are watching Loin now, not the bridge.' }],

  /* the dogs */
  'c5.dogs': [
    { if: ['c5-toll-dogs.lost'], then: [
      { narrate: 'The dogs are back across the road, sitting, as if nothing happened.' },
    ], else: [{ if: ['c5.dogs.met'], then: [
      { narrate: 'The dogs are still across the road, shoulder to shoulder, where they were. They haven’t moved an inch.' },
    ], else: [
      { narrate: 'Two of Brannock’s yard dogs come off the river bank and plant themselves across the road, shoulder to shoulder, hackles up. They don’t bark. They’ve been taught not to.' },
      { narrate: 'Brindle, heavy in the jaw, a ring of brass on each collar. Family dogs.' },
      { say: 'pip', text: '...', mood: 0 },
      { set: 'c5.dogs.met' },
    ] }] },
    { narrate: 'Yard dogs are sprinters: all teeth, then nothing left. Pip and the mouse spin, and a spinner goes round a sprinter. Let them blow up, then hit.' },
    { choice: ['Send your pets in', 'Back off'], then: [
      [{ run: 'c5.dogs.go' }],
      [{ narrate: 'The dogs watch him go back up the road. They don’t follow. They don’t need to.' }, { back: true }],
    ] },
  ],
  'c5.dogs.go': [{ checkpoint: true }, { fight: 'c5-toll-dogs', phase: 1 }],
  'c5.dogs.look': [{ narrate: 'Brindle, heavy in the jaw, a ring of brass on each collar. Family dogs.' }],
  'c5-toll-dogs.after': [
    { if: ['c5-toll-dogs.won'], then: [
      { narrate: 'The first dog goes off up the bank with its tail between its legs. The second thinks better of it, and goes the other way.' },
      { walk: 'yarddog.1', path: ['up', 'up', 'up', 'up'], together: true, off: true },
      { walk: 'yarddog.2', path: ['down', 'down', 'down', 'down', 'down'], off: true },
      { narrate: 'Pip and the field mouse go up a level each.' },
      { say: 'brannock', text: 'Oi. OI. Those are my dogs.', mood: 1 },
    ], else: [
      { narrate: 'The dogs run Pip into the hedge and the mouse back into the crate, and trot back to their places in the road.' },
      { narrate: 'Up on the bridge Brannock is laughing. You can try again.' },
      { back: true },
    ] },
  ],

  /* Quill */
  'c5.quill': [
    { say: 'quill', text: 'Loin? From Lowfield? We heard. I’m so... we all heard.', mood: 0 },
    { if: ['c5-brannock.p1.won'], then: [
      { say: 'quill', text: 'Don’t. I saw Gristle go down, and it doesn’t matter. He’s still got the Family behind him.', mood: 0 },
    ], else: [{ if: ['c5-toll-riders.won'], then: [
      { say: 'quill', text: 'Don’t. I saw the riders go in the river, and it doesn’t matter. He’s still got Gristle, and he’s got the Family behind him.', mood: 0 },
    ], else: [{ if: ['c5-toll-dogs.won'], then: [
      { say: 'quill', text: 'Don’t. Whatever you’re going to do. The dogs were the easy part. He’s got the riders, and he’s got the Family behind him.', mood: 0 },
    ], else: [
      { say: 'quill', text: 'Don’t. Whatever you’re going to do. He’s got the riders and the dogs and he’s got the Family behind him.', mood: 0 },
    ] }] }] },
    { say: 'loin', text: 'Write it down.' },
    { set: 'c5.quill.1' },
  ],
  'c5.quill.again': [{ narrate: 'Quill opens his book, and looks at the page, and doesn’t write anything. His hand’s shaking.' }],
  'c5.quill.after': [
    { say: 'quill', text: 'I wrote it all down. The bridge, the market, the road. Every word.', mood: 0 },
    { say: 'quill', text: 'I’m not going to send it anywhere.', mood: 0 },
    { set: 'c5.quill.after.1' },
  ],
  'c5.quill.morning': [{ narrate: 'Quill’s book is shut, and tied with string. He nods at the bridge, at the people crossing it and nobody taking their pennies.' }],
  'c5.quill.morning.twice': [{ narrate: 'Quill has put his pencil behind his ear, and leaves it there.' }],
  'c5.quill.after.again': [{ narrate: 'Quill has torn the pages out of his book and is folding them very small, as if small enough would make them go away.' }],

  /* the bridge */
  'c5.tollrider': [
    { if: ['c5.tollrider.1'], then: [
      { narrate: 'The toll-rider taps the chain wrapped round his bars, and nods at Brannock. He’s said it once.' },
    ], else: [{ say: 'tollrider', text: 'Penny a wheel. Pay the man, or turn round.', mood: 0 }, { set: 'c5.tollrider.1' }] },
  ],
  'c5.gristle.bridge': [
    { if: ['c5-brannock.p1.won'], then: [
      { narrate: 'Gristle is back up on the end of his chain, slower about it than he was. He isn’t looking at Loin’s face. He’s looking at the mark on his shoulder.' },
    ], else: [
      { narrate: 'Gristle is standing up on the end of his chain. He isn’t looking at Loin’s face. He’s looking at the mark on his shoulder.' },
    ] },
    { say: 'gristle', text: '...', mood: 2 },
  ],
  // talked to again on the same visit
  'c5.gristle.bridge.twice': [
    { if: ['c5-brannock.p1.won'], then: [
      { narrate: 'Gristle hasn’t moved, except to breathe, and that’s slower than it was. His eyes haven’t moved either.' },
    ], else: [
      { narrate: 'Gristle hasn’t moved. His eyes haven’t moved either. The chain hasn’t gone slack once.' },
    ] },
  ],
  'c5.brannock': [
    { say: 'brannock', text: 'Toll. Penny a wheel, and you’ve got two.', mood: 0 },
    { say: 'brannock', text: 'Christ, look at the state of you. Where’d you sleep, a ditch?', mood: 2 },
    { narrate: 'Loin doesn’t answer. He doesn’t get off the bike. He’s looking at the chain in Brannock’s fist.' },
    { set: 'c5.brannock.asked' },
    { run: 'c5.brannock.choice' },
  ],
  'c5.brannock.asked': [{ say: 'brannock', text: 'You again. It’s two pennies now, like I said. Two, or piss off back where you came from.', mood: 0 }, { set: 'c5.brannock.two' }, { run: 'c5.brannock.choice' }],
  'c5.brannock.choice': [
    { choice: ['Go through him (his toll-riders, then Gristle, then Brannock himself, live on the bike)', 'Not yet'], then: [
      [
        { say: 'brannock', text: 'Lads.', mood: 1 },
        // he comes at Loin wherever Loin stands: up the planks to his face from below, or beside him on the lower lane
        // (beside him on the lower lane, a length to his left, never in front of him or under Brannock)
        { walk: 'tollrider.1', to: [[9, 6], [10, 6], [11, 6], [12, 6]], together: true, toward: 'loin' },
        { wait: 0.4, walks: true },
        { run: 'c5.riders.go' },
      ],
      [{ if: ['c5.brannock.two'], then: [
        { say: 'brannock', text: 'Thought not. Two pennies. It won’t be cheaper tomorrow.', mood: 2 },
      ], else: [
        { say: 'brannock', text: 'Thought not. Next time it’s two.', mood: 2 },
        { set: 'c5.brannock.two' },
      ] }],
    ] },
  ],
  'c5.riders.go': [
    { checkpoint: true },
    { narrate: 'The first toll-rider comes at him off the bridge, standing on the pedals, laughing.' },
    { fight: 'c5-toll-riders', phase: 2 },
  ],
  'c5-toll-riders.after': [
    { if: ['c5-toll-riders.won'], then: [
      { narrate: 'The first one goes off the end of the bridge and down the bank into the river, bike and all. The second remembers he’s needed at home.' },
      { walk: 'tollrider.2', path: ['right', 'right', 'right', 'right', 'right'], together: true, off: true },
      { walk: 'tollrider.1', to: [[13, 7]], path: ['down', 'down'], off: true },
      { say: 'brannock', text: '...Right.', mood: 1 },
      { narrate: 'Brannock lets the chain out to its full length.' },
      { run: 'c5.gristle.in' },
    ], else: [
      { narrate: 'They put him on the planks of the bridge and stand on his hands for a bit. Brannock doesn’t even get up.' },
      { say: 'brannock', text: 'Two pennies, next time.', mood: 2 },
      { set: 'c5.brannock.two' },
      // and the rider goes back to his place at the end of the bridge
      { walk: 'tollrider.1', to: [[13, 6]] },
      { face: 'tollrider.1', dir: 'left' },
      { narrate: 'You can go again. They aren’t going anywhere. Neither is he.' },
    ] },
  ],
  'c5.gristle.in': [
    { checkpoint: true },
    { narrate: 'Gristle comes off the bridge at your pets with his head down. He doesn’t make a sound.' },
    { narrate: 'A razorback climbs: he digs in and grinds, and a spinner just glances off him. Push on is Diesel, and Diesel wears a climber down.' },
    { fight: 'c5-brannock', phase: 1 },
  ],
  'c5-brannock.p1': [
    { if: ['c5-brannock.p1.won'], then: [
      { narrate: 'Gristle goes down on the planks and stays down, breathing hard. He looks up at Brannock as if he’s waiting to be told what for.' },
    ], else: [
      { narrate: 'Gristle stands over your pets until they stop moving, then goes back to Brannock’s boot. He’ll be at his wheel.' },
    ] },
    { say: 'brannock', text: 'Go on, then, bean boy. Catch me.', mood: 2 },
    { narrate: 'Brannock gets on his bike. He goes hard at once, three times, trying to break you early. Then he sits on your wheel and talks.' },
    { fight: 'c5-brannock', phase: 2 },
  ],
  'c5.brannock.again': [
    { say: 'brannock', text: 'Back for more? It’s two pennies now. Three for the pigeon.', mood: 2 },
    { choice: ['Go again (Brannock, live on the bike)', 'Not yet'], then: [
      [{ narrate: 'Brannock gets on his bike, grinning.' }, { fight: 'c5-brannock', phase: 2 }],
      [{ say: 'brannock', text: 'Take your time. I’m not going anywhere.', mood: 0 }],
    ] },
  ],
  'c5-brannock.after': [
    { if: ['c5-brannock.won'], then: [
      { narrate: 'He can’t hold it. Loin chases him off the bridge and through the market, through Ned’s pears and Ama’s bolts of cloth, up the river road past the last houses, and down the other side.' },
      { narrate: 'At the bottom of the hill Brannock looks back once, and Loin’s there, on his wheel, where he’s been the whole way.' },
      { narrate: 'Brannock goes into the ditch with his bike on top of him.' },
      { fade: 'out' },
      { warp: { map: 'bramblecross.ditch', x: 12, y: 11, dir: 'down' } },
      { run: 'c5.ditch' },
    ], else: [
      // (out of the fight to black, and in on the road where he lands, so the line is said over what it says)
      { fade: 'out' },
      { warp: { map: 'bramblecross.bridge', x: 7, y: 6, dir: 'right' } },
      { fade: 'in' },
      { narrate: 'He drops Loin in the road at the foot of the bridge and freewheels back up onto the planks, laughing, and takes a penny off a woman with a goose while Loin’s still getting his breath.' },
      { say: 'brannock', text: 'Toll’s gone up.', mood: 2 },
      { if: ['c5-brannock.p1.won'], then: [
        { narrate: 'He’s back on the bridge. So is Gristle, up on his feet again. You can go again.' },
      ], else: [
        { narrate: 'He’s back on the bridge, with Gristle at his boot. You can go again.' },
      ] },
    ] },
  ],

  /* the ditch */
  'c5.ditch': [
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'Loin gets off his bike.' },
    { narrate: 'He doesn’t remember deciding to. He remembers the stones, and the noise, and that he doesn’t stop when Brannock starts screaming.' },
    { narrate: 'He breaks Brannock’s hands on the stones, the right and then the left, so he’ll never hold a toll chain again.' },
    { say: 'brannock.down', text: 'You mad little bastard. You mad little fucking...', mood: 1 },
    { say: 'brannock.down', text: 'What did I do? What the fuck did I DO?', mood: 1 },
    { say: 'loin', text: 'Lowfield.', mood: 2 },
    { say: 'brannock.down', text: 'What? The beans? The bean farm? I took a penny off you! I took a fucking PENNY off you!', mood: 2 },
    { narrate: 'He’s crying. He’s never heard of it. He says so, over and over, and Loin watches him cry and doesn’t believe a word of it.' },
    { run: 'c5.ditch.gristle' },
  ],
  'c5.ditch.gristle': [
    { narrate: 'Gristle has come down into the ditch. He stands over his master for a long moment.' },
    { narrate: 'Then he looks at Loin.' },
    { say: 'gristle', text: '...', mood: 1 },
    { narrate: 'The chain runs from his collar to Brannock’s belt. Four years of it. Loin unclips it, and lets it drop in the water.' },
    { set: 'c5.unclipped' },
    { narrate: 'Gristle doesn’t move.' },
    { run: 'c5.ditch.choice' },
  ],
  'c5.ditch.brannock': [{ run: 'c5.ditch.choice' }],
  'c5.ditch.choice': [
    // the three of them framed to the left of the answers' box, above the question's
    { camera: 'brannock.ditch+gristle.ditch' },
    { narrate: 'Nobody on this road is going to stop him. Up the hill to the Wardens, or let him go, or finish it here.' },
    { choice: [
      'The Wardens. He lives.',
      'Let him go. He lives.',
      'Finish him. He dies.',
    ], cancel: null, then: [
      [
        { set: 'c5.choice' }, { set: 'c5.brannock.wardens' },
        { narrate: 'Corin Vale, the Wardens’ post rider, comes down the river road on his round twenty minutes later and finds the two of them.' },
        { narrate: 'He looks at Brannock’s hands for a long time. Then he puts him across his saddle and walks him up the hill to the post, and doesn’t ask Loin a single question.' },
        { fade: 'out' }, { leave: 'brannock.ditch' }, { fade: 'in' },
      ],
      [
        { set: 'c5.choice' }, { set: 'c5.brannock.free' },
        { narrate: 'Loin lets him go. Brannock gets up onto his knees, his hands held to his chest like two dead birds, and goes off along the river on foot, the long way, away from Bramblecross.' },
        { narrate: 'He doesn’t look back. Nobody in the valley will ever pay him a toll again.' },
        { fade: 'out' }, { leave: 'brannock.ditch' }, { fade: 'in' },
      ],
      [
        { set: 'c5.choice' }, { set: 'c5.brannock.dead' },
        { narrate: 'Loin finishes it. It doesn’t take long, and it isn’t clean, and Gristle watches all of it.' },
        { narrate: 'He rolls the body into the river, and the current takes it round the bend.' },
        { narrate: 'The river can have what’s left. He hears himself think it before he knows he’s going to. He’s heard someone say it before.' },
        { fade: 'out' }, { leave: 'brannock.ditch' }, { fade: 'in' },
      ],
    ] },
    { camera: null },
    { narrate: 'Loin learns The Ditch and Toll Chain.' },
    { narrate: 'Gristle is still standing in the ditch when Loin turns for the road. He doesn’t follow.' },
  ],
  'c5.gristle.stays': [{ narrate: 'Gristle looks at the water where the chain went in. He doesn’t look up.' }, { say: 'gristle', text: '...', mood: 1 }],
  'c5.gristle.stays.twice': [{ narrate: 'Gristle is still watching the water. The water isn’t doing anything.' }],
  'c5.ditch.bike': [{ narrate: 'Brannock’s bike, in the ditch, its front wheel folded in half. Family black. Gold on the head tube, where the paint isn’t scraped off.' }],
  'c5.ditch.stones': [{ narrate: 'Stones. Some of them are darker than the others.' }],
  'c5.gristle.follows': [
    { narrate: 'A mile up the road, there’s a sound behind him. Hooves on the stones, not hurrying.' },
    // up the road from the ditch into sight, to a couple of lengths back, and Loin turns round to him
    { walk: 'gristle.ditch', to: [[11, 5], [12, 5]], toward: 'loin' },
    { narrate: 'Gristle. He stops when Loin stops, a few lengths back, and looks at him as if Loin’s the one who’s late.' },
    { say: 'gristle', text: '...', mood: 1 },
    { set: 'gristle' },
    { narrate: 'Gristle walks with you now. Nobody told him to. Pip gets up on Loin’s shoulder, as far from him as she can get, and stays there.' },
  ],
  // (talked to close, he takes a length back as the line ends; at his length, he stays where he is)
  'c5.gristle.with': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle keeps a length back from Loin wherever there’s room for one, and takes it back whenever Loin closes it. When Loin stops, he stops. He hasn’t taken his eyes off the brand.' }, { set: 'c5.gristle.with.1' }],
  'c5.gristle.with.again': [{ narrate: 'Gristle looks at the brand. Then at Loin. Then at the brand.' }],
  'c5.gristle.with.again.twice': [{ narrate: 'Gristle glances back the way they came, the way he used to watch the bridge for Brannock. Nobody back there is Brannock.' }],
  // (he followed Loin in and stood through the search: nothing about being away, nor a door he isn't at)
  'c5.gristle.with.after': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle stood through the whole hour and never once looked at a ledger. He’s looking at the brand again, and keeping his length back where he can.' }],
  'c5.gristle.with.after.twice': [{ narrate: 'Gristle sniffs at the ink on Loin’s hands, and sneezes, and goes back to watching the brand.' }],
  // (wherever Loin talks to him, the Toll Gate's taproom or the street in the dark: he keeps Loin and whatever's coming
  // both in sight)
  'c5.gristle.with.stew': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle hasn’t touched the turnips. Wherever Loin stops, Gristle stops where he can see Loin and whatever might be coming at once, and keeps a length back where there’s room, to keep it so.' }],
  'c5.gristle.with.stew.twice': [{ narrate: 'Gristle’s eyes go to the nearest shadow, then the brand, then the shadow again.' }],
  'c5.gristle.with.morning': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle was awake before Loin, and if he slept at all he did it on his feet, facing the door. He keeps his length back, where there’s room, and waits to see which way Loin goes.' }],
  'c5.gristle.with.morning.twice': [{ narrate: 'Gristle yawns, all tusks, and pretends he didn’t.' }],
  'c5.pip.after': [{ say: 'pip', text: '...', mood: 0 }, { narrate: 'Pip won’t look at the ditch. She looks at you instead, the way she looks at a cat.' }],
  'c5.pip': [{ say: 'pip', text: '...', mood: 0 }, { narrate: 'Pip looks at you, then at the bridge, then at you. She’s not going to tell you not to.' }],

  /* the town */
  'c5.east': [{ narrate: 'The road out east, up toward the Sawtooth. Not yet. Whatever’s in the counting house first.' }, { back: true }],
  'c5.east.dusk': [{ narrate: 'The Sawtooth road, going up into the dark. Not tonight. Fell said bed, and for once Loin’s legs agree with somebody.' }, { back: true }],
  // the Sawtooth road: Chapter 6 the first time, then just the way out of town
  'c5.east.later': [{ if: ['c6'], then: [{ run: 'c6.into' }], else: [{ run: 'c6.open' }] }],
  'c5.post.sign': [{ narrate: 'THE WARDENS’ POST, BRAMBLECROSS. Under it, in chalk: CLOSED FOR DINNER. Under that, older chalk: CLOSED.' }],
  'c5.counting.sign': [{ narrate: 'THE FAMILY. COUNTING HOUSE. Under it their seal, in gold leaf: a hog in a ring, his tail curled round inside it. Somebody has spat on it, and somebody has wiped it off.' }],
  'c5.inn.sign': [{ narrate: 'THE TOLL GATE. ROOMS. STEW. A painted bridge, a painted gate across it, and a painted hog in Family gold with his hand out.' }],
  'c5.post.door': [{ narrate: 'Locked. There’s a bell. There’s a note on the bell: DO NOT RING.' }],
  'c5.post.sign.morning': [{ narrate: 'THE WARDENS’ POST, BRAMBLECROSS. FOR DINNER has been rubbed out since last night. The older chalk is still there: CLOSED.' }],
  'c5.post.door.morning': [{ narrate: 'Still locked. The note’s gone off the bell, and somebody has tied the clapper up with string instead.' }],
  'c5.bakery.door': [{ narrate: 'Warm through the wood. Loin’s stomach turns over at the smell, hard enough to hurt.' }],
  'c5.bakery.door.bread': [{ narrate: 'Warm through the wood. Loin’s stomach still turns over at the smell. Half a loaf hasn’t touched eight days.' }],
  'c5.bakery.door.stew': [{ narrate: 'Shut for the night, the ovens banked, still warm through the wood. Three bowls of turnip in him, and Loin’s stomach still sits up at the smell.' }],
  'c5.bakery.door.morning': [{ narrate: 'Warm through the wood, and the smell of the next batch. For the first time in nine days, Loin’s stomach doesn’t say anything about it.' }],
  'c5.trough': [{ narrate: 'A horse trough. Loin puts his whole head in it, and keeps it there until he has to come up.' }],
  'c5.window': [{ narrate: 'Faces, and then no faces, as the shutters go to. Bramblecross has seen what came over the bridge.' }],
  'c5.window.counting.dusk': [{ narrate: 'One lamp lit. Ledgers all over the floor, and in the middle of them a small man at his desk, writing, as if they were on the shelves.' }],
  'c5.window.counting': [{ narrate: 'Ledgers floor to ceiling, and a small man at a desk with his head down, writing. He doesn’t look up at the window.' }],
  'c5.window.bakery': [{ narrate: 'Racks of loaves, and a floury handprint on the glass where somebody leaned to watch the bridge.' }],
  'c5.window.bakery.night': [{ narrate: 'Dark. The racks are empty. The handprint’s still on the glass.' }],
  'c5.window.inn': [{ narrate: 'The Toll Gate’s taproom. A fire, a few backs, and every one of them was turned to the window a moment ago.' }],
  'c5.window.morning': [{ narrate: 'Morning. People going about their business, and all of them doing it a long way from Loin.' }],
  'c5.stall.morning': [{ narrate: 'Swept, and set out again. Fresh pears, and a new bolt of blue cloth, folded. Nobody says a word about yesterday.' }],
  'c5.stall.night': [{ narrate: 'Shuttered for the night, and a sheet roped over Ned’s cart. The pears in the gutter are still in the gutter.' }],
  'c5.stall': [{ narrate: 'Pears in the gutter, a bolt of blue cloth trodden flat. The stalls Brannock went through, and then Loin.' }],
  'c5.hollis': [
    // (the morning's news, whether or not Loin asked him the day before)
    { if: ['c5.brannock.wardens', 'c5.done'], then: [
      { say: 'warden', text: 'Brannock’s still in the back. The doctor’s been. He’ll not hold a cup again, never mind a chain.', mood: 0 },
      { say: 'warden', text: 'He fell off his bike. It’s in the book now, so that’s what happened.', mood: 0 },
    ], else: [{ if: ['c5.brannock.wardens'], then: [
      { say: 'warden', text: 'Corin brought Brannock up across his saddle. He’s in the back, and he’s not holding anything with those hands again.', mood: 0 },
      { say: 'warden', text: 'I’ve written down that he fell off his bike. I’ve not written down where you were.', mood: 0 },
    ], else: [{ if: ['c5.brannock.dead'], then: [
      { if: ['c5.done'], then: [
        { say: 'warden', text: 'Post’s shut. A lad from the bend says the river had something in it yesterday afternoon. There’s men out in a boat now. I’ve not been down to look.', mood: 0 },
      ], else: [
        { say: 'warden', text: 'Post’s shut. A lad from the bend says the river had something in it this afternoon. I’ve not been down to look.', mood: 0 },
      ] },
    ], else: [{ if: ['c5.brannock.free'], then: [
      { if: ['c5.done'], then: [
        { say: 'warden', text: 'Post’s shut. Brannock was seen on the river path at first light, on foot, a long way off and going further, holding his hands like that. Nobody stopped him.', mood: 0 },
      ], else: [
        { say: 'warden', text: 'Post’s shut. A lad saw Brannock on the river path an hour since, on foot, going away from town, holding his hands like that. Nobody stopped him.', mood: 0 },
      ] },
    ], else: [
      { say: 'warden', text: 'Post’s shut to callers. Unless you’ve something to report.', mood: 0 },
    ] }] }] }] },
    // (asked once: met again in the morning, the news is all he has)
    { if: ['c5.hollis.1'], then: [], else: [
      { say: 'loin', text: 'Where were you? Midsummer. Where were the Wardens?' },
      { say: 'warden', text: 'Where we always are, son. Halden, mostly.', mood: 0 },
    ] },
    { set: 'c5.hollis.1' },
    { if: ['c5.done'], then: [{ set: 'c5.hollis.morning.1' }] },
  ],
  'c5.hollis.night': [{ narrate: 'Sergeant Hollis is locking up the post for the night. He tries the lock twice, and doesn’t look round.' }],
  'c5.hollis.night.twice': [{ narrate: 'Hollis puts the key in his pocket, takes it out to look at it, and puts it back.' }],
  'c5.hollis.again': [{ narrate: 'Sergeant Hollis looks at the brand on Loin’s shoulder, then at the counting house, and then at nothing at all.' }],
  'c5.corin': [
    { if: ['c5.brannock.wardens'], then: [
      { say: 'corin', text: 'He cried all the way up the hill. I didn’t ask you anything down there, and I’m not going to now.', mood: 0 },
    ] },
    { say: 'corin', text: 'Loin. I took a letter up to your farm, once. A big one, for Barnaby.', mood: 0 },
    { say: 'corin', text: 'I go past it twice a week. I don’t look any more.', mood: 0 },
    { set: 'c5.corin.1' },
  ],
  'c5.corin.night': [{ narrate: 'Corin has nowhere left to take his satchel tonight. He nods at Loin, once, and looks at the inn.' }],
  'c5.corin.night.twice': [{ narrate: 'Corin has started on the straps of his satchel again. It’s that or go home.' }],
  'c5.corin.again': [{ narrate: 'Corin is doing up the straps on his satchel, and undoing them, and doing them up again.' }],
  'c5.corin.morning': [
    { if: ['c5.corin.morning.1'], then: [
      { narrate: 'Corin is reading the address on a letter for the third time, so he doesn’t have to watch which way Loin goes.' },
    ], else: [
      { say: 'corin', text: 'Sawtooth road’s east. Steepest road in the valley. Go steady on the first mile. Everybody goes too hard on the first mile.', mood: 0 },
      { set: 'c5.corin.morning.1' },
    ] },
  ],
  'c5.doorguard': [
    { say: 'doorguard', text: 'Counting house. Family business. Hop it.', mood: 0 },
    { say: 'loin', text: 'It’s my business.' },
    { choice: ['Move him (the door guard, live on the bike)', 'Not yet'], then: [
      [{ run: 'c5.doorguard.go' }],
      [{ narrate: 'The door guard folds his arms. He has very large arms.' }],
    ] },
  ],
  // (after a loss: they've met, so no opener; going again, straight to it. Thrown into the street, Loin coming back up
  // is "Back already?", once a loss; walked off and back again later, a shorter line; asked again where he stands,
  // without going anywhere, "Still here?" (`.twice`))
  'c5.doorguard.again': [
    { if: ['c5.doorguard.back'], then: [
      { say: 'doorguard', text: 'You again.', mood: 0 },
      { choice: ['Move him (the door guard, live on the bike)', 'Not yet'], then: [
        [{ run: 'c5.doorguard.go.again' }],
        [{ narrate: 'The door guard settles his weight back against the door, and waits.' }],
      ] },
    ], else: [
      { say: 'doorguard', text: 'Back already? The street not to your liking?', mood: 0 },
      { set: 'c5.doorguard.back' },
      { choice: ['Move him (the door guard, live on the bike)', 'Not yet'], then: [
        [{ run: 'c5.doorguard.go.again' }],
        [{ narrate: 'The door guard folds his arms again. They haven’t got any smaller.' }],
      ] },
    ] },
  ],
  'c5.doorguard.again.twice': [
    { say: 'doorguard', text: 'Still here?', mood: 0 },
    { choice: ['Move him (the door guard, live on the bike)', 'Not yet'], then: [
      [{ run: 'c5.doorguard.go.again' }],
      [{ narrate: 'The door guard doesn’t bother unfolding his arms this time.' }],
    ] },
  ],
  'c5.hat': [{ narrate: 'His hat. He didn’t come back for it.' }],
  // the first time Loin comes back out after the hour: the step's empty
  'c5.doorguard.gone': [
    { set: 'c5.doorguard.gone' },
    // (a save from before the hat was left: it's there by the time the line points at the wall)
    { set: 'c5.doorguard.left' },
    { narrate: 'The bit of wall where the door guard sat is empty but for his hat. Wherever he went, he went slowly, one hand on the wall.' },
  ],
  'c5.doorguard.go.again': [
    { checkpoint: true },
    { narrate: 'The door guard rolls his shoulders, one and then the other, and comes down off the step.' },
    { fight: 'c5-counting-house', phase: 2 },
  ],
  // a reload mid-fight comes back to the door, not to the last map change
  'c5.doorguard.go': [
    { checkpoint: true },
    { say: 'doorguard', text: 'I saw what you did to Brannock’s lads. I’m not Brannock’s lads.', mood: 0 },
    { fight: 'c5-counting-house', phase: 2 },
  ],
  'c5-counting-house.after': [
    { if: ['c5-counting-house.won'], then: [
      // (off the step to a bit of wall with nobody a tile off it, sat, before the line says so: two along to the left
      // when that's clear, else along the wall the other way; round Loin and Gristle, never through them)
      { walk: 'doorguard', to: DOORGUARD_SEATS.map((x) => [x, 6] as const), apart: true, marks: 'c5.doorguard.seat' },
      { face: 'doorguard', dir: 'down' },
      { look: 'doorguard', as: 'doorguard.sat' },
      { narrate: 'The door guard sits down against the wall, holding his ribs, and decides the books can look after themselves.' },
      { fade: 'out' },
      { leave: 'doorguard' },
      { set: 'c5.doorguard.left' },
      { warp: { map: 'bramblecross.counting', x: 7, y: 6, dir: 'up' } },
      { fade: 'in' },
      { run: 'c5.fell' },
    ], else: [
      // (out on the road below the step, looking back up at the door, Gristle coming after him; the line over it)
      { fade: 'out' },
      { warp: { map: 'bramblecross.town', x: 13, y: 9, dir: 'up' } },
      { fade: 'in' },
      { unset: 'c5.doorguard.back' },
      { narrate: 'He takes Loin by the back of the neck and the seat of his shorts and throws him into the street.' },
      { say: 'doorguard', text: 'Hop. It.', mood: 0 },
      { narrate: 'You can go again. He isn’t going anywhere.' },
    ] },
  ],
  'c5.bryn': [
    { if: ['c5.done'], then: [
      { if: ['c5.bread.night'], then: [
        { say: 'bryn', text: 'Ate the cold one already, I’ll bet. Here, this one’s still hot.', mood: 0 },
      ], else: [
        { say: 'bryn', text: 'Heard you ate Wenna out of turnips last night. Take this for the road anyway.', mood: 0 },
      ] },
      { say: 'loin', text: 'The Sawtooth.' },
      { say: 'bryn', text: 'Then you’ll want two. Pay me when you’re... when you’re back.', mood: 0 },
      { narrate: 'Two loaves, still hot. Loin puts them in the crate. The field mouse is into the first one before the lid’s shut.' },
      { set: 'c5.bread.morning' },
    ], else: [{ if: ['c5.stew'], then: [
      // (first met after the stew, out on her step while the ovens cool)
      { say: 'bryn', text: 'Wenna’s turnips, was it? Here. Something for the morning.', mood: 0 },
      { say: 'loin', text: 'I’ve eaten.' },
      { say: 'bryn', text: 'No, take it. Pay me when you’re... when you’re better.', mood: 0 },
      { narrate: 'The last loaf of the day, gone cold. Loin puts it in the crate. The field mouse is into it before the lid’s shut.' },
      { set: 'c5.bread.night' },
    ], else: [
      { say: 'bryn', text: 'You look like you’ve not eaten in a week.', mood: 0 },
      { say: 'loin', text: 'Eight days.' },
      { say: 'bryn', text: 'Then that’s yours. No, take it. Pay me when you’re... when you’re better.', mood: 0 },
      { narrate: 'A loaf, still hot. Loin eats half of it standing in the street and puts the other half in the crate. The field mouse comes out for it. It’s the first time in eight days.' },
    ] }] },
    { set: 'c5.bread' },
  ],
  'c5.bryn.night': [{ narrate: 'Bryn is out on her step while the ovens cool, a shawl round her, and pretends not to see Loin’s still up.' }],
  'c5.bryn.night.twice': [{ narrate: 'Bryn tucks the shawl tighter and says, to the street, that some people need their sleep.' }],
  'c5.bryn.after': [{ say: 'bryn', text: 'Don’t thank me. Just don’t make a mess of my shop.', mood: 0 }],
  'c5.bryn.morning.after': [{ say: 'bryn', text: 'Go on, while they’re hot. And go steady on that mountain. I want paying.', mood: 0 }],
  'c5.pim': [
    { if: ['c5.brannock.dead'], then: [
      { say: 'pim', text: 'Is it true about Brannock? Everyone’s saying. Is he really... is he? Can I see your shoulder? Is that the Family’s?', mood: 0 },
    ], else: [
      { say: 'pim', text: 'Did you really do Brannock? Did you? Can I see your shoulder? Is that the Family’s?', mood: 0 },
    ] },
    { say: 'pim', text: 'My mam says if I talk to you she’ll skin me. MAM. I’m not talking to him.', mood: 0 },
    { set: 'c5.pim.1' },
  ],
  'c5.pim.morning': [{ narrate: 'Pim is on the step with a slice of bread, pretending not to be waiting for Loin to come by.' }],
  'c5.pim.morning.twice': [{ narrate: 'Pim takes a very big bite of his bread, so that nobody can expect him to say anything.' }],
  'c5.pim.night': [{ narrate: 'Pim should be in bed. He’s still out in the street, in case Loin does something else.' }],
  'c5.pim.night.twice': [{ narrate: 'From a window up the street, somebody calls Pim’s name in a voice that means it. Pim doesn’t move.' }],
  'c5.pim.again': [{ narrate: 'Pim has edged a bit nearer than he was, and is very busy looking at the sky.' }],
  'c5.ned': [
    { if: ['c5.done'], then: [
      { say: 'ned', text: 'You went through my pears yesterday. Through them. Every one.', mood: 0 },
    ], else: [
      { say: 'ned', text: 'You went through my pears. Through them. Every one.', mood: 0 },
    ] },
    { narrate: 'He looks at Loin properly, then, and stops being angry.' },
    { say: 'ned', text: 'Here. Go on. Don’t tell...', mood: 0 },
    { narrate: 'He stops. He knows who he was going to say. He gives Loin the pear anyway.' },
    { narrate: 'Loin eats it in four bites, standing up, the way Barnaby never let him.' },
    { set: 'c5.pear' },
  ],
  'c5.ned.morning': [{ narrate: 'Ned has a cart of new pears, and puts the best one on the end, where Loin will pass it. He doesn’t look up.' }],
  'c5.ned.morning.twice': [{ narrate: 'Ned turns the best pear so its good side faces the road.' }],
  'c5.ned.night': [{ narrate: 'Ned has roped a sheet over his cart for the night, and hasn’t gone home. The pears in the gutter are still in the gutter.' }],
  'c5.ned.night.twice': [{ narrate: 'Ned looks over at the knots on the sheet, as if the cart might go somewhere in the night.' }],
  'c5.ned.after': [{ narrate: 'Ned is picking pears out of the gutter, one at a time, and putting them back on the cart as if he could still sell them.' }],
  'c5.ama': [
    // (first met after the stew: her stall shut, the tape still round her neck)
    { if: ['c5.stew', '!c5.done'], then: [{ narrate: 'Ama’s stall is shuttered, but the tape is still round her neck. Habit.' }] },
    { say: 'ama', text: 'Arms out. No...', mood: 0 },
    { narrate: 'She stops with the tape in her hands. She’s looking at his shoulder.' },
    { say: 'ama', text: 'Who did that to you, love?', mood: 0 },
    { say: 'loin', text: 'You know who.' },
    { narrate: 'She opens her mouth, and closes it, and puts the tape away.' },
    { set: 'c5.ama.1' },
  ],
  'c5.ama.morning': [{ narrate: 'Ama is setting out new cloth. She holds a length of it up against nothing, the shape of his shoulders, and puts it down again.' }],
  'c5.ama.morning.twice': [{ narrate: 'Ama measures the cloth again. It hasn’t got any longer.' }],
  'c5.ama.night': [{ narrate: 'Ama’s shutters are up, and she keeps looking back at them as if they might come down again. One bolt of trodden cloth is folded away behind them; the other still lies where it was trodden.' }],
  'c5.ama.night.twice': [{ narrate: 'Ama reaches back and tries a shutter. It holds. She looks at the cloth in the road, and leaves it there.' }],
  'c5.ama.again': [{ narrate: 'Ama is folding the trodden cloth very carefully, so as not to look at you.' }],

  /* the counting house */
  'c5.fell': [
    { checkpoint: true },
    { narrate: 'Tobin Fell doesn’t run. He’s a small exact man with reading glasses on a chain, and he finishes the line he’s writing before he looks up.' },
    { say: 'fell', text: 'You’ll be from Lowfield.', mood: 0 },
    { say: 'loin', text: 'You know what you did.', mood: 2 },
    { narrate: 'Fell looks at the mark on Loin’s shoulder for a long time. He takes his glasses off to do it, and then puts them back on and looks again.' },
    { say: 'fell', text: 'That’s not ours.', mood: 0 },
    { say: 'loin', text: 'Don’t.' },
    { say: 'fell', text: 'The Family has never marked anyone. Not once, in thirty years of my books. And the iron’s wrong. Look at the tail of it. Whoever made that has heard our seal described, and never seen it.', mood: 0 },
    // across the room to the desk before the blow, so the fist lands where the split is
    { walk: 'loin', to: [[6, 5], [7, 5], [5, 5]], toward: 'fell' },
    { shake: 0.4 },
    { set: 'c5.desk.split' },
    { narrate: 'Loin hits the desk hard enough to split the top. Fell doesn’t flinch. He waits.' },
    { say: 'fell', text: 'I’m sorry about Marjoram.', mood: 0 },
    { say: 'fell', text: 'She was the most honest rider who ever brought me a haul. To the penny, every time, for twenty years. You don’t know how rare that is.', mood: 0 },
    { narrate: 'Loin doesn’t hear the rest.' },
    // round the desk to the back wall, to the first bay along it (Halden), facing the spines
    { walk: 'loin', to: [[3, 2], [4, 2], [10, 2], [9, 2]], facing: 'up' },
    { narrate: 'He’s already at the shelves.' },
    { set: 'c5.fell' },
  ],
  'c5.fell.again': [
    { if: ['c5.fell.again.1'], then: [
      { narrate: 'Fell dips his pen. He’s said it once. He doesn’t look like a man who says things twice.' },
    ], else: [
      { say: 'fell', text: 'The Lowfield page isn’t on those shelves.', mood: 0 },
      { narrate: 'He says it the way you’d say it looks like rain. He doesn’t say where it is.' },
      { set: 'c5.fell.again.1' },
    ] },
  ],
  'c5.fell.shelves': [
    { say: 'fell', text: 'By region, the back wall. Halden, the Pan, the Sawtooth, the Valley, left to right. Mind the spines.', mood: 0 },
    { narrate: 'He goes back to his line. He doesn’t seem worried about what Loin will find. That’s the worst part.' },
    { set: 'c5.fell.told' },
  ],
  // (from behind him, at the back wall: he doesn't turn round, and the shelves are the ones Loin's standing at)
  'c5.fell.shelves.behind': [
    { narrate: 'Fell doesn’t turn round.' },
    { say: 'fell', text: 'You’re standing at them. By region: Halden, the Pan, the Sawtooth, the Valley, left to right. Mind the spines.', mood: 0 },
    { narrate: 'He goes back to his line. He doesn’t seem worried about what Loin will find. That’s the worst part.' },
    { set: 'c5.fell.told' },
  ],
  'c5.fell.shelves.again.behind': [{ narrate: 'Fell doesn’t turn round. He says left to right to his ledger, and goes on writing.' }],
  'c5.fell.shelves.again': [{ narrate: 'Fell points his pen at the back wall without looking up. Left to right. He goes on writing.' }],
  'c5.fell.bed': [
    { if: ['c5.fell.bed.1'], then: [
      { narrate: 'Fell blots his line, and doesn’t look up, and points his pen at the door.' },
    ], else: [
      { narrate: 'Fell doesn’t look up from the clean page.' },
      { say: 'fell', text: 'You’ve eaten. Now bed, Lowfield. I’m paying Wenna for a room, not for you to stand about in my counting house.', mood: 0 },
      { set: 'c5.fell.bed.1' },
    ] },
  ],
  // (talked to from behind, at the shelves over his shoulder)
  'c5.fell.bed.behind': [
    { if: ['c5.fell.bed.1'], then: [
      { narrate: 'Fell blots his line, and doesn’t turn round, and points his pen past his own ear at the door.' },
    ], else: [
      { narrate: 'Fell doesn’t turn round from the clean page.' },
      { say: 'fell', text: 'You’ve eaten. Now bed, Lowfield. I’m paying Wenna for a room, not for you to read over my shoulder.', mood: 0 },
      { set: 'c5.fell.bed.1' },
    ] },
  ],
  'c5.fell.after': [{ narrate: 'Fell has turned to a clean page and is writing on it, as if the room weren’t on the floor around him.' }, { say: 'fell', text: 'Wenna will have the stew on. Go on.', mood: 0 }, { set: 'c5.fell.after.1' }],
  'c5.fell.after.again': [{ narrate: 'Fell taps his pen toward the street without looking up. The Toll Gate. The stew.' }],
  'c5.fell.morning': [
    { if: ['c5.fell.morning.1'], then: [
      { narrate: 'Fell turns a page.' },
      { say: 'fell', text: 'The Sawtooth’s east, Lowfield. You’ve read the ledger. You don’t need me to tell you.', mood: 0 },
    ], else: [
      { say: 'fell', text: 'Morning, Lowfield. Wenna says you shouted the Toll Gate down in your sleep. I didn’t sleep at all.', mood: 0 },
      { narrate: 'Every ledger is back on its shelf, in order. He’s written down that he put them there.' },
      { set: 'c5.fell.morning.1' },
    ] },
  ],
  'c5.shelf.halden': [
    { narrate: 'HALDEN. Rents, and toll receipts, and a long list of Warden officers with a sum beside every name. On the floor.' },
    { set: 'c5.shelf.halden' }, { run: 'c5.shelves' },
  ],
  'c5.shelf.pan': [
    { narrate: 'THE PAN. Salt, horses, fines paid at the start line, and a race that was fixed four years running. On the floor.' },
    { set: 'c5.shelf.pan' }, { run: 'c5.shelves' },
  ],
  'c5.shelf.sawtooth': [
    { narrate: 'THE SAWTOOTH. One farm at the top, MOTHER AGATHE in a big round hand, and more money going up that mountain than all the rest of the valley put together.' },
    { narrate: 'Loin reads the name twice. Then the ledger goes on the floor.' },
    { set: 'c5.shelf.sawtooth' }, { run: 'c5.shelves' },
  ],
  'c5.shelf.valley': [
    { narrate: 'THE VALLEY. Bramblecross, Ferrow, Coldharbour... Lowfield should be next. There’s a stub where the page was, cut close to the spine with a very sharp knife.' },
    { set: 'c5.shelf.valley' }, { run: 'c5.shelves' },
  ],
  'c5.shelf.done': [{ narrate: 'On the floor now, with the rest.' }],
  'c5.shelf.morning': [{ narrate: 'Back on the shelf, spine by spine, in Fell’s order. You’d never know. That’s the point.' }],
  // after each shelf but the last, how many are left (the shelves can be searched in any order)
  'c5.shelves': [
    { set: 'c5.shelf.any' },
    { if: ALL_SHELVES, then: [{ run: 'c5.ledgers' }], else: [
      { if: ['c5.shelf.n2'], then: [{ set: 'c5.shelf.n3' }, { narrate: 'One shelf left.' }], else: [
        { if: ['c5.shelf.n1'], then: [{ set: 'c5.shelf.n2' }, { narrate: 'Two shelves left.' }], else: [
          { set: 'c5.shelf.n1' }, { narrate: 'Three shelves left.' },
        ] },
      ] },
    ] },
  ],
  'c5.ledgers': [
    { narrate: 'Then he tears the counting house apart. Every drawer, the cabinet, the strongbox, the boards under the desk. It takes an hour.' },
    { narrate: 'Fell sits on his stool through all of it, with his hands folded, and lifts his feet when Loin needs the floor.' },
    { say: 'loin', text: 'Where is it?', mood: 2 },
    { say: 'fell', text: 'Not here.', mood: 0 },
    { narrate: 'It’s the truth. It isn’t the answer. Loin knows the difference, and can’t make him give the other one.' },
    { say: 'fell', text: 'Go to bed, Lowfield. The Toll Gate has rooms. Tell Wenna I’m paying.', mood: 0 },
    { set: 'c5.ledgers' },
    { set: 'dusk' },
  ],
  'c5.desk': [{ narrate: 'Fell’s desk. A ledger open at today, a pen, a blotter, and the split where Loin’s fist went.' }],
  'c5.desk.after': [{ narrate: 'The split runs right across the desk top. Fell has put his blotter over the worst of it, and his elbow on the blotter.' }],
  'c5.strongbox': [{ narrate: 'An iron strongbox. Locked. Loin will come back to it.' }],
  'c5.desk.morning': [{ narrate: 'Fell’s desk, the split in its top still there. He’s laid a ruler along it and goes on writing over it.' }],
  'c5.strongbox.morning': [{ narrate: 'The strongbox, shut again, the lid hammered back down near enough flat. Coins, seals, receipts. Still no page.' }],
  'c5.strongbox.after': [{ narrate: 'The strongbox, open, the lid bent back. Coins, and seals, and receipts. No page.' }],
  'c5.cabinet': [{ narrate: 'Pigeonholes, every one with a name in Fell’s small square hand. None of them says Lowfield.' }],
  'c5.cabinet.after': [{ narrate: 'Pigeonholes, every one pulled out and emptied on the floor. Fell’s small square hand on every slip, and none of them says Lowfield.' }],
  'c5.cabinet.morning': [{ narrate: 'Every slip back in its hole, every hole back in order. Fell must have been up all night. None of them says Lowfield. None of them ever did.' }],

  /* the Toll Gate */
  'c5.wenna': [
    { say: 'wenna', text: 'Rooms are a shilling. Stew’s a penny. You look like you can’t afford either.', mood: 0 },
    { narrate: 'She’s right.' },
    { set: 'c5.wenna.1' },
  ],
  'c5.wenna.again': [{ say: 'wenna', text: 'Still a shilling. I don’t do it cheaper for staring.', mood: 0 }],
  'c5.wenna.stew': [
    { say: 'wenna', text: 'Fell sent his boy round. You’re paid for. Sit down.', mood: 0 },
    { narrate: 'The stew is mostly turnip. Loin eats three bowls of it, and Pip eats the bread, and Gristle stands between him and the door, and nobody comes in.' },
    { say: 'wenna', text: 'The bed in the back corner’s yours. It’s the only one I’ve got that isn’t let.', mood: 0 },
    { set: 'c5.stew' },
  ],
  'c5.wenna.after': [{ say: 'wenna', text: 'Bed. You’re asleep on your feet.', mood: 0 }],
  'c5.wenna.morning': [
    { if: ['c5.wenna.morning.1'], then: [
      { say: 'wenna', text: 'Room’s paid till tonight. After that you’re Fell’s problem, not mine.', mood: 0 },
    ], else: [{ if: ['c5.brannock.dead'], then: [
      { say: 'wenna', text: 'You talked in your sleep. All night. About the river, mostly. I won’t say what else.', mood: 0 },
    ], else: [
      { say: 'wenna', text: 'You talked in your sleep. All night. I won’t say what.', mood: 0 },
    ] }, { set: 'c5.wenna.morning.1' }] },
  ],
  'c5.jem': [
    { say: 'jem', text: 'Saw you come through the market like the devil was behind you. Then I saw what was in front of you.', mood: 0 },
    { say: 'jem', text: 'I drove cattle past Lowfield twenty years. Best beans in the valley. I’m sorry, son.', mood: 0 },
    { set: 'c5.jem.1' },
  ],
  'c5.jem.again': [{ narrate: 'Jem raises his mug an inch toward you, and drinks, and doesn’t say anything else.' }],
  'c5.hearth': [{ narrate: 'The fire. Loin stands too close to it, until his shins burn, and doesn’t move.' }],
  'c5.inn.bar': [{ narrate: 'The end of Wenna’s bar, worn pale where forty years of elbows have leaned on it. Her side of it is hers. She’s watching your hands.' }],
  'c5.inn.table': [{ narrate: 'Rings from a hundred mugs, and a hog’s name carved in the wood. Someone’s carved a line through it.' }],
  // the windows are in the back wall: the yard, and the backs of the houses along the same side of the street
  'c5.inn.window': [{ narrate: 'Out of the back, the yard going dark. Along the backs of the houses, two doors down, past the bakery, one window still lit: the counting house.' }],
  'c5.inn.window.day': [{ narrate: 'Out of the back: a yard, a woodpile, and a goat on the woodpile looking in. The street’s on the other side of the house.' }],
  'c5.inn.window.morning': [{ narrate: 'Out of the back, the yard in the morning sun, the goat still on the woodpile, and over the roofs to the east, the Sawtooth.' }],
  'c5.bed.wenna': [{ narrate: 'A bed, made up. Not his. Wenna is watching him from behind the counter, and she hasn’t said yet whose it is.' }],
  'c5.bed.notyet': [{ narrate: 'A bed. Loin can’t remember the last one. Not yet: there’s the counting house first.' }],
  'c5.bed.morning': [{ narrate: 'Wenna has made the bed again already, tight as a drum, as if she knows what he did to the last lot of sheets.' }],
  'c5.sleep': [
    { fade: 'out' },
    { narrate: 'He sleeps for fourteen hours, and dreams of the barn, and wakes up with his fists shut so tight his hands won’t open.' },
    { narrate: 'Fell’s people are frightened, and frightened people talk. By morning the whole inn has it: the big money goes up the Sawtooth, to the farm at the top, to Mother Agathe.' },
    { narrate: 'Jem says she feeds every rider who makes it up her mountain, and feeds them well. Wenna says she rides them into the ground on the way back down, and nobody has ever passed her.' },
    { if: ['c5.brannock.wardens'], then: [{ narrate: 'And the Wardens have a man in the back of the post with no use in his hands, and nobody will say his name.' }] },
    { if: ['c5.brannock.free'], then: [{ narrate: 'And somebody saw Brannock on the river path at first light, walking, a long way from Bramblecross and not looking back.' }] },
    { if: ['c5.brannock.dead'], then: [{ narrate: 'And there are men out in a boat at the bend, dragging the river, and they aren’t finding anything.' }] },
    { unset: 'dusk' },
    { set: 'c5.done' },
    { warp: { map: 'bramblecross.inn', x: 11, y: 1, dir: 'down' } },
    { fade: 'in' },
    { narrate: 'The Sawtooth, then. A woman at the top of a mountain, and all the Family’s money going up to her.' },
  ],
}
