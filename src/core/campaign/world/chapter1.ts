// Act I, Chapter 1: The loudest house. Loin is shouted awake by four people at once, walks the farm, and rides the
// market haul into Bramblecross with Barnaby, past Brannock and the pig on the chain. Ray's story, r02.md.
// Flag names and map ids are save keys: never rename one.

import { Painter } from './paint'
import { type GameMap, type Script, type TileDef } from './types'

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
    { id: 'tusker', who: 'tusker', x: 10, y: 4, dir: 'left', talk: [{ when: ['c1.slice'], script: 'c1.tusker.after' }, { when: ['!c1.tusker'], script: 'c1.tusker' }, { script: 'c1.tusker.again' }] },
    { id: 'marjoram', who: 'marjoram', x: 11, y: 2, dir: 'up', talk: [{ when: ['!c1.told'], script: 'c1.marjoram' }, { when: ['!c1.haul'], script: 'c1.marjoram.go' }, { script: 'c1.marjoram.after' }] },
    { id: 'barnaby', who: 'barnaby', x: 16, y: 4, dir: 'left', when: ['!c1.told'], talk: [{ script: 'c1.barnaby.reading' }] },
  ],
  things: [
    { x: 1, y: 1, talk: [{ script: 'c1.bed' }] },
    { x: 1, y: 2, talk: [{ script: 'c1.bed' }] },
    { x: 1, y: 8, talk: [{ script: 'c1.hesterbed' }] },
    { x: 1, y: 9, talk: [{ script: 'c1.hesterbed' }] },
    { x: 10, y: 1, talk: [{ script: 'c1.stove' }] },
    { x: 11, y: 1, talk: [{ script: 'c1.stove' }] },
    { x: 7, y: 1, talk: [{ script: 'c1.dresser' }] },
    { x: 8, y: 1, talk: [{ script: 'c1.dresser' }] },
  ],
  triggers: [{ x: 3, y: 2, script: 'c1.open', when: ['!c1.awake'], once: true }],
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
  .set(9, 6, 'k') // Loin's bike, against the barn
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
    { id: 'barnaby.yard', who: 'barnaby', x: 10, y: 7, dir: 'left', when: ['c1.told', '!c1.haul'], talk: [{ script: 'c1.barnaby.ready' }] },
    { id: 'bracken', who: 'bracken', x: 8, y: 9, dir: 'down', wander: 3, talk: [{ script: 'c1.bracken' }] },
    { id: 'hester.yard', who: 'hester', x: 18, y: 12, dir: 'up', when: ['c1.home', '!c2'], wander: 2, talk: [{ script: 'c1.hester.after' }] },
    { id: 'barnaby.home', who: 'barnaby', x: 14, y: 12, dir: 'right', when: ['c1.home', '!c2'], talk: [{ script: 'c1.barnaby.home' }] },
    { id: 'marjoram.yard', who: 'marjoram', x: 15, y: 11, dir: 'down', when: ['c1.home', '!c1.slice'], talk: [{ script: 'c1.marjoram.after' }] },
  ],
  things: [
    { x: 9, y: 6, talk: [{ when: ['!c1.told'], script: 'c1.bike' }, { when: ['!c1.haul'], script: 'c1.bike.full' }, { script: 'c1.bike.after' }] },
    { x: 3, y: 7, talk: [{ script: 'c1.tub' }] },
    { x: 24, y: 8, talk: [{ script: 'c1.beans' }] },
  ],
  triggers: [
    { x: 15, y: 14, script: 'c1.gate', when: ['!c1.haul'] },
    { x: 15, y: 17, script: 'c1.lane.end' },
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
  npcs: [],
  things: [
    ...[[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [1, 3], [2, 3], [3, 3], [1, 4], [2, 4]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ script: 'c1.barn.hay' }] })),
    { x: 4, y: 1, talk: [{ script: 'c1.barn.ladder' }] },
    ...[7, 8, 9, 10].map((x) => ({ x, y: 0, talk: [{ script: 'c1.barn.hooks' }] })),
    { x: 8, y: 3, talk: [{ script: 'c1.barn.block' }] },
    { x: 9, y: 3, talk: [{ script: 'c1.barn.block' }] },
    ...[14, 15, 16].map((x) => ({ x, y: 1, talk: [{ script: 'c1.barn.bench' }] })),
    ...[[13, 7], [14, 7], [15, 7], [15, 6]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['!c1.haul'], script: 'c1.barn.crates' }, { script: 'c1.barn.crates.after' }] })),
    { x: 2, y: 8, talk: [{ script: 'c1.barn.sacks' }] },
    { x: 3, y: 8, talk: [{ script: 'c1.barn.sacks' }] },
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
    { id: 'brannock', who: 'brannock', x: 11, y: 5, dir: 'left', talk: [{ script: 'c1.brannock' }] },
    { id: 'gristle', who: 'gristle', x: 13, y: 4, dir: 'left', talk: [{ script: 'c1.gristle' }] },
    { id: 'barnaby.bridge', who: 'barnaby', x: 7, y: 6, dir: 'right', when: ['c1.haul', '!c1.home'], talk: [{ script: 'c1.barnaby.bridge' }] },
  ],
  // walking west off the bridge is the road home: the rest of the day plays out
  triggers: [
    { x: 0, y: 5, script: 'c1.home', when: ['c1.haul', '!c1.home'] },
    { x: 0, y: 6, script: 'c1.home', when: ['c1.haul', '!c1.home'] },
  ],
  things: [
    { x: 7, y: 3, talk: [{ script: 'c1.sign' }] },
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
  ],
  'c1.bed': [{ narrate: 'Still warm. You could get back in. Four people would kill you.' }],
  'c1.hesterbed': [{ narrate: 'Hester\u2019s bed. Made with hospital corners, to make a point. There\u2019s a pigeon feather on the pillow.' }],
  'c1.stove': [{ narrate: 'Porridge. Marjoram is guarding it.' }],
  'c1.dresser': [{ narrate: 'Plates, a cracked jug, and twenty years of Tusker\u2019s race numbers pinned to the back of the cupboard door.' }],
  'c1.marjoram': [
    { say: 'marjoram', text: 'Up. Finally. Your brother\u2019s done the milk, been for a ride, and read half a book.' },
    { say: 'loin', text: 'I was up. I was thinking.' },
    { say: 'marjoram', text: 'Think on the bike. Market haul with Barnaby. Beans in the crate, the crate on your bike.', mood: 0 },
    { say: 'marjoram', text: 'And if Ned gives you a pear, you share it with your brother.', mood: 1 },
    { narrate: 'Barnaby shuts his book and goes out to the barn without a word.' },
    { set: 'c1.told' },
  ],
  'c1.marjoram.go': [{ say: 'marjoram', text: 'Still here? Barnaby\u2019s at the barn. He\u2019s been at the barn for ten minutes. Go.' }],
  'c1.marjoram.after': [{ say: 'marjoram', text: 'Wash your hands. Your father wants to hear about the bridge. Then he wants to tell you about it.', mood: 0 }],
  'c1.tusker': [
    { say: 'tusker', text: 'Son. Sit. Did I ever tell you about the Halden Classic?' },
    { choice: ['Every day.', 'No?'], then: [
      [{ say: 'tusker', text: 'Then you know it was robbed from me.', mood: 2 }],
      [{ say: 'tusker', text: 'Liar. Sit down anyway.', mood: 1 }],
    ] },
    { say: 'tusker', text: 'Last year I rode it. Twenty kilometres out, I\u2019m on the front, legs like pistons.' },
    { say: 'tusker', text: 'And if the fucking road hadn\u2019t been wet on the descent I\u2019d have dropped the lot of them.', mood: 2 },
    { say: 'loin', text: 'It wasn\u2019t wet. Barnaby said it wasn\u2019t wet.' },
    { say: 'tusker', text: 'It was wet in my heart, son.', mood: 1 },
    { set: 'c1.tusker' },
  ],
  'c1.tusker.again': [{ say: 'tusker', text: 'Go on, go. Your brother doesn\u2019t wait, and I\u2019m not explaining the descent twice.' }],
  'c1.tusker.after': [{ say: 'tusker', text: 'Brannock? On the bridge? Ha. In my day we\u2019d have had that chain off him and round his neck.', mood: 2 }, { say: 'marjoram', text: 'Tusker.' }, { say: 'tusker', text: 'In a nice way.', mood: 1 }],
  'c1.barnaby.reading': [{ say: 'barnaby', text: '...' }, { say: 'barnaby', text: 'Bike\u2019s by the barn. Mum\u2019s got something to say to you first.' }],
  'c1.barnaby.ready': [
    { say: 'barnaby', text: 'Ready?' },
    { choice: ['Ride the market haul (45 min, Zone 2)', 'Not yet'], then: [
      [{ say: 'barnaby', text: 'Don\u2019t race me up the hill.' }, { ride: 'c1.haul' }],
      [{ say: 'barnaby', text: '...' }],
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
  'c1.barn.rack': [{ narrate: 'The long knives, in a row on the rack by the door, their edges wrapped in oilcloth. For the autumn.' }],
  'c1.barn.bench': [{ narrate: 'Barnaby\u2019s bench. Spokes, a chain soaking in a jar, and a list in his handwriting headed THINGS LOIN HAS BROKEN. It goes onto a second page.' }],
  'c1.barn.crates': [{ narrate: 'Bean crates, stacked and waiting. One of them is for your bike. All of them are heavy.' }],
  'c1.barn.crates.after': [{ narrate: 'Empty crates. Bramblecross took every bean.' }],
  'c1.barn.sacks': [{ narrate: 'Bracken\u2019s bed: three sacks and somebody\u2019s old jumper. Yours, it turns out.' }],
  'c1.tub': [{ narrate: 'The scalding tub, cold, with a board over it. It comes out once a year.' }],
  'c1.beans': [{ narrate: 'Beans. Hundreds of beans, and every one of them is going to Bramblecross on the back of your bike.' }],
  'c1.bracken': [{ narrate: 'Bracken, Barnaby\u2019s sheepdog, leans her whole weight on your legs and looks past you for Barnaby.' }],
  'c1.gate': [{ say: 'loin', text: 'Not without Barnaby. Or the beans. Or my bike, come to think of it.' }, { warp: { map: 'lowfield.yard', x: 15, y: 13, dir: 'up' } }],
  'c1.lane.end': [{ narrate: 'The lane goes down to the bridge, and the bridge goes to the rest of the valley. Not today.' }, { warp: { map: 'lowfield.yard', x: 15, y: 15, dir: 'up' } }],
  'c1.brannock': [{ say: 'brannock', text: 'Toll.' }, { say: 'loin', text: 'We paid.' }, { say: 'brannock', text: 'Then keep walking, piglet.', mood: 2 }],
  'c1.gristle': [{ narrate: 'The razorback on the chain looks at you. Not at Brannock. At you. For a long time.' }],
  'c1.barnaby.bridge': [
    { say: 'barnaby', text: 'Market\u2019s that way. Don\u2019t start.' },
    { choice: ['Sell the beans and go home', 'Look round first'], then: [[{ say: 'barnaby', text: 'Come on, then.' }, { run: 'c1.home' }], [{ say: 'barnaby', text: 'Don\u2019t touch the pig.' }]] },
  ],
  'c1.sign': [{ narrate: 'BRAMBLECROSS. Under it, newer paint: BRIDGE TOLL BY ORDER OF THE FAMILY. Under that, smaller, someone has written a word Marjoram would clip you for.' }],
  'c1.stall': [{ narrate: 'Market stalls. Turnips, rope, and a hog selling one very old cabbage at a price he says is fair.' }],
  'c1.barnaby.home': [{ say: 'barnaby', text: 'Bike\u2019s filthy.' }, { say: 'loin', text: 'I\u2019ll clean it tomorrow.' }, { say: 'barnaby', text: '...', mood: 1 }],
  'c1.hester.after': [
    { say: 'hester', text: 'Did you see Brannock? Did you fight him? You didn\u2019t, did you. Slow AND scared.', mood: 1 },
    { say: 'loin', text: 'I nearly did.' },
    { say: 'hester', text: 'Nearly.', mood: 2 },
  ],
  /** Runs when the haul is ridden. */
  'c1.haul.done': [
    { fade: 'out' },
    { warp: { map: 'bramblecross.bridge', x: 8, y: 5, dir: 'right' } },
    { fade: 'in' },
    { narrate: 'Bramblecross. The bridge. A heavy hog in Family black and gold sits across it on a stool, a razorback on a chain at his feet.' },
    { say: 'brannock', text: 'Toll.' },
    { narrate: 'Barnaby pays without a word.' },
    { say: 'loin', text: 'Why did you pay him?' },
    { say: 'barnaby', text: 'The Family keeps the bridge up. That\u2019s that.' },
    { say: 'loin', text: 'That\u2019s cowardice. That\u2019s what that is.' },
    { set: 'c1.toll' },
  ],
  /** The road home from the bridge: by Barnaby, or by walking west. */
  'c1.home': [
    { narrate: 'Loin says so all the way round the market, and all the way home. Barnaby lets him.' },
    { if: ['c1.haul.steady'], then: [{ say: 'barnaby', text: 'Good. You rode the hills steady.', mood: 1 }, { narrate: 'You\u2019ll remember that.' }], else: [{ narrate: 'Barnaby says nothing up the last hill home. That\u2019s worse.' }] },
    { fade: 'out' },
    { set: 'c1.home' },
    { warp: { map: 'lowfield.yard', x: 15, y: 12, dir: 'up' } },
    { fade: 'in' },
    { say: 'barnaby', text: 'You\u2019d have fought him, would you? Him and the pig on the chain?' },
    { say: 'barnaby', text: 'With your mouth?', mood: 1 },
    { shake: 0.3 },
    { say: 'marjoram', text: 'Language. Both of you.' },
    { narrate: 'She clips them both round the ear, and goes back in.' },
    { set: 'c1.slice' },
  ],
}
