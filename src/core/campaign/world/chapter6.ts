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
const road = new Painter(24, 14, 'g')
  .rect(0, 0, 24, 1, 't').rect(0, 13, 24, 1, 't').rect(0, 0, 1, 14, 't').rect(23, 0, 1, 14, 't')
  // the road, west back to town and east on toward Gloamwood
  .rect(0, 6, 24, 2, 'p')
  // the Sawtooth itself, up from the waystone between the rocks
  .rect(17, 0, 2, 6, 'p')
  .rect(13, 1, 3, 4, 'r').rect(20, 1, 3, 4, 'r').set(16, 1, 'r').set(19, 2, 'r').set(11, 10, 'r').set(21, 9, 'r')
  .set(15, 5, 'w').set(20, 5, 's')
  .set(4, 3, 't').set(8, 2, 't').set(3, 10, 't').set(9, 11, 't').set(15, 10, 't').set(19, 11, 't')
  .set(6, 9, 'F').set(17, 10, 'F').set(5, 2, 'F')

export const SAWTOOTH_ROAD: GameMap = {
  id: 'sawtooth.road',
  name: 'The Sawtooth road',
  rows: road.rows(),
  legend: {
    g: T('grass', true), t: T('tree', false), p: T('path', true), F: T('flowers', true), r: T('rock', false),
    w: T('waystone', false), s: T('sign', false),
  },
  warps: [
    // three steps in from the town's east edge, so Gristle comes in behind him clear of it
    { x: 0, y: 6, to: { map: 'bramblecross.town', x: 30, y: 9, dir: 'left' } },
    { x: 0, y: 7, to: { map: 'bramblecross.town', x: 30, y: 10, dir: 'left' } },
  ],
  npcs: [
    // at the bottom, her bike against the waystone, waiting for him to decide
    { id: 'agathe.foot', who: 'agathe', x: 15, y: 6, dir: 'left', keepsFacing: true, when: ['c6-agathe.won', '!c6.choice'], talk: [{ script: 'c6.foot.choice' }] },
  ],
  triggers: [
    // up the Sawtooth: the first switchbacks ridden, or walked once they have been
    ...[17, 18].flatMap((x) => [
      { x, y: 0, script: 'c6.climb.ask', when: ['c6', '!c6.half'] },
      { x, y: 0, script: 'c6.up', when: ['c6.half'] },
    ]),
    // the road on east, to Gloamwood: Chapter 7
    ...[6, 7].flatMap((y) => [
      { x: 23, y, script: 'c6.east', when: ['c6', '!c6.done'] },
      { x: 23, y, script: 'c6.east.later', when: ['c6.done'] },
    ]),
  ],
  things: [
    { x: 15, y: 5, talk: [{ when: ['c6.done'], script: 'c6.waystone.after' }, { script: 'c6.waystone' }] },
    { x: 20, y: 5, talk: [{ script: 'c6.road.sign' }] },
  ],
}

/* ---------- the hairpin: halfway up, the bend with the rail and the two crosses ---------- */
const hairpin = new Painter(22, 16, 'g')
  .rect(0, 0, 22, 1, 'r').rect(0, 15, 22, 1, 'r').rect(0, 0, 1, 16, 'r').rect(21, 0, 1, 16, 'r')
  // the mountain falling away beyond the bend
  .rect(1, 1, 12, 4, 'r')
  // up from the foot, round the bend, and on up to the farm
  .rect(4, 8, 2, 8, 'p').rect(4, 6, 12, 2, 'p').rect(14, 0, 2, 6, 'p')
  // the rail round the outside of the bend
  .rect(2, 5, 12, 1, 'f').rect(3, 6, 1, 5, 'f')
  // the two crosses, on the inside of it
  .set(7, 9, 'x').set(9, 9, 'x')
  .rect(17, 2, 3, 2, 'r').set(18, 7, 'r').set(19, 12, 'r').set(16, 13, 'r').rect(9, 12, 3, 2, 'r')
  .set(18, 5, 'o')
  .set(8, 11, 'F').set(12, 10, 'F').set(17, 9, 'F')

export const HAIRPIN: GameMap = {
  id: 'sawtooth.hairpin',
  name: 'The hairpin',
  rows: hairpin.rows(),
  legend: {
    g: T('grass', true), p: T('path', true), F: T('flowers', true), r: T('rock', false), f: T('fence', false), x: T('cross', false),
    o: T('trough', false),
  },
  warps: [
    { x: 4, y: 15, to: { map: 'sawtooth.road', x: 17, y: 2, dir: 'down' } },
    { x: 5, y: 15, to: { map: 'sawtooth.road', x: 18, y: 2, dir: 'down' } },
  ],
  npcs: [
    // a wild goat kid off the rocks, butting at anything on wheels
    { id: 'kidlet', who: 'kidlet', x: 18, y: 10, dir: 'left', wander: 1, when: ['c6', '!c6-kidlet.won'], talk: [{ when: ['c6-kidlet.lost'], script: 'c6.kidlet.again' }, { script: 'c6.kidlet' }] },
    // after supper, with the lantern, between her two boys
    { id: 'agathe.hairpin', who: 'agathe', x: 8, y: 10, dir: 'up', keepsFacing: true, when: ['c6.supper', '!c6.crosses'], talk: [{ script: 'c6.crosses' }] },
  ],
  triggers: [
    ...[14, 15].flatMap((x) => [
      { x, y: 0, script: 'c6.climb.ask2', when: ['c6.half', '!c6.top'] },
      { x, y: 0, script: 'c6.to.farm', when: ['c6.top'] },
    ]),
  ],
  things: [
    ...[7, 9].map((x) => ({ x, y: 9, talk: [{ when: ['c6.crosses'], script: 'c6.cross.after' }, { script: 'c6.cross' }] })),
    ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((x) => ({ x, y: 5, talk: [{ when: ['c6.crosses'], script: 'c6.rail.after' }, { script: 'c6.rail' }] })),
    { x: 18, y: 5, talk: [{ script: 'c6.spring' }] },
  ],
}

/* ---------- Agathe's farm, at the top ---------- */
const farm = new Painter(22, 14, 'g')
  .rect(0, 0, 22, 1, 'r').rect(0, 0, 1, 14, 'r').rect(21, 0, 1, 14, 'r').rect(0, 13, 22, 1, 't')
  // the house, and the barn
  .rect(2, 1, 7, 2, 'R').rect(2, 3, 7, 2, 'H').set(3, 4, 'W').set(7, 4, 'W').set(5, 4, 'D')
  .rect(13, 1, 7, 2, 'B').rect(13, 3, 7, 2, 'H').set(16, 4, 'b')
  .set(10, 3, 'P').set(11, 3, 'P').set(12, 4, 'o')
  // the path from the door down to the gate, and out of it
  .rect(5, 5, 7, 1, 'p').rect(10, 5, 2, 9, 'p')
  .rect(1, 12, 9, 1, 'f').rect(12, 12, 9, 1, 'f').set(10, 12, 'G').set(11, 12, 'G')
  .set(9, 11, 's')
  .set(3, 9, 'F').set(17, 8, 'F').set(15, 10, 'F').set(6, 10, 'F')

export const FARM: GameMap = {
  id: 'sawtooth.farm',
  name: 'Agathe’s farm',
  rows: farm.rows(),
  legend: {
    g: T('grass', true), p: T('path', true), F: T('flowers', true), r: T('rock', false), t: T('tree', false), f: T('fence', false),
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
    { id: 'agathe.gate', who: 'agathe', x: 10, y: 10, dir: 'down', when: ['c6.top', '!c6.gate'], talk: [{ script: 'c6.gate.again' }] },
    // in the morning, with her bike, the price of supper
    { id: 'agathe.yard', who: 'agathe', x: 10, y: 9, dir: 'down', when: ['c6.morning', '!c6-agathe.won'], talk: [{ when: ['c6-agathe.lost'], script: 'c6.agathe.again' }, { script: 'c6.agathe' }] },
    // home again, if he let her go
    { id: 'agathe.home', who: 'agathe', x: 11, y: 7, dir: 'down', when: ['c6.agathe.free'], talk: [{ when: ['c6.agathe.home.1'], script: 'c6.agathe.home.again' }, { script: 'c6.agathe.home' }] },
    { id: 'bell', who: 'bell', x: 13, y: 9, dir: 'left', when: ['c6.top'], talk: [{ when: ['c6.choice', '!c6.agathe.free'], script: 'c6.bell.alone' }, { when: ['c6-agathe.p1.won'], script: 'c6.bell.after' }, { script: 'c6.bell' }] },
    { id: 'moss', who: 'moss', x: 15, y: 10, dir: 'left', wander: 1, when: ['c6.top'], talk: [{ when: ['c6.choice', '!c6.agathe.free'], script: 'c6.moss.alone' }, { when: ['c6-agathe.p1.won'], script: 'c6.moss.after' }, { script: 'c6.moss' }] },
  ],
  things: [
    { x: 9, y: 11, talk: [{ script: 'c6.farm.sign' }] },
    ...[3, 7].map((x) => ({ x, y: 4, talk: [{ when: ['c6.choice', '!c6.agathe.free'], script: 'c6.farm.window.empty' }, { when: ['c6.crosses', '!c6.morning'], script: 'c6.farm.window.night' }, { script: 'c6.farm.window' }] })),
    { x: 16, y: 4, talk: [{ script: 'c6.barn' }] },
    ...[10, 11].map((x) => ({ x, y: 3, talk: [{ script: 'c6.woodpile' }] })),
    { x: 12, y: 4, talk: [{ script: 'c6.pump' }] },
  ],
}

/* ---------- her kitchen ---------- */
const house = new Painter(14, 9, '.')
  .rect(0, 0, 14, 1, '#').rect(0, 0, 1, 9, '#').rect(13, 0, 1, 9, '#').rect(0, 8, 14, 1, '#')
  .set(4, 0, 'w').set(11, 0, 'w').set(7, 0, 'P').set(8, 0, 'P')
  .set(2, 1, 's').set(3, 1, 's')
  .rect(5, 4, 3, 1, 'T').set(4, 4, 'c').set(8, 4, 'c')
  .set(12, 1, 'b').set(12, 2, 'b').set(10, 1, 'd')
  .set(6, 8, 'D').set(7, 8, 'D')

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
  things: [
    ...[1, 2].map((y) => ({ x: 12, y, talk: [{ when: ['c6.morning'], script: 'c6.cot.morning' }, { when: ['c6.crosses'], script: 'c6.sleep' }, { script: 'c6.cot.notyet' }] })),
    ...[2, 3].map((x) => ({ x, y: 1, talk: [{ when: ['c6.supper'], script: 'c6.stove.after' }, { script: 'c6.stove' }] })),
    ...[7, 8].map((x) => ({ x, y: 0, talk: [{ when: ['c6.crosses'], script: 'c6.photos.after' }, { script: 'c6.photos' }] })),
    ...[5, 6, 7].map((x) => ({ x, y: 4, talk: [{ script: 'c6.table' }] })),
    { x: 10, y: 1, talk: [{ script: 'c6.dresser' }] },
    ...[4, 11].map((x) => ({ x, y: 0, talk: [{ when: ['c6.crosses', '!c6.morning'], script: 'c6.window.night' }, { script: 'c6.window' }] })),
  ],
}

/** What Chapter 6 adds to earlier maps: nothing on the maps themselves; the town's east road is handed on in its script. */
export const CHAPTER6_ADDS: Readonly<Record<string, MapAdds>> = {}

/* ---------- the scripts ---------- */
const TO_FARM_GATE = { map: 'sawtooth.farm', x: 10, y: 12, dir: 'up' } as const

export const CHAPTER6_SCRIPTS: Readonly<Record<string, Script>> = {
  // from the Toll Gate's east road, the morning after Chapter 5
  'c6.open': [
    { chapter: 6, title: 'The Sawtooth' },
    { set: 'c6' },
    { warp: { map: 'sawtooth.road', x: 3, y: 6, dir: 'right' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'Fell’s people are frightened, and frightened people talk. By the time Loin has finished Bryn’s rolls, three of them have told him the same thing.' },
    { narrate: 'The Family’s big money goes up the Sawtooth. To a farm at the top, and a woman called Mother Agathe.' },
    { narrate: 'There’s a knife in the crate. A barn knife, off the rack at Lowfield, from the night. He hasn’t taken it out since. He knows exactly where it is.' },
  ],
  'c6.into': [{ warp: { map: 'sawtooth.road', x: 3, y: 6, dir: 'right' } }],
  'c6.east': [{ narrate: 'The road on east goes into the trees, toward Gloamwood. Not today. The mountain first.' }, { back: true }],
  'c6.east.later': [{ narrate: 'The road on east, into Gloamwood. Chapter 7 isn’t built yet; this is as far as the story goes for now.' }, { back: true }],
  'c6.waystone': [{ narrate: 'THE SAWTOOTH. HILL FARMS. Under it somebody has cut, deeper and more recently: ALL OF IT UP.' }],
  'c6.waystone.after': [{ narrate: 'THE SAWTOOTH. HILL FARMS. ALL OF IT UP. There’s a scrape on the stone at handlebar height, where she leaned her bike.' }],
  'c6.road.sign': [{ narrate: 'NO WARDENS PAST THIS POINT. Nobody’s signed it. Nobody needed to.' }],

  /* the climb */
  'c6.climb.ask': [
    { narrate: 'The Sawtooth goes straight up off the road between the rocks, and then it doesn’t go straight anywhere. Switchbacks, all the way to the top.' },
    { narrate: 'Low gear, low cadence, and hold it. Under 75 rpm. The mountain doesn’t care how fast your legs go round.' },
    { choice: ['Ride the first switchbacks (10 min at 88 to 95 %, under 75 rpm)', 'Not yet'], then: [
      [{ ride: 'c6.climb.1' }],
      [{ narrate: 'Loin looks up at it, and his legs look up at it, and they come back down the road a few steps to think.' }, { back: true }],
    ] },
  ],
  'c6.climb.1.done': [
    { fade: 'out' },
    { set: 'c6.half' },
    { warp: { map: 'sawtooth.hairpin', x: 4, y: 11, dir: 'up' } },
    { checkpoint: true },
    { fade: 'in' },
    { if: ['c6.climb.1.under'], then: [{ narrate: 'He gets there. It isn’t pretty, and nobody saw.' }] },
    { narrate: 'Halfway, about. A hairpin with an iron rail round the outside of it, and the valley a long way down below the rail.' },
    { narrate: 'Two wooden crosses on the inside of the bend, the grass cut neat round them.' },
  ],
  'c6.up': [{ warp: { map: 'sawtooth.hairpin', x: 4, y: 13, dir: 'up' } }],
  'c6.climb.ask2': [
    { narrate: 'The rest of the Sawtooth: two more sets of switchbacks, steeper. Somewhere up there is a farm.' },
    { choice: ['Ride the rest of the climb (2 \u00d7 10 min at 88 to 95 %, under 75 rpm)', 'Not yet'], then: [
      [{ ride: 'c6.climb.2' }],
      [{ narrate: 'He stops and gets his breath. The mountain waits. It’s good at that.' }, { back: true }],
    ] },
  ],
  'c6.climb.2.done': [
    { fade: 'out' },
    { if: ['c6.climb.2.under'], then: [{ narrate: 'His legs went somewhere in the second set and haven’t come back.' }] },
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
    { narrate: 'A kidlet climbs, and a spinner glances off a climber. Gristle doesn’t glance off anything.' },
    { choice: ['Send your pets in', 'Leave it'], then: [
      [{ checkpoint: true }, { fight: 'c6-kidlet', phase: 1 }],
      [{ narrate: 'The kidlet watches him go with its head down, ready, in case he changes his mind.' }],
    ] },
  ],
  'c6.kidlet.again': [
    { narrate: 'The kidlet is back on its rock, chewing, as if it hadn’t just knocked your pets off the road.' },
    { choice: ['Send your pets in again', 'Leave it'], then: [
      [{ checkpoint: true }, { fight: 'c6-kidlet', phase: 1 }],
      [{ narrate: 'It bleats at him. It sounds like a laugh.' }],
    ] },
  ],
  'c6-kidlet.after': [
    { if: ['c6-kidlet.won'], then: [
      { narrate: 'The kidlet gives up, all at once, and goes off up the rocks in three bounces as if it was leaving anyway.' },
      { walk: 'kidlet', path: ['up', 'up', 'up', 'up'], off: true },
      { narrate: 'Pip, the field mouse and Gristle go up a level each.' },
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
    { fade: 'in' },
    { narrate: 'He comes over the top with nothing left in his legs but the anger, and not much of that.' },
    { narrate: 'A farm. A gate. A woman at the gate, enormous, in an apron, with a wooden spoon in her hand, as if she’d heard him coming from halfway down.' },
    { narrate: 'She looks at his shoulder. At the pigeon. At the razorback. At him.' },
    { say: 'agathe', text: 'Bloody hell. Sit down before you fall down, you stupid boy.', mood: 1 },
    { say: 'agathe', text: 'No. Don’t talk. Whatever it is, it’ll keep till you’ve eaten. Pot’s on. In.', mood: 0 },
    { walk: 'agathe.gate', to: [[10, 5], [5, 5]], path: ['up'], off: true },
    { set: 'c6.gate' },
    { narrate: 'Two old dogs come round the side of the barn to look at him, a ginger one and a grey. The grey one growls at Gristle. Gristle doesn’t blink.' },
  ],
  'c6.gate.again': [{ say: 'agathe', text: 'In, I said.', mood: 0 }],

  /* supper */
  'c6.supper': [
    { say: 'agathe', text: 'Sit. Not there, that’s Bell’s. There.', mood: 0 },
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
    { narrate: 'Loin learns Supper First.' },
    { set: 'c6.supper' },
    { set: 'dusk' },
    { say: 'agathe', text: 'Coat. You’ll walk that down or you’ll be sick on my floor.', mood: 0 },
    { fade: 'out' },
    { warp: { map: 'sawtooth.hairpin', x: 8, y: 7, dir: 'down' } },
    { run: 'c6.crosses' },
  ],
  'c6.crosses': [
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'She walks him down to the hairpin with a lantern, and stops between the two crosses, and doesn’t say anything for a while.' },
    { say: 'agathe', text: 'Tomas and Jude. Nine years ago this autumn. Both of them, on the one bend, on the one night.', mood: 1 },
    { say: 'agathe', text: 'The Wardens took money to put a rail on this bend for twenty years. Twenty years. Every farm on the mountain paid it.', mood: 1 },
    { say: 'agathe', text: 'The Family put that rail up in a month.', mood: 0 },
    { narrate: 'She puts her hand on the rail, the way you’d put it on a horse.' },
    { say: 'agathe', text: 'I won’t tell you they’re good. They break legs. They burn barns. They take farms off people who can’t pay, and I’ve done some of it myself, and I’m not sorry enough.', mood: 0 },
    { say: 'agathe', text: 'But they don’t come into a yard at night. And they don’t hang children on hooks. Anyone who tells you they do is selling something.', mood: 1 },
    { say: 'agathe', text: 'Whoever did your lot wanted you up this mountain with that knife. Ask yourself why.', mood: 1 },
    { say: 'loin', text: '...', mood: 2 },
    { set: 'c6.crosses' },
    { unset: 'dusk' },
    { set: 'night' },
    { narrate: 'She takes the lantern back up the road ahead of him, slowly. He follows the light.' },
    { fade: 'out' },
    { warp: { map: 'sawtooth.house', x: 12, y: 3, dir: 'up' } },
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
    { warp: { map: 'sawtooth.house', x: 12, y: 3, dir: 'up' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'Morning. The lamp’s out and the cup’s washed up. Through the window, Agathe is out in the yard, pumping her tyres.' },
  ],
  'c6.cot.notyet': [{ narrate: 'A cot by the stove, a folded blanket on the end of it. Somebody’s slept on it a lot of nights, and none of them was her.' }],
  'c6.cot.morning': [{ narrate: 'The blanket’s folded back the way it was. She’ll want it for the next one.' }],
  'c6.stove': [{ narrate: 'A big black range, and on it a pot that could feed the whole of Lowfield. Could have.' }],
  'c6.stove.after': [{ narrate: 'The pot’s scraped clean and full of water for tomorrow. There’s always a tomorrow up here.' }],
  'c6.photos': [{ narrate: 'Two boys on one bike, laughing at whoever’s holding the camera. The same two, older, on two bikes, trying not to.' }],
  'c6.photos.after': [{ narrate: 'Tomas and Jude. The older one has her hands. The younger one has her chin, and is pulling a face with it.' }],
  'c6.table': [{ narrate: 'Scrubbed white. Six chairs, though there are only four round it now. Two are against the wall.' }],
  'c6.dresser': [{ narrate: 'Plates, a lot of them, all odd. Every one of them somebody’s left behind.' }],
  'c6.window': [{ narrate: 'The yard, the barn, and past the fence nothing at all: the whole valley, small and green and far down.' }],
  'c6.window.night': [{ narrate: 'Dark, and a long way down in it a few lights. Bramblecross. Further down, where Lowfield was, nothing.' }],

  /* the yard */
  'c6.farm.sign': [{ narrate: 'AGATHE’S. SOUP. RIDERS WELCOME. Painted under it, smaller, and newer: WARDENS NOT.' }],
  'c6.farm.window': [{ narrate: 'Her kitchen. The range, the long table, the two boys on the wall.' }],
  'c6.farm.window.night': [{ narrate: 'The lamp’s still lit. She’s at the table where he left her, not doing anything.' }],
  'c6.farm.window.empty': [{ narrate: 'The kitchen. The pot on the range, cold. Nobody’s lit the lamp.' }],
  'c6.barn': [{ narrate: 'Shut. Through the gap in the boards, a dozen bikes in a row, every one a different size. Guests’.' }],
  'c6.woodpile': [{ narrate: 'Split and stacked, enough for the winter and the one after. She does it herself. You can tell by the size of the logs.' }],
  'c6.pump': [{ narrate: 'A pump and a trough. The water comes up off the mountain colder than the spring.' }],
  'c6.bell': [{ narrate: 'Bell, the ginger one. Old, and slow, and she watches everything you do like she’ll be asked about it later.' }],
  'c6.bell.after': [{ narrate: 'Bell has her chin on her paws. She thumps her tail on the ground, once, which from Bell is a great deal.' }],
  'c6.bell.alone': [{ narrate: 'Bell is at the gate, looking down the road. She doesn’t look round when he comes by. She’s waiting for somebody else.' }],
  'c6.moss': [{ narrate: 'Moss, the grey. Half blind, all shag, and he bites. He growls at Gristle. Gristle looks at him.' }],
  'c6.moss.after': [{ narrate: 'Moss growls at Gristle, once, for form’s sake, and lies down with his back to him.' }],
  'c6.moss.alone': [{ narrate: 'Moss hasn’t eaten. The bowl by the door is full, and he’s lying by it, and growls at nobody.' }],

  /* the price of supper */
  'c6.agathe': [
    { say: 'agathe', text: 'There he is. Sleep? No. Nobody does, the first night.', mood: 0 },
    { say: 'agathe', text: 'Price of supper. Everybody who comes up my mountain, I ride back down it. Nobody’s told me no yet, and you won’t be the first.', mood: 1 },
    { say: 'agathe', text: 'Bell and Moss want a look at your lot first. They don’t get many visitors who bite back.', mood: 1 },
    { narrate: 'Bell is a climber, and a spinner glances off a climber. Moss is a diesel, and a diesel wears a climber down. Spin hard and early at Moss, and keep Gristle for Bell.' },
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
      { narrate: 'Moss stands over your pets until they stop trying. Bell licks the field mouse, which is worse. They’ll run alongside her all the way down.' },
      { say: 'agathe', text: 'Never mind. They’ve had longer at it.', mood: 0 },
    ] },
    { say: 'agathe', text: 'Right. Down we go. Keep up, or don’t. I’ll wait at the bottom either way.', mood: 1 },
    { narrate: 'She goes off the gate like the mountain owes her money. Every hairpin she attacks: out of the saddle, round, and gone again, and her legs never drop.' },
    { fight: 'c6-agathe', phase: 2 },
  ],
  'c6.agathe.again': [
    { say: 'agathe', text: 'Again? Good. Price of supper’s not paid till you’re on my wheel at the bottom.', mood: 1 },
    { choice: ['Go again (Agathe, live on the bike)', 'Not yet'], then: [
      [{ narrate: 'She swings a leg over her bike as if it weighs nothing, and it doesn’t, and neither does she.' }, { fight: 'c6-agathe', phase: 2 }],
      [{ say: 'agathe', text: 'Have a drink of water. I’ll still be here.', mood: 0 }],
    ] },
  ],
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
      { say: 'agathe', text: 'Again. You were close on the hairpins. Closer than most.', mood: 0 },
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
        { set: 'c6.choice' }, { set: 'c6.agathe.wardens' },
        { narrate: 'He walks her into Bramblecross. She pushes her bike the whole way, and doesn’t say a word.' },
        { narrate: 'Hollis looks at her for a long time, and at Loin, and unlocks the back room of the post. At the door she turns round.' },
        { say: 'agathe', text: 'Somebody feed my dogs. Twice a day. Moss bites.', mood: 0 },
        { fade: 'out' }, { leave: 'agathe.foot' }, { fade: 'in' },
      ],
      [
        { set: 'c6.choice' }, { set: 'c6.agathe.free' },
        { narrate: 'Loin gets back on his bike. Agathe watches him do it, and nods, as if he’s got a sum right.' },
        { say: 'agathe', text: 'Go on, then. Soup’s on, whenever. Bring the pig.', mood: 1 },
        { narrate: 'She rides back up the mountain slowly, the way you’d ride home.' },
        { fade: 'out' }, { leave: 'agathe.foot' }, { fade: 'in' },
      ],
      [
        { set: 'c6.choice' }, { set: 'c6.agathe.dead' },
        { narrate: 'He takes the barn knife out of the crate. She doesn’t run, and she doesn’t put her hands up. She looks at him the whole time, the way she watched him eat.' },
        { narrate: 'It isn’t quick. She’s a big woman, and she doesn’t make it easy, and she never once looks away.' },
        { narrate: 'Gristle watches all of it. Pip flies off up the mountain and doesn’t come back until dark.' },
        { fade: 'out' }, { leave: 'agathe.foot' }, { fade: 'in' },
      ],
    ] },
    { camera: null },
    { narrate: 'Loin learns Sawtooth Grind and Hairpin.' },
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

  /* Gristle */
  'c6.gristle.with': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks up the mountain, then at the crate, where the knife is. He’s known it was there since Bramblecross.' }],
  'c6.gristle.with.twice': [{ narrate: 'Gristle snorts at the rock, and keeps his length back.' }],
  'c6.gristle.with.farm': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle keeps one eye on Moss and the other on the kitchen door, where the smell is coming from.' }],
  'c6.gristle.with.farm.twice': [{ narrate: 'Moss growls. Gristle doesn’t even turn his head.' }],
  'c6.gristle.with.night': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle was given a bowl of his own. He ate it, and then he ate Moss’s, and Moss let him.' }],
  'c6.gristle.with.night.twice': [{ narrate: 'Gristle lies down facing the door, the way he does, and doesn’t close his eyes.' }],
  'c6.gristle.with.morning': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle watches Agathe pump her tyres. He looks at her legs, then at Loin’s, as if he’s doing a sum.' }],
  'c6.gristle.with.morning.twice': [{ narrate: 'Gristle stamps. He wants to get going. So, it seems, does she.' }],
  'c6.gristle.with.done': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks back up the Sawtooth, then at Loin, and keeps his length back.' }],
  'c6.gristle.with.done.twice': [{ narrate: 'Gristle snuffles at the road east, into the trees, and doesn’t like it.' }],
}
