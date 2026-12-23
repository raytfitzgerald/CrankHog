// Act I, Chapter 2: The lane. Tusker teaches descending on the farm lane, the collector comes to the gate, Hester
// races Loin to the bridge, Pip carries a note, and a badger on the lane brings the field mouse. Ray's story, r02.md.
// Flag names and map ids are save keys: never rename one.

import { type MapAdds } from './extend'
import { Painter } from '../../world/paint'
import { type GameMap, type Script, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

/* ---------- the lane: the top field, the lane down, the bend, the river, the bridge, the loft ---------- */
const lane = new Painter(20, 30, 'g')
  .rect(0, 0, 20, 1, 't').rect(0, 0, 1, 30, 't').rect(19, 0, 1, 30, 't').rect(0, 29, 20, 1, 't')
  // the top field and its fence; the graves go here (Chapter 4)
  .rect(1, 7, 18, 1, 'f').set(9, 7, 'x')
  // the lane, steep, down to the bend
  .rect(9, 0, 1, 19, 'p').rect(9, 19, 5, 1, 'p').rect(13, 19, 1, 3, 'p')
  // trees along the lane
  .rect(5, 9, 2, 2, 't').rect(12, 10, 2, 2, 't').rect(4, 14, 2, 2, 't').rect(14, 14, 2, 2, 't').set(7, 12, 't').set(11, 15, 't')
  // the hedge outside the bend, where Loin goes in
  .rect(8, 16, 1, 5, 'h').rect(8, 20, 5, 1, 'h')
  // the river and the bridge
  .rect(1, 22, 18, 2, 'w').rect(12, 22, 3, 2, '=')
  // the valley road on the far side, west to the village and south up the valley
  .rect(13, 24, 1, 5, 'p').rect(0, 26, 13, 1, 'p').set(13, 29, 'p').set(0, 26, 'p')
  // the waystone
  .set(11, 25, 'S')
  // Old Coyle's pigeon loft
  .rect(15, 24, 4, 2, 'K').rect(15, 26, 4, 1, 'B')

export const LANE: GameMap = {
  id: 'lowfield.lane',
  name: 'The lane',
  rows: lane.rows(),
  legend: {
    g: T('grass', true), t: T('tree', false), p: T('path', true), f: T('fence', false), x: T('gate', true), h: T('hedge', false),
    w: T('water', false), '=': T('bridge', true), S: T('waystone', false), K: T('barnroof', false), B: T('barnwall', false),
  },
  warps: [
    { x: 9, y: 0, to: { map: 'lowfield.yard', x: 15, y: 16, dir: 'up' } },
    { x: 0, y: 26, to: { map: 'lowfield.green', x: 22, y: 8, dir: 'left' } },
  ],
  npcs: [
    { id: 'tusker.bend', who: 'tusker', x: 11, y: 18, dir: 'left', when: ['c2', '!c2.lane'], talk: [{ when: ['c2.tusker.asked'], script: 'c2.tusker.lane.again' }, { script: 'c2.tusker.lane' }] },
    { id: 'hester.top', who: 'hester', x: 8, y: 5, dir: 'down', when: ['c2', '!c2.lane'], talk: [{ when: ['c2.h.top'], script: 'c2.hester.top2' }, { script: 'c2.hester.top' }] },
    { id: 'barnaby.top', who: 'barnaby', x: 11, y: 5, dir: 'down', when: ['c2', '!c2.lane'], talk: [{ when: ['c2.b.top'], script: 'c2.barnaby.top2' }, { script: 'c2.barnaby.top' }] },
    { id: 'badger', who: 'badger', x: 9, y: 13, dir: 'left', when: ['pip', '!c2-badger.won'], talk: [{ when: ['c2.badger.asked'], script: 'c2.badger.again' }, { script: 'c2.badger' }] },
    // at his loft in Chapter 2; on Fair day he's on the green (coyle.fair), and back after it (coyle.loft4, a tile along, so the corner by the trike's bits stays open)
    // a tile along from the corner by his loft, never on its ways in (15,27 and 16,27), so the corner always opens
    { id: 'coyle.loft', who: 'coyle', x: 15, y: 28, dir: 'up', when: ['c2', '!c3'], wander: 1, keepOff: [[15, 27], [16, 27]], talk: [{ when: ['!c2.coyle.toll'], script: 'c2.coyle' }, { script: 'c2.coyle.again' }] },
    // he never stands on 15,27, the only way into the corner where the pram wheel leans and the trike's top side
    { id: 'coyle.loft4', who: 'coyle', x: 14, y: 28, dir: 'up', when: ['c3-fair.done', '!c4.lights'], wander: 1, keepOff: [[15, 27]], talk: [{ script: 'c3.coyle.home' }] },
    // fishing off the bridge, as he does every morning
    { id: 'jory', who: 'jory', x: 14, y: 23, dir: 'left', when: ['!c4.lights'], talk: [{ when: ['c3-fair.done'], script: 'c3.jory' }, { when: ['c3.letter'], script: 'c3.jory.morning' }, { when: ['c2.jory.1'], script: 'c2.jory.2' }, { script: 'c2.jory' }] },
    { id: 'jory.after', who: 'jory', x: 14, y: 23, dir: 'left', when: ['c4.dawn'], talk: [{ script: 'c4.jory' }] },
  ],
  decor: [
    { who: 'soot.roof', x: 17, y: 24, when: ['!c4.lights'] },
    // Coyle's tricycle by the loft; after the Fair it's in bits ("It'll be in bits till next year")
    { who: 'trike', x: 18, y: 28, dir: 'left', when: ['c2', '!c3'], block: true },
    // in bits a tile in from the corner, out of the trees' shade, under Coyle's eye; a pram wheel leans on the loft wall
    { who: 'trike.bits', x: 17, y: 28, dir: 'left', when: ['c3-fair.done', '!c4.lights'], block: true },
    { who: 'pramwheel', x: 18, y: 27, when: ['c3-fair.done', '!c4.lights'], block: true },
  ],
  things: [
    { x: 11, y: 25, talk: [{ when: ['c2.waystone'], script: 'c2.waystone.known' }, { script: 'c2.waystone' }] },
    ...[8, 9, 10, 11, 12].map((x) => ({ x, y: 20, talk: [{ when: ['c4.dawn'], script: 'c4.hedge' }, { script: 'c2.hedge' }] })),
    ...[16, 17, 18, 19].map((y) => ({ x: 8, y, talk: [{ when: ['c4.dawn'], script: 'c4.hedge' }, { script: 'c2.hedge' }] })),
    ...[15, 16, 17, 18].map((x) => ({ x, y: 26, talk: [{ when: ['away'], script: 'c3.coyle.loft' }, { when: ['c4.dawn'], script: 'c4.loft' }, { script: 'c2.loft' }] })),
    ...[2, 4, 6, 8, 10, 16, 18].map((x) => ({ x, y: 22, talk: [{ when: ['c4.dawn'], script: 'c4.river' }, { script: 'c2.river' }] })),
    { x: 18, y: 28, talk: [{ when: ['c3-fair.done', '!c4.lights'], script: 'c3.trike.bits' }, { when: ['c2', '!c3'], script: 'c2.trike' }] },    { x: 17, y: 28, talk: [{ when: ['c3-fair.done', '!c4.lights'], script: 'c3.trike.bits' }] },
    { x: 18, y: 27, talk: [{ when: ['c3-fair.done', '!c4.lights'], script: 'c3.pramwheel' }] },
  ],
  triggers: [
    { x: 13, y: 29, script: 'c2.valley', when: ['!c4.dawn'] },
    { x: 13, y: 29, script: 'c4.valley', when: ['c4.dawn'] },
    { x: 9, y: 8, script: 'c2.lane.top', when: ['c2', '!c2.lane'], once: true },
  ],
}

/* ---------- what Chapter 2 adds to Chapter 1's maps ---------- */
export const CHAPTER2_ADDS: Readonly<Record<string, MapAdds>> = {
  'lowfield.house': {
    things: [
      // the boots by the door: who's out, and who's been in the hedge
      ...[8, 9].map((x) => ({ x, y: 9, talk: [{ when: ['c2', '!c3', '!c2.lane'], script: 'c2.boots' }, { when: ['c2', '!c3'], script: 'c2.boots.after' }] })),
      // the stove through the day: porridge in the morning, supper on after the lane, banked down for the night
      ...[10, 11].map((x) => ({ x, y: 1, talk: [
        { when: ['c2-badger.won', 'c2-hester.done', '!c3'], script: 'c2.stove.bed' },
        { when: ['pip', '!c3'], script: 'c2.stove.day3' },
        { when: ['c2.lane', '!c3'], script: 'c2.stove.day' },
      ] })),
      // the evening before the Fair, after the badger: the window as the day goes
      ...[4, 10, 15].map((x) => ({ x, y: 0, talk: [{ when: ['c2-badger.won', 'c2-hester.done', '!c3'], script: 'c2.window.evening' }] })),
      ...[1, 2].map((y) => ({ x: 1, y, talk: [
      { when: ['c1.slice', '!c2'], script: 'c1.bed.sleep' },
      { when: ['c2', '!c3', 'c2-badger.won', 'c2-hester.done'], script: 'c2.bed.sleep' },
      { when: ['c2', '!c3'], script: 'c2.bed.notyet' },
    ] })),
    ],
    // Chapter 1's kitchen is Chapter 1's: from here each chapter puts them where they are
    hide: { tusker: ['!c2'], marjoram: ['!c2'] },
    npcs: [
      { id: 'marjoram.c2', who: 'marjoram', x: 11, y: 2, dir: 'up', when: ['c2', '!c3'], talk: [
        { when: ['!c2.lane', 'c2.m.1'], script: 'c2.marjoram.window2' },
        { when: ['!c2.lane'], script: 'c2.marjoram.window' },
        { when: ['c2-badger.won', 'c2-hester.done'], script: 'c2.marjoram.bed' },
        // the next morning: yesterday's man at the gate is yesterday's
        { when: ['pip', 'c2.m.3'], script: 'c2.marjoram.day3b' },
        { when: ['pip'], script: 'c2.marjoram.day3' },
        { when: ['c2.m.2'], script: 'c2.marjoram.collector2' },
        { script: 'c2.marjoram.collector' },
      ] },
      { id: 'tusker.c2', who: 'tusker', x: 10, y: 4, dir: 'left', when: ['c2.lane', '!c3'], talk: [{ when: ['pip'], script: 'c2.tusker.day3' }, { when: ['c2.t.1'], script: 'c2.tusker.hedge2' }, { script: 'c2.tusker.hedge' }] },
    ],
  },
  'lowfield.barn': {
    npcs: [{ id: 'barnaby.bench', who: 'barnaby', x: 15, y: 2, dir: 'up', when: ['c2.lane', '!c3'], talk: [{ script: 'c2.barnaby.bench' }] }],
  },
  'lowfield.yard': {
    triggers: [{ x: 15, y: 17, script: 'c2.to.lane', when: ['c2'] }],
    things: [9, 10].map((x) => ({ x, y: 6, talk: [{ when: ['c2-badger.won', '!c3.packet'], script: 'c2.bike.mouse' }] })),
    hide: { 'hester.yard': ['!c2'], bracken: ['!c3.letter'] },
    npcs: [
      { id: 'collector', who: 'collector', x: 15, y: 15, dir: 'up', when: ['c2.lane', '!c2.collector'], talk: [{ script: 'c2.collector.again' }] },
      // his black bike, leant by the gate a tile off while he talks; he wheels it back down the lane
      { id: 'collector.bike', who: 'bike.rider', x: 17, y: 15, dir: 'left', when: ['c2.lane', '!c2.collector'], talk: [{ script: 'c2.collector.bike' }] },
      { id: 'marjoram.gate', who: 'marjoram', x: 15, y: 13, dir: 'down', when: ['c2.lane', '!c2.collector'], talk: [{ script: 'c2.collector.again' }] },
      { id: 'hester.race', who: 'hester', x: 17, y: 12, dir: 'left', when: ['c2.collector', '!c2-hester.done'], talk: [{ when: ['c2.hester.asked'], script: 'c2.hester.race.again' }, { script: 'c2.hester.race' }] },
      { id: 'hester.c2', who: 'hester', x: 18, y: 9, dir: 'left', when: ['c2-hester.done', '!c3'], wander: 2, talk: [{ when: ['c2.hester.let', 'c2.h.let'], script: 'c2.hester.let.after2' }, { when: ['c2.hester.let'], script: 'c2.hester.let.after' }, { when: ['c2.hester.beaten', 'c2.h.chain'], script: 'c2.hester.beaten.after2' }, { when: ['c2.hester.beaten'], script: 'c2.hester.beaten.after' }, { script: 'c2.hester.after' }] },
      // kept for old saves' sake but never shown: Pip follows Loin from the night she joins (guide.ts)
      { id: 'pip.yard', who: 'pip', x: 19, y: 8, dir: 'left', when: ['pip', '!pip'], talk: [{ script: 'c2.pip' }] },
    ],
    // Hester's night: Pip on her hand, gone with the note, and back with Coyle's answer. Her arm is held out from her
    // shoulder while Pip is on it (the cast sprite has none to raise), and Pip stands on its forearm
    decor: [
      { who: 'arm.hester', x: 18, y: 9, dir: 'left', dx: 8, when: ['night', '!pip', '!c2.note.out'], held: true },
      { who: 'arm.hester', x: 18, y: 9, dir: 'left', dx: 8, when: ['night', '!pip', 'c2.note.back'], held: true },
      { who: 'pip', x: 18, y: 9, dir: 'left', dx: 14, dy: -9, when: ['night', '!pip', '!c2.note.out'], held: true },
      { who: 'pip', x: 18, y: 9, dir: 'left', dx: 14, dy: -9, when: ['night', '!pip', 'c2.note.back'], held: true },
    ],
  },
}

/* ---------- the scripts ---------- */
export const CHAPTER2_SCRIPTS: Readonly<Record<string, Script>> = {
  'c2.open': [
    { fade: 'out' },
    { narrate: 'You sleep like the dead. Barnaby says you snore like a hedge trimmer. Hester says like a hedge trimmer in a hedge.' },
    { chapter: 2, title: 'The lane' },
    { set: 'c2' },
    { unset: 'c1.bracken.barn' },
    { warp: { map: 'lowfield.lane', x: 9, y: 6, dir: 'down' } },
    { fade: 'in' },
    { narrate: 'The farm lane drops from the top field to the bridge. Three hundred metres, steep, with a bend at the bottom that Marjoram has forbidden twice.' },
    { narrate: 'Tusker is standing at the bend on his bad hip. He teaches all his children to descend here anyway, one at a time.' },
  ],
  'c2.bed.notyet': [
    { narrate: 'Not tired. Not yet.' },
    { if: ['!c2.lane'], then: [{ narrate: 'Tusker\u2019s waiting at the bend in the lane.' }] },
    { if: ['c2.lane', '!c2-hester.done'], then: [{ narrate: 'Hester wants a race. She will not stop wanting a race.' }] },
    { if: ['pip', '!c2-badger.won'], then: [{ narrate: 'And there\u2019s a badger sitting in the lane, in everybody\u2019s way.' }] },
  ],
  'c2.bed.sleep': [
    { narrate: 'Your bed. You could sleep for a week. Tomorrow\u2019s the Fair.' },
    { choice: ['Sleep', 'Not yet'], start: 1, cancel: 1, then: [[{ run: 'c3.open' }], [{ narrate: 'Not yet.' }]] },
  ],
  'c2.boots': [{ narrate: 'Marjoram\u2019s boots by the door, and nobody else\u2019s. Everyone else is out on the lane in theirs, being shouted at.' }],
  'c2.boots.after': [{ narrate: 'Boots by the door. Yours have hedge in the laces.' }],
  'c2.to.lane': [{ warp: { map: 'lowfield.lane', x: 9, y: 1, dir: 'down' } }],
  'c2.lane.top': [{ say: 'hester', text: 'Me first. I\u2019m going first. Nobody\u2019s going before me.', mood: 0 }],
  'c2.hester.top': [{ say: 'hester', text: 'I don\u2019t brake. Braking is for people who want to live. Barnaby brakes.', mood: 1 }, { set: 'c2.h.top' }],
  'c2.hester.top2': [{ say: 'hester', text: 'Why are you still up here? Dad\u2019s at the bend. GO. No, wait, ME first.', mood: 2 }],
  'c2.barnaby.top': [{ say: 'barnaby', text: 'Brake before the bend. Never in it.' }, { say: 'barnaby', text: 'He\u2019ll tell you. He tells everyone.' }, { set: 'c2.b.top' }],
  'c2.barnaby.top2': [{ say: 'barnaby', text: 'Dad\u2019s at the bend. Go and be told.' }],
  'c2.tusker.lane': [
    { say: 'tusker', text: 'Right. Three rules. Look where you want to go, not where you\u2019re afraid to go.' },
    { say: 'tusker', text: 'Brake before the bend, never in it. And when in doubt, be heavier.' },
    { say: 'loin', text: 'How do I be heavier?' },
    { say: 'tusker', text: 'You\u2019re halfway there, son.', mood: 1 },
    { say: 'tusker', text: 'And don\u2019t tell your fucking mother.', mood: 2 },
    { narrate: 'Marjoram is standing at the kitchen window. She can see the whole lane from there. Everyone knows she can see the whole lane from there.' },
    { set: 'c2.tusker.asked' },
    { run: 'c2.tusker.choice' },
  ],
  'c2.tusker.lane.again': [{ say: 'tusker', text: 'Look where you want to go. Brake before the bend. Be heavier. Ready, son?', mood: 1 }, { run: 'c2.tusker.choice' }],
  'c2.tusker.choice': [
    { choice: ['Ride the lane (30 min of short descents, stay smooth)', 'Not yet'], then: [
      [{ say: 'tusker', text: 'Hester first. Then Barnaby. Then you. Then the hedge, probably.' }, { ride: 'c2.lane' }],
      [{ say: 'tusker', text: 'The bend\u2019s not going anywhere. Neither\u2019s my hip.' }],
    ] },
  ],
  'c2.lane.done': [
    { narrate: 'Hester goes first and doesn\u2019t brake at all. Barnaby goes perfectly. You go into the hedge.' },
    { if: ['c2.lane.steady'], then: [
      { say: 'tusker', text: 'Into the hedge. Every time. But smooth going in, and smooth coming out.', mood: 1 },
    ], else: [{ if: ['c2.lane.under'], then: [
      // too easy: rode it like a hill, braking all the way down
      { say: 'tusker', text: 'Into the hedge, and slowly. You rode it like it was a hill, son. Pedal. Be heavier. Let it carry you.', mood: 0 },
    ], else: [
      { say: 'tusker', text: 'Into the hedge. Again. You looked at the hedge, son. Look where you want to go.', mood: 0 },
    ] }] },
    { narrate: 'Loin learns Lane Drop, Be Heavier and Hedge Line.' },
    { fade: 'out' },
    { narrate: 'That afternoon a rider in Family colours comes up the lane. A collector, with a ledger.' },
    { warp: { map: 'lowfield.yard', x: 13, y: 12, dir: 'right' } },
    { camera: 'collector' },
    { fade: 'in' },
    { narrate: 'You see your mother meet him at the gate. You see her give him something.' },
    { say: 'collector', text: '...', mood: 1 },
    // his hat comes off as the line says so, and he carries it from here
    { look: 'collector', as: 'collector.bare' },
    { narrate: 'The collector looks at it for a long time. Then he crosses a line out of his book, and takes his hat off, and doesn\u2019t put it back on.' },
    { say: 'collector', text: 'Mrs Lowfield.', mood: 2 },
    { face: 'collector', dir: 'down' },
    { narrate: 'He goes back down the lane with his hat in his hand.' },
    // down the lane and out of sight past the bottom of the field, never fading in plain view
    // he takes his bike from by the gate, and wheels it down the lane beside him
    { walk: 'collector.bike', path: ['left'] },
    { walk: 'collector.bike', path: ['down', 'down', 'down', 'down'], together: true, off: true },
    { walk: 'collector', path: ['down', 'down', 'down', 'down'], off: true },
    { say: 'loin', text: 'What did you give him?' },
    { say: 'marjoram', text: 'Mind your own beans.', mood: 0 },
    { narrate: 'She goes back in.' },
    // up the path to the house, and in at the door
    { camera: 'marjoram.gate' },
    { walk: 'marjoram.gate', to: [[22, 5]], off: true },
    { camera: null },
    { set: 'c2.collector' },
    // the choice is a checkpoint of its own: a reload there opens just the choice, not the whole verdict again
    { run: 'c2.collector.follow' },
  ],
  'c2.collector.follow': [
    { checkpoint: true },
    { choice: ['Follow him at a distance (20 min under 70 %, optional)', 'Leave it'], then: [
      [{ narrate: 'You give him a minute\u2019s start, and then you go.' }, { ride: 'c2.road' }],
      [{ narrate: 'Your own beans. Right.' }],
    ] },
  ],
  // a reload at the choice: a line to say who "him" is, then the choice
  'c2.collector.follow.resumed': [
    { narrate: 'The collector\u2019s going down the lane, slowly.' },
    { run: 'c2.collector.follow' },
  ],
  'c2.collector.again': [{ narrate: 'Whatever this is, it isn\u2019t yours.' }],
  'c2.road.done': [
    { narrate: 'He rides slowly, the way people ride when they\u2019re thinking.' },
    { if: ['c2.road.unseen'], then: [
      { narrate: 'At the Lowfield waystone, the old carved stone by the bridge, he puts out a hand and touches it as he passes.' },
      { narrate: 'That\u2019s all. You don\u2019t learn anything else. You ride home.' },
      { set: 'c2.waystone' },
    ], else: [{ if: ['c2.road.under'], then: [
      { narrate: 'He pulls away round the bend by the river and is gone. When you get to the waystone there\u2019s nobody there.' },
      { narrate: 'You were never close enough for him to look round. You ride home not knowing anything at all.' },
    ], else: [
      { narrate: 'At the waystone he stops, and turns in the saddle, and looks straight at you. Then he touches his bare head where the hat was, to you, and rides on.' },
      { say: 'loin', text: 'Blackberries. I was picking blackberries.' },
      { narrate: 'There are no blackberries. It\u2019s the wrong month. You ride home with your ears hot.' },
    ] }] },
    { warp: { map: 'lowfield.yard', x: 15, y: 12, dir: 'up' } },
  ],
  'c2.waystone': [{ narrate: 'The Lowfield waystone. Old, carved, mossy on the north side. Nobody can read what it says. Brother Ebb says it says \u201cbe kind\u201d, but Brother Ebb says that about everything.' }],
  'c2.waystone.known': [{ narrate: 'The waystone. The collector touched it as he passed, the way you\u2019d touch a doorframe in a house you grew up in.' }],
  'c2.hedge': [{ narrate: 'The hedge at the bend. There is a Loin-shaped hole in it. There has been for years.' }],
  'c4.hedge': [{ narrate: 'The hedge at the bend. Beside the Loin-shaped hole there\u2019s a new gap, bike-wide, low down, with the twigs snapped the wrong way.' }],
  'c2.loft': [{ narrate: 'Old Coyle\u2019s pigeon loft. A hundred birds muttering. Somewhere in there is a pigeon who thinks you\u2019re the slow one.' }],
  'c2.coyle': [
    { if: ['pip'], then: [{ say: 'coyle', text: 'Hester\u2019s pigeon. Pip. Best bird I ever bred, and she knows it.', mood: 1 }, { say: 'coyle', text: 'Don\u2019t let her ride in the crate. She\u2019ll want to steer.' }], else: [{ say: 'coyle', text: 'Morning, Loin. Hester was on my roof at six, training a bird. The bird was training her back.', mood: 1 }] },
    { if: ['pip'], then: [{ set: 'c2.coyle.pip' }] },
    { say: 'loin', text: 'Brannock makes people pay to cross the bridge at Bramblecross.' },
    { say: 'coyle', text: 'Toll? Forty years I\u2019ve kept this bridge and never taken a penny. A bridge doesn\u2019t need paying. It needs walking over.', mood: 0 },
    { set: 'c2.coyle.toll' },
  ],
  'c2.coyle.again': [{ if: ['pip'], then: [
    { if: ['c2.coyle.pip'], then: [{ say: 'coyle', text: 'Still here? She\u2019s brought you to me, has she. She does that. Go on home.', mood: 1 }], else: [
      { say: 'coyle', text: 'Hester\u2019s pigeon. Pip. Best bird I ever bred, and she knows it.', mood: 1 },
      { say: 'coyle', text: 'Your sister sent me a note with her last night. I wrote back. I KNOW, I put. I\u2019ve seen you on that hill.', mood: 1 },
      { say: 'coyle', text: 'Don\u2019t let her ride in the crate. She\u2019ll want to steer.' },
      { set: 'c2.coyle.pip' },
    ] },
  ], else: [{ say: 'coyle', text: 'Walk over it, Loin. That\u2019s what it\u2019s for.', mood: 1 }] }],
  'c3.coyle.home.twice': [{ narrate: 'Coyle is sorting the trike\u2019s bits into the order they came off. He hums. He doesn\u2019t look up.' }],
  'c3.coyle.home': [{ say: 'coyle', text: 'Back on my bridge. The trike\u2019s in bits. It\u2019ll be in bits till next year, and then it\u2019ll go round once more.', mood: 1 }],
  'c3.jory.twice': [{ say: 'jory', text: 'Quiet as anything. Even the fish went to the Fair.' }],
  'c3.jory.morning': [{ say: 'jory', text: 'Fair day. The whole valley\u2019s on the green but me and the fish.' }],
  'c3.jory.morning.twice': [{ say: 'jory', text: 'Go on. They won\u2019t ring the bell for you twice.' }],
  'c3.jory': [{ say: 'jory', text: 'Nothing today either. They were all at the Fair.' }],
  'c4.jory.twice': [{ narrate: 'Jory reels in. There\u2019s nothing on the line. He casts again.' }],
  'c4.jory': [{ narrate: 'Old Jory is on the bridge with his line in the water. He doesn\u2019t say they\u2019re down there. He looks at the bend, where the current goes round, and then he doesn\u2019t look at it.' }],
  'c4.loft': [{ narrate: 'The loft is shut. Coyle\u2019s at the farm. He goes every day.' }],
  'c2.trike': [{ narrate: 'Coyle\u2019s tricycle, by the loft. He built it in his twenties. The back wheels are from a pram. Don\u2019t ask whose.' }],
  'c3.pramwheel': [{ narrate: 'One of the trike\u2019s pram wheels, leaning on the loft wall to dry. Coyle has washed it. Nobody washes a wheel.' }],
  'c3.trike.bits': [{ narrate: 'Coyle\u2019s tricycle, in bits on a sack. In bits till next year, he says, and then it\u2019ll go round once more.' }],
  'c2.river': [{ narrate: 'The river. Brown and quick, round the bend and away down the valley.' }],
  'c4.river': [{ narrate: 'The river. You don\u2019t look at the bend.' }],
  'c4.valley': [{ narrate: 'Not on foot. The bike\u2019s in the yard.' }, { warp: { map: 'lowfield.lane', x: 13, y: 27, dir: 'up' } }],
  'c2.marjoram.window': [{ say: 'marjoram', text: 'I can see the whole lane from this window. Tell your father that. He knows. Tell him anyway.', mood: 0 }, { set: 'c2.m.1' }],
  'c2.marjoram.collector': [
    { say: 'marjoram', text: 'Don\u2019t ask me about the man at the gate.', mood: 0 },
    { if: ['!c2-hester.done'], then: [{ say: 'marjoram', text: 'Your sister wants a race. Give her one, or she\u2019ll give one to the hens.' }] },
    { if: ['pip', '!c2-badger.won'], then: [{ say: 'marjoram', text: 'And there\u2019s a badger in my lane. Shift it.' }] },
    { set: 'c2.m.2' },
  ],
  'c2.marjoram.bed.twice': [{ say: 'marjoram', text: 'Bed, I said. I\u2019m not saying it a third time.', mood: 0 }],
  'c2.marjoram.bed': [{ say: 'marjoram', text: 'The badger\u2019s out of my lane, your sister\u2019s had her race, and you\u2019re still in one piece. That\u2019s a day. Bed.', mood: 1 }],
  'c2.marjoram.window2': [{ say: 'marjoram', text: 'Still here? The lane\u2019s that way. I\u2019ll be watching it.', mood: 0 }],
  'c2.stove.day': [{ narrate: 'A pot on the stove for supper. Marjoram won\u2019t say what\u2019s in it, which means it\u2019s whatever the collector didn\u2019t take.' }],
  'c2.stove.day3': [{ narrate: 'Porridge again. There\u2019s a saucer of oats on the side for Pip, and Marjoram is pretending she didn\u2019t put it there.' }],
  'c2.stove.bed': [{ narrate: 'The stove\u2019s banked down for the night. Something for the Fair is in the oven, and you\u2019re not to touch it.' }],
  'c2.marjoram.day3': [
    { say: 'marjoram', text: 'Morning. There\u2019s a pigeon on your shoulder and a badger in my lane, and only one of them was invited.', mood: 1 },
    { if: ['!c2-badger.won'], then: [{ say: 'marjoram', text: 'Shift the badger.' }] },
    { if: ['!c2-hester.done'], then: [{ say: 'marjoram', text: 'And your sister still wants her race.' }] },
    { set: 'c2.m.3' },
  ],
  'c2.marjoram.day3b': [{ if: ['!c2-badger.won'], then: [{ say: 'marjoram', text: 'The badger won\u2019t shift itself. I\u2019ve asked it.', mood: 0 }], else: [{ say: 'marjoram', text: 'Your sister. Her race. Go on.', mood: 0 }] }],
  'c2.marjoram.collector2': [{ say: 'marjoram', text: 'I said don\u2019t ask.', mood: 0 }, { narrate: 'She goes on stirring something that doesn\u2019t need stirring.' }],
  'c2.tusker.hedge': [
    { say: 'tusker', text: 'There\u2019s a hole in that hedge your shape. Your brother\u2019s never been in it. Your sister\u2019s been through it.', mood: 1 },
    { say: 'tusker', text: 'Don\u2019t tell your mother about the hip. She knows. Don\u2019t tell her.', mood: 0 },
    { set: 'c2.t.1' },
  ],
  // the next day: his daughter's race, and the badger on his lane
  'c2.tusker.day3': [
    { if: ['c2.hester.beaten'], then: [{ say: 'tusker', text: 'Your sister says her chain slipped. Her chain has never slipped in its life. Well ridden, son.', mood: 1 }], else: [
      { if: ['c2.hester.let'], then: [{ say: 'tusker', text: 'Six out of six, your sister says. She held your hand the last bit home. I saw. I\u2019m saying nothing.', mood: 1 }], else: [
        { say: 'tusker', text: 'Six out of six. She\u2019s told the hens. She\u2019s told me twice.', mood: 1 }] }] },
    { if: ['c2-badger.won'], then: [{ say: 'tusker', text: 'And a badger off my lane, with a pigeon. I\u2019ve been asking that badger to move since Easter.', mood: 1 }], else: [
      { say: 'tusker', text: 'There\u2019s a badger sat halfway down my lane like it\u2019s paying rent. Take the bird.', mood: 0 }] },
  ],
  'c2.tusker.day3.twice': [{ say: 'tusker', text: 'Don\u2019t tell your mother about the hip. She knows. Don\u2019t tell her.', mood: 0 }],
  // the bike after the badger: the field mouse moved into the crate, until the packet goes in under her
  'c2.bike.mouse': [{ narrate: 'Mud to the axles, and a field mouse asleep in the crate on a bean sack. You\u2019ll clean it tomorrow, round her.' }],
  'c2.tusker.hedge2': [{ say: 'tusker', text: 'Still picking hedge out of you? Leave a bit in. It\u2019s character.', mood: 1 }, { unset: 'c2.t.1' }],
  'c2.barnaby.bench.twice': [{ narrate: 'Barnaby turns the page over so you can\u2019t read it.' }],
  'c2.barnaby.bench': [
    { narrate: 'Barnaby is at his bench, adding to the list headed THINGS LOIN HAS BROKEN.' },
    { if: ['c2-badger.won'], then: [{ say: 'barnaby', text: 'A badger. Pip did that? Put it on the other list.', mood: 1 }], else: [{ if: ['pip'], then: [{ say: 'barnaby', text: 'Hester\u2019s lent you her bird. Don\u2019t put her on the list.' }], else: [{ say: 'barnaby', text: 'The hedge counts.' }] }] },
  ],
  'c2.hester.beaten.after': [{ say: 'hester', text: 'My chain slipped. Everybody knows my chain slipped.', mood: 2 }, { say: 'hester', text: 'Five out of six. Say it. Say FIVE.', mood: 0 }, { set: 'c2.h.chain' }],
  'c2.hester.beaten.after2': [{ say: 'hester', text: 'I\u2019m not talking to you. I\u2019m talking to the hens.', mood: 2 }, { unset: 'c2.h.chain' }],
  'c2.jory': [{ say: 'jory', text: 'They\u2019re down there. I hear them.' }, { set: 'c2.jory.1' }],
  'c2.jory.2': [{ say: 'jory', text: 'Fish. Big ones. They go quiet when I put the line in. They know.', mood: 0 }, { unset: 'c2.jory.1' }],
  'c2.valley': [{ narrate: 'The valley road goes up toward Bramblecross, and the Family, and everything else. Not today.' }, { warp: { map: 'lowfield.lane', x: 13, y: 27, dir: 'up' } }],
  'c2.hester.race': [
    { say: 'hester', text: 'Race me to the bridge. Six times. Short and hard, every time.', mood: 0 },
    { say: 'loin', text: 'You always win.' },
    { say: 'hester', text: 'I know. That\u2019s why it\u2019s fun.', mood: 1 },
    { set: 'c2.hester.asked' },
    { run: 'c2.hester.choice' },
  ],
  'c2.hester.race.again': [{ say: 'hester', text: 'Race me. SIX TIMES. Or are you scared.', mood: 1 }, { run: 'c2.hester.choice' }],
  'c2.hester.choice': [
    { choice: ['Race her (six heats to the bridge, short and hard)', 'Not now'], then: [
      [{ fight: 'c2-hester', phase: 2 }],
      [{ say: 'hester', text: 'SLOW. AND. SCARED.', mood: 1 }],
    ] },
  ],
  'c2-hester.after': [
    { if: ['c2-hester.won'], then: [
      { narrate: 'She takes heat after heat by a wheel, and you\u2019re still there at the end of every one.' },
      { narrate: 'Five to her. The sixth is yours, if you want it. You can feel her legs going.' },
      // both are real answers: the cancel key picks neither
      { choice: ['Take it', 'Let her have it'], cancel: null, then: [
        [{ set: 'c2.hester.beaten' }, { say: 'hester', text: 'That doesn\u2019t count. My chain slipped. It doesn\u2019t COUNT.', mood: 2 }, { narrate: 'She doesn\u2019t speak to you until supper. At supper she tells everyone her chain slipped.' }],
        [{ set: 'c2.hester.let' }, { narrate: 'You ease off a length from the line. She wins the sixth.' }, { say: 'hester', text: 'You let me win.', mood: 2 }, { say: 'loin', text: 'I didn\u2019t.' }, { say: 'hester', text: 'You LET me WIN.', mood: 2 }, { narrate: 'She is furious. She is furious all the way home. She holds your hand the last bit of the way, and is furious about that too.' }],
      ] },
    ], else: [
      { narrate: 'Six to her. Six out of six.' },
      { say: 'hester', text: 'SIX. Six out of SIX. I\u2019m telling the whole valley.', mood: 1 },
      { narrate: 'She tells the whole valley.' },
    ] },
    { narrate: 'Loin learns Hester\u2019s Race.' },
    { fade: 'out' },
    { set: 'night' },
    { warp: { map: 'lowfield.yard', x: 17, y: 10, dir: 'right' } },
    { fade: 'in' },
    { narrate: 'That night Hester teaches Pip to carry a note from the farm to the bridge loft.' },
    { say: 'hester', text: 'Pip. Coyle\u2019s. Go on.', mood: 0 },
    { say: 'pip', text: '...', mood: 2 },
    { set: 'c2.note.out' },
    { narrate: 'The note says LOIN IS THE SLOW ONE. Pip goes like a thrown stone.' },
    { set: 'c2.note.back' },
    { narrate: 'Twenty minutes later she\u2019s back on Hester\u2019s hand with Old Coyle\u2019s answer. It says I KNOW.' },
    { say: 'hester', text: 'Take her down the lane tomorrow. She\u2019ll tell me everything.', mood: 1 },
    { set: 'pip' },
    { narrate: 'Pip rides with you now. She looks at you as if you\u2019re a map she\u2019s been given that she doesn\u2019t trust.' },
    { fade: 'out' },
    { unset: 'night' },
    { warp: { map: 'lowfield.yard', x: 22, y: 6, dir: 'down' } },
    { fade: 'in' },
    { narrate: 'Morning. Pip is waiting on the step when you come out, and she\u2019s been waiting a while.' },
  ],
  'c2.hester.after': [{ say: 'hester', text: 'Six out of six. Say it.', mood: 1 }],
  'c2.hester.after.twice': [{ narrate: 'Hester holds up six fingers. When you still don\u2019t say it, she holds up the other hand as well, for luck.' }],
  'c2.collector.bike': [{ narrate: 'His bike, leant by the gate. Black all over: no colours, no bell, no crate.' }],
  'c2.window.evening': [{ narrate: 'Out of the window: the yard going dark. Down on the green the stalls are up for tomorrow, and the bunting in a heap, waiting for dawn.' }],
  'c2.hester.let.after': [{ say: 'hester', text: 'Don\u2019t you EVER do that again.', mood: 2 }, { say: 'hester', text: '...Thanks.', mood: 0 }, { set: 'c2.h.let' }],
  'c2.hester.let.after2': [{ narrate: 'Hester is pretending you\u2019re not there. She\u2019s doing it very loudly.' }],
  'c2.pip.after': [{ say: 'pip', text: '...', mood: 1 }, { narrate: 'Pip turns her head and looks at you with one eye, then the other. Neither eye is impressed.' }],
  'c3.pip': [{ say: 'pip', text: '...', mood: 1 }, { narrate: 'Pip has a ribbon from the Fair in her beak. Nobody knows where she got it. She won\u2019t give it back.' }],
  'c3.pip.after': [{ say: 'pip', text: '...', mood: 1 }, { narrate: 'Pip wants to go back to the loft for the night. She keeps looking toward the bridge, and then at you, and staying.' }],
  'c2.pip': [{ say: 'pip', text: '...', mood: 0 }, { narrate: 'Pip looks at the lane, then at you, then at the lane. There\u2019s something down there she wants you to deal with.' }],
  'c2.badger': [
    { narrate: 'A badger is sitting in the middle of the lane, halfway down. It has been there since breakfast. It doesn\u2019t intend to move.' },
    { say: 'pip', text: '...', mood: 0 },
    { set: 'c2.badger.asked' },
    { run: 'c2.badger.choice' },
  ],
  'c2.badger.again': [{ narrate: 'The badger. Still there. It looks at Pip as if it\u2019s been expecting her.' }, { run: 'c2.badger.choice' }],
  'c2.badger.choice': [
    { narrate: 'Badgers dig in, and spinning mostly glances off them. Guarding just gives it time. Push, and push, and once it\u2019s tired, one Cyclone still gets through.' },
    { choice: ['Send Pip in', 'Leave it for now'], then: [
      [{ fight: 'c2-badger', phase: 1 }],
      [{ narrate: 'The badger watches you. It has all day.' }],
    ] },
  ],
  'c2-badger.after': [
    { if: ['c2-badger.won'], then: [
      { narrate: 'The badger gives up, all at once, and walks back into the hedge as if this was its idea.' },
      // round whichever side of it Loin isn't, to the top of the hedge, and into it
      { walk: 'badger', to: [[8, 15]], path: ['down'], off: true },
      { narrate: 'When you get back to the bike there\u2019s a field mouse in the crate. It has made a nest out of a bean sack. It refuses to leave.' },
      { say: 'mouse', text: '...', mood: 2 },
      { narrate: 'The field mouse rides with you now.' },
      { narrate: 'Pip goes up a level. She\u2019s learned what a badger\u2019s for.' },
    ], else: [
      { narrate: 'Pip comes back with her feathers on end and says nothing, loudly. The badger hasn\u2019t moved.' },
      { narrate: 'You can try again. The badger isn\u2019t going anywhere. That\u2019s the problem.' },
    ] },
  ],
}
