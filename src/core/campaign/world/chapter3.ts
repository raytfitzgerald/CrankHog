// Act I, Chapter 3: The fair. Barnaby's letter from Halden, the Lowfield Fair (the sheepdog trial, then the race,
// which can't be won), and the oilcloth packet Marjoram straps into the crate. Ray's story, r02.md.
// Flag names and map ids are save keys: never rename one.

import { type MapAdds } from './extend'
import { Painter } from '../../world/paint'
import { type GameMap, type Script, type Step, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

/* ---------- the village green ---------- */
const green = new Painter(24, 16, 'g')
  .rect(0, 0, 24, 1, 't').rect(0, 15, 24, 1, 't').rect(0, 0, 1, 16, 't').rect(23, 0, 1, 16, 't')
  // the houses along the top: the bakery, the Wheel and Plough, the school
  .rect(2, 1, 5, 1, 'R').rect(2, 2, 5, 2, 'H').set(3, 3, 'W').set(5, 3, 'd')
  .rect(9, 1, 6, 1, 'R').rect(9, 2, 6, 2, 'H').set(10, 3, 'W').set(13, 3, 'W').set(12, 3, 'd')
  .rect(17, 1, 5, 1, 'R').rect(17, 2, 5, 2, 'H').set(18, 3, 'W').set(20, 3, 'd')
  // the road through, from the bridge in the east
  .rect(1, 8, 23, 1, 'p').set(23, 8, 'p')
  // the start line across the road, the stalls, the cheese
  .set(6, 8, '|').set(6, 7, '|').set(6, 9, '|')
  .rect(3, 11, 2, 1, 'A').rect(8, 11, 2, 1, 'A').rect(14, 11, 2, 1, 'A').rect(18, 11, 2, 1, 'C')
  // Hob's wall
  .rect(10, 13, 6, 1, 'f')
  .set(2, 13, 't').set(21, 13, 't').set(8, 5, 't').set(16, 5, 't')

export const GREEN: GameMap = {
  id: 'lowfield.green',
  name: 'Lowfield green',
  rows: green.rows(),
  legend: {
    g: T('grass', true), t: T('tree', false), p: T('path', true), R: T('roof', false), H: T('housewall', false), W: T('housewindow', false),
    // the start line and the cheese are fair-day dressing (decor below); the tiles under them are the road and a stall
    d: T('shutdoor', false), '|': T('path', true), A: T('stall', false), C: T('stall', false), f: T('stonewall', false),
  },
  warps: [{ x: 23, y: 8, to: { map: 'lowfield.lane', x: 1, y: 26, dir: 'right' } }],
  npcs: [
    { id: 'ebb', who: 'ebb', x: 7, y: 6, dir: 'down', when: ['c3.letter', '!c3-fair.done'], talk: [{ when: ['c3.ebb.asked'], script: 'c3.ebb.again' }, { script: 'c3.ebb' }] },
    { id: 'mags', who: 'mags', x: 18, y: 10, dir: 'down', talk: [{ when: ['c4.dawn'], script: 'c4.mags' }, { when: ['c3-fair.done'], script: 'c3.mags.after' }, { when: ['c3.letter'], script: 'c3.mags' }, { script: 'c2.mags' }] },
    { id: 'pell', who: 'pell', x: 4, y: 7, dir: 'right', when: ['c3.letter', '!c3-fair.done'], talk: [{ script: 'c3.pell' }] },
    { id: 'hob', who: 'hob', x: 12, y: 12, dir: 'up', when: ['!c4.lights'], talk: [{ when: ['c3-fair.done'], script: 'c3.hob.after' }, { when: ['c3.letter'], script: 'c3.hob' }, { when: ['pip'], script: 'c2.hob.eve' }, { script: 'c2.hob' }] },
    { id: 'lark', who: 'lark', x: 9, y: 9, dir: 'up', when: ['c3.letter', '!c3-fair.done'], wander: 2, talk: [{ script: 'c3.lark' }] },
    // beside their doors, not in front of them, so the doors can be read (Ottery round the school's end, so its door is
    // clear on both sides)
    { id: 'dot', who: 'dot', x: 6, y: 4, dir: 'down', when: ['!c4.dot.loaf'], talk: [{ when: ['c4.dawn'], script: 'c4.dot' }, { when: ['c3-fair.done'], script: 'c3.dot.supper' }, { when: ['c3.letter'], script: 'c3.dot.fair' }, { when: ['pip'], script: 'c2.dot.eve' }, { script: 'c3.dot' }] },
    { id: 'bess', who: 'bess', x: 13, y: 4, dir: 'down', talk: [{ when: ['c4.dawn'], script: 'c4.bess' }, { when: ['c3-fair.done'], script: 'c3.bess.supper' }, { when: ['c3.letter'], script: 'c3.bess.fair' }, { when: ['pip'], script: 'c2.bess.eve' }, { script: 'c3.bess' }] },
    { id: 'ottery', who: 'ottery', x: 22, y: 3, dir: 'down', talk: [{ when: ['c4.dawn'], script: 'c4.ottery' }, { when: ['c3-fair.done'], script: 'c3.ottery.supper' }, { when: ['c3.letter'], script: 'c3.ottery.fair' }, { when: ['pip'], script: 'c2.ottery.eve' }, { script: 'c3.ottery' }] },
    // the twins, both of them, never far apart
    { id: 'tam', who: 'tam', x: 15, y: 9, dir: 'left', wander: 3, when: ['!c4.dawn', '!c3.prize'], talk: [{ when: ['c3-fair.done'], script: 'c3.tam.supper' }, { when: ['c3.letter'], script: 'c3.tam.fair' }, { when: ['pip'], script: 'c2.tam.eve' }, { script: 'c3.tam' }] },
    { id: 'tibb', who: 'tibb', x: 16, y: 9, dir: 'left', wander: 2, when: ['!c4.dawn', '!c3.prize'], talk: [{ when: ['c3-fair.done'], script: 'c3.tibb.supper' }, { when: ['c3.letter'], script: 'c3.tibb.fair' }, { when: ['pip'], script: 'c2.tibb.eve' }, { script: 'c3.tibb' }] },
    { id: 'tam.after', who: 'tam', x: 15, y: 6, dir: 'down', when: ['c4.dawn'], talk: [{ script: 'c4.tam' }] },
    { id: 'tibb.after', who: 'tibb', x: 16, y: 6, dir: 'down', when: ['c4.dawn'], talk: [{ script: 'c4.tibb' }] },
    // the family and Coyle at the fair, and at the supper after it, until midsummer
    { id: 'coyle.fair', who: 'coyle', x: 18, y: 6, dir: 'right', when: ['c3.letter', '!c3-fair.done'], talk: [{ when: ['c3.coyle.ridden', '!c3.coyle.steady'], script: 'c3.coyle.retry' }, { when: ['!c3.coyle', 'c3.coyle.asked'], script: 'c3.coyle.again' }, { when: ['!c3.coyle'], script: 'c3.coyle' }, { script: 'c3.coyle.after' }] },
    { id: 'hester.fair', who: 'hester', x: 7, y: 10, dir: 'left', when: ['c3.letter', '!c4', '!c3.prize', '!c3-fair.done'], talk: [{ when: ['c3-fair.done', '!c3.attack'], script: 'c3.hester.scared' }, { when: ['c3-fair.done'], script: 'c3.hester.supper' }, { script: 'c3.hester' }] },
    { id: 'barnaby.fair', who: 'barnaby', x: 5, y: 9, dir: 'right', when: ['c3.letter', '!c4', '!c3.prize', '!c3-fair.done'], talk: [{ when: ['c3-fair.done'], script: 'c3.barnaby.supper' }, { when: ['c3.b.1'], script: 'c3.barnaby2' }, { script: 'c3.barnaby' }] },
    { id: 'tusker.fair', who: 'tusker', x: 13, y: 7, dir: 'down', when: ['c3.letter', '!c4', '!c3-fair.done'], talk: [{ when: ['c3-fair.done'], script: 'c3.tusker.supper' }, { script: 'c3.tusker' }] },
    // the prize-giving: where he stood all day, telling the whole green
    { id: 'tusker.prize', who: 'tusker', x: 13, y: 7, dir: 'down', when: ['c3.prize'], talk: [{ script: 'c3.tusker.supper' }] },
    // the supper: at the family's stall, at the end of it, by the cheese he cut
    { id: 'tusker.supper', who: 'tusker', x: 11, y: 10, dir: 'left', when: ['c3-fair.done', '!c4', '!c3.prize'], talk: [{ script: 'c3.tusker.supper' }] },
    { id: 'bracken.fair', who: 'bracken.lying', x: 5, y: 10, dir: 'down', when: ['c3.letter', '!c4', '!c3-fair.done'], talk: [{ when: ['!c3-fair.done'], script: 'c3.bracken' }, { when: ['c3-fair.p1.lost'], script: 'c3.bracken.supper.lost' }, { script: 'c3.bracken.supper' }] },
    // the supper: the family at their own stall with the cheese, Bracken's paw on Barnaby's boot, Hester beyond her
    { id: 'barnaby.supper', who: 'barnaby', x: 8, y: 10, dir: 'down', when: ['c3-fair.done', '!c4', '!c3.prize'], talk: [{ script: 'c3.barnaby.supper' }] },
    { id: 'bracken.supper', who: 'bracken.lying', x: 7, y: 10, dir: 'right', when: ['c3-fair.done', '!c4', '!c3.prize'], talk: [{ when: ['c3-fair.p1.lost'], script: 'c3.bracken.supper.lost' }, { script: 'c3.bracken.supper' }] },
    { id: 'hester.supper', who: 'hester', x: 6, y: 10, dir: 'right', when: ['c3-fair.done', '!c4', '!c3.prize'], talk: [{ when: ['!c3.attack'], script: 'c3.hester.scared' }, { script: 'c3.hester.supper' }] },
    { id: 'marjoram.supper', who: 'marjoram', x: 10, y: 10, dir: 'down', when: ['c3.packet', '!c4'], talk: [{ script: 'c3.marjoram.supper' }] },
    // the prize-giving, for its own few lines: Barnaby goes up to Mags's stall for the cheese, a tile from her, facing
    // the green with it at his chest; Hester below Loin
    { id: 'barnaby.prize', who: 'barnaby', x: 16, y: 10, dir: 'down', when: ['c3.prize'], talk: [{ script: 'c3.barnaby.supper' }] },
    { id: 'hester.prize', who: 'hester', x: 14, y: 10, dir: 'up', when: ['c3.prize'], talk: [{ script: 'c3.hester.supper' }] },
    // Bracken goes where Barnaby goes: lying on the grass in front of him, past the gap between the stalls (she's longer
    // than a tile, so in the gap her ends would lie on the stalls), facing Mags, clear of the cheese he holds and of
    // Mags's rosette, so her face shows
    { id: 'bracken.prize', who: 'bracken.lying', x: 16, y: 12, dir: 'right', when: ['c3.prize'], talk: [{ when: ['c3-fair.p1.lost'], script: 'c3.bracken.supper.lost' }, { script: 'c3.bracken.supper' }] },
    { id: 'nettle', who: 'nettle', x: 20, y: 13, dir: 'left', wander: 2, when: ['!c4.lights'], talk: [{ when: ['c3-fair.done'], script: 'c3.nettle.supper' }, { when: ['c3.letter'], script: 'c3.nettle.fair' }, { script: 'c3.nettle' }] },
  ],
  // fair day: the start line, the bunting, the hay bikes, and the cheese at Mags's stall until it's won, then on the
  // family's table at the supper
  decor: [
    { who: 'startline', x: 6, y: 8, when: ['c3.letter', '!c3-fair.done'] },
    ...[3, 8, 14, 19].map((x) => ({ who: 'bunting', x, y: 6, when: ['c3.letter', '!c4'] })),
    { who: 'haybike', x: 2, y: 7, when: ['c3.letter', '!c3-fair.done'], block: true },
    { who: 'haybike', x: 1, y: 10, when: ['c3.letter', '!c3-fair.done'], block: true },
    // Coyle's tricycle, until the race: up on the open grass by the school with him, where nobody stands near enough
    // to touch it (it's wider than a tile) and its pram wheels and basket show
    { who: 'trike', x: 21, y: 6, dir: 'left', when: ['c3.letter', '!c3-fair.done'], block: true },
    { who: 'cheese', x: 18, y: 11, dx: 8, when: ['c3.letter', '!c3-fair.done'] },
    // on the family's stall from the evening: not while it's still being handed over at Mags's
    { who: 'cheese', x: 8, y: 11, dx: 8, when: ['c3-fair.done', '!c4', '!c3.prize'] },
    // the supper's lanterns, as the house window says: either side of the family's stall and by the trestle at the
    // west end, on open grass with nobody standing over them
    ...[[2, 11], [7, 12], [10, 12]].map(([x, y]) => ({ who: 'lantern', x: x ?? 0, y: y ?? 0, when: ['c3-fair.done', '!c4', '!c3.prize'], block: true })),
    // the prize-giving: on Mags's stall, then in Barnaby's arms
    { who: 'cheese', x: 18, y: 11, dx: 8, when: ['c3.prize', '!c3.prize.given'] },
    { who: 'cheese', x: 16, y: 10, dx: 0, dy: 4, when: ['c3.prize.given'], held: true },
  ],
  things: [
    // the supper's lanterns, looked at
    ...[[2, 11], [7, 12], [10, 12]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c3-fair.done', '!c4', '!c3.prize'], script: 'c3.lantern' }] })),
    ...[18, 19].map((x) => ({ x, y: 11, talk: [{ when: ['c4.dawn'], script: 'c4.cheese.stall' }, { when: ['c3-fair.done'], script: 'c3.cheese.after' }, { when: ['c3.letter'], script: 'c3.cheese' }, { when: ['pip'], script: 'c2.stall.eve' }, { script: 'c2.stall' }] })),
    ...[8, 9].map((x) => ({ x, y: 11, talk: [{ when: ['c4.dawn'], script: 'c4.stall' }, { when: ['c3-fair.done', '!c4'], script: 'c3.cheese.won' }, { when: ['c3.letter'], script: 'c3.stall' }, { when: ['pip'], script: 'c2.stall.eve' }, { script: 'c2.stall' }] })),
    ...[3, 4, 14, 15].map((x) => ({ x, y: 11, talk: [{ when: ['c4.dawn'], script: 'c4.stall' }, { when: ['c3.letter', '!c4'], script: 'c3.stall' }, { when: ['pip'], script: 'c2.stall.eve' }, { script: 'c2.stall' }] })),
    ...[[3, 3], [10, 3], [13, 3], [18, 3]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c4.dawn'], script: 'c4.green.window' }, { when: ['c3-fair.done'], script: 'c3.window.evening' }, { script: 'c3.window' }] })),
    ...[5, 12, 20].map((x) => ({ x, y: 3, talk: [{ when: ['c4.dawn'], script: 'c4.green.door' }, ...(x === 5 ? [{ when: ['c3.letter', '!c3-fair.done'], script: 'c3.door.5.fair' }, { when: ['c3-fair.done', '!c4'], script: 'c3.door.5.supper' }] : []), { script: `c3.door.${x}` }] })),
    ...[10, 11, 12, 13, 14, 15].map((x) => ({ x, y: 13, talk: [{ when: ['c4.lights'], script: 'c4.wall' }, { script: 'c3.wall' }] })),
    { x: 21, y: 6, talk: [{ when: ['c3.letter', '!c3-fair.done'], script: 'c3.trike' }] },
    ...[7, 8, 9].map((y) => ({ x: 6, y, talk: [{ when: ['c3.letter', '!c3-fair.done'], script: 'c3.startline' }] })),
  ],
  triggers: [{ x: 22, y: 8, script: 'c3.green.in', when: ['c3.letter', '!c3.green'] }],
}

/* ---------- what Chapter 3 adds to the maps before it ---------- */
export const CHAPTER3_ADDS: Readonly<Record<string, MapAdds>> = {
  'lowfield.house': {
    things: [
      ...[1, 2].map((y) => ({ x: 1, y, talk: [
        { when: ['c3', '!c3.packet'], script: 'c3.bed.notyet' },
      ] })),
      // the evening after the Fair: everyone at the supper on the green
      ...[10, 11].map((x) => ({ x, y: 1, talk: [{ when: ['c3-fair.done', '!c4'], script: 'c3.stove.evening' }] })),
      ...[8, 9].map((x) => ({ x, y: 9, talk: [{ when: ['c3-fair.done', '!c4'], script: 'c3.boots.evening' }, { when: ['c3', '!c3.letter'], script: 'c3.boots.morning' }, { when: ['c3.letter', '!c4'], script: 'c3.boots.out' }] })),
      ...[10, 11].map((x) => ({ x, y: 1, talk: [{ when: ['c3.letter', '!c3-fair.done'], script: 'c3.stove.left' }] })),
      ...[4, 10, 15].map((x) => ({ x, y: 0, talk: [{ when: ['c3-fair.done', '!c4'], script: 'c3.window.house' }] })),
    ],
    // at the fair all day
    hide: { tusker: ['!away'], marjoram: ['!away'] },
    // Barnaby's letter first: nobody goes anywhere until he's said it
    triggers: [9, 10].map((x) => ({ x, y: 11, script: 'c3.door.notyet', when: ['c3', '!c3.letter'] })),
    npcs: [
      // at the table's top, a tile clear of Barnaby's end, so nobody stands in a pile round the letter
      { id: 'tusker.c3', who: 'tusker', x: 7, y: 3, dir: 'down', when: ['c3', '!c3.letter'], talk: [{ script: 'c3.tusker.breakfast' }] },
      { id: 'marjoram.c3', who: 'marjoram', x: 11, y: 2, dir: 'up', when: ['c3', '!c3.letter'], talk: [{ script: 'c3.marjoram.breakfast' }] },
      { id: 'barnaby.letter', who: 'barnaby', x: 9, y: 4, dir: 'left', when: ['c3', '!c3.letter'], talk: [{ script: 'c3.letter' }] },
      { id: 'hester.letter', who: 'hester', x: 7, y: 6, dir: 'up', when: ['c3', '!c3.letter'], talk: [{ script: 'c3.hester.breakfast' }] },
    ],
  },
  'lowfield.barn': {
    npcs: [{ id: 'marjoram.barn', who: 'marjoram', x: 12, y: 6, dir: 'left', when: ['c3-fair.done', '!c3.packet', '!c3.bike.out'], talk: [{ script: 'c3.packet' }] }],
  },
  'lowfield.yard': {
    // she takes you out to the bike against the barn wall for the packet
    npcs: [{ id: 'marjoram.bike', who: 'marjoram', x: 11, y: 6, dir: 'left', when: ['c3.bike.out', '!c3.packet'], talk: [{ script: 'c3.marjoram.bike' }] }],
    things: [9, 10].map((x) => ({ x, y: 6, talk: [{ when: ['c3.packet', '!c4'], script: 'c3.bike.packet' }] })),
    // the packet's corner over the crate's edge, from the moment it goes in until the road out (an older save with the
    // packet in has it too)
    decor: [
      { who: 'packet', x: 9, y: 6, when: ['c3.packet.in', '!c4.road'] },
      { who: 'packet', x: 9, y: 6, when: ['c3.packet', '!c3.packet.in', '!c4.road'] },
    ],
    // the supper waits until Marjoram has had her word: she's in the barn
    triggers: [{ x: 15, y: 14, script: 'c3.gate.packet', when: ['c3-fair.done', '!c3.packet', '!c4'] }],
  },
}

/** Coyle counts how often you went off his wheel one way (rides.ts timesFlags); an old save without the count gets `plain`. */
function counted(way: 'ahead' | 'behind', words: Readonly<Record<'all' | 'once' | 'twice' | 'often', string>>, plain: string): Step {
  const say = (text: string): Step => ({ say: 'coyle', text, mood: 0 })
  return { if: [`c3.coyle.${way}.all`], then: [say(words.all)], else: [{ if: [`c3.coyle.${way}.once`], then: [say(words.once)], else: [
    { if: [`c3.coyle.${way}.twice`], then: [say(words.twice)], else: [{ if: [`c3.coyle.${way}.often`], then: [say(words.often)], else: [say(plain)] }] },
  ] }] }
}

export const CHAPTER3_SCRIPTS: Readonly<Record<string, Script>> = {
  'c3.open': [
    { fade: 'out' },
    { chapter: 3, title: 'The Fair' },
    { set: 'c3' },
    // across the table from Barnaby, so nobody stands in front of anybody
    { warp: { map: 'lowfield.house', x: 5, y: 4, dir: 'right' } },
    { fade: 'in' },
    { narrate: 'Fair day. The one day a year the village races. The course is the valley loop, the prize is a cheese, and the Lowfield family has won it nineteen years running.' },
    { narrate: 'Barnaby is standing at the table with a letter. It came yesterday with the post rider, and he hasn\u2019t said a word about it.' },
  ],
  'c3.bed.notyet': [{ narrate: 'Not now.' }, { if: ['!c3.letter'], then: [{ narrate: 'Barnaby\u2019s got something to say. He\u2019s been trying to say it since yesterday.' }] }, { if: ['c3.letter', '!c3-fair.done'], then: [{ narrate: 'The Fair. On the green, over the bridge.' }] }, { if: ['c3-fair.done', '!c3.packet'], then: [{ narrate: 'Marjoram wants you in the barn.' }] }],
  'c3.hester.breakfast.twice': [{ say: 'hester', text: 'Ask Barnaby what it says. He won\u2019t tell ME.', mood: 2 }],
  'c3.hester.breakfast': [{ say: 'hester', text: 'I\u2019m riding it this year. The proper race. Not the children\u2019s start.', mood: 0 }, { say: 'marjoram', text: 'The children\u2019s start.' }, { say: 'hester', text: 'MUM.', mood: 2 }],
  'c3.letter': [
    { say: 'barnaby', text: 'It\u2019s from Halden.' },
    { narrate: 'He reads it out. He\u2019s been invited to try out for the Wardens\u2019 road company. In Halden. In the spring.' },
    { narrate: 'Tusker cries, and pretends he isn\u2019t, and blows his nose on a tea towel.' },
    { say: 'tusker', text: 'Dust. There\u2019s dust in here. Marjoram, this house is filthy.', mood: 1 },
    { say: 'marjoram', text: 'The Wardens are a lot of banners with nobody under them.', mood: 0 },
    // she comes round to him, to whichever side of him Loin isn't
    { walk: 'marjoram.c3', to: [[10, 4], [9, 3], [9, 5], [10, 3]], toward: 'barnaby.letter' },
    { narrate: 'Then she hugs Barnaby for much longer than usual.' },
    { say: 'barnaby', text: 'Loin. On the hill today. Breathe out.' },
    { say: 'loin', text: 'I do.' },
    { say: 'barnaby', text: 'You don\u2019t.', mood: 1 },
    { narrate: 'Loin learns Breathe Out.' },
    { set: 'c3.letter' },
    { set: 'away' },
    { narrate: 'Then they\u2019re all out of the door at once, Hester first, shouting.' },
    { walk: 'hester.letter', to: [[9, 11], [10, 11]], together: true, off: true },
    { wait: 0.35 },
    { walk: 'barnaby.letter', to: [[10, 11], [9, 11]], together: true, off: true },
    { wait: 0.35 },
    { walk: 'marjoram.c3', to: [[10, 11], [9, 11]], together: true, off: true },
    { wait: 0.35 },
    { walk: 'tusker.c3', to: [[9, 11], [10, 11]], together: true, off: true },
    { wait: 0.3, walks: true },
    { narrate: 'The Fair is on the green, over the bridge and west. You\u2019re last. You\u2019re always last.' },
  ],
  'c3.green.in': [{ narrate: 'Lowfield green, on Fair day. Bunting, hay bikes, a cheese the size of a cartwheel, and the whole village shouting at once.' }, { narrate: 'Brother Ebb has the bell. He starts it when you\u2019re ready.' }, { set: 'c3.green' }],
  'c3.ebb': [
    { say: 'ebb', text: 'Bless the road, and all who ride it. Sheepdog trial first, Loin, then the race. Ready?' },
    { set: 'c3.ebb.asked' },
    { run: 'c3.ebb.choice' },
  ],
  'c3.ebb.again': [{ say: 'ebb', text: 'Ready now?' }, { run: 'c3.ebb.choice' }],
  'c3.ebb.choice': [
    { choice: ['Ride the Fair (the trial, then about 12 minutes of race and the last kilometre)', 'Not yet'], then: [
      [{ say: 'ebb', text: 'Then I\u2019ll ring the bell.' }, { narrate: 'Before the race, the sheepdog trial. Barnaby says Bracken will go easy on your pets. Bracken has never gone easy on anything.' }, { fight: 'c3-fair', phase: 1 }],
      [{ say: 'ebb', text: 'The bell will wait. Gaffer Pell won\u2019t.' }],
    ] },
  ],
  'c3-fair.p1': [
    { if: ['c3-fair.p1.won'], then: [
      { narrate: 'Bracken lies down at Barnaby\u2019s feet and rolls over, which in sheepdog means you won. Barnaby looks at her as if she\u2019s betrayed the family.' },
    ], else: [
      { narrate: 'Bracken herds your pets into a corner of the green and sits on them. The whole village claps. She\u2019ll be at Barnaby\u2019s wheel all race.' },
    ] },
    { fade: 'out' },
    { narrate: 'Then Brother Ebb rings the bell, and the whole village goes off together. The children\u2019s start is a hundred metres up the road; they go at the same bell.' },
    { narrate: 'THE START. Three minutes hard to get clear of the hay bikes. Gaffer Pell is already shouting \u201cthis is my year\u201d.' },
    { ride: 'c3.start' },
  ],
  'c3.start.done': [
    { fade: 'out' },
    { if: ['c3.start.under'], then: [{ narrate: 'Gaffer Pell\u2019s hay bike goes past you on the way out of the green. He\u2019s still shouting \u201cmy year\u201d. It might be.' }] },
    { narrate: 'THE LONG HILL. Eight minutes. The children\u2019s race turns off at the bottom of it. Tusker drops here, on his bad hip, and spends the rest of the race heckling.' },
    { ride: 'c3.hill' },
  ],
  'c3.hill.done': [
    { fade: 'out' },
    { if: ['c3.hill.under'], then: [{ narrate: 'Barnaby waits for you at the top. He doesn\u2019t say anything. Tusker, from the verge at the bottom, says it for him.' }] },
    { narrate: 'The children\u2019s race was meant to turn off at the bottom of the hill. Hester didn\u2019t. She\u2019s ridden straight out of her own race into the big one, and at the top of the hill, she attacks.' },
    { choice: ['Go with her (30 s at 130 to 150 %)', 'Let her go'], then: [
      [{ ride: 'c3.attack' }],
      [{ narrate: 'You let her go. She rides off up the road in a race she isn\u2019t entered in, and tells everyone after that you were scared.' }, { run: 'c3.lastkm' }],
    ] },
  ],
  'c3.attack.done': [
    { fade: 'out' },
    { if: ['c3.with.hester'], then: [
      { narrate: 'You go with her. She looks back and sees you there and laughs out loud, the whole way, thrilled.' },
      { say: 'hester', text: 'SLOW ONE. YOU CAME.', mood: 1 },
    ], else: [
      { narrate: 'You go after her, and she goes again, and that\u2019s that. She looks back once, delighted.' },
    ] },
    { run: 'c3.lastkm' },
  ],
  'c3.lastkm': [
    // Bracken rides at Barnaby's wheel unless the trial put her down (story.ts: a beast joins unless `<id>.down.<i>`)
    { if: ['!c3-fair.down.0'], then: [
      { narrate: 'Ebb\u2019s marshals pull Hester out at the top, kicking. THE LAST KILOMETRE. It\u2019s you and Barnaby, and Bracken at his wheel. For the first time in your life you think you might win.' },
    ], else: [
      { narrate: 'Ebb\u2019s marshals pull Hester out at the top, kicking. THE LAST KILOMETRE. It\u2019s you and Barnaby, alone. For the first time in your life you think you might win.' },
    ] },
    { fight: 'c3-fair', phase: 2 },
  ],
  'c3-fair.after': [
    { fade: 'out' },
    { if: ['c3-fair.close'], then: [{ narrate: 'Barnaby wins by a length. A length.' }], else: [
      { if: ['c3-fair.dropped'], then: [{ narrate: 'Barnaby wins by the length of the green. You finish with your head on the bars.' }], else: [{ narrate: 'Barnaby wins by a few lengths.' }] },
    ] },
    { say: 'barnaby', text: '...' },
    { if: ['c3-fair.dropped'], then: [
      { say: 'barnaby', text: 'You breathed out. Halfway up.', mood: 1 },
      { narrate: 'It isn\u2019t much. From Barnaby it\u2019s a speech.' },
    ], else: [{ if: ['c3-fair.close'], then: [
      { say: 'barnaby', text: 'Well ridden.', mood: 1 },
      { narrate: 'He\u2019s never said that before. Not to anyone.' },
    ], else: [
      // a few lengths: not a ride he'll praise, but he waited at the line (and if he waited on the hill too, it's again)
      { if: ['c3-fair.easy'], then: [{ narrate: 'You never once got on his wheel. He noticed.' }] },
      { say: 'barnaby', text: 'Next year.', mood: 0 },
      { if: ['c3.hill.under'], then: [{ narrate: 'He waits for you at the line again, though, the way he did on the hill. Twice in one day.' }], else: [
        { narrate: 'He waits for you at the line, though. He\u2019s never done that before.' },
      ] },
    ] }] },
    // the prize-giving on the green, the Fair's last look before the evening: Barnaby at Mags's stall for the cheese,
    // the camera on the two of them, then on Loin and Hester beside him
    { set: 'c3.prize' },
    { warp: { map: 'lowfield.green', x: 14, y: 8, dir: 'down' } },
    { face: 'mags', dir: 'left' },
    { camera: 'barnaby.prize+mags' },
    { fade: 'in' },
    { set: 'c3.prize.given' },
    { narrate: 'Twenty years running, now. Mags Tolley gives Barnaby the cheese as if she\u2019s handing over a child.' },
    { if: ['c3.start.under', 'c3.hill.under'], then: [{ narrate: 'Tusker tells the whole green you were saving yourself for next year. Nobody believes him, and they all say they do.' }] },
    { camera: null },
    { if: ['c3.with.hester'], then: [{ say: 'hester', text: 'I beat you up the hill. Write that down. Somebody write it down.', mood: 1 }] },
    { narrate: 'Loin learns Fair Day.' },
    { fade: 'out' },
    { unset: 'c3.prize' },
    { unset: 'c3.prize.given' },
    { narrate: 'That evening, while everyone is at the Fair supper, Marjoram takes you aside.' },
    { unset: 'away' },
    { set: 'c1.barn' },
    { set: 'dusk' },
    { warp: { map: 'lowfield.barn', x: 9, y: 6, dir: 'right' } },
    { fade: 'in' },
  ],
  'c3.packet': [
    { narrate: 'She has an oilcloth packet, flat, tied with string. She takes you out to your bike against the barn wall.' },
    { fade: 'out' },
    { set: 'c3.bike.out' },
    { leave: 'marjoram.barn' },
    // a tile back from the bike, so the crate and what goes in it can be seen past his snout
    { warp: { map: 'lowfield.yard', x: 7, y: 6, dir: 'right' } },
    { fade: 'in' },
    { set: 'c3.packet.in' },
    { narrate: 'She puts the packet in the crate on the back, under the mouse, and straps it in.' },
    { say: 'marjoram', text: 'Don\u2019t open it. Don\u2019t lose it.', mood: 2 },
    { say: 'marjoram', text: 'If anyone asks, you don\u2019t know anything about it. Which is true.', mood: 2 },
    { say: 'loin', text: 'What is it?' },
    { say: 'marjoram', text: 'It\u2019s the reason I\u2019m tired.', mood: 2 },
    // round the bike to his free side, facing him (and he turns to her)
    { walk: 'marjoram.bike', to: [[7, 7], [8, 6], [6, 6]], toward: 'loin' },
    { narrate: 'She kisses the top of your head, which she hasn\u2019t done since you were small, and goes back to the supper.' },
    // down the yard, out of the gate and off down the lane toward the green, never fading where she stood
    { camera: 'marjoram.bike' },
    { walk: 'marjoram.bike', to: [[15, 16]], path: ['down', 'down'], together: true, off: true },
    { set: 'c3.packet' },
    { narrate: 'The supper\u2019s on the green. Bed after, if you can sleep.' },
    { wait: 0, walks: true },
    { camera: null },
  ],
  'c3.coyle': [
    { say: 'coyle', text: 'One more year, Loin. I built this trike in my twenties and I\u2019ll ride it round the loop if it kills me. Which it might.', mood: 1 },
    { say: 'coyle', text: 'Pace me? Not a wheel ahead of me, mind. I\u2019ll know.' },
    { set: 'c3.coyle.asked' },
    { run: 'c3.coyle.choice' },
  ],
  'c3.coyle.again': [{ say: 'coyle', text: 'Changed your mind? Not a wheel ahead, mind.', mood: 1 }, { run: 'c3.coyle.choice' }],
  'c3.coyle.choice': [
    { choice: ['Pace Coyle round the loop (40 min at 55 %, the band tight)', 'Not now'], then: [
      [{ ride: 'c3.coyle' }],
      [{ say: 'coyle', text: 'Suit yourself. I\u2019ll be here. I\u2019m always here.' }],
    ] },
  ],
  'c3.coyle.done': [
    { if: ['c3.coyle.steady'], then: [
      { if: ['c3.coyle.ahead'], then: [{ say: 'coyle', text: 'Ahead of me once, on the flat. I saw. I\u2019ll let it go. Your dad never came back level.', mood: 1 }], else: [{ say: 'coyle', text: 'Not once ahead of me. Not once. Your dad couldn\u2019t do that.', mood: 1 }] },
      { say: 'coyle', text: 'Here. Low gear, high heart. You hold a wall up like that, nobody gets past it.' },
      { narrate: 'Loin learns Low Gear Guard.' },
    ], else: [{ if: ['c3.coyle.mixed'], then: [{ say: 'coyle', text: 'Ahead of me, then behind me. Pick one. Come back if you want another go.', mood: 0 }], else: [
      { if: ['c3.coyle.over'], then: [counted('ahead', {
        all: 'You were a wheel ahead of me the whole way round. The one thing I asked.',
        once: 'You went ahead of me on the flat. Once. I saw.',
        twice: 'You went ahead of me on the flat. Twice. I saw.',
        often: 'You kept going ahead of me on the flat. I stopped counting.',
      }, 'You went ahead of me on the flat. I saw.')], else: [counted('behind', {
        all: 'You were behind me the whole way round. I had to wait for you, and I don\u2019t wait.',
        once: 'You fell back on the flat. Once. I had to wait for you, and I don\u2019t wait.',
        twice: 'You fell back on the flat. Twice. I had to wait for you, and I don\u2019t wait.',
        often: 'You kept falling back on the flat. I had to keep waiting, and I don\u2019t wait.',
      }, 'You fell back on the flat. I had to wait for you, and I don\u2019t wait.')] },
      { say: 'coyle', text: 'Come back if you want another go.' },
    ] }] },
    { set: 'c3.coyle' },
  ],
  'c3.coyle.retry': [
    { if: ['c3.coyle.mixed'], then: [{ say: 'coyle', text: 'Back again? Ahead, behind. Make your mind up this time. I\u2019ve got another loop in me. Just.', mood: 1 }], else: [
      { if: ['c3.coyle.over'], then: [{ say: 'coyle', text: 'Back again? Behind my wheel this time, not in front of it. I\u2019ve got another loop in me. Just.', mood: 1 }], else: [{ say: 'coyle', text: 'Back again? On my wheel this time, not off the back of it. I\u2019ve got another loop in me. Just.', mood: 1 }] },
    ] },
    { choice: ['Pace Coyle again (40 min at 55 %, the band tight)', 'Not now'], then: [[{ ride: 'c3.coyle' }], [{ say: 'coyle', text: 'I\u2019ll be here.' }]] },
  ],
  'c3.trike': [{ narrate: 'Coyle\u2019s tricycle, polished for the Fair. A big front wheel, a pigeon basket, and two back wheels from a pram. Don\u2019t ask whose.' }],
  'c3.coyle.after': [{ say: 'coyle', text: 'Same time next year. If I\u2019m spared.', mood: 1 }],
  'c3.coyle.loft': [{ narrate: 'The loft\u2019s shut. Coyle\u2019s at the Fair, on that tricycle.' }],
  'c3.tusker.breakfast.twice': [{ say: 'tusker', text: 'Not now, son. Your brother. Go and sit by him.', mood: 1 }],
  'c3.tusker.breakfast': [{ say: 'tusker', text: 'Fair day. Twenty in a row, son. Barnaby\u2019s got a letter. Let him tell it.', mood: 1 }],
  'c3.marjoram.breakfast.twice': [{ say: 'marjoram', text: 'Sit. Down. By your brother.', mood: 0 }],
  'c3.marjoram.breakfast': [{ say: 'marjoram', text: 'Your brother\u2019s got something to say. Sit down and let him.', mood: 0 }],
  'c3.bracken.twice': [{ narrate: 'Bracken hasn\u2019t moved. Her eyes have. They follow your pets wherever they go.' }],
  // whichever of the two you talk to first gives the advice; the other moves on from it
  // (c3.b.1 comes and goes as Barnaby's two lines take turns; c3.barnaby.advised stays once he's said it)
  'c3.bracken': [{ narrate: 'Bracken is lying very still and watching your pets. She is not going to go easy on them.' }, { if: ['c3.barnaby.advised'], then: [
    { say: 'barnaby', text: 'She heard every word of that, you know.' }, { say: 'barnaby', text: 'Doesn\u2019t matter. She can\u2019t help herself.' },
  ], else: [{ say: 'barnaby', text: 'She\u2019ll go easy. Don\u2019t try to out-spin her, mind. She spins better than anything you\u2019ve got. Just wear her down.' }] }, { set: 'c3.bracken.heard' }],
  'c3.barnaby': [{ say: 'barnaby', text: 'Don\u2019t race me up the hill. I mean it this time.' }, { if: ['c3.bracken.heard'], then: [{ say: 'barnaby', text: 'And you heard me about Bracken. Slow and steady.' }], else: [
    { if: ['c3.barnaby.advised'], then: [{ say: 'barnaby', text: 'And remember what I said about Bracken. Slow and steady.' }], else: [
      { say: 'barnaby', text: 'Bracken goes easy. Don\u2019t try to out-spin her. Just wear her down.' },
    ] },
  ] }, { set: 'c3.b.1' }, { set: 'c3.barnaby.advised' }],
  'c3.barnaby2': [{ say: 'barnaby', text: 'Ebb\u2019s got the bell. Go and ask him.' }, { unset: 'c3.b.1' }],
  'c3.hester.supper.twice': [{ say: 'hester', text: 'Go away. I\u2019m being banned.', mood: 1 }],
  'c3.hester.supper': [{ say: 'hester', text: 'Ebb says I\u2019m banned from the big race till I\u2019m twelve. That\u2019s a compliment.', mood: 1 }],
  'c3.hester.scared.twice': [{ say: 'hester', text: 'Go away. I\u2019m being banned.', mood: 1 }],
  'c3.hester.scared': [{ say: 'hester', text: 'Scared. SCARED. Somebody write it down.', mood: 1 }, { say: 'hester', text: 'Ebb says I\u2019m banned from the big race till I\u2019m twelve. That\u2019s a compliment.', mood: 1 }],
  'c3.bracken.supper.twice': [{ narrate: 'Bracken thumps her tail once and doesn\u2019t move her paw.' }],
  'c3.bracken.supper.lost.twice': [{ narrate: 'Bracken thumps her tail once. Your pets stay where they are.' }],
  'c3.bracken.supper.lost': [{ narrate: 'Bracken is lying by Barnaby with one paw on his boot, very pleased with herself. Your pets are keeping to the far side of the green.' }],
  'c3.bracken.supper': [{ narrate: 'Bracken is lying by Barnaby with one paw on his boot. She\u2019s forgiven him for the trial. He hasn\u2019t forgiven her.' }],
  'c3.barnaby.supper.twice': [{ narrate: 'Barnaby is still looking at the grass. Bracken\u2019s paw is still on his boot.' }],
  'c3.barnaby.supper': [{ say: 'barnaby', text: 'Halden\u2019s in the spring.' }, { narrate: 'He says it to the grass, as if it might change its mind.' }],
  'c3.tusker.supper.twice': [{ say: 'tusker', text: 'Twenty, son. Sit down. Have some cheese before Mags counts it.', mood: 1 }],
  'c3.tusker.supper': [{ say: 'tusker', text: 'Twenty. TWENTY. Bess, a round for the whole green. On my tab.', mood: 1 }, { say: 'bess', text: 'On your wife\u2019s.' }],
  'c3.gate.packet': [{ narrate: 'Marjoram\u2019s waiting for you in the barn. She wants a word first.' }, { back: true }],
  'c3.marjoram.supper.twice': [{ say: 'marjoram', text: 'Eat. I\u2019m watching.', mood: 1 }],
  'c3.marjoram.supper': [{ set: 'c3.supper' }, { say: 'marjoram', text: 'Eat something. Then home, and bed.', mood: 1 }, { narrate: 'She doesn\u2019t look up the lane toward the farm, where the bike is. She doesn\u2019t look very carefully.' }],
  'c3.marjoram.bike': [{ say: 'marjoram', text: 'Go on. The supper\u2019s on the green. I\u2019ll be down.', mood: 1 }],
  'c3.nettle.fair': [{ narrate: 'Nettle has started on the bunting, one flag at a time, in order.' }],
  'c3.nettle.fair.twice': [{ narrate: 'Nettle has got to the yellow ones. She prefers the yellow ones.' }],
  'c3.nettle.supper': [{ narrate: 'Nettle has the cheese rind. Nobody is going to take it off her, and nobody has tried.' }],
  'c3.nettle.supper.twice': [{ narrate: 'Nettle is looking at the rest of the cheese.' }],
  'c4.wall': [{ narrate: 'Hob\u2019s wall. Nobody\u2019s leaning on it.' }],
  'c3.dot.fair': [{ say: 'dot', text: 'Fair bread. I said not before six, and Hob was on the step at five.' }],
  'c3.dot.fair.twice': [{ say: 'dot', text: 'After the race. If your brother wins it. He always wins it.' }],
  'c3.bess.fair': [{ say: 'bess', text: 'Tab opens at noon. Your father\u2019s been stood by the door since eleven.', mood: 0 }],
  'c3.bess.fair.twice': [{ say: 'bess', text: 'Not yet. Not for him either.' }],
  'c3.ottery.fair': [{ say: 'ottery', text: 'Loin. My hedge is still standing. Past the school and round, and keep it that way.' }],
  'c3.ottery.fair.twice': [{ say: 'ottery', text: 'The other way. Your other way.' }],
  'c3.tam.fair': [{ say: 'tam', text: 'We\u2019re racing! In the big one! Tibb\u2019s minding me!' }, { narrate: 'Tam is not entered.' }],
  'c3.tam.fair.twice': [{ say: 'tam', text: 'Don\u2019t tell Ebb!' }],
  'c3.nettle.twice': [{ narrate: 'Nettle has finished the hat. She is looking at your ears.' }],
  'c3.nettle': [{ narrate: 'Nettle, Ottery\u2019s goat, is eating a hat. It isn\u2019t her hat.' }],
  'c3.cheese.won': [{ narrate: 'The cheese, on the family\u2019s stall for the supper. Tusker has cut it already. Mags hasn\u2019t forgiven him.' }],
  'c3.window': [{ narrate: 'A window. Somebody\u2019s cat watches you through it, and doesn\u2019t blink first.' }],
  'c3.window.evening': [{ narrate: 'A window with a candle in it. Somebody\u2019s cat watches you through it.' }],
  'c3.stove.evening': [{ narrate: 'Cold. Nobody cooked tonight. The whole village is eating off Mags\u2019s trestles.' }],
  'c3.boots.evening': [{ narrate: 'Three pairs of race shoes, kicked off in a hurry: Barnaby\u2019s, Hester\u2019s, and Tusker\u2019s, who only rode as far as the hill. They all went down to the supper in their boots.' }],
  'c3.boots.morning': [{ narrate: 'Five pairs of boots, laced and lined up. Nobody\u2019s going anywhere until Barnaby\u2019s said it.' }],
  'c3.boots.out': [{ narrate: 'Your boots, on their own by the door. Everyone else\u2019s went out of it shouting.' }],
  'c3.stove.left': [{ narrate: 'Porridge, left to go cold. Marjoram went to the Fair without guarding it. That has never happened.' }],
  'c3.lantern': [{ narrate: 'Mags\u2019s lanterns. One of them has a moth in it that has been there since the last Fair.' }],
  'c3.window.house': [{ narrate: 'Out of the window: the yard going gold, and lanterns down on the green.' }],
  'c3.door.notyet': [{ say: 'marjoram', text: 'Sit down. Your brother\u2019s got something to say. Let him say it.', mood: 0 }, { back: true }],
  'c3.bike.packet': [{ narrate: 'The crate. The mouse is asleep on something flat and tied with string. Don\u2019t open it.' }],
  'c3.door.5': [{ narrate: 'The bakery. Shut. It smells of tomorrow.' }],
  'c3.door.5.fair': [{ narrate: 'The bakery. Shut: Dot\u2019s out on the green selling the Fair bread, and the oven\u2019s still warm.' }],
  'c3.door.5.supper': [{ narrate: 'The bakery. Shut, and the oven\u2019s gone cold. Dot sold the last of the Fair bread hours ago.' }],
  'c3.door.12': [{ narrate: 'The Wheel and Plough. Shut, which means Bess is out here somewhere taking money.' }],
  'c3.door.20': [{ narrate: 'The school. Shut for the summer, and Miss Ottery\u2019s not sorry.' }],
  'c3.wall': [{ narrate: 'Hob\u2019s wall. It\u2019s worn to his shape.' }],
  'c3.startline': [{ narrate: 'The start line, chalked across the road. Gaffer Pell has rubbed it out twice to move it nearer the finish.' }],
  'c2.stall': [{ narrate: 'Stalls going up for the Fair, the day after tomorrow. Somebody has hung one flag and gone home.' }],
  'c2.stall.eve': [{ narrate: 'Stalls for the Fair, tomorrow. Still the one flag. The bunting goes up at dawn, Mags says, or heads roll.' }],
  'c2.mags.twice': [{ say: 'mags', text: 'Don\u2019t look at me like that. It\u2019s a cheese, not a secret.' }],
  'c2.mags': [{ say: 'mags', text: 'The cheese is in the cellar. Turning. Nobody goes in the cellar.' }],
  'c2.hob.twice': [{ narrate: 'Hob is still leaning on the wall. Still practising.' }],
  'c2.hob': [{ say: 'hob', text: 'Practising.' }, { narrate: 'Practising what, he doesn\u2019t say. He\u2019s leaning on the wall.' }],
  'c2.hob.eve.twice': [{ say: 'hob', text: 'Shh. Resting it.' }],
  'c2.hob.eve': [{ say: 'hob', text: 'Tomorrow. Big day. I\u2019ve been resting my voice.', mood: 0 }],
  'c2.dot.eve.twice': [{ say: 'dot', text: 'Six. Not before. I mean it.' }],
  'c2.dot.eve': [{ say: 'dot', text: 'Fair bread tomorrow. Don\u2019t come before six. Don\u2019t come at six either.' }],
  'c2.bess.eve.twice': [{ say: 'bess', text: 'Opens at noon. Shut by one, I\u2019d say.' }],
  'c2.bess.eve': [{ say: 'bess', text: 'Fair\u2019s tomorrow. Your father\u2019s tab opens at noon and shuts when your mother finds out.' }],
  'c2.ottery.eve.twice': [{ say: 'ottery', text: 'That hedge. You know the one. It knows you.' }],
  'c2.ottery.eve': [{ say: 'ottery', text: 'Loin. Mind my hedge tomorrow. You know the one.' }],
  'c2.tam.eve.twice': [{ say: 'tam', text: 'Don\u2019t tell Mum!' }],
  'c2.tam.eve': [{ say: 'tam', text: 'We\u2019re racing tomorrow! We\u2019re not allowed! We\u2019re racing anyway!' }],
  'c3.dot.supper.twice': [{ say: 'dot', text: 'Six. He had six. I counted.' }],
  'c3.dot.supper': [{ say: 'dot', text: 'Fair bread\u2019s all gone. Hob had six. He says he didn\u2019t.' }],
  'c3.bess.supper.twice': [{ say: 'bess', text: 'Twenty-one rounds now, if you count the one he\u2019s buying.', mood: 0 }],
  'c3.bess.supper': [{ say: 'bess', text: 'Twenty years. Your father\u2019s drinking to every one of them.', mood: 0 }],
  'c3.ottery.supper.twice': [{ say: 'ottery', text: 'Straight back. Like on the hill. Good.' }],
  'c3.ottery.supper': [{ say: 'ottery', text: 'Loin. You sat up straight on that hill. I saw.' }],
  'c3.tam.supper.twice': [{ narrate: 'Tam is picking cheese out of Tibb\u2019s ear. Tibb is allowing it.' }],
  'c3.tam.supper': [{ say: 'tam', text: 'We didn\u2019t touch the cheese!' }, { narrate: 'There\u2019s cheese on both of them, and in their ears.' }],
  'c4.stall': [{ narrate: 'The stalls from the Fair. Nobody got round to taking them down, and since midsummer nobody has had the heart to.' }],
  'c4.cheese.stall': [{ narrate: 'Mags\u2019s stall, shut since the Fair. The cloth\u2019s still on it, and the round mark where the cheese was. Nobody has taken it in.' }],
  'c3.hob.after.twice': [{ say: 'hob', text: 'I\u2019ll be hoarse till Tuesday. Worth it.' }],
  'c3.hob.after': [{ say: 'hob', text: 'Told you. Told you to pedal. You pedalled.' }],
  'c4.mags': [{ say: 'mags', text: '...' }, { narrate: 'Mags Tolley has shut her stall and doesn\u2019t say anything else. There won\u2019t be a cheese next year. Nobody needs telling.' }],
  'c4.dot': [{ narrate: 'Dot Ferris puts a loaf in your hands and doesn\u2019t say anything, and goes back in.' }, { walk: 'dot', to: [[5, 4]], path: ['up'], off: true }, { set: 'c4.dot.loaf' }],
  'c4.mags.twice': [{ narrate: 'Mags doesn\u2019t look up.' }],
  'c4.bess.twice': [{ narrate: 'Bess still has one hand on her apron pocket, over the tab.' }],
  'c4.ottery.twice': [{ narrate: 'Miss Ottery is still looking at you. She nods, once.' }],
  'c4.tam.twice': [{ narrate: 'Tam and Tibb are still holding hands.' }],
  'c4.tibb.twice': [{ narrate: 'Tibb hasn\u2019t let go of Tam\u2019s sleeve.' }],
  'c4.bess': [{ narrate: 'Bess has taken Tusker\u2019s tab off the wall. She folds it up and puts it in her apron.' }],
  'c4.ottery': [{ say: 'ottery', text: 'Loin.' }, { narrate: 'She doesn\u2019t tell you to sit down. She doesn\u2019t say anything else at all.' }],
  'c4.tam': [{ narrate: 'Tam and Tibb are standing together on the grass, not chasing anything. When you pass, one of them holds the other\u2019s hand.' }],
  'c4.green.window': [{ narrate: 'The curtain twitches, and falls back.' }],
  'c4.green.door': [{ narrate: 'Shut. Everything in Lowfield is shut this week.' }],
  'c3.pell.twice': [{ say: 'pell', text: 'I know I said it last year. This year I\u2019ve moved the line.' }],
  'c3.pell': [{ say: 'pell', text: 'This is my year.' }],
  'c3.hob.twice': [{ say: 'hob', text: 'PEDAL!' }, { narrate: 'You aren\u2019t on a bike. He\u2019s warming up.' }],
  'c3.hob': [{ say: 'hob', text: 'Pedal, you pudding!' }, { narrate: 'Hob Danter has never once been on a bike.' }],
  'c3.lark.twice': [{ say: 'lark', text: 'She does. Watch her at the start. She goes on the B of the bell.' }],
  'c3.lark': [{ say: 'lark', text: 'Hester cheats. Everyone knows.' }],
  'c3.dot.twice': [{ say: 'dot', text: 'Still warm. Still not for you.' }],
  'c3.dot': [{ say: 'dot', text: 'If it\u2019s warm, it\u2019s not for you.' }],
  'c3.bess.twice': [{ say: 'bess', text: 'Still no.' }],
  'c3.bess': [{ say: 'bess', text: 'Tusker\u2019s tab? Ask his wife.' }],
  'c3.ottery.twice': [{ say: 'ottery', text: 'The other way. Your other way.' }],
  'c3.ottery': [{ say: 'ottery', text: 'Loin. Sit down. No, the other way.' }],
  'c3.tam.twice': [{ say: 'tam', text: 'We STILL didn\u2019t!' }],
  'c3.tam': [{ say: 'tam', text: 'We didn\u2019t!' }, { narrate: 'Somewhere behind them, a hen screams.' }],
  'c3.tibb.twice': [{ say: 'tibb', text: 'I\u2019m still watching.' }],
  'c3.tibb': [{ say: 'tibb', text: 'Tam did. I watched.' }, { narrate: 'Tam, from behind a stall: \u201cTIBB.\u201d' }],
  'c3.tibb.fair.twice': [{ say: 'tibb', text: 'Somebody has to mind Tam. It\u2019s always me.' }],
  'c3.tibb.fair': [{ say: 'tibb', text: 'I\u2019m not racing. I\u2019m minding Tam. Tam\u2019s racing.', mood: 1 }, { narrate: 'Tam is not entered either.' }],
  'c2.tibb.eve.twice': [{ say: 'tibb', text: '...and also anyway.' }],
  'c2.tibb.eve': [{ say: 'tibb', text: '...anyway. That\u2019s what Tam means.' }],
  'c3.tibb.supper.twice': [{ say: 'tibb', text: 'Don\u2019t tell Mags.' }],
  'c3.tibb.supper': [{ say: 'tibb', text: 'It was Tam\u2019s idea. The cheese. And the ears.' }],
  'c4.tibb': [{ narrate: 'Tibb doesn\u2019t finish anyone\u2019s sentences today. She holds on to Tam\u2019s sleeve and watches you go by.' }],
  'c3.mags.twice': [{ say: 'mags', text: 'Off you go. Nobody minds a cheese like I mind a cheese.' }],
  'c3.mags': [{ say: 'mags', text: 'Nineteen years. It\u2019s a good cheese.' }],
  'c3.mags.after.twice': [{ say: 'mags', text: 'Go and eat something. Not the cheese.' }],
  'c3.mags.after': [{ say: 'mags', text: 'Twenty years. It\u2019ll be a better cheese next year. You\u2019ll see.' }],
  'c3.cheese': [{ narrate: 'The cheese. The size of a cartwheel. Nobody is allowed to touch it. Tam and Tibb have touched it.' }],
  'c3.cheese.after': [{ narrate: 'Where the cheese was there\u2019s a round mark on the cloth, and some crumbs, and Tam and Tibb.' }],
  'c3.stall': [{ narrate: 'Honey from Nan Briar\u2019s bees, flour from the mill, and a raffle nobody has ever seen drawn.' }],
  'c3.hester.twice': [{ say: 'hester', text: 'Stop talking to me. I\u2019m saving my legs.', mood: 2 }],
  'c3.hester': [{ say: 'hester', text: 'The CHILDREN\u2019S start. I\u2019m going to win it by so much they have to change the rules.', mood: 2 }],
  'c3.tusker.twice': [{ say: 'tusker', text: 'Go on, get to the line. Ebb won\u2019t ring it for me.', mood: 1 }],
  'c3.tusker': [{ say: 'tusker', text: 'Nineteen years, son. First me, then your brother. Don\u2019t you dare be the one who loses it.', mood: 1 }, { say: 'tusker', text: 'Unless it\u2019s to Barnaby. That\u2019s allowed.' }],
}
