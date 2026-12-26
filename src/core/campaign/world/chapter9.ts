// Act II, Chapter 9: Bridgewater. The road company rides into a city built on rivers and run from its bridges, eleven
// of them, wrought iron painted gold, and Baron Lucan Vey owns every one. The Wardens' writ says the bridges are theirs;
// the Baron answers with a show: he'll defend all eleven himself, in one ride across the city, against the Wardens'
// best squire. On bridge seven Wren goes down in traffic. On the last bridge the Baron says something Loin doesn't
// understand. That night Pip goes out of the window, as she does every night, and this time he follows her. The end of
// Act II. Ray's story, r03.md. Flag names and map ids are save keys: never rename one.

import { Painter } from '../../world/paint'
import { type GameMap, type Script, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

const CITY_TILES = {
  c: T('cobble', true), R: T('roof', false), H: T('housewall', false), W: T('housewindow', false), d: T('shutdoor', false),
  D: T('housedoor', true), w: T('water', false), B: T('ironbridge', true), I: T('ironrail', false), L: T('lamp', false),
  s: T('sign', false), M: T('stall', false),
}

/** The day they ride in: the Baron on his steps, the company in the square with Loin. */
const ARRIVING = ['c9', '!c9.arrived']
/** Race day, from the morning till the last bridge's won. */
const RACE_DAY = ['c9.morning', '!c9-vey.won']
/** Everyone out for the race, till the night. */
const CROWD = ['c9.morning', '!c9.done']

/* ---------- the Baron's square: the west bank, the road in from the Pan, Bridge One east and Bridge Eleven south ---------- */
const square = new Painter(30, 18, 'c')
  // the square's houses along the north, the Baron's in the middle with its doors shut and gold over them
  .rect(0, 0, 24, 2, 'R').rect(0, 2, 24, 2, 'H')
  .set(2, 3, 'W').set(6, 3, 'W').set(10, 3, 'W').set(12, 3, 'W').set(17, 3, 'W').set(19, 3, 'W').set(22, 3, 'W')
  .set(14, 3, 'd').set(15, 3, 'd')
  // the west side, roofs either side of the road in from the Pan
  .rect(0, 4, 2, 4, 'R').rect(0, 10, 2, 5, 'R')
  // the river along the east, and Bridge One over it, gold rails either side
  .rect(24, 0, 6, 18, 'w').rect(24, 8, 6, 2, 'B').rect(24, 7, 6, 1, 'I').rect(24, 10, 6, 1, 'I')
  // the canal along the south, and Bridge Eleven, the last, over it
  .rect(0, 15, 24, 3, 'w').rect(11, 15, 2, 3, 'B').rect(10, 15, 1, 3, 'I').rect(13, 15, 1, 3, 'I')
  .set(5, 6, 'L').set(20, 6, 'L').set(5, 13, 'L').set(20, 13, 'L')
  .set(22, 6, 's')

export const BW_SQUARE: GameMap = {
  id: 'bridgewater.square',
  name: 'Bridgewater, the Baron\u2019s square',
  rows: square.rows(),
  legend: CITY_TILES,
  nightLamps: true,
  warps: [
    // over Bridge One to the east bank, two steps in so Gristle comes in behind him
    { x: 29, y: 8, to: { map: 'bridgewater.east', x: 2, y: 7, dir: 'right' } },
    { x: 29, y: 9, to: { map: 'bridgewater.east', x: 2, y: 8, dir: 'right' } },
    // and west, back out along the First Road to the Pan
    { x: 0, y: 8, to: { map: 'pan.flats', x: 25, y: 7, dir: 'left' } },
    { x: 0, y: 9, to: { map: 'pan.flats', x: 25, y: 8, dir: 'left' } },
  ],
  npcs: [
    // the day they ride in: Isolde with the writ, Wren and Hask behind her
    { id: 'isolde.square', who: 'isolde', x: 14, y: 8, dir: 'up', keepsFacing: true, when: ARRIVING, talk: [{ script: 'c9.isolde.square' }] },
    { id: 'wren.square', who: 'wren', x: 12, y: 9, dir: 'up', keepsFacing: true, when: ARRIVING, talk: [{ script: 'c9.wren.square' }] },
    { id: 'hask.square', who: 'squire', x: 16, y: 9, dir: 'up', keepsFacing: true, when: ARRIVING, talk: [{ script: 'c9.hask.square' }] },
    // the Baron on his steps, in gold and crimson, his birds either side of him; on race day at the foot of Bridge One;
    // after it, on his steps again
    { id: 'vey.steps', who: 'vey', x: 14, y: 4, dir: 'down', keepsFacing: true, when: ['c9', '!c9.morning'], talk: [{ when: ['c9.vey.1'], script: 'c9.vey.short' }, { script: 'c9.vey.steps' }] },
    { id: 'vey.race', who: 'vey', x: 21, y: 8, dir: 'left', keepsFacing: true, when: RACE_DAY, talk: [
      { when: ['c9-vey.lost'], script: 'c9.vey.again' },
      { when: ['c9-vey.p1.won'], script: 'c9.vey.again' },
      { when: ['c9-vey.p1.lost'], script: 'c9.vey.again' },
      { when: ['c9.race.1'], script: 'c9.race.short' },
      { script: 'c9.race' },
    ] },
    { id: 'vey.after', who: 'vey', x: 14, y: 4, dir: 'down', keepsFacing: true, when: ['c9-vey.won'], talk: [{ when: ['c9.done'], script: 'c9.vey.done' }, { script: 'c9.vey.after' }] },
    // Pride and Vanity, his peacocks: the blue one and the white
    { id: 'pride.steps', who: 'peacock', x: 12, y: 5, dir: 'down', keepsFacing: true, when: ['c9', '!c9.morning'], talk: [{ script: 'c9.pride' }] },
    { id: 'vanity.steps', who: 'peacock.white', x: 17, y: 5, dir: 'down', keepsFacing: true, when: ['c9', '!c9.morning'], talk: [{ script: 'c9.vanity' }] },
    { id: 'pride.race', who: 'peacock', x: 21, y: 6, dir: 'left', keepsFacing: true, when: RACE_DAY, talk: [{ script: 'c9.pride' }] },
    { id: 'vanity.race', who: 'peacock.white', x: 21, y: 11, dir: 'left', keepsFacing: true, when: RACE_DAY, talk: [{ script: 'c9.vanity' }] },
    { id: 'pride.after', who: 'peacock', x: 12, y: 5, dir: 'down', keepsFacing: true, when: ['c9-vey.won'], talk: [{ script: 'c9.pride.after' }] },
    { id: 'vanity.after', who: 'peacock.white', x: 17, y: 5, dir: 'down', keepsFacing: true, when: ['c9-vey.won'], talk: [{ script: 'c9.vanity.after' }] },
    // the Baron's toll-rider at the foot of Bridge One, gold where the Family's are black
    { id: 'bw.rider', who: 'vey.rider', x: 23, y: 6, dir: 'down', keepsFacing: true, when: ['c9', '!c9-vey.won'], talk: [{ when: ['c9.morning'], script: 'c9.rider.race' }, { script: 'c9.rider' }] },
    // the banner painter at the river rail, and the gull that won't leave his brushes alone
    { id: 'painter', who: 'painter', x: 21, y: 12, dir: 'right', keepsFacing: true, when: ['c9.arrived'], talk: [
      { when: ['c9-gulls.won'], script: 'c9.painter.after' },
      { when: ['c9-gulls.lost'], script: 'c9.painter.lost' },
      { when: ['c9.painter.1'], script: 'c9.painter.short' },
      { script: 'c9.painter' },
    ] },
    { id: 'gull', who: 'gull', x: 23, y: 12, dir: 'left', keepsFacing: true, when: ['c9.arrived', '!c9-gulls.won'], talk: [{ when: ['c9.painter.1'], script: 'c9.gull.ask' }, { script: 'c9.gull' }] },
    // the city, out for the race
    { id: 'bw.woman', who: 'bw.woman', x: 8, y: 6, dir: 'down', when: ['c9.arrived'], talk: [{ when: ['c9.done'], script: 'c9.woman.done' }, { when: ['c9-vey.won'], script: 'c9.woman.won' }, { when: ['c9.morning'], script: 'c9.woman.race' }, { script: 'c9.woman' }] },
    { id: 'bw.man', who: 'bw.man', x: 4, y: 11, dir: 'right', when: ['c9.arrived'], talk: [{ when: ['c9.done'], script: 'c9.man.done' }, { when: ['c9-vey.won'], script: 'c9.man.won' }, { when: ['c9.morning'], script: 'c9.man.race' }, { script: 'c9.man' }] },
    { id: 'bw.boy', who: 'bw.boy', x: 15, y: 13, dir: 'up', when: CROWD, talk: [{ when: ['c9-vey.won'], script: 'c9.boy.won' }, { script: 'c9.boy' }] },
    { id: 'bw.crowd', who: 'bw.woman.2', x: 9, y: 12, dir: 'up', when: CROWD, talk: [{ when: ['c9-vey.won'], script: 'c9.crowd.won' }, { script: 'c9.crowd' }] },
    // and the company at the start, Isolde with her watch
    { id: 'isolde.race', who: 'isolde', x: 17, y: 11, dir: 'up', keepsFacing: true, when: RACE_DAY, talk: [{ script: 'c9.isolde.race' }] },
    { id: 'wren.race', who: 'wren', x: 18, y: 12, dir: 'up', keepsFacing: true, when: RACE_DAY, talk: [{ script: 'c9.wren.race' }] },
  ],
  decor: [
    // gold banners either side of the Baron's door
    { who: 'banner.gold', x: 13, y: 4, block: true },
    { who: 'banner.gold', x: 16, y: 4, block: true },
    // race day: the start on Bridge One, the finish at the foot of Bridge Eleven, bunting over both
    { who: 'banner.gold', x: 10, y: 14, block: true, when: CROWD },
    { who: 'banner.gold', x: 13, y: 14, block: true, when: CROWD },
  ],
  triggers: [
    // the far end of Bridge Eleven: the race goes that way, and the city
    { x: 11, y: 17, script: 'c9.eleven' },
    { x: 12, y: 17, script: 'c9.eleven' },
  ],
  things: [
    { x: 22, y: 6, talk: [{ script: 'c9.sign' }] },
    { x: 14, y: 3, talk: [{ script: 'c9.door' }] },
    { x: 15, y: 3, talk: [{ script: 'c9.door' }] },
    ...[24, 25, 26, 27, 28, 29].flatMap((x) => [7, 10].map((y) => ({ x, y, talk: [{ script: 'c9.rail' }] }))),
    ...[10, 13].flatMap((x) => [15, 16, 17].map((y) => ({ x, y, talk: [{ script: 'c9.rail' }] }))),
  ],
}

/* ---------- the east bank: the company's billet, the apothecary, the quay, and the roofs of the west bank across the water ---------- */
const east = new Painter(28, 16, 'c')
  // across the river, the west bank's roofs
  .rect(0, 0, 2, 16, 'R')
  // the river, and Bridge One coming over it to this side
  .rect(2, 0, 3, 16, 'w').rect(0, 7, 5, 2, 'B').rect(2, 6, 3, 1, 'I').rect(2, 9, 3, 1, 'I')
  // the billet: a tall narrow house the Wardens rent, its door on the street
  .rect(8, 0, 8, 2, 'R').rect(8, 2, 8, 2, 'H').set(9, 3, 'W').set(14, 3, 'W').set(11, 3, 'D')
  // the apothecary's, its stall out front
  .rect(18, 0, 7, 2, 'R').rect(18, 2, 7, 2, 'H').set(19, 3, 'W').set(23, 3, 'W').set(21, 3, 'd')
  .rect(19, 5, 3, 1, 'M')
  // the end of the street east, and the houses along the south
  .rect(26, 0, 2, 7, 'R').rect(26, 9, 2, 7, 'R')
  .rect(7, 12, 19, 2, 'R').rect(7, 14, 19, 2, 'H').set(9, 15, 'W').set(13, 15, 'W').set(18, 15, 'W').set(23, 15, 'W')
  .set(6, 4, 'L').set(6, 11, 'L').set(17, 10, 'L').set(24, 10, 'L')

export const BW_EAST: GameMap = {
  id: 'bridgewater.east',
  name: 'Bridgewater, the east bank',
  rows: east.rows(),
  legend: CITY_TILES,
  nightLamps: true,
  warps: [
    { x: 0, y: 7, to: { map: 'bridgewater.square', x: 27, y: 8, dir: 'left' } },
    { x: 0, y: 8, to: { map: 'bridgewater.square', x: 27, y: 9, dir: 'left' } },
    { x: 11, y: 3, to: { map: 'bridgewater.billet', x: 6, y: 6, dir: 'up' } },
  ],
  npcs: [
    // Hask outside the billet with the sick list, holding it at arm's length
    { id: 'hask.east', who: 'squire', x: 12, y: 5, dir: 'down', when: ['c9.arrived', '!c9.night'], talk: [
      { when: ['c9.sick.done'], script: 'c9.hask.done' },
      { when: ['c9.bark'], script: 'c9.hask.bark' },
      { when: ['c9.sick.1'], script: 'c9.hask.again' },
      { script: 'c9.hask' },
    ] },
    // Wren on the quay, looking at her own city across the water (it's hers: she grew up on these bridges)
    { id: 'wren.east', who: 'wren', x: 5, y: 4, dir: 'left', keepsFacing: true, when: ['c9.arrived', '!c9.morning'], talk: [{ when: ['c9.wren.1'], script: 'c9.wren.again' }, { script: 'c9.wren' }] },
    { id: 'wren.done', who: 'wren', x: 5, y: 4, dir: 'left', keepsFacing: true, when: ['c9.done'], talk: [{ when: ['c9.wren.stopped'], script: 'c9.wren.done.stopped' }, { script: 'c9.wren.done.passed' }] },
    // Edda the apothecary, behind her stall
    { id: 'edda', who: 'edda', x: 20, y: 4, dir: 'down', keepsFacing: true, across: true, when: ['c9.arrived'], talk: [
      { when: ['c9.bark'], script: 'c9.edda.after' },
      { when: ['c9.sick.1'], script: 'c9.edda.bark' },
      { script: 'c9.edda' },
    ] },
    { id: 'bw.carter', who: 'bw.man.2', x: 22, y: 8, dir: 'left', when: ['c9.arrived'], talk: [{ when: ['c9-vey.won'], script: 'c9.carter.won' }, { script: 'c9.carter' }] },
  ],
  decor: [
    // the night: across the water on the west bank's roof (nobody can walk up there), a rider with no light, his back
    // to the river, and Pip beside him
    { who: 'leader', x: 1, y: 3, dir: 'up', when: ['c9.roof'] },
    { who: 'pip', x: 0, y: 3, dir: 'right', when: ['c9.roof'] },
    // the company's bikes against the billet wall
    { who: 'bike.warden', x: 15, y: 4, dir: 'left', block: true },
    { who: 'bike.warden', x: 16, y: 4, dir: 'left', block: true },
  ],
  triggers: [
    ...[7, 8].map((y) => ({ x: 27, y, script: 'c9.east.edge' })),
  ],
  things: [
    { x: 9, y: 3, talk: [{ script: 'c9.billet.window' }] },
    { x: 14, y: 3, talk: [{ script: 'c9.billet.window' }] },
    ...[19, 20, 21].map((x) => ({ x, y: 5, talk: [{ when: ['c9.sick.1', '!c9.bark'], script: 'c9.edda.bark' }, { script: 'c9.stall' }] })),
    ...[2, 3, 4].flatMap((x) => [6, 9].map((y) => ({ x, y, talk: [{ script: 'c9.rail' }] }))),
    ...[0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15].map((y) => ({ x: 4, y, talk: [{ script: 'c9.river' }] })),
  ],
}

/* ---------- the billet: the company's rooms over a chandler's, cots along the walls, three of them full ---------- */
const billet = new Painter(14, 9, '.')
  .rect(0, 0, 14, 1, '#').rect(0, 0, 1, 9, '#').rect(13, 0, 1, 9, '#').rect(0, 8, 14, 1, '#')
  .set(3, 0, 'w').set(10, 0, 'w')
  .set(1, 2, 'z').set(1, 4, 'z').set(1, 6, 'z')
  .set(12, 2, 'b').set(12, 4, 'b').set(12, 6, 'b')
  .rect(6, 3, 2, 1, 'T').set(5, 3, 'h').set(8, 3, 'h')
  .set(7, 1, 's')
  .set(6, 8, 'D').set(7, 8, 'D')

export const BW_BILLET: GameMap = {
  id: 'bridgewater.billet',
  name: 'The billet',
  indoors: true,
  rows: billet.rows(),
  legend: {
    '#': T('wall', false), w: T('window', false), '.': T('floor', true), b: T('bed', false), T: T('table', false),
    // (a cot with somebody in it the whole chapter: the sleeper stands in the way, so the tile is theirs)
    z: T('bed', true),
    h: T('chair', false), s: T('stove', false), D: T('door', true),
  },
  warps: [
    { x: 6, y: 8, to: { map: 'bridgewater.east', x: 11, y: 5, dir: 'down' } },
    { x: 7, y: 8, to: { map: 'bridgewater.east', x: 11, y: 5, dir: 'down' } },
  ],
  npcs: [
    // Isolde at the table with the city's map spread on it, the bridges ringed in pencil
    { id: 'isolde.billet', who: 'isolde', x: 7, y: 2, dir: 'down', keepsFacing: true, across: true, when: ['c9.arrived', '!c9-vey.won'], talk: [
      { when: ['c9.morning'], script: 'c9.isolde.morning' },
      { when: ['c9.isolde.1'], script: 'c9.isolde.short' },
      { script: 'c9.isolde.billet' },
    ] },
    { id: 'isolde.done', who: 'isolde', x: 7, y: 2, dir: 'down', keepsFacing: true, across: true, when: ['c9.done'], talk: [{ script: 'c9.isolde.done' }] },
    // the sick list, in their cots
    { id: 'sick.1', who: 'company.asleep', x: 1, y: 2, dir: 'right', keepsFacing: true, when: ['c9.arrived'], talk: [{ when: ['c9.sick.done'], script: 'c9.sick.after' }, { when: ['c9.bark'], script: 'c9.sick.give' }, { script: 'c9.sick' }] },
    { id: 'sick.2', who: 'company.2.asleep', x: 1, y: 4, dir: 'right', keepsFacing: true, when: ['c9.arrived'], talk: [{ when: ['c9.sick.done'], script: 'c9.sick.after.2' }, { when: ['c9.bark'], script: 'c9.sick.give' }, { script: 'c9.sick' }] },
    { id: 'sick.3', who: 'company.asleep', x: 1, y: 6, dir: 'right', keepsFacing: true, when: ['c9.arrived'], talk: [{ when: ['c9.sick.done'], script: 'c9.sick.after.3' }, { when: ['c9.bark'], script: 'c9.sick.give' }, { script: 'c9.sick' }] },
    // Wren asleep the night after the race, on the floor by the stove in her coat: she gave her cot to the sick
    { id: 'wren.asleep', who: 'wren.asleep', x: 9, y: 2, dir: 'right', keepsFacing: true, when: ['c9.night'], talk: [{ script: 'c9.wren.asleep' }] },
  ],
  things: [
    { x: 12, y: 2, talk: [{ when: ['c9.done'], script: 'c9.cot.done' }, { when: ['c9.morning'], script: 'c9.cot.race' }, { script: 'c9.cot' }] },
    { x: 12, y: 4, talk: [{ script: 'c9.cot.wren' }] },
    { x: 12, y: 6, talk: [{ script: 'c9.cot.hask' }] },
    { x: 3, y: 0, talk: [{ script: 'c9.window' }] },
    { x: 10, y: 0, talk: [{ script: 'c9.window' }] },
    { x: 7, y: 1, talk: [{ script: 'c9.stove' }] },
  ],
}

/** Where the race's eleven bridges are, as the city counts them, for the ride's lines and the story's. */
export const ELEVEN = 11

export const CHAPTER9_SCRIPTS: Record<string, Script> = {
  /* ---------- in from the Pan ---------- */
  'c9.open': [
    { chapter: 9, title: 'Bridgewater' },
    { set: 'c9' },
    { unset: 'night' },
    { set: 'dusk' },
    { warp: { map: 'bridgewater.square', x: 3, y: 8, dir: 'right' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'Four days along the First Road behind the company, over the hills and down into Bridgewater as the light goes.' },
    { narrate: 'A city built on rivers, and run from its bridges. Eleven of them, wrought iron, every one painted gold.' },
    { narrate: 'Every one with a toll-house, and a rider in the Baron\u2019s colours.' },
    { run: 'c9.arrive' },
  ],
  'c9.into': [{ warp: { map: 'bridgewater.square', x: 2, y: 8, dir: 'right' } }],
  // the Baron on his steps, and the writ
  'c9.arrive': [
    { checkpoint: true },
    { camera: 'vey.steps+isolde.square' },
    { say: 'isolde', text: 'Baron Vey. A writ from the Wardens\u2019 Council at Halden. The bridges of Bridgewater are the Wardens\u2019, from today.', mood: 0 },
    { say: 'vey', text: 'Dame Isolde. You\u2019ve brought paper. How lovely. I\u2019ve had them painted again for you.', mood: 0 },
    { say: 'vey', text: 'I won\u2019t sign that. I\u2019ll do you something better. Tomorrow, at noon, I\u2019ll ride all eleven myself, one end of the city to the other, and defend every one. Against the Wardens\u2019 best squire.', mood: 1 },
    { say: 'vey', text: 'Beat me, and the bridges are yours. Lose, and you go home with your paper.', mood: 0 },
    { say: 'isolde', text: 'Sir Loin.', mood: 0 },
    { narrate: 'Loin looks round for whoever she means. There\u2019s nobody behind him but Gristle.' },
    { say: 'vey', text: 'The boy from Lowfield. Oh, that\u2019s good. That\u2019s very good. The whole city will come.', mood: 1 },
    { say: 'vey', text: 'Noon. Bridge One. Bring the pig. Not you. The other one.', mood: 1 },
    { camera: null },
    { say: 'isolde', text: 'The billet\u2019s over Bridge One, on the east bank. Hask has the sick list. Then bed.', mood: 0 },
    // (over Bridge One to the billet, off the map's east edge before anybody goes)
    { walk: 'isolde.square', to: [[29, 8]], off: true },
    { leave: 'isolde.square' },
    { walk: 'hask.square', to: [[29, 9]], off: true },
    { leave: 'hask.square' },
    { say: 'wren', text: 'Your fat arse against his gold one. I\u2019ll get a good spot.', mood: 0 },
    { walk: 'wren.square', to: [[12, 8], [29, 8]], off: true },
    { leave: 'wren.square' },
    { set: 'c9.arrived' },
  ],
  'c9.isolde.square': [{ say: 'isolde', text: 'The billet, Loin.', mood: 0 }],
  'c9.isolde.race': [
    { say: 'isolde', text: 'He\u2019s strong on the short bridges and he knows it. He\u2019ll go early on every one. Let him. The long ones are yours.', mood: 0 },
    { say: 'isolde', text: 'He\u2019s at the foot of Bridge One when you\u2019re ready.', mood: 0 },
  ],
  'c9.wren.race': [
    { say: 'wren', text: 'I\u2019m riding ahead of you through the markets. Carts, dogs, old women. I\u2019ll clear it. You just ride.', mood: 0 },
    { say: 'wren', text: 'I grew up on these bridges. I know every cobble that\u2019ll have you off.', mood: 0 },
  ],
  'c9.wren.square': [{ say: 'wren', text: 'Gold. Every one of them. He has a man who does nothing else.', mood: 0 }],
  'c9.hask.square': [{ say: 'squire', text: 'I do the banners. His are better than ours. Don\u2019t tell her I said so.', mood: 0 }],

  /* ---------- the Baron, the day before ---------- */
  'c9.vey.steps': [
    { say: 'vey', text: 'You\u2019re shorter than they said. And pinker.', mood: 1 },
    { say: 'vey', text: 'I\u2019ve read about you, you know. The Fair. The bridge at Bramblecross. The Sawtooth. You go very hard, very early, and then you go very hard again.', mood: 0 },
    { say: 'vey', text: 'Eleven bridges. Some short, some long. You\u2019ll want to fight on all of them. Don\u2019t.', mood: 0 },
    { set: 'c9.vey.1' },
  ],
  'c9.vey.short': [{ say: 'vey', text: 'Noon, Lowfield. Sleep. You\u2019ll want to have slept.', mood: 0 }],
  'c9.pride': [{ narrate: 'Pride, the Baron\u2019s blue peacock, turns round slowly so you can see all of it. It takes a while.' }],
  'c9.vanity': [{ narrate: 'Vanity, the white one, looks at its reflection in a puddle and doesn\u2019t look up.' }],
  'c9.pride.after': [{ narrate: 'Pride has its tail down. It looks smaller like that. It knows.' }],
  'c9.vanity.after': [{ narrate: 'Vanity is still looking at the puddle. It has decided it looks fine.' }],
  'c9.rider': [{ say: 'vey.rider', text: 'Baron says the Wardens cross free till noon tomorrow. He wants you rested. He wants it to be a good one.', mood: 0 }],
  'c9.rider.race': [{ say: 'vey.rider', text: 'Bridge One\u2019s the start. I\u2019m to say it\u2019s an honour. It\u2019s an honour.', mood: 0 }],
  'c9.sign': [{ narrate: 'BRIDGE ONE. A PENNY A WHEEL, A PENNY A FOOT, TWO A HOG. BY ORDER. Somebody has scratched out HOG and put PIG.' }],
  'c9.door': [{ narrate: 'The Baron\u2019s doors, shut. Gold on the knockers, gold on the hinges, gold on the nails that hold the gold on.' }],
  'c9.rail': [{ narrate: 'Wrought iron, painted gold. Up close the gold\u2019s in thin coats, one over another, years of them.' }],
  'c9.eleven': [{ narrate: 'Bridge Eleven, the last, and the city past it. The race comes back over it at the finish.' }, { back: true }],
  'c9.river': [{ narrate: 'The river, brown and quick under the bridges. The lamps on the far bank come out in it one at a time.' }],

  /* ---------- the city ---------- */
  'c9.woman': [{ say: 'bw.woman', text: 'Racing the Baron? Tomorrow? Oh, love. He\u2019s been training for that since before you were born.', mood: 0 }],
  'c9.woman.race': [{ say: 'bw.woman', text: 'I\u2019ve a shilling on you. Don\u2019t tell my husband. He\u2019s a shilling on the Baron.', mood: 0 }],
  'c9.woman.won': [{ say: 'bw.woman', text: 'Two shillings! I\u2019ll get him a hat with it. He\u2019ll hate it.', mood: 0 }],
  'c9.woman.done': [{ say: 'bw.woman', text: 'Free bridges. I walked over all eleven this morning just to do it.', mood: 0 }],
  'c9.man': [{ say: 'bw.man', text: 'A penny a wheel, every bridge, every day. That\u2019s a lot of pennies, for a city with eleven bridges.', mood: 0 }],
  'c9.man.race': [{ say: 'bw.man', text: 'He gets the short ones. Everyone knows. Watch him on the short ones.', mood: 0 }],
  'c9.man.won': [{ say: 'bw.man', text: 'Thirty years I\u2019ve paid him. You\u2019ve no idea. No idea.', mood: 0 }],
  'c9.man.done': [{ say: 'bw.man', text: 'The Wardens\u2019ll want their pennies too, I expect. Just a different colour of hat.', mood: 0 }],
  'c9.boy': [{ say: 'bw.boy', text: 'Is that the pig? From Lowfield? Is it true about the... no. Sorry. Good luck.', mood: 0 }],
  'c9.boy.won': [{ say: 'bw.boy', text: 'I\u2019m going to be a squire. I\u2019m going to be a pig.', mood: 0 }],
  'c9.crowd': [{ say: 'bw.woman.2', text: 'The Baron rode it in forty years ago. Nobody\u2019s beaten him on his own bridges since.', mood: 0 }],
  'c9.crowd.won': [{ say: 'bw.woman.2', text: 'Forty years. And a pig.', mood: 0 }],
  'c9.carter': [{ say: 'bw.man.2', text: 'Eleven bridges and I need four of them to get to work. That\u2019s eight pennies a day.', mood: 0 }],
  'c9.carter.won': [{ say: 'bw.man.2', text: 'Eight pennies. Every day. I\u2019m going to buy something stupid.', mood: 0 }],

  /* ---------- the banner painter and the gull ---------- */
  'c9.painter': [
    { say: 'painter', text: 'Mind the rail, it\u2019s wet. Everything\u2019s wet. I do the gold. Forty years I\u2019ve done the gold.', mood: 0 },
    { say: 'painter', text: 'Eleven bridges. By the time I\u2019m at the last, the first wants doing again.', mood: 0 },
    { say: 'painter', text: 'And that one. That one\u2019s had three brushes off me since breakfast. Sits in the wet gold. Walks it all down the quay.', mood: 2 },
    { set: 'c9.painter.1' },
    { run: 'c9.gulls.ask' },
  ],
  'c9.painter.short': [{ say: 'painter', text: 'Still there. Still on my rail. Still got my brush.', mood: 2 }, { run: 'c9.gulls.ask' }],
  'c9.gull': [{ narrate: 'A gull, big as a goose, with gold on its feet and a paintbrush in its beak. It looks at you as if you owe it money.' }],
  'c9.gull.ask': [{ run: 'c9.gulls.ask' }],
  // a scene of its own, saved as it starts
  'c9.gulls.ask': [
    { checkpoint: true },
    { narrate: 'A gull: a spinner, round and round and in at you from wherever you aren\u2019t. A climber grinds a spinner down: Gristle.' },
    { choice: ['Set your pets on the gull (a wild fight)', 'Not yet'], then: [
      [{ fight: 'c9-gulls', phase: 1 }],
      [{ say: 'painter', text: 'No. Fair. It\u2019s a big gull.', mood: 0 }],
    ] },
  ],
  'c9-gulls.after': [
    { if: ['c9-gulls.won'], then: [
      { narrate: 'The gull drops the brush, says something rude, and goes off up the river to sit on somebody else\u2019s bridge.' },
      { say: 'painter', text: 'My brush. Look at that. Gold to the handle.', mood: 1 },
      { say: 'painter', text: 'I\u2019ll tell you something for that, squire, since you\u2019re racing him. It\u2019s not his gold.', mood: 0 },
      { say: 'painter', text: 'The paint comes up the river from Halden every spring, and Halden pays for it. Forty years. He\u2019s never paid for a tin.', mood: 0 },
      { say: 'painter', text: 'Who in Halden? Don\u2019t know. Don\u2019t ask. I just do the gold.', mood: 0 },
      { set: 'c9.painter.told' },
    ], else: [
      { narrate: 'The gull goes round your pets, and round them, and over them, and sits back down on the rail with the brush.' },
      { say: 'painter', text: 'That\u2019s what it does to me.', mood: 2 },
    ] },
  ],
  'c9.painter.lost': [{ say: 'painter', text: 'Back on the rail. Course it is.', mood: 2 }, { run: 'c9.gulls.ask' }],
  'c9.painter.after': [
    { if: ['c9-vey.won'], then: [{ say: 'painter', text: 'Free bridges. Still needs doing, the gold. I asked. The Wardens want it blue.', mood: 2 }], else: [{ say: 'painter', text: 'Halden pays. Halden\u2019s always paid. Don\u2019t say I said so.', mood: 0 }] },
  ],

  /* ---------- the east bank: the sick list ---------- */
  'c9.hask': [
    { say: 'squire', text: 'The sick list. Three down with the river fever. They drank out of the river. I told them.', mood: 0 },
    { say: 'squire', text: 'Edda on the street does willow bark for it. Here\u2019s the company\u2019s purse. I\u2019m not going in there, it smells.', mood: 0 },
    { say: 'squire', text: 'I do the banners.', mood: 0 },
    { set: 'c9.sick.1' },
  ],
  'c9.hask.again': [{ say: 'squire', text: 'Edda. Willow bark. Her stall\u2019s along the street.', mood: 0 }],
  'c9.hask.bark': [{ say: 'squire', text: 'In there. Cots on the left. Breathe through your mouth.', mood: 0 }],
  'c9.hask.done': [
    { if: ['c9-vey.won'], then: [{ say: 'squire', text: 'Captain says I\u2019m to do eleven blue banners for eleven bridges. By Thursday.', mood: 0 }], else: [{ say: 'squire', text: 'They\u2019re sitting up. One of them asked for you. I didn\u2019t know what to say.', mood: 0 }] },
  ],
  'c9.edda': [{ say: 'edda', text: 'Squire. Something for the legs? I don\u2019t do anything for the legs. I do fevers and boils.', mood: 0 }],
  'c9.edda.bark': [
    { say: 'edda', text: 'River fever. They drank out of the river, didn\u2019t they. Willow bark, in hot water, a cup each, morning and night.', mood: 0 },
    { narrate: 'She takes a coin out of the company\u2019s purse, and then another, and wraps the bark in a twist of paper.' },
    { say: 'edda', text: 'And tell them not to drink out of the river.', mood: 0 },
    { set: 'c9.bark' },
  ],
  'c9.edda.after': [
    { if: ['c9-vey.won'], then: [{ say: 'edda', text: 'Free bridges. I\u2019ll be seeing more of the west bank\u2019s boils now. Lovely.', mood: 0 }], else: [{ say: 'edda', text: 'Morning and night. And not out of the river.', mood: 0 }] },
  ],
  'c9.stall': [{ narrate: 'Jars of dried things, bunches of other dried things, and a sign: NOTHING FOR THE LEGS.' }],
  'c9.sick': [{ narrate: 'A Warden from the company, sweating under a blanket, asleep and not asleep. River fever.' }],
  'c9.sick.give': [
    { narrate: 'Hot water off the stove, the willow bark in it, and a cup each, sat up for it whether they want to or not.' },
    { say: 'company', text: 'Lowfield. You\u2019re racing him. Tomorrow.', mood: 0 },
    { say: 'company', text: 'I\u2019m from here. Listen. He\u2019s better than anybody on a short bridge. A wee bit better. Than anybody.', mood: 0 },
    { say: 'company', text: 'On the long ones he\u2019s old. Don\u2019t fight him on the short ones. Sit on him. Fight him on the long ones.', mood: 0 },
    { narrate: 'He\u2019s asleep before he\u2019s finished the cup.' },
    { set: 'c9.sick.done' },
  ],
  'c9.sick.after': [{ narrate: 'Asleep, and sleeping properly now. The cup\u2019s empty.' }],
  'c9.sick.after.2': [{ say: 'company.2', text: 'Short ones, sit on him. Long ones, go. He told you? Good. He tells everyone.', mood: 0 }],
  'c9.sick.after.3': [{ narrate: 'Asleep, with the cup still held on his chest in both hands.' }],

  /* ---------- Wren, on her own city ---------- */
  'c9.wren': [
    { say: 'wren', text: 'I grew up on these. Bridge Seven, the market bridge. I ran messages over it before I could see over the rail.', mood: 0 },
    { say: 'wren', text: 'Seven\u2019s the one. Carts both ways at noon, and he won\u2019t close it for you. He\u2019ll want to see what you do in traffic.', mood: 0 },
    { say: 'wren', text: 'I\u2019m riding the course ahead of you, clearing the carts. Captain\u2019s orders. Don\u2019t run me over.', mood: 0 },
    { set: 'c9.wren.1' },
  ],
  'c9.wren.again': [{ say: 'wren', text: 'Seven. Carts. Don\u2019t run me over.', mood: 0 }],
  'c9.billet.window': [{ narrate: 'The billet\u2019s window. Somebody inside is coughing.' }],

  /* ---------- the billet, the night before ---------- */
  'c9.isolde.billet': [
    { say: 'isolde', text: 'Seventy minutes, near enough. Eleven bridges, thirty seconds to four minutes each. The streets between them at seventy or eighty.', mood: 0 },
    { say: 'isolde', text: 'He\u2019ll be stronger than you on the short ones. He\u2019s been riding them forty years. On the long ones, he\u2019s sixty-one.', mood: 0 },
    { say: 'isolde', text: 'Pick where you fight. Bed.', mood: 0 },
    { set: 'c9.isolde.1' },
    { run: 'c9.bed.ask' },
  ],
  'c9.isolde.short': [{ say: 'isolde', text: 'Bed, Loin.', mood: 0 }, { run: 'c9.bed.ask' }],
  'c9.cot': [{ run: 'c9.bed.ask' }],
  // a scene of its own, saved as it starts
  'c9.bed.ask': [
    { checkpoint: true },
    { choice: ['Sleep (till the morning of the race)', 'Not yet'], then: [
      [
        { fade: 'out' },
        { unset: 'dusk' },
        { set: 'c9.morning' },
        { warp: { map: 'bridgewater.billet', x: 11, y: 3, dir: 'left' } },
        { checkpoint: true },
        { fade: 'in' },
        { narrate: 'He sleeps badly, and then well, and then it\u2019s morning, and the whole city is talking about it under the window.' },
        { say: 'isolde', text: 'Noon. Bridge One. Eat something.', mood: 0 },
      ],
      [{ say: 'isolde', text: 'Not too late.', mood: 0 }],
    ] },
  ],
  'c9.isolde.morning': [{ say: 'isolde', text: 'Bridge One. The whole city\u2019s there already. Go and win it.', mood: 0 }],
  'c9.cot.race': [{ narrate: 'Your cot. No time for it now. The whole city\u2019s waiting.' }],
  'c9.cot.wren': [{ narrate: 'Wren\u2019s cot. Her courier\u2019s bag on it, packed, and her boots under it, side by side.' }],
  'c9.cot.hask': [{ narrate: 'Hask\u2019s cot, a banner pole across the end of it.' }],
  'c9.window': [{ narrate: 'The window, open a crack, over the river. Pip\u2019s spot, on the sill.' }],
  'c9.stove': [{ narrate: 'The stove, with a kettle on it that\u2019s always on it.' }],

  /* ---------- race day ---------- */
  'c9.race': [
    { say: 'vey', text: 'There he is. Bridgewater, the boy from Lowfield!', mood: 1 },
    { narrate: 'The square makes a noise you feel in your teeth.' },
    { say: 'vey', text: 'My birds first, as always. Pride and Vanity, against whatever\u2019s in your crate. Then the bridges, you and me.', mood: 0 },
    { set: 'c9.race.1' },
    { run: 'c9.birds.ask' },
  ],
  'c9.race.short': [{ say: 'vey', text: 'The birds first. Then the bridges.', mood: 0 }, { run: 'c9.birds.ask' }],
  // a scene of its own, saved as it starts
  'c9.birds.ask': [
    { checkpoint: true },
    { narrate: 'Two peacocks. Pride is a diesel, all day and no stopping: a sprinter goes through a diesel, so send in Squall. Vanity, the white one, spins: a climber grinds a spinner down, so Gristle takes her.' },
    { choice: ['Set your pets on the birds (your pets against a diesel and a spinner)', 'Not yet'], then: [
      [{ fight: 'c9-vey', phase: 1 }],
      [{ say: 'vey', text: 'Take a moment. The city can wait. It has all afternoon.', mood: 0 }],
    ] },
  ],
  'c9-vey.p1': [
    { if: ['c9-vey.p1.won'], then: [
      { narrate: 'Pride and Vanity go back to the Baron with their tails down, and he puts a hand on each of them and says nothing at all.' },
    ], else: [
      { narrate: 'The peacocks walk all over your pets, very slowly, so everyone can see.' },
    ] },
    { say: 'vey', text: 'The bridges, then. Eleven of them, and the streets between. I\u2019ll see you at the last one.', mood: 0 },
    { narrate: 'A gun. The whole square goes up. And over Bridge One, the Baron ahead in gold and Loin on his wheel.' },
    { ride: 'c9.bridges' },
  ],
  'c9.bridges.done': [{ run: 'c9.seven' }],
  // bridge seven: a scene of its own, saved as it starts
  'c9.seven': [
    { checkpoint: true },
    { narrate: 'Bridge Seven. The market bridge, carts both ways, and Wren ahead clearing them, shouting.' },
    { narrate: 'A cart turns across her. She\u2019s down, under it, the wheel of it a foot from her head, and the Baron goes past without looking.' },
    { choice: ['Stop for Wren', 'Ride on after the Baron'], cancel: null, then: [
      [
        { set: 'c9.wren.stopped' },
        { narrate: 'Loin\u2019s off the bike before he\u2019s thought about it. Her arm, her collar, and out from under the cart.' },
        { ride: 'c9.pullout' },
      ],
      [
        { set: 'c9.wren.passed' },
        { narrate: 'Loin rides on. Behind him somebody\u2019s shouting for a doctor. He doesn\u2019t look back.' },
        { run: 'c9.last' },
      ],
    ] },
  ],
  'c9.pullout.done': [
    { say: 'wren', text: 'Go. GO. What are you doing. Go.', mood: 0 },
    { narrate: 'The Baron\u2019s three bridges up the river by now. Loin goes.' },
    { run: 'c9.last' },
  ],
  // the last four bridges: a scene of its own, saved as it starts
  'c9.last': [
    { checkpoint: true },
    { warp: { map: 'bridgewater.square', x: 12, y: 13, dir: 'down' } },
    { if: ['c9.wren.stopped'], then: [
      { narrate: 'Eight, nine, ten, chasing. And there he is on the long bridge at ten, the Baron, sat up, looking back, waiting for him.' },
    ], else: [
      { narrate: 'Eight, nine, ten, on his wheel. And there\u2019s the square, the whole city on both banks, and the last bridge.' },
    ] },
    { run: 'c9.vey.tip' },
    { fight: 'c9-vey', phase: 2 },
  ],
  'c9.vey.tip': [
    { narrate: 'The Baron is a diesel: all day long, and stronger than you on a short bridge. A sprinter goes through a diesel, so hit him hard on the long ones, where he\u2019s old. The last bridge is three minutes, and the last thirty seconds of it is everything.' },
  ],
  'c9.vey.again': [
    { say: 'vey', text: 'Again? From the long bridge at ten. I\u2019d like that. So would they.', mood: 1 },
    { choice: ['The last bridges again (the Baron, live on the bike)', 'Not yet'], then: [
      [{ run: 'c9.last.go' }],
      [{ say: 'vey', text: 'When you like. I\u2019m not going anywhere. I own the bridges.', mood: 0 }],
    ] },
  ],
  'c9.last.go': [{ checkpoint: true }, { narrate: 'Back to the long bridge at ten. The Baron\u2019s there, waiting, in no hurry.' }, { run: 'c9.vey.tip' }, { fight: 'c9-vey', phase: 2 }],
  'c9-vey.after': [
    { if: ['c9-vey.won'], then: [{ run: 'c9.finish' }], else: [
      { if: ['c9-vey.close'], then: [
        { narrate: 'Over the last bridge a wheel behind him. Half a wheel. The city groans, both banks of it.' },
      ], else: [
        { narrate: 'He\u2019s gone on the last bridge, the Baron, gold and gone, and the city cheers him in the way it\u2019s cheered him for forty years.' },
      ] },
      { say: 'vey', text: 'Close. Again, if you like. I\u2019ll wait at the long bridge.', mood: 0 },
    ] },
  ],

  /* ---------- the last bridge ---------- */
  'c9.finish': [
    { checkpoint: true },
    { narrate: 'Over the last bridge by a wheel, and the square comes down off the walls at him.' },
    { if: ['c9.wren.stopped'], then: [{ narrate: 'He stopped on bridge seven and he still beat him. Nobody in the city will talk about anything else for a week.' }] },
    { narrate: 'The Baron gets off his bike, and swings the cape off his shoulders, and puts it round Loin\u2019s, gold side out.' },
    { say: 'vey', text: 'The bridges are the Wardens\u2019. Bridgewater, I give you the boy from Lowfield!', mood: 1 },
    { narrate: 'And then, bent close, under the noise, in a voice nobody else can hear:' },
    { say: 'vey', text: 'If you want to find who came to Lowfield, stop looking at the Family. Start looking at who paid for your knighthood.', mood: 2 },
    { say: 'loin', text: 'I\u2019m not a knight.', mood: 2 },
    { say: 'vey', text: 'No. Not yet.', mood: 2 },
    { narrate: 'And he\u2019s gone back up his steps, and the doors shut behind him, gold on gold.' },
    { if: ['c9.wren.stopped'], then: [
      { narrate: 'Wren comes over the last bridge limping, pushing her bike, its front wheel folded like a hat. She doesn\u2019t say thank you.' },
      { narrate: 'She stands next to him in the noise, though. Shoulder to shoulder, as if they were in formation.' },
    ], else: [
      { narrate: 'Wren comes over the last bridge an hour later on a cart, her arm strapped up. She looks at him.' },
      { say: 'wren', text: 'You rode on. Good. That\u2019s what I\u2019d have done.', mood: 0 },
      { narrate: 'She doesn\u2019t look at him again.' },
    ] },
    { say: 'isolde', text: 'Eleven bridges. Good. Billet.', mood: 0 },
    { set: 'c9.won' },
    { if: ['c9.wren.stopped'], then: [
      { narrate: 'Loin learns Bridge Kick (3:00 at 108 %, the last 30 s at 125 %), Eleven Bridges (11 \u00d7 40 s at 115 %) and Pull Her Out (2:00 at 60 %). They\u2019re on the bike from now on.' },
    ], else: [
      { narrate: 'Loin learns Bridge Kick (3:00 at 108 %, the last 30 s at 125 %) and Eleven Bridges (11 \u00d7 40 s at 115 %). They\u2019re on the bike from now on.' },
    ] },
    { run: 'c9.night' },
  ],

  /* ---------- the night: Pip goes out of the window ---------- */
  'c9.night': [
    { fade: 'out' },
    { set: 'night' },
    { set: 'c9.night' },
    { warp: { map: 'bridgewater.billet', x: 11, y: 3, dir: 'up' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'That night, in the billet, the whole city still singing on the other side of the river, Loin can\u2019t sleep.' },
    { narrate: 'Pip gets up off the sill and goes out of the window into the dark, as she does every night.' },
    { set: 'c9.pip.away' },
    { narrate: 'Every night, since Lowfield. He\u2019s never once asked himself where.' },
    { choice: ['Follow her'], cancel: null, then: [[{ run: 'c9.roofs' }]] },
  ],
  // a scene of its own, saved as it starts
  'c9.roofs': [
    { checkpoint: true },
    { fade: 'out' },
    { set: 'c9.roof' },
    { warp: { map: 'bridgewater.east', x: 5, y: 3, dir: 'left' } },
    { fade: 'in' },
    { narrate: 'Down the stairs, out onto the quay. Across the water, on the roof of the house opposite, someone is waiting.' },
    { camera: '0.5,3' },
    { narrate: 'A rider with no light, in a long coat, his back to the river.' },
    { narrate: 'Pip lands on the roof beside him, the way she lands on Loin. He bends to her, takes something from her leg, and reads it by the city\u2019s lamps.' },
    { narrate: 'Then he folds it, and puts it away inside his coat, and puts his hand on her head, once, gently.' },
    { wait: 1.5 },
    { narrate: 'Loin is on the wrong side of the river. Bridge One is a hundred yards upstream.' },
    { camera: null },
    { fade: 'out' },
    { unset: 'c9.roof' },
    { narrate: 'Up the quay, over the bridge, round through the square and up an alley, up a wall, onto the roof.' },
    { narrate: 'By the time he\u2019s across, the roof is empty. There\u2019s nothing on it but the wind, and the city singing, and one grey feather.' },
    { warp: { map: 'bridgewater.billet', x: 11, y: 3, dir: 'up' } },
    { unset: 'c9.pip.away' },
    { fade: 'in' },
    { narrate: 'When he gets back to the billet, Pip is on the sill, asleep, with her head under her wing, as if she\u2019d never been anywhere.' },
    { say: 'pip', text: '...', mood: 0 },
    { run: 'c9.end' },
  ],
  'c9.end': [
    { checkpoint: true },
    { narrate: 'Every one of them has said it. Brannock in the ditch. Agathe on her mountain. Sable at her gate. Ivo on the salt. The Family didn\u2019t come to Lowfield.' },
    { narrate: 'The Hogfather wouldn\u2019t fight him in the wood. Breathe out on climbs, he said.' },
    { narrate: 'And Pip has been carrying notes to somebody, every night, since the barn.' },
    { unset: 'night' },
    { unset: 'c9.night' },
    { set: 'c9.done' },
    { narrate: 'The end of Act II.' },
  ],
  'c9.wren.asleep': [{ narrate: 'Wren, asleep, flat on her back with her arms out, as if she\u2019d fallen there.' }],

  /* ---------- after ---------- */
  'c9.vey.after': [{ say: 'vey', text: 'Keep the cape. It suits you better than it suits a Warden. Go away now, I\u2019m sulking.', mood: 0 }],
  'c9.vey.done': [{ say: 'vey', text: 'Who paid for your knighthood, Lowfield. Don\u2019t ask me again. I\u2019ve said it once and I\u2019ll be lucky if that doesn\u2019t cost me.', mood: 2 }],
  'c9.isolde.done': [{ say: 'isolde', text: 'Orders from Halden this morning. You\u2019re to go back with me, and the Council will see you. I don\u2019t know why. I wasn\u2019t told.', mood: 0 }],
  'c9.wren.done.stopped': [{ say: 'wren', text: 'Don\u2019t. Don\u2019t say anything. I owe you one. This isn\u2019t it.', mood: 0 }],
  'c9.wren.done.passed': [{ say: 'wren', text: 'It\u2019s my arm. It\u2019s fine. Go and stand somewhere else.', mood: 0 }],
  'c9.cot.done': [{ narrate: 'Your cot. Nobody has slept in it.' }],
  'c9.east.edge': [
    { if: ['c9.done'], then: [{ narrate: 'The city goes on east, bridge after bridge. Act III isn\u2019t built yet; this is as far as the story goes for now.' }], else: [{ narrate: 'The city goes on east, bridge after bridge, every one with a toll-house. The race goes that way tomorrow.' }] },
    { back: true },
  ],

  /* ---------- Gristle, along with him ---------- */
  'c9.gristle.with': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle is looking at the peacocks. The peacocks are looking at Gristle. Nobody is going to blink first.' }],
  'c9.gristle.with.twice': [{ narrate: 'Gristle has not blinked.' }],
  'c9.gristle.with.east': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle has found the smell of Edda\u2019s stall and wants nothing to do with it.' }],
  'c9.gristle.with.east.twice': [{ narrate: 'Gristle sneezes at the stall, on purpose.' }],
  'c9.gristle.with.billet': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle lies down across the door, the only one in the room not coughing.' }],
  'c9.gristle.with.billet.twice': [{ narrate: 'Gristle shifts so the door can\u2019t be opened without stepping on him.' }],
  'c9.gristle.with.race': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'All this noise. Gristle stands against Loin\u2019s leg and leans, hard.' }],
  'c9.gristle.with.race.twice': [{ narrate: 'Gristle leans harder.' }],
  'c9.gristle.with.done': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle looks up at the roofs across the river for a long time.' }],
  'c9.gristle.with.done.twice': [{ narrate: 'Gristle is still looking at the roofs.' }],
}
