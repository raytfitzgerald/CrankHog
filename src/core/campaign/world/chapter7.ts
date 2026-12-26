// Act II, Chapter 7: Gloamwood. The road on up the valley goes through Gloamwood, and the Family only opens it at
// night. Sable at the gate, letting riders in one at a time by the sound of their freewheel; the wood that turns round
// anyone who goes too hard; the lamp moths, who like Pip and not Loin; a night rider with no light; and halfway
// through, the Hogfather, who sits on Loin's wheel and never once fights back, and says four words of Barnaby's. Then
// Sable at the far gate, at the end of the night. Ray's story, r03.md. Flag names and map ids are save keys: never
// rename one.

import { Painter } from '../../world/paint'
import { type GameMap, type Script, type TileDef } from '../../world/types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

const WOOD_TILES = {
  o: T('oak', false), n: T('pine', false), g: T('grass', true), p: T('path', true), F: T('flowers', true),
  f: T('fence', false), G: T('gate', true), s: T('sign', false), B: T('branch', false), r: T('firering', false),
}

/* ---------- the forest gate: where the Sawtooth road goes into the trees, at dusk ---------- */
// (the heath this side of the fence, the wood a wall past it; the road through the gate is the Family's, and it's shut)
const gate = new Painter(24, 14, 'g')
  .rect(0, 0, 24, 2, 'n').rect(0, 12, 24, 2, 'n').rect(0, 0, 1, 14, 'n')
  // the road, west back to the Sawtooth and east through the gate into the wood
  .rect(0, 6, 24, 2, 'p')
  // the wood: oaks right up against the Family's fence
  .rect(17, 0, 7, 14, 'o').rect(17, 6, 7, 2, 'p')
  .rect(16, 0, 1, 6, 'f').rect(16, 8, 1, 6, 'f').set(16, 6, 'G').set(16, 7, 'G')
  .set(6, 5, 's')
  .set(3, 3, 'n').set(9, 2, 'n').set(12, 10, 'n').set(4, 10, 'n').set(14, 3, 'n')
  .set(2, 9, 'F').set(8, 10, 'F').set(11, 4, 'F').set(13, 9, 'F')

/**
 * (round 4) After the knife (Chapter 6's waystone) Pip won't come down to Loin's shoulder: she rides on Gristle's back
 * until she goes back up at Sable's gate (`c7.pip.up`, or `c7.sable.wheel` for a save from before it).
 */
export const pipOffLoin = (flags: ReadonlySet<string>): boolean =>
  flags.has('c6.agathe.dead') && !flags.has('c7.pip.up') && !flags.has('c7.sable.wheel')

/** The bar across a gate of the Family's, two tiles of it, down until somebody lifts it (`up`). */
const bars = (x: number, when: readonly string[]) => [6, 7].map((y) => ({ who: 'gate.bar', x, y, when }))

export const GLOAM_GATE: GameMap = {
  id: 'gloamwood.gate',
  name: 'The Gloamwood gate',
  rows: gate.rows(),
  legend: WOOD_TILES,
  deep: true,
  warps: [
    // three steps in from the Sawtooth road's east edge, so Gristle comes in behind him clear of it
    { x: 0, y: 6, to: { map: 'sawtooth.road', x: 20, y: 6, dir: 'left' } },
    { x: 0, y: 7, to: { map: 'sawtooth.road', x: 20, y: 7, dir: 'left' } },
  ],
  npcs: [
    // Sable, this side of her gate, her lantern in her hand, not lit till the light's gone (round 1: one lantern, hers)
    { id: 'sable.gate', who: 'sable.dark', x: 15, y: 5, dir: 'left', keepsFacing: true, when: ['c7', '!c7.sable.1', '!c7.in'], talk: [{ script: 'c7.gate' }] },
    // and once she's lit it: the dark's come
    { id: 'sable.gate.lit', who: 'sable', x: 15, y: 5, dir: 'left', keepsFacing: true, when: ['c7', 'c7.sable.1', '!c7.in'], talk: [{ when: ['c7.sable.wheel'], script: 'c7.gate.again' }, { script: 'c7.gate.ready' }] },
    // a drover waiting to be let through, same as everyone, his bike beside him
    // (round 2: the bike behind him, so he wheels it up the road to the gate ahead of it, never under it)
    { id: 'jem.gate', who: 'jem', x: 12, y: 8, dir: 'right', when: ['c7', '!c7.jem.in'], talk: [{ when: ['c7.jem.1'], script: 'c7.jem.again' }, { script: 'c7.jem' }] },
    { id: 'jem.bike', who: 'bike.rider', x: 11, y: 8, dir: 'right', keepsFacing: true, when: ['c7', '!c7.jem.in'], talk: [{ script: 'c7.jem.bike' }] },
  ],
  decor: [
    // the gate's bar, down till she lifts it (and by day, after the wood, left up)
    ...bars(16, ['!c7.gate.up', '!c7.done']),
  ],
  triggers: [
    ...[6, 7].flatMap((y) => [
      { x: 16, y, script: 'c7.gate.shut', when: ['!c7.done'] },
      { x: 16, y, script: 'c7.through', when: ['c7.done'] },
    ]),
  ],
  things: [
    { x: 6, y: 5, talk: [{ script: 'c7.gate.sign' }] },
    // (round 1: the fence along from Sable, where Loin can stand to look at it)
    ...[[16, 4], [16, 8]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ script: 'c7.fence' }] })),
  ],
}

/* ---------- the clearing: halfway, a ring of old ashes, and three ways that all look like the road ---------- */
const clearing = new Painter(22, 16, 'g')
  .rect(0, 0, 22, 1, 'o').rect(0, 15, 22, 1, 'o').rect(0, 0, 1, 16, 'o').rect(21, 0, 1, 16, 'o')
  // the road in from the south (gone into the trees a length on, as if it was never there), across, and out north
  .rect(3, 9, 2, 5, 'p').rect(3, 14, 2, 1, 'o').rect(3, 7, 12, 2, 'p').rect(13, 0, 2, 7, 'p')
  // a way west that looks like the road and isn't: a branch down across it
  .rect(1, 7, 2, 2, 'p').set(1, 7, 'B').set(1, 8, 'B')
  // the oaks round the clearing, close in
  .rect(1, 1, 5, 3, 'o').rect(16, 1, 5, 2, 'o').rect(1, 11, 2, 4, 'o').rect(17, 12, 4, 3, 'o').rect(6, 13, 4, 2, 'o')
  .set(10, 2, 'o').set(18, 6, 'o').set(11, 12, 'o').set(7, 1, 'o').set(15, 13, 'o')
  // (round 1) the road north goes on between the trees: oaks either side of it, so the rider and his bike shut it
  .rect(12, 1, 1, 5, 'o').rect(15, 1, 1, 5, 'o')
  .set(8, 10, 'r').set(5, 6, 's')
  .set(9, 4, 'F').set(16, 9, 'F').set(12, 11, 'F').set(6, 9, 'F')

export const GLOAM_CLEARING: GameMap = {
  id: 'gloamwood.clearing',
  name: 'Gloamwood',
  rows: clearing.rows(),
  legend: WOOD_TILES,
  deep: true,
  warps: [],
  npcs: [
    // a rider with no light, standing in the road north, his bike across the other half of it (one of the people on
    // the map, so it goes with him into the trees)
    { id: 'nightrider', who: 'nightrider', x: 13, y: 5, dir: 'down', keepsFacing: true, when: ['c7.in', '!c7-ambush.won'], talk: [{ when: ['c7-ambush.lost'], script: 'c7.ambush.again' }, { when: ['c7.ambush.1'], script: 'c7.ambush.short' }, { script: 'c7.ambush' }] },
    { id: 'nightrider.bike', who: 'bike.dark', x: 14, y: 5, dir: 'left', keepsFacing: true, when: ['c7.in', '!c7-ambush.won'], talk: [{ script: 'c7.rider.bike' }] },
    // the lamp moth, the big one, on the grass under the branches where the rest of them are (face on: wings open)
    { id: 'moth', who: 'moth', x: 17, y: 9, dir: 'down', keepsFacing: true, when: ['c7.in', '!c7-moth.won'], talk: [{ when: ['c7-moth.lost'], script: 'c7.moth.again' }, { when: ['c7.moth.1'], script: 'c7.moth.short' }, { script: 'c7.moth' }] },
    // an owlet, down out of the canopy, on the grass by the oaks, with its head going round
    { id: 'hootlet', who: 'hootlet', x: 7, y: 5, dir: 'down', keepsFacing: true, when: ['c7.in', '!c7-hootlet.won'], talk: [{ when: ['c7-hootlet.lost'], script: 'c7.hootlet.again' }, { when: ['c7.hootlet.1'], script: 'c7.hootlet.short' }, { script: 'c7.hootlet' }] },
  ],
  decor: [
    // the lamp moths over the clearing: a little light of their own wherever they settle
    { who: 'moths', x: 16, y: 7, when: ['c7.in'] },
    { who: 'moths', x: 19, y: 10, when: ['c7.in'] },
    { who: 'moths', x: 11, y: 3, when: ['c7.in', 'c7-moth.won'] },
    // (round 1) the wood floor: a stump, a fallen oak, ferns, and toadstools with a faint light of their own
    { who: 'stump', x: 19, y: 4, block: true },
    { who: 'log', x: 8, y: 3, block: true },
    { who: 'ferns', x: 2, y: 10 },
    { who: 'ferns', x: 16, y: 11 },
    { who: 'ferns', x: 10, y: 6 },
    { who: 'toadstools', x: 10, y: 11 },
    { who: 'toadstools', x: 19, y: 8 },
    { who: 'toadstools', x: 7, y: 12 },
    // the rider's cap, where he left it in the road
    { who: 'cap.dropped', x: 13, y: 4, when: ['c7-ambush.won'] },
  ],
  triggers: [
    ...[13, 14].flatMap((x) => [
      { x, y: 0, script: 'c7.wood.ask2', when: ['c7.in', '!c7.through'] },
    ]),
    // back the way he came: the road behind isn't there
    ...[3, 4].map((x) => ({ x, y: 13, script: 'c7.behind' })),
  ],
  things: [
    { x: 5, y: 6, talk: [{ script: 'c7.clearing.sign' }] },
    { x: 8, y: 10, talk: [{ when: ['c7.lost.1'], script: 'c7.ashes.lost' }, { script: 'c7.ashes' }] },
    ...[7, 8].map((y) => ({ x: 1, y, talk: [{ script: 'c7.branch' }] })),
    { x: 8, y: 3, talk: [{ script: 'c7.log' }] },
    { x: 19, y: 4, talk: [{ when: ['c7.stump.read'], script: 'c7.stump.edge.again' }, { script: 'c7.stump' }] },
    { x: 13, y: 4, talk: [{ when: ['c7-ambush.won'], script: 'c7.cap' }] },
  ],
}

/* ---------- the far edge: the road out of the wood, and the gate onto the heath ---------- */
const edge = new Painter(24, 14, 'o')
  .rect(0, 6, 24, 2, 'p')
  // a little room either side of the road where the trees thin toward the end
  .rect(3, 5, 4, 4, 'g').rect(12, 4, 5, 6, 'g').rect(10, 5, 2, 4, 'g')
  .rect(17, 3, 2, 3, 'g').rect(17, 8, 2, 2, 'g')
  .rect(0, 6, 24, 2, 'p')
  // the Family's fence and its far gate, and the heath past it in the first light
  .rect(19, 0, 1, 6, 'f').rect(19, 8, 1, 6, 'f').set(19, 6, 'G').set(19, 7, 'G')
  .rect(20, 0, 4, 6, 'g').rect(20, 8, 4, 6, 'g').rect(20, 6, 4, 2, 'p')
  .set(22, 2, 'F').set(21, 10, 'F').set(23, 11, 'n').set(23, 1, 'n')
  .set(13, 5, 'F').set(15, 8, 'F').set(4, 8, 'F')

/** Her barn owls on the gateposts (round 1: sat up on the posts' tops, clear of her): there till she goes with them,
 * except one that's flown on ahead of her (`c7.owl.<n>.away`, after the owls lost and while she rides). */
// (round 2) still there through what she says after, till the fade she goes in; the lower one sat a little lower on
// its post, clear of the bar on the gate above it
const owls = [0, 1].map((i) => ({ who: 'owl', x: 19, y: i ? 8 : 5, dx: 0, dy: i ? 7 : -10, when: ['c7.shadow', '!c7.dawn', '!c7.done', `!c7.owl.${i}.away`] }))

export const GLOAM_EDGE: GameMap = {
  id: 'gloamwood.edge',
  name: 'The far side of Gloamwood',
  rows: edge.rows(),
  legend: WOOD_TILES,
  deep: true,
  warps: [],
  npcs: [
    // the masked rider, stopped a few metres on in the dark, breathing hard, his bike beside him
    // (round 2: where the grass runs up to the oaks, so he walks off it straight in under them)
    { id: 'hogfather.road', who: 'leader', x: 10, y: 7, dir: 'left', keepsFacing: true, when: ['c7.through', '!c7.shadow'], talk: [] },
    { id: 'hogfather.bike', who: 'bike.dark', x: 11, y: 7, dir: 'left', keepsFacing: true, when: ['c7.through', '!c7.shadow'], talk: [] },
    // Sable at her far gate, with the owls, as the night ends (a tile in from the posts, so the owls are clear of her)
    { id: 'sable.far', who: 'sable', x: 17, y: 5, dir: 'left', keepsFacing: true, when: ['c7.shadow', '!c7.choice'], talk: [{ when: ['c7-sable.lost'], script: 'c7.sable.again' }, { when: ['c7.sable.2'], script: 'c7.sable.ready' }, { script: 'c7.sable' }] },
    // Jem, out on the heath, who went in ahead of him at dusk
    // (Chapter 8 round 1) till the heath's taken up: he's gone on his way once Loin has been out on it
    { id: 'jem.heath', who: 'jem', x: 21, y: 9, dir: 'left', when: ['c7.done', '!c8'], talk: [{ when: ['c7.jem.heath.1'], script: 'c7.jem.heath.again' }, { script: 'c7.jem.heath' }] },
    // (round 2) and the bike he wheeled through at dusk, beside him
    { id: 'jem.heath.bike', who: 'bike.rider', x: 22, y: 9, dir: 'left', keepsFacing: true, when: ['c7.done', '!c8'], talk: [{ script: 'c7.jem.bike' }] },
  ],
  decor: [
    ...owls,
    // (round 7) no lamp moths out here: they stop at a line in the wood they won't cross
    // Loin's bike, where he fell off it at the side of the road after the shadow ride
    { who: 'bike.rider.down', x: 5, y: 8, dir: 'right', block: true, when: ['c7.through', '!c7.shadow'] },
    // (round 6) her bike, leant on the fence beside her, till she goes at first light ("She takes her bike off the fence")
    // (round 7) nudged toward the fence, so its front wheel stays out of the tile beside it and clear of the owl below
    { who: 'bike.dark', x: 18, y: 3, dx: 5, dy: -3, dir: 'left', block: true, when: ['c7.shadow', '!c7.dawn', '!c7.done'] },
    // the far gate's bar, till she lifts it for him
    ...bars(19, ['!c7.far.up', '!c7.choice']),
    { who: 'ferns', x: 13, y: 8 },
    { who: 'toadstools', x: 4, y: 5 },
    { who: 'stump', x: 13, y: 4, block: true },
  ],
  triggers: [
    ...[6, 7].flatMap((y) => [
      { x: 19, y, script: 'c7.far.gate', when: ['!c7.choice'] },
      { x: 23, y, script: 'c7.east.later', when: ['c7.done'] },
      { x: 0, y, script: 'c7.edge.back', when: ['!c7.done'] },
      { x: 0, y, script: 'c7.back.through', when: ['c7.done'] },
    ]),
  ],
  things: [
    // (round 3) "the same number" only once he's read the first one, in the clearing (round 4: which only the clearing's
    // stump sets; this one has its own first look and its own repeat)
    { x: 13, y: 4, talk: [{ when: ['c7.stump.edge.read'], script: 'c7.stump.edge.again' }, { when: ['c7.stump.read'], script: 'c7.stump.again' }, { script: 'c7.stump.edge' }] },
    // (round 7) her bike on the fence, while it's there
    { x: 18, y: 3, talk: [{ when: ['c7.shadow', '!c7.dawn', '!c7.done'], script: 'c7.sable.bike' }] },
  ],
}

/* ---------- the scripts ---------- */
const AT_CLEARING = { map: 'gloamwood.clearing', x: 4, y: 12, dir: 'up' } as const

/** Who she names, and what Loin sees as she names them: whatever he did with them (Chapters 5 and 6). */
const NAMED: Script = [
  // (round 2) both given to the Wardens: Chapter 6 put them in the one back room, on the one bench
  { if: ['c6.agathe.wardens', 'c5.brannock.wardens'], then: [
    { narrate: 'Agathe and Brannock, on the same bench in Hollis’s back room, because he put them there.' },
  ], else: [
    { if: ['c6.agathe.dead'], then: [{ narrate: 'Agathe. He sees the waystone, and her hands, and her never once looking away.' }], else: [
      { if: ['c6.agathe.wardens'], then: [{ narrate: 'Agathe, in Hollis’s back room, because he put her there.' }], else: [
        { if: ['c6.agathe.free'], then: [{ narrate: 'Agathe, home at the top of the Sawtooth with her dogs, because he let her go.' }] },
      ] },
    ] },
    { if: ['c5.brannock.dead'], then: [{ narrate: 'Brannock, who the river has.' }], else: [
      { if: ['c5.brannock.wardens'], then: [{ narrate: 'Brannock, in the back of the Wardens’ post with no use in his hands, because he put him there.' }], else: [
        { if: ['c5.brannock.free'], then: [{ narrate: 'Brannock, gone off along the river on foot the long way, his hands held to his chest.' }] },
      ] },
    ] },
  ] },
]

export const CHAPTER7_SCRIPTS: Readonly<Record<string, Script>> = {
  // from the Sawtooth road's east edge, once the mountain's done with
  'c7.open': [
    { chapter: 7, title: 'Gloamwood' },
    { set: 'c7' },
    { set: 'dusk' },
    { warp: { map: 'gloamwood.gate', x: 3, y: 6, dir: 'right' } },
    { checkpoint: true },
    { fade: 'in' },
    { narrate: 'The road east off the Sawtooth runs across a strip of heath and straight into a wall of trees. Gloamwood.' },
    { narrate: 'There’s a gate across it, and the gate is shut, and it’ll stay shut till dark. Everybody in the valley knows that. The Family only opens Gloamwood at night.' },
    { narrate: 'Somebody is standing by the gate with a lantern, not lit yet, waiting for the light to go.' },
  ],
  'c7.into': [{ warp: { map: 'gloamwood.gate', x: 3, y: 6, dir: 'right' } }],
  'c7.gate.sign': [{ narrate: 'GLOAMWOOD. THE ROAD OPENS AT DARK. Under it, scratched small: LIGHTS ON. KEEP IT EASY. Under that, smaller: OR DON’T.' }],
  // (round 5) by day, after Gloamwood, it's only trees
  'c7.fence': [{ if: ['c7.done'], then: [
    { narrate: 'Split oak, higher than his head, and newer than anything else out here. Past it, by day, it’s only trees, as far as he can see.' },
  ], else: [
    { narrate: 'Split oak, higher than his head, and newer than anything else out here. Past it the trees go back into the dark as far as he can see.' },
  ] }],
  'c7.gate.shut': [
    { if: ['c7.in'], then: [{ narrate: 'The gate’s shut behind him.' }], else: [
      { narrate: 'Barred, on the far side. Through the gaps in the boards the road goes in under the trees and is gone in a few lengths.' },
      { if: ['c7.sable.1'], then: [], else: [
        // (round 4) once Jem has named her, she's Sable
        { if: ['c7.jem.1'], then: [{ narrate: 'Sable watches him try it, and doesn’t say anything.' }], else: [{ narrate: 'The woman with the lantern watches him try it, and doesn’t say anything.' }] },
      ] },
    ] },
    { back: true },
  ],
  'c7.jem': [
    { say: 'jem', text: 'Lowfield. Down off the Sawtooth, then. Waiting on her, same as me. Same as everybody.', mood: 0 },
    { say: 'jem', text: 'That’s Sable. She lets you in when she’s heard you. Don’t ask me what she’s listening for. I’ve been through her gate more times than I can count, and I’ve never known.', mood: 0 },
    { say: 'jem', text: 'The cattle go round by the river. Three days. I go through. Saves me two, if she likes my wheel.', mood: 0 },
    { set: 'c7.jem.1' },
  ],
  'c7.jem.again': [{ say: 'jem', text: 'Patience. It’s not dark yet.', mood: 0 }],
  'c7.jem.bike': [{ narrate: 'Jem’s bike. Older than Loin, and mended with fence wire in four places. There’s a cowbell on the bars with a sock stuffed in it.' }],

  /* Sable at the gate */
  'c7.gate': [
    { narrate: 'A woman in a long dark coat with the hood up. He looks right at her and can’t have said afterwards how old she was, or what colour her eyes were, or anything.' },
    { look: 'sable.gate', as: 'sable' },
    { unset: 'dusk' },
    { set: 'night' },
    { narrate: 'She lights the lantern. That’s the dark, then.' },
    // the drover first: she knows him
    { if: ['c7.jem.in'], then: [], else: [
      { say: 'jem', text: 'Evening, Sable.', mood: 0 },
      { say: 'sable', text: 'Coker.', mood: 0 },
      { narrate: 'Jem Coker. She knows everybody’s name.' },
      // (round 2) Loin and Gristle stand back by her side of the gate, so the drover's way up the road to it is clear
      { walk: 'loin', to: [[14, 5], [14, 4]], facing: 'right' },
      { walk: 'pal', to: [[13, 5], [13, 4], [12, 5], [13, 6]], facing: 'right' },
      { walk: 'jem.gate', to: [[15, 7], [14, 7]], together: true },
      { walk: 'jem.bike', to: [[14, 7], [13, 7]], together: true },
      { wait: 0, walks: true },
      { face: 'jem.gate', dir: 'up' },
      { narrate: 'Jem wheels his bike up to the gate and spins the back wheel. The freewheel ticks. She listens to it with her head on one side, the way you’d listen to someone coming up the stairs.' },
      { set: 'c7.gate.up' },
      // (round 5) the bar up as it's said, and him gone through before the wood has him
      { narrate: 'She lifts the bar.' },
      { walk: 'jem.gate', path: ['right', 'right', 'right', 'right'], off: true, together: true },
      { walk: 'jem.bike', path: ['right', 'right', 'right', 'right'], off: true, together: true },
      { wait: 0, walks: true },
      { narrate: 'He goes through, and the wood has him in a length.' },
      { unset: 'c7.gate.up' },
      { set: 'c7.jem.in' },
    ] },
    { face: 'sable.gate', dir: 'left' },
    { say: 'sable', text: 'Wheel, Loin.', mood: 0 },
    { narrate: 'Nobody’s told her his name.' },
    { set: 'c7.sable.1' },
    { run: 'c7.gate.ready' },
  ],
  // (round 1) a scene of its own, saved as it starts: closing the page in the ride brings it back here, Jem gone through
  'c7.gate.ready': [
    { checkpoint: true },
    { narrate: 'Loin spins his back wheel. The freewheel ticks. She listens, and her face does nothing at all.' },
    { if: ['c6.agathe.dead'], then: [
      // (round 4) she's ridden on Gristle's back since the waystone (pipOffLoin): up she goes as it's said
      // (round 5) Gristle a length back first, so the shoulder away from Sable is clear for her to hop up onto
      { walk: 'pal', to: [[12, 5]], facing: 'right' },
      { wait: 0, walks: true },
      { set: 'c7.pip.up' },
      { narrate: 'Pip comes down off Gristle’s back and up onto Loin’s shoulder, the first time since the waystone, and says something to her in pigeon.' },
    ], else: [
      { narrate: 'Pip, on his shoulder, says something to her in pigeon.' },
    ] },
    { say: 'sable', text: 'Hm. The bird I know.', mood: 0 },
    { narrate: 'Hester’s bird. He has no idea how she’d know Hester’s bird.' },
    { say: 'sable', text: 'Lights on. Easy, all the way. The ones who hurry in my wood, the wood keeps.', mood: 0 },
    { set: 'c7.sable.wheel' },
    { run: 'c7.gate.go' },
  ],
  'c7.gate.ready.resumed': [
    { look: 'sable.gate', as: 'sable' },
    // (round 7) the wheel she listens to, which a reload here would otherwise skip
    { if: ['!c7.sable.wheel'], then: [{ narrate: 'Loin spins his back wheel. The freewheel ticks. She listens, and her face does nothing at all.' }] },
    // (round 5) closed mid-scene after the knife, before she was up: she still comes up, once
    { if: ['c6.agathe.dead', '!c7.pip.up'], then: [
      { walk: 'pal', to: [[12, 5]], facing: 'right' },
      { wait: 0, walks: true },
      { set: 'c7.pip.up' },
      { narrate: 'Pip comes down off Gristle’s back and up onto Loin’s shoulder, the first time since the waystone, and says something to her in pigeon.' },
    ], else: [
      { if: ['!c7.sable.wheel'], then: [{ narrate: 'Pip, on his shoulder, says something to her in pigeon.' }] },
    ] },
    // (round 6) closed before she'd said the rest: she says it, as the scene would have
    { if: ['!c7.sable.wheel'], then: [
      { say: 'sable', text: 'Hm. The bird I know.', mood: 0 },
      { narrate: 'Hester’s bird. He has no idea how she’d know Hester’s bird.' },
      { say: 'sable', text: 'Lights on. Easy, all the way. The ones who hurry in my wood, the wood keeps.', mood: 0 },
      { set: 'c7.sable.wheel' },
      { run: 'c7.gate.go' },
    ], else: [
      { run: 'c7.gate.again' },
    ] },
  ],
  // talked to again: she's heard his wheel once
  'c7.gate.again': [
    { say: 'sable', text: 'Wheel’s heard. Lights on. Easy.', mood: 0 },
    { run: 'c7.gate.go' },
  ],
  'c7.gate.go': [
    { choice: ['Ride into Gloamwood (15 min easy, at 60 to 75 %, in the dark)', 'Not yet'], then: [
      [
        { set: 'c7.gate.up' },
        { narrate: 'She lifts the bar. The lantern swings, and the trees close behind him.' },
        { ride: 'c7.wood.1' },
      ],
      [{ say: 'sable', text: 'The wood’ll be here. It always is.', mood: 0 }],
    ] },
  ],

  /* into the wood */
  'c7.wood.1.done': [
    { fade: 'out' },
    { unset: 'dusk' },
    { set: 'night' },
    { set: 'c7.in' },
    { warp: AT_CLEARING },
    { checkpoint: true },
    { if: ['c7.wood.1.over'], then: [
      // (round 2: told over the dark, the clearing coming up as he comes into it)
      { narrate: 'He went at it too hard, and twice the road brought him back past the same split oak, and he only knew it the second time.' },
      { fade: 'in' },
      { narrate: 'Then a clearing, with a ring of old ashes in the middle of it, and three ways out that all look like the road. Halfway, maybe. You can’t tell in here.' },
    ], else: [
      { fade: 'in' },
      { narrate: 'Halfway, maybe. You can’t tell in here. The road comes out into a clearing with a ring of old ashes in the middle of it, and three ways out that all look like the road.' },
    ] },
    { narrate: 'Over the clearing, little lights come and go under the branches. Moths. Lamp moths, the size of your hand, glowing like a lantern turned down low.' },
    { narrate: 'They come down to look at Pip. When Loin moves, they go dark.' },
    { camera: 'nightrider' },
    { narrate: 'And in the road north, where it goes on between the oaks, a rider standing by his bike with no light at all.' },
    { camera: null },
  ],
  'c7.behind': [{ narrate: 'The road he came in by. He’d swear it was here. There’s only trees.' }, { back: true }],
  'c7.clearing.sign': [{ narrate: 'A signpost. GLOAMWOOD, pointing at the branch across the west way. Somebody has turned it round, and somebody else has turned it back, and it’s been going on for years.' }],
  'c7.branch': [{ narrate: 'A branch as thick as Loin, down across the way, with the leaves still green on it. It wasn’t there when the moths came down. He’s almost sure.' }],
  'c7.ashes': [{ narrate: 'A ring of stones, and ashes in it gone cold a long time ago. Somebody sat here once and waited for it to get light.' }],
  'c7.ashes.lost': [{ narrate: 'The same ring of stones. The same cold ashes. He’s been round once. He knows it now.' }],
  'c7.log': [{ narrate: 'An old oak, down a long time, soft with rot. Something lives in it, and would rather he went on.' }],
  'c7.stump': [{ narrate: 'A stump, cut clean, the rings gone grey. Someone counted them once and scratched the number in the top: 212.' }, { set: 'c7.stump.read' }],
  'c7.stump.again': [{ narrate: 'Another stump, cut clean. 212, scratched in the top. The same number. He doesn’t look at it again.' }, { set: 'c7.stump.edge.read' }],
  // (round 4) the edge's stump read first: its own line, which doesn't count as the clearing's, and its own repeat
  'c7.stump.edge': [{ narrate: 'A stump, cut clean, the rings gone grey. Someone counted them once and scratched the number in the top: 212.' }, { set: 'c7.stump.edge.read' }],
  'c7.stump.edge.again': [{ narrate: '212, scratched in the top. He doesn’t look at it again.' }],
  'c7.cap': [{ narrate: 'The rider’s cap, black, dropped in the road. Inside the band, the Family’s mark. Under it a name, scratched out so hard the cloth’s gone through.' }],
  'c7.rider.bike': [{ narrate: 'His bike, across the road. No lamp on it, and the spokes blacked over with soot so they won’t catch the moon.' }],

  /* the rider with no light */
  'c7.ambush': [
    { say: 'nightrider', text: 'Lights off in Gloamwood, pig. Sable’s rule’s for guests.', mood: 0 },
    { say: 'nightrider', text: 'You’re not a guest. You’re the one from Lowfield, with the shoulder. They said you’d come up the road with a knife.', mood: 0 },
    { if: ['c6.agathe.dead'], then: [{ say: 'loin', text: 'I’ve still got it.' }], else: [
      { if: ['c5.brannock.dead'], then: [{ say: 'loin', text: 'I’ve still got it.' }] },
    ] },
    { set: 'c7.ambush.1' },
    { run: 'c7.ambush.ask' },
  ],
  // (round 1) talked to again before any ride: he's said his piece
  'c7.ambush.short': [
    { say: 'nightrider', text: 'Still here, pig?', mood: 0 },
    { run: 'c7.ambush.ask' },
  ],
  'c7.ambush.again': [
    { say: 'nightrider', text: 'Back again? Lamp still works, then.', mood: 0 },
    { run: 'c7.ambush.ask' },
  ],
  // (round 2) a scene of its own, saved as it starts: closing the page in the fight brings it back to the question
  'c7.ambush.ask': [
    { checkpoint: true },
    { narrate: 'Night riders don’t ride with you. They wait in the dark and hit you once, hard, before you’ve seen them. A sprinter, all of it in the first few seconds. A spinner goes round a sprinter: Bean Carry.' },
    { choice: ['Ride at him (Loin, live on the bike)', 'Not yet'], then: [
      [{ narrate: 'He’s off before Loin’s clipped in, out of the saddle, no light, the gravel coming up off his back wheel.' }, { fight: 'c7-ambush', phase: 2 }],
      [{ narrate: 'Loin backs off into the clearing. The rider doesn’t move. He doesn’t need to.' }],
    ] },
  ],
  'c7-ambush.after': [
    { if: ['c7-ambush.won'], then: [
      // (round 2) Loin a step back, so the rider on his back in the road can be seen
      // (round 3) and his bike gone over on its side a tile down the road, so all of him is on the road, along it
      { fade: 'out' },
      { walk: 'nightrider.bike', path: ['down'], together: true },
      { walk: 'loin', to: [[13, 7]], facing: 'up' },
      { wait: 0, walks: true },
      { look: 'nightrider.bike', as: 'bike.dark.down' },
      // (round 6) bareheaded from here on: his cap's in the road (`cap.dropped`), and stays there
      { look: 'nightrider', as: 'nightrider.capless.lying' },
      { fade: 'in' },
      { narrate: 'The rider’s on his back in the road, his cap gone, looking up at the branches.' },
      { say: 'nightrider', text: 'He said let you by if you were any good. You’re not. Go on.', mood: 0 },
      // (round 2) up off the road, and his bike with him
      { look: 'nightrider', as: 'nightrider.capless' },
      // (round 4) stood up side on, along the road as it lay, never face on (a black T in the road)
      { face: 'nightrider.bike', dir: 'left' },
      { look: 'nightrider.bike', as: 'bike.dark' },
      { wait: 0.4 },
      // (round 1) into the oaks beside the road, his bike with him (round 3: picked up off the road first)
      // (round 5) he steps across to it first (over his bike, clear of Loin), then the two of them go together left into
      // the oaks, so it's never seen going anywhere on its own
      { walk: 'nightrider', path: ['right'] },
      // (round 6) side by side, his bike wheeled along the road beside him, so the two of them reach the oaks (where
      // they're gone at once) on the same step
      { walk: 'nightrider', path: ['up', 'left', 'left'], off: true, together: true },
      { walk: 'nightrider.bike', path: ['up', 'left', 'left'], off: true, together: true },
      { wait: 0, walks: true },
      { narrate: 'He steps over his cap without picking it up and goes into the trees where there isn’t a road, bike and all, and the dark shuts on him. A bit later, a long way off, a crash, and some swearing.' },
      { narrate: 'Loin learns Ambush (15 s all out, at 160 %). It hits before the other one moves. It’s on the bike from now on.' },
    ], else: [
      { narrate: 'He comes out of the dark from the side Loin wasn’t looking, and Loin is on the ground in the road with his lamp gone out.' },
      { say: 'nightrider', text: 'Lights off, I said.', mood: 0 },
      { narrate: 'He goes back to stand in the road. You can go again.' },
    ] },
  ],

  /* the lamp moth */
  'c7.moth': [
    // (the moths come only to Pip: kept for an ending where she goes home to Hester, which nothing reaches yet)
    { if: ['pip', '!dead:pip'], then: [
      { narrate: 'The moths come down off the branches to Pip and settle on her, one and then six and then more, till she’s lit up like a lantern and very pleased with herself.' },
      { narrate: 'One of them stays on the grass, bigger than the rest, its wings like old paper with the light coming through. It looks at Pip. Then, for a long time, at Loin.' },
      { narrate: 'Pip says something to it. Whatever it was, it comes a length closer, and looks at your pets.' },
      { set: 'c7.moth.1' },
      { run: 'c7.moth.ask' },
    ], else: [
      { narrate: 'The moths go dark as he comes near, every one of them, and the clearing’s black.' },
    ] },
  ],
  'c7.moth.short': [
    { narrate: 'The big moth is still on the grass, glowing, waiting on Pip.' },
    { run: 'c7.moth.ask' },
  ],
  'c7.moth.again': [
    { narrate: 'The big moth’s light comes back up, as if nothing happened. Pip leans out to it from his shoulder.' },
    { run: 'c7.moth.ask' },
  ],
  // (round 2) a scene of its own, saved as it starts: closing the page in the fight brings it back to the question
  'c7.moth.ask': [
    { checkpoint: true },
    { narrate: 'A lamp moth is a spinner, light as anything: a sprinter’s hit goes straight through where it was. A climber’s what catches it. Put Gristle on it.' },
    { choice: ['Let your pets meet it (a pet fight)', 'Not now'], then: [
      [{ fight: 'c7-moth', phase: 1 }],
      [{ narrate: 'It turns its light down and waits. Moths have all night.' }],
    ] },
  ],
  'c7-moth.after': [
    { if: ['c7-moth.won'], then: [
      // (round 8) off the grass as it goes into the crate
      { fade: 'out' },
      { leave: 'moth' },
      { fade: 'in' },
      { narrate: 'It doesn’t go up into the dark. It goes into the crate, and settles in the corner by the field mouse, and turns its light right down to sleep.' },
      { narrate: 'The lamp moth comes with him. Where it goes, the others light the road.' },
      // (round 1) four in the crate: say who sits out
      { narrate: 'That’s four of them with him now, and only three go out at a time. The field mouse, the smallest, sits the fights out in the crate from here.' },
    ], else: [
      { narrate: 'The others go back up into the branches, and their lights go out. The big one stays on the grass with its light turned right down. Pip looks at Loin as if it’s his fault. It probably is.' },
    ] },
  ],

  /* the owlet */
  'c7.hootlet': [
    { if: ['c7-moth.won'], then: [
      { narrate: 'An owlet, down out of the canopy, all fluff and feet and enormous eyes. Its head goes all the way round, and comes back, and stops on the crate, where a little light shows through the slats, as if it’s never seen anything so edible.' },
    ], else: [
      // (round 4) the field mouse is in the crate, not out on the grass
      { if: ['mouse', '!dead:mouse'], then: [
        { narrate: 'An owlet, down out of the canopy, all fluff and feet and enormous eyes. Its head goes all the way round, and comes back, and stops on the crate, where something small is rustling in the straw, as if it’s never seen anything so edible.' },
      ], else: [
        { narrate: 'An owlet, down out of the canopy, all fluff and feet and enormous eyes. Its head goes all the way round, and comes back, and stops on Loin, and thinks about it, and decides he’s too big.' },
      ] },
    ] },
    { set: 'c7.hootlet.1' },
    { run: 'c7.hootlet.ask' },
  ],
  'c7.hootlet.short': [
    { narrate: 'The owlet’s still there. Its head goes round once, to show it’s seen you.' },
    { run: 'c7.hootlet.ask' },
  ],
  'c7.hootlet.again': [
    { narrate: 'The owlet’s still on the grass, glaring. It hasn’t forgiven anybody.' },
    { run: 'c7.hootlet.ask' },
  ],
  // (round 2) a scene of its own, saved as it starts: closing the page in the fight brings it back to the question
  'c7.hootlet.ask': [
    { checkpoint: true },
    { narrate: 'It’s a spinner, and quick: anything slow, it’s already somewhere else. A climber is what catches a spinner, and a spinner’s hits do little to one. Put Gristle on it.' },
    { choice: ['Have a go at it (your pets, if they want it)', 'Leave it be'], then: [
      [{ fight: 'c7-hootlet', phase: 1 }],
      [{ narrate: 'Loin leaves the owlet to it. It turns its head away, all the way round, to make the point.' }],
    ] },
  ],
  'c7-hootlet.after': [
    { if: ['c7-hootlet.won'], then: [
      { walk: 'hootlet', path: ['up', 'up', 'up'], off: true },
      { wait: 0, walks: true },
      { narrate: 'The owlet goes up into the oaks in a huff of feathers and doesn’t come back down.' },
      { if: ['c7-moth.won'], then: [
        // (round 1) the moth's level from the owlet only when it was there for it
        { set: 'c7.hootlet.moth' },
        { narrate: 'Pip, Gristle and the lamp moth go up a level each. So does the field mouse, watching from the crate.' },
      ], else: [
        { narrate: 'Pip, the field mouse and Gristle go up a level each.' },
      ] },
    ], else: [
      { if: ['c7-moth.won'], then: [
        { narrate: 'The owlet stands on the lamp moth until its light goes out, then lets it go, as if it wasn’t worth eating after all.' },
      ], else: [
        { narrate: 'The owlet stands on the field mouse until it gives up, then lets it go, as if it wasn’t worth eating after all.' },
      ] },
    ] },
  ],

  /* on through the wood */
  'c7.wood.ask2': [
    { if: ['c7-ambush.won'], then: [
      { if: ['c7.lost.1'], then: [
        { narrate: 'North again. Slower, this time.' },
      ], else: [
        { narrate: 'The road goes on north, into the dark, and the dark goes on further than the road does.' },
      ] },
      { if: ['c7-moth.won'], then: [{ narrate: 'Ahead of him, low on the road, little lights come on one after another. The moths are lighting it for him. For the moth in the crate.' }] },
      { choice: ['Ride on through Gloamwood (15 min easy, at 60 to 75 %)', 'Not yet'], then: [
        [{ ride: 'c7.wood.2' }],
        [{ narrate: 'Loin waits a bit. The dark doesn’t.' }, { back: true }],
      ] },
    ], else: [
      { narrate: 'The rider with no light is in the road, and his bike is across the rest of it.' },
      { back: true },
    ] },
  ],
  'c7.wood.2.done': [
    { if: ['c7.wood.2.over'], then: [
      // ridden too hard: the wood turns him round, and he's back where he started
      { fade: 'out' },
      { unset: 'c7.wood.2.over' },
      { warp: AT_CLEARING },
      { checkpoint: true },
      { if: ['c7.lost.1'], then: [
        { narrate: 'Again. The same bends, the same oak.' },
        { fade: 'in' },
        { narrate: 'The same ashes. The wood is very patient.' },
      ], else: [
        { narrate: 'He went at it. Of course he did. And the road bent, and bent again, and the trees went past faster and faster.' },
        { fade: 'in' },
        { narrate: 'And here’s a ring of old ashes in a clearing, and three ways out that all look like the road.' },
      ] },
      { set: 'c7.lost.1' },
      { narrate: 'The wood keeps the ones who hurry. Easy, this time, or it’ll keep him all night.' },
    ], else: [
      // (round 1) on into the dark: the clearing never shows under what comes next
      { fade: 'out' },
      { set: 'c7.through' },
      { checkpoint: true },
      { run: 'c7.shadow.ask' },
    ] },
  ],

  /* the Hogfather */
  'c7.shadow.ask': [
    { fade: 'out' },
    { if: ['c7-moth.won'], then: [
      { narrate: 'Deep in the wood, the moths’ lights stop all at once, as if at a line they won’t cross. Behind him in the dark, another freewheel ticks.' },
    ], else: [
      { narrate: 'Deep in the wood, where the moths don’t go, another freewheel ticks behind him in the dark.' },
    ] },
    { narrate: 'A rider comes up alongside, with no light. Tall. A long coat. And where his face should be, steel, with the moon on it.' },
    { narrate: 'An iron mask. The Hogfather.' },
    { narrate: 'Loin has been waiting since midsummer for this. He doesn’t think. He goes.' },
    { narrate: 'Go as hard as you like, for as long as you can. He’ll be on your wheel. Stop when you have to.' },
    { choice: ['Drop him (no target, ride as hard and as long as you can)'], cancel: null, then: [[{ ride: 'c7.shadow' }]] },
  ],
  'c7.shadow.done': [
    { fade: 'out' },
    // (round 1) at the side of the road, sat down in the grass beside his bike, where the ride left him
    { warp: { map: 'gloamwood.edge', x: 6, y: 7, dir: 'right' } },
    { set: 'c7.sick' },
    { checkpoint: true },
    { camera: 'hogfather.road' },
    { fade: 'in' },
    { narrate: 'He goes until there’s nothing left, and then he goes a bit more, and then he stops. At the side of the road, over the bars, sick, with the wood going round.' },
    { narrate: 'He never once came round. Every effort, every attack, Loin looked back and the steel face was there, on his wheel, a few inches off, never closer, never gone.' },
    { narrate: 'A few lengths on, in the dark, the masked rider has stopped too. He’s breathing as hard as Loin is.' },
    { say: 'leader', text: 'Breathe out on climbs.', mood: 0 },
    { narrate: 'Four words, through the iron, in a voice he can’t place.' },
    { unset: 'c7.sick' },
    { say: 'loin', text: 'You.' },
    { narrate: 'Loin goes for him.' },
    // (into the oaks beside the road, his bike beside him: gone as they step in under the crowns, round 2)
    { walk: 'hogfather.road', path: ['up', 'up', 'up'], off: true, together: true },
    { walk: 'hogfather.bike', path: ['up', 'up', 'up'], off: true, together: true },
    { walk: 'loin', to: [[9, 6], [8, 6]], path: [], facing: 'up' },
    { wait: 0.3, walks: true },
    { camera: null },
    { narrate: 'Gone. Into the trees, where there isn’t a road, without a sound, as if the wood opened for him and shut behind.' },
    { narrate: 'Breathe out on climbs. Barnaby’s words. Barnaby said them up every hill in the valley, every day of Loin’s life, until the night he didn’t.' },
    { narrate: 'Loin screams at the trees until his voice goes to a rasp. Every filthy word he knows. That he’ll find him. That he’ll hang him up in a barn, and make him watch.' },
    { set: 'c7.sick' },
    { narrate: 'Sitting in the road afterwards, he decides it. The man who killed his brother is wearing his brother’s words to laugh at him.' },
    { narrate: 'It’s the angriest he’s ever been.' },
    { say: 'gristle', text: '...', mood: 1 },
    // (round 4) and he does: up the road to Loin, right beside him
    { walk: 'pal', to: [[8, 6]], facing: 'right' },
    { wait: 0, walks: true },
    { narrate: 'Gristle comes and stands over him in the road till he gets up.' },
    { unset: 'c7.sick' },
    { set: 'c7.shadow' },
    { checkpoint: true },
  ],
  'c7.sable.bike': [{ narrate: 'Sable’s bike, against the fence. No lamp, and the spokes blacked over with soot, the same as the rider’s in the clearing.' }],
  'c7.edge.back': [{ narrate: 'Back into the wood? Not after that. Not tonight.' }, { back: true }],

  /* Sable at the far gate */
  'c7.far.gate': [
    { if: ['c7.shadow'], then: [{ narrate: 'Barred. Sable’s beside it with her lantern, and the bar’s still down.' }], else: [] },
    { back: true },
  ],
  'c7.sable': [
    { narrate: 'Sable, at the far gate. She can’t have got here before him. She’s here.' },
    { say: 'sable', text: 'You got through. Most who come in angry don’t. The wood turns them round till they’re tired enough to be polite.', mood: 0 },
    { say: 'sable', text: 'He rode with you a while, I hear. He doesn’t, often.', mood: 0 },
    { narrate: 'Two barn owls on the gateposts turn their white faces to look at him, together.' },
    { say: 'sable', text: 'Nobody goes out by my gate who panics. I don’t care who’s quicker. Show me you don’t.', mood: 0 },
    { set: 'c7.sable.2' },
    { run: 'c7.owls.ask' },
  ],
  'c7.sable.ready': [
    { say: 'sable', text: 'The owls first.', mood: 0 },
    { run: 'c7.owls.ask' },
  ],
  // (round 1) a scene of its own, saved as it starts: closing the page in the owls' fight keeps what she said
  'c7.owls.ask': [
    { checkpoint: true },
    { narrate: 'Barn owls are spinners, quick and quiet, and there are two of them. A climber is what catches a spinner, and a spinner’s hits do little to one: put Gristle on them, and spend his Grit on Grind down whenever he has it.' },
    { choice: ['Set your pets on the owls (your pets against two barn owls)', 'Not yet'], then: [
      [{ fight: 'c7-sable', phase: 1 }],
      [{ say: 'sable', text: 'It’s nearly light. I can wait till it is.', mood: 0 }],
    ] },
  ],
  'c7-sable.p1': [
    { if: ['c7-sable.p1.won'], then: [
      { narrate: 'The owls go back up onto the gateposts and fold themselves away, and look at your pets as if they’d never been anywhere.' },
    ], else: [
      { narrate: 'The owls come down without a sound, and when they go back up your pets are lying in the road and don’t know what happened.' },
      // (round 1) whichever wasn't put down goes with her, off its post
      { if: ['c7-sable.down.0'], then: [], else: [{ set: 'c7.owl.0.away' }] },
      { if: ['c7-sable.down.1'], then: [], else: [{ set: 'c7.owl.1.away' }] },
      { if: ['c7-sable.down.0'], then: [{ narrate: 'One of them flies on ahead of her.' }], else: [{ if: ['c7-sable.down.1'], then: [{ narrate: 'One of them flies on ahead of her.' }], else: [{ narrate: 'Both of them fly on ahead of her.' }] }] },
    ] },
    { say: 'sable', text: 'Now you. The long way round, and back to the gate.', mood: 0 },
    { run: 'c7.sable.tip' },
    { fight: 'c7-sable', phase: 2 },
  ],
  'c7.sable.again': [
    { say: 'sable', text: 'Again, then. It’s not light yet.', mood: 0 },
    { if: ['c7-sable.p1.lost'], then: [
      { choice: ['The owls again first (your pets against two barn owls)', 'Straight after her (Sable, live on the bike)', 'Not yet'], then: [
        [{ run: 'c7.owls.again' }],
        [{ run: 'c7.sable.go' }],
        [{ say: 'sable', text: 'I can wait.', mood: 0 }],
      ] },
    ], else: [
      { choice: ['Go again (Sable, live on the bike)', 'Not yet'], then: [
        [{ run: 'c7.sable.go' }],
        [{ say: 'sable', text: 'I can wait.', mood: 0 }],
      ] },
    ] },
  ],
  'c7.owls.again': [{ checkpoint: true }, { fight: 'c7-sable', phase: 1 }],
  'c7.sable.go': [{ checkpoint: true }, { narrate: 'She takes her bike off the fence without a sound.' }, { run: 'c7.sable.tip' }, { fight: 'c7-sable', phase: 2 }],
  'c7.sable.tip': [{ narrate: 'Sable is a diesel: easy beside you for as long as it takes, then round you at the tick of a freewheel. A sprinter’s punch is what hurts a diesel. Don’t panic.' }],
  'c7-sable.after': [
    { if: ['c7-sable.won'], then: [
      { narrate: 'All the way round the wood’s edge in the last of the dark she sat beside him and never once looked at him.' },
      { narrate: 'Three times she came round at the sound of a freewheel, and three times he was there.' },
      { set: 'c7.far.up' },
      { narrate: 'At the gate she stops, and gets off, and lifts the bar.' },
      { run: 'c7.owls.back' },
      { say: 'sable', text: 'You didn’t panic. You’re angrier than anyone I’ve let through, and you didn’t panic. Good.', mood: 0 },
      { run: 'c7.listen' },
    ], else: [
      { fade: 'out' },
      { warp: { map: 'gloamwood.edge', x: 15, y: 7, dir: 'right' } },
      { fade: 'in' },
      { run: 'c7.owls.back' },
      { if: ['c7-sable.close'], then: [
        { say: 'sable', text: 'Nearly. The third time, you looked round. Don’t look round.', mood: 0 },
      ], else: [
        // (round 1) ridden under her the whole way, she says so, rather than "slower"
        { if: ['c7-sable.under'], then: [
          { say: 'sable', text: 'You sat on my wheel and never once came round. That’s not calm. That’s asleep. Again.', mood: 0 },
        ], else: [
          // (round 4) in band but hardly a hit on her (under a quarter of her Legs): sat in, not reckless
          { if: ['c7-sable.timid'], then: [
            { say: 'sable', text: 'You sat beside me all the way round and never once had a go. That’s not calm. Again.', mood: 0 },
          ], else: [
            { say: 'sable', text: 'You went at the first freewheel like it owed you money. Again. Slower.', mood: 0 },
          ] },
        ] },
      ] },
      { narrate: 'She’s back by her gate, with the lantern. You can go again.' },
    ] },
  ],
  // (round 1) whichever owl flew on with her is back on its post (round 2: both, said as both; after the ride's told)
  'c7.owls.back': [
    // (round 8) back on the posts before the line says so
    { if: ['c7.owl.0.away', 'c7.owl.1.away'], then: [{ unset: 'c7.owl.0.away' }, { unset: 'c7.owl.1.away' }, { narrate: 'Her owls drop back onto their gateposts as if they never left.' }], else: [
      { if: ['c7.owl.0.away'], then: [{ unset: 'c7.owl.0.away' }, { narrate: 'Her owl drops back onto its gatepost as if it never left.' }], else: [
        { if: ['c7.owl.1.away'], then: [{ unset: 'c7.owl.1.away' }, { narrate: 'Her owl drops back onto its gatepost as if it never left.' }] },
      ] },
    ] },
  ],
  'c7.listen': [
    { camera: 'sable.far' },
    { face: 'sable.far', dir: 'left' },
    { say: 'sable', text: 'Midsummer. The night your lot died.', mood: 0 },
    { say: 'sable', text: 'Every Family rider in this valley was at the Keep that night, for the Hogfather’s council. Every one. I was there. I can name them for you, all of them, if you want.', mood: 0 },
    { choice: ['Listen', 'Don’t'], cancel: null, then: [
      [
        { set: 'c7.choice' }, { set: 'c7.sable.listened' },
        { narrate: 'She names them. It takes a long time. Agathe’s there, and Brannock, and Fell, and people he’s never heard of, and every one of them was at the Keep, a day’s ride from Lowfield, all night.' },
        ...NAMED,
        { say: 'loin', text: 'You’re lying.' },
        { narrate: 'He doesn’t believe her. He hears every name.' },
        { say: 'sable', text: 'Somebody was in your yard that night. It wasn’t us. Ask yourself who.', mood: 0 },
        { if: ['c6.agathe.dead'], then: [
          { narrate: 'Who gains. Agathe asked him that at the foot of the Sawtooth, and then he took the knife out.' },
        ], else: [
          { narrate: 'Who gains. Agathe asked him that, at the foot of the Sawtooth.' },
        ] },
        { narrate: 'And Fell, at his desk, with his glasses off, looking at the brand: the iron’s wrong. Whoever made it had heard their seal described, and never seen it.' },
        { say: 'sable', text: 'And ask Fell where the Lowfield page went. He knows. He’s never once said.', mood: 0 },
      ],
      [
        { set: 'c7.choice' }, { set: 'c7.sable.walked' },
        { say: 'loin', text: 'I know who. I just rode with him.' },
        // (round 2) far enough out that Gristle, behind him, is clear of the owl on its post too
        { walk: 'loin', to: [[22, 7]], facing: 'right' },
        { wait: 0, walks: true },
        { narrate: 'He walks past her and out through the gate. She lets him.' },
        // (round 4) and turns after him, to the heath, to say the last of it to his back
        { face: 'sable.far', dir: 'right' },
        // (round 5) Pip turned back west to her for it, then away again
        { if: ['pip', '!dead:pip'], then: [
          { face: 'pip', dir: 'left' },
          { narrate: 'Pip looks back at her once. Sable says something, too low to hear, and Pip turns her head away again.' },
          { face: 'pip', dir: 'right' },
        ] },
        { say: 'sable', text: 'When you want them, the names will keep. I won’t forget one.', mood: 0 },
      ],
    ] },
    { camera: null },
    { fade: 'out' },
    { leave: 'sable.far' },
    { unset: 'night' },
    // (round 1) the first light: grey, not yet day
    { set: 'c7.dawn' },
    { fade: 'in' },
    { narrate: 'When he looks round she’s gone, and the lantern with her, and the wood is just a wood, grey in the first light.' },
    { narrate: 'Loin learns The Long Dark (10:00 at 75 %) and Freewheel Click (30 s easy, at 70 %). They’re on the bike from now on.' },
    { set: 'c7.done' },
    { checkpoint: true },
    { say: 'gristle', text: '...', mood: 1 },
    // (round 3) walked out, he's already past the gate
    { if: ['c7.sable.walked'], then: [
      { narrate: 'Ahead of him, the heath. Somewhere out on it, a long way off, horns, and riders shouting.' },
    ], else: [
      { narrate: 'Past the gate, the heath. Somewhere out on it, a long way off, horns, and riders shouting.' },
    ] },
  ],
  'c7.east.later': [{ if: ['c8'], then: [{ run: 'c8.into' }], else: [{ run: 'c8.open' }] }],
  // (round 1) after it's done, the wood is only a wood by day: walked back through, either way
  'c7.back.through': [
    // (round 3) the grey only the first time: once he's been back through, it's day
    { if: ['c7.dawn'], then: [
      { narrate: 'He goes back the way he came, in the grey, and the wood lets him. By day it’s only a wood.' },
    ], else: [
      { narrate: 'Back through the wood, by day. It’s only a wood.' },
    ] },
    { fade: 'out' },
    { unset: 'c7.dawn' },
    { warp: { map: 'gloamwood.gate', x: 15, y: 7, dir: 'left' } },
    { fade: 'in' },
  ],
  'c7.through': [
    { narrate: 'Through Gloamwood again, by day. Nobody at the gate, and nobody in the wood. It’s only a wood.' },
    { fade: 'out' },
    { unset: 'c7.dawn' },
    { warp: { map: 'gloamwood.edge', x: 1, y: 7, dir: 'right' } },
    { fade: 'in' },
  ],
  'c7.jem.heath': [
    { if: ['c7.lost.1'], then: [
      { say: 'jem', text: 'She let you out, then. You went round, didn’t you? Took me four nights, my first time. I kept going at it like you.', mood: 0 },
    ], else: [{ if: ['c7.wood.1.over'], then: [
      { say: 'jem', text: 'She let you out, then. You went round, didn’t you? Took me four nights, my first time. I kept going at it like you.', mood: 0 },
    ], else: [
      { say: 'jem', text: 'She let you out, then. Took me four nights, my first time. You did it in one. She’ll have noticed.', mood: 0 },
    ] }] },
    { say: 'jem', text: 'Hear that, out on the heath? That’s not cattle.', mood: 0 },
    { set: 'c7.jem.heath.1' },
  ],
  'c7.jem.heath.again': [
    { narrate: 'Jem’s looking out over the heath toward the horns, his hat pushed back.' },
    { say: 'jem', text: 'Those ashes in the clearing. I sat by them my first time, three nights running, waiting on it to get light.', mood: 0 },
  ],

  /* Gristle */
  'c7.gristle.with': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks at the wall of trees, and then at the woman by the gate, and keeps his length back.' }],
  'c7.gristle.with.twice': [{ narrate: 'Gristle snorts at the dark under the trees.' }],
  'c7.gristle.with.wood': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle doesn’t like the moths, and he doesn’t like the dark, and he doesn’t like the branch that wasn’t there. He stays close.' }],
  // (round 4) after the first time, it isn't the first time
  'c7.gristle.with.wood.twice': [{ if: ['c7.gristle.pressed'], then: [
    { narrate: 'Gristle stays pressed right up against Loin, and doesn’t look at the trees.' },
  ], else: [
    { set: 'c7.gristle.pressed' },
    { narrate: 'Gristle presses right up against Loin, which he has never once done before.' },
  ] }],
  // (round 4) back west on the Sawtooth road or in Bramblecross after Gloamwood: the wood's only a wood now
  'c7.gristle.with.done.west': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks back up the Sawtooth, then at Loin, and keeps his length back.' }],
  'c7.gristle.with.done.west.twice': [{ narrate: 'Gristle looks east, toward the wood, and doesn’t seem to mind it now.' }],
  'c7.gristle.with.rider': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle is looking at the rider with no light. He knows the smell of a Family rider. He’s been chained up by one.' }],
  'c7.gristle.with.rider.twice': [{ narrate: 'Gristle paws at the road, looking north.' }],
  'c7.gristle.with.edge': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle sniffs at the trees where the masked rider went in. He sniffs for a long time. Then he looks at Loin, as if there’s something he can’t say.' }],
  'c7.gristle.with.edge.twice': [{ narrate: 'Gristle goes back to the place in the trees, and sniffs, and comes away.' }],
  'c7.gristle.with.done': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle looks out over the heath toward the shouting, ears up.' }],
  // (round 2) back at the gate, the wood between him and the heath
  'c7.gristle.with.done.gate': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle looks back at the trees, then at Loin, and snorts. Only a wood, by day.' }],
  'c7.gristle.with.done.gate.twice': [{ narrate: 'Gristle looks up the road to the Sawtooth, then back at the trees, and waits to be told which.' }],
  'c7.gristle.with.done.twice': [{ narrate: 'Gristle stamps. Out there, on the heath, something’s happening.' }],
}
