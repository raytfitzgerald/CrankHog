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

export const GLOAM_GATE: GameMap = {
  id: 'gloamwood.gate',
  name: 'The Gloamwood gate',
  rows: gate.rows(),
  legend: WOOD_TILES,
  warps: [
    // three steps in from the Sawtooth road's east edge, so Gristle comes in behind him clear of it
    { x: 0, y: 6, to: { map: 'sawtooth.road', x: 20, y: 6, dir: 'left' } },
    { x: 0, y: 7, to: { map: 'sawtooth.road', x: 20, y: 7, dir: 'left' } },
  ],
  npcs: [
    // Sable, this side of her gate, with her lantern, until she's let him in
    { id: 'sable.gate', who: 'sable', x: 15, y: 5, dir: 'left', keepsFacing: true, when: ['c7', '!c7.in'], talk: [{ when: ['c7.sable.1'], script: 'c7.gate.ready' }, { script: 'c7.gate' }] },
    // a drover waiting to be let through, same as everyone
    { id: 'jem.gate', who: 'jem', x: 11, y: 8, dir: 'right', when: ['c7', '!c7.jem.in'], talk: [{ when: ['c7.jem.1'], script: 'c7.jem.again' }, { script: 'c7.jem' }] },
  ],
  decor: [
    { who: 'lantern', x: 15, y: 4, block: true, when: ['c7', '!c7.in'] },
  ],
  triggers: [
    ...[6, 7].flatMap((y) => [
      { x: 16, y, script: 'c7.gate.shut', when: ['!c7.done'] },
      { x: 16, y, script: 'c7.through', when: ['c7.done'] },
    ]),
  ],
  things: [
    { x: 6, y: 5, talk: [{ script: 'c7.gate.sign' }] },
    ...[[16, 5], [16, 8]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ script: 'c7.fence' }] })),
  ],
}

/* ---------- the clearing: halfway, a ring of old ashes, and three ways that all look like the road ---------- */
const clearing = new Painter(22, 16, 'g')
  .rect(0, 0, 22, 1, 'o').rect(0, 15, 22, 1, 'o').rect(0, 0, 1, 16, 'o').rect(21, 0, 1, 16, 'o')
  // the road in from the south, across the clearing, and out to the north
  .rect(3, 9, 2, 6, 'p').rect(3, 7, 12, 2, 'p').rect(13, 0, 2, 7, 'p')
  // a way west that looks like the road and isn't: a branch down across it
  .rect(1, 7, 2, 2, 'p').set(1, 7, 'B').set(1, 8, 'B')
  // the oaks round the clearing, close in
  .rect(1, 1, 5, 3, 'o').rect(16, 1, 5, 2, 'o').rect(1, 11, 2, 4, 'o').rect(17, 12, 4, 3, 'o').rect(6, 13, 4, 2, 'o')
  .set(10, 2, 'o').set(18, 6, 'o').set(11, 12, 'o').set(7, 1, 'o').set(15, 13, 'o')
  .set(8, 10, 'r').set(5, 6, 's')
  .set(9, 4, 'F').set(16, 9, 'F').set(12, 11, 'F').set(6, 9, 'F')

export const GLOAM_CLEARING: GameMap = {
  id: 'gloamwood.clearing',
  name: 'Gloamwood',
  rows: clearing.rows(),
  legend: WOOD_TILES,
  warps: [],
  npcs: [
    // a rider with no light, standing in the road north, his bike across the other half of it
    { id: 'nightrider', who: 'nightrider', x: 13, y: 5, dir: 'down', keepsFacing: true, when: ['c7.in', '!c7-ambush.won'], talk: [{ when: ['c7-ambush.lost'], script: 'c7.ambush.again' }, { script: 'c7.ambush' }] },
    // the lamp moth, the big one, on the grass under the branches where the rest of them are
    { id: 'moth', who: 'moth', x: 17, y: 9, dir: 'left', keepsFacing: true, when: ['c7.in', '!c7-moth.won'], talk: [{ when: ['c7-moth.lost'], script: 'c7.moth.again' }, { script: 'c7.moth' }] },
    // an owlet, down out of the canopy, on the grass by the oaks, with its head going round
    { id: 'hootlet', who: 'hootlet', x: 7, y: 5, dir: 'right', when: ['c7.in', '!c7-hootlet.won'], talk: [{ when: ['c7-hootlet.lost'], script: 'c7.hootlet.again' }, { script: 'c7.hootlet' }] },
  ],
  decor: [
    { who: 'bike.rider', x: 14, y: 5, dir: 'left', block: true, when: ['c7.in', '!c7-ambush.won'] },
    // the lamp moths over the clearing: a little light of their own wherever they settle
    { who: 'moths', x: 16, y: 7, when: ['c7.in'] },
    { who: 'moths', x: 19, y: 10, when: ['c7.in'] },
    { who: 'moths', x: 12, y: 3, when: ['c7.in', 'c7-moth.won'] },
  ],
  triggers: [
    ...[13, 14].flatMap((x) => [
      { x, y: 0, script: 'c7.wood.ask2', when: ['c7.in', '!c7.through'] },
    ]),
    // back the way he came: the road behind isn't there
    ...[3, 4].map((x) => ({ x, y: 14, script: 'c7.behind' })),
  ],
  things: [
    { x: 5, y: 6, talk: [{ script: 'c7.clearing.sign' }] },
    { x: 8, y: 10, talk: [{ when: ['c7.lost.1'], script: 'c7.ashes.lost' }, { script: 'c7.ashes' }] },
    ...[7, 8].map((y) => ({ x: 1, y, talk: [{ script: 'c7.branch' }] })),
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

export const GLOAM_EDGE: GameMap = {
  id: 'gloamwood.edge',
  name: 'The far side of Gloamwood',
  rows: edge.rows(),
  legend: WOOD_TILES,
  warps: [],
  npcs: [
    // the masked rider, stopped a few metres on in the dark, breathing hard
    { id: 'hogfather.road', who: 'leader', x: 9, y: 7, dir: 'left', keepsFacing: true, when: ['c7.through', '!c7.shadow'], talk: [] },
    // Sable at her far gate, with the owls, as the night ends
    { id: 'sable.far', who: 'sable', x: 18, y: 5, dir: 'left', keepsFacing: true, when: ['c7.shadow', '!c7.choice'], talk: [{ when: ['c7-sable.lost'], script: 'c7.sable.again' }, { when: ['c7.sable.2'], script: 'c7.sable.ready' }, { script: 'c7.sable' }] },
  ],
  decor: [
    { who: 'lantern', x: 18, y: 4, block: true, when: ['c7.shadow', '!c7.choice'] },
    // her two barn owls on the gateposts, until they come down for his pets
    { who: 'owl', x: 19, y: 5, dx: 0, dy: -6, when: ['c7.shadow', '!c7-sable.p1.won'] },
    { who: 'owl', x: 19, y: 8, dx: 0, dy: -6, when: ['c7.shadow', '!c7-sable.p1.won'] },
    { who: 'moths', x: 13, y: 5, when: ['c7.shadow', 'c7-moth.won'] },
  ],
  triggers: [
    ...[6, 7].flatMap((y) => [
      { x: 19, y, script: 'c7.far.gate', when: ['!c7.choice'] },
      { x: 23, y, script: 'c7.east.later', when: ['c7.done'] },
      { x: 0, y, script: 'c7.edge.back', when: ['!c7.done'] },
      { x: 0, y, script: 'c7.back.through', when: ['c7.done'] },
    ]),
  ],
  things: [],
}

/* ---------- the scripts ---------- */
const AT_CLEARING = { map: 'gloamwood.clearing', x: 4, y: 12, dir: 'up' } as const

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
  'c7.fence': [{ narrate: 'Split oak, higher than his head, and newer than anything else out here. Past it the trees go back into the dark as far as he can see.' }],
  'c7.gate.shut': [
    { if: ['c7.in'], then: [{ narrate: 'The gate’s shut behind him.' }], else: [
      { narrate: 'Barred, on the far side. Through the gaps in the boards the road goes in under the trees and is gone in a few lengths.' },
      { if: ['c7.sable.1'], then: [], else: [{ narrate: 'The woman with the lantern watches him try it, and doesn’t say anything.' }] },
    ] },
    { back: true },
  ],
  'c7.jem': [
    { say: 'jem', text: 'Waiting on her, same as you. Same as everybody.', mood: 0 },
    { say: 'jem', text: 'She lets you in when she’s heard you. Don’t ask me what she’s listening for. Twenty years and I’ve never known.', mood: 0 },
    { set: 'c7.jem.1' },
  ],
  'c7.jem.again': [{ say: 'jem', text: 'Patience. It’s not dark yet.', mood: 0 }],

  /* Sable at the gate */
  'c7.gate': [
    { narrate: 'A woman in a long dark coat with the hood up. He looks right at her and can’t have said afterwards how old she was, or what colour her eyes were, or anything.' },
    { narrate: 'She lights the lantern. That’s the dark, then.' },
    // the drover first: she knows him
    { if: ['c7.jem.in'], then: [], else: [
      { say: 'sable', text: 'Coker.', mood: 0 },
      { narrate: 'Jem wheels his bike up to the gate and spins the back wheel. The freewheel ticks. She listens to it with her head on one side, the way you’d listen to someone coming up the stairs.' },
      { narrate: 'She lifts the bar and he goes through, and the wood has him in a length.' },
      { walk: 'jem.gate', to: [[15, 7]], path: ['right', 'right', 'right', 'right'], off: true },
      { set: 'c7.jem.in' },
    ] },
    { say: 'sable', text: 'Wheel.', mood: 0 },
    { set: 'c7.sable.1' },
    { run: 'c7.gate.ready' },
  ],
  'c7.gate.ready': [
    { narrate: 'Loin spins his back wheel. The freewheel ticks. She listens, and her face does nothing at all.' },
    { narrate: 'Pip, on his shoulder, says something to her in pigeon.' },
    { say: 'sable', text: 'Hm. The bird I know.', mood: 0 },
    { say: 'sable', text: 'Lights on. Easy, all the way. The ones who hurry in my wood, the wood keeps.', mood: 0 },
    { choice: ['Ride into Gloamwood (15 min easy, at 60 to 75 %, in the dark)', 'Not yet'], then: [
      [
        { unset: 'dusk' },
        { set: 'night' },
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
    { fade: 'in' },
    { if: ['c7.wood.1.over'], then: [
      { narrate: 'He went at it too hard, and twice the road brought him back past the same split oak, and he only knew it the second time.' },
    ], else: [
      { narrate: 'Halfway, maybe. You can’t tell in here. The road comes out into a clearing with a ring of old ashes in the middle of it, and three ways out that all look like the road.' },
    ] },
    { narrate: 'Over the clearing, little lights come and go under the branches. Moths. Lamp moths, the size of your hand, glowing like a lantern turned down low.' },
    { narrate: 'They come down to look at Pip. When Loin moves, they go dark.' },
    { camera: 'nightrider' },
    { narrate: 'And in the road north, where it goes on, a rider standing by his bike with no light at all.' },
    { camera: null },
  ],
  'c7.behind': [{ narrate: 'The road he came in by. He’d swear it was here. There’s only trees.' }, { back: true }],
  'c7.clearing.sign': [{ narrate: 'A signpost. GLOAMWOOD, pointing at the branch across the west way. Somebody has turned it round, and somebody else has turned it back, and it’s been going on for years.' }],
  'c7.branch': [{ narrate: 'A branch as thick as Loin, down across the way, with the leaves still green on it. It wasn’t there when the moths came down. He’s almost sure.' }],
  'c7.ashes': [{ narrate: 'A ring of stones, and ashes in it gone cold a long time ago. Somebody sat here once and waited for it to get light.' }],
  'c7.ashes.lost': [{ narrate: 'The same ring of stones. The same cold ashes. He’s been round once. He knows it now.' }],

  /* the rider with no light */
  'c7.ambush': [
    { say: 'nightrider', text: 'Lights off in Gloamwood, pig. Sable’s rule’s for guests.', mood: 0 },
    { say: 'nightrider', text: 'You’re not a guest. You’re the one from Lowfield, with the shoulder. They said you’d come up the road with a knife.', mood: 0 },
    { run: 'c7.ambush.ask' },
  ],
  'c7.ambush.again': [
    { say: 'nightrider', text: 'Back again? Lamp still works, then.', mood: 0 },
    { run: 'c7.ambush.ask' },
  ],
  'c7.ambush.ask': [
    { narrate: 'Night riders don’t ride with you. They wait in the dark and hit you once, hard, before you’ve seen them. A sprinter, all of it in the first few seconds.' },
    { choice: ['Ride at him (Loin, live on the bike)', 'Not yet'], then: [
      [{ checkpoint: true }, { narrate: 'He’s off before Loin’s clipped in, out of the saddle, no light, the gravel coming up off his back wheel.' }, { fight: 'c7-ambush', phase: 2 }],
      [{ narrate: 'Loin backs off into the clearing. The rider doesn’t move. He doesn’t need to.' }],
    ] },
  ],
  'c7-ambush.after': [
    { if: ['c7-ambush.won'], then: [
      { walk: 'nightrider', path: ['left', 'left', 'up'], off: true },
      { narrate: 'He goes into the trees where there isn’t a road, bike and all, and the dark shuts on him. A bit later, a long way off, a crash, and some swearing.' },
      { narrate: 'Loin learns Ambush (15 s all out, at 160 %). It hits before the other one moves. It’s on the bike from now on.' },
    ], else: [
      { narrate: 'He comes out of the dark from the side Loin wasn’t looking, and Loin is on the ground in the ashes with his lamp gone out.' },
      { say: 'nightrider', text: 'Lights off, I said.', mood: 0 },
      { narrate: 'He goes back to stand in the road. You can go again.' },
    ] },
  ],

  /* the lamp moth */
  'c7.moth': [
    { if: ['pip', '!dead:pip'], then: [
      { narrate: 'The moths come down off the branches to Pip and settle on her, one and then six and then more, till she’s lit up like a lantern and very pleased with herself.' },
      { narrate: 'One of them stays on the grass, bigger than the rest, its wings like old paper with the light coming through. It looks at Pip. Then, for a long time, at Loin.' },
      { narrate: 'Pip says something to it. Whatever it was, it comes a length closer, and looks at your pets.' },
      { run: 'c7.moth.ask' },
    ], else: [
      { narrate: 'The moths go dark as he comes near, every one of them, and the clearing’s black.' },
    ] },
  ],
  'c7.moth.again': [
    { narrate: 'The big moth is back on the grass, glowing, as if nothing happened. Pip is already over there.' },
    { run: 'c7.moth.ask' },
  ],
  'c7.moth.ask': [
    { narrate: 'A lamp moth is a spinner, light as anything: a sprinter’s hit goes straight through where it was. A climber’s what catches it. Put Gristle on it.' },
    { choice: ['Let your pets meet it (a pet fight)', 'Not now'], then: [
      [{ checkpoint: true }, { fight: 'c7-moth', phase: 1 }],
      [{ narrate: 'It turns its light down and waits. Moths have all night.' }],
    ] },
  ],
  'c7-moth.after': [
    { if: ['c7-moth.won'], then: [
      { narrate: 'It doesn’t go up into the dark. It goes into the crate, and settles in the corner by the field mouse, and turns its light right down to sleep.' },
      { narrate: 'The lamp moth comes with you. Where it goes, the others light the road.' },
    ], else: [
      { narrate: 'It goes up into the branches with the others, and its light goes out with theirs. Pip looks at Loin as if it’s his fault. It probably is.' },
    ] },
  ],

  /* the owlet */
  'c7.hootlet': [
    { narrate: 'An owlet, down out of the canopy, all fluff and feet and enormous eyes. Its head goes all the way round, and comes back, and stops on the field mouse.' },
    { run: 'c7.hootlet.ask' },
  ],
  'c7.hootlet.again': [
    { narrate: 'The owlet’s still on the grass, glaring. It hasn’t forgiven anybody.' },
    { run: 'c7.hootlet.ask' },
  ],
  'c7.hootlet.ask': [
    { narrate: 'It’s a spinner, and quick: anything slow, it’s already somewhere else. A climber is what catches a spinner, and a spinner’s hits do little to one. Put Gristle on it.' },
    { choice: ['Have a go at it (your pets, if they want it)', 'Leave it be'], then: [
      [{ checkpoint: true }, { fight: 'c7-hootlet', phase: 1 }],
      [{ narrate: 'Loin leaves the owlet to it. It turns its head away, all the way round, to make the point.' }],
    ] },
  ],
  'c7-hootlet.after': [
    { if: ['c7-hootlet.won'], then: [
      { narrate: 'The owlet goes up into the oaks in a huff of feathers and doesn’t come back down.' },
      { if: ['c7-moth.won'], then: [
        { narrate: 'Pip, the field mouse, Gristle and the lamp moth go up a level each.' },
      ], else: [
        { narrate: 'Pip, the field mouse and Gristle go up a level each.' },
      ] },
    ], else: [
      { narrate: 'The owlet stands on the field mouse until it gives up, then lets it go, as if it wasn’t worth eating after all.' },
    ] },
  ],

  /* on through the wood */
  'c7.wood.ask2': [
    { if: ['c7-ambush.won'], then: [
      { if: ['c7.lost.1'], then: [
        { narrate: 'North again. Easy, this time. The wood keeps the ones who hurry.' },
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
      { set: 'c7.lost.1' },
      { unset: 'c7.wood.2.over' },
      { warp: AT_CLEARING },
      { checkpoint: true },
      { fade: 'in' },
      { narrate: 'He went at it. Of course he did. And the road bent, and bent again, and the trees went past faster and faster.' },
      { narrate: 'And here’s a ring of old ashes in a clearing, and three ways out that all look like the road.' },
      { narrate: 'The wood keeps the ones who hurry. Easy, this time, or it’ll keep him all night.' },
    ], else: [
      { set: 'c7.through' },
      { checkpoint: true },
      { run: 'c7.shadow.ask' },
    ] },
  ],

  /* the Hogfather */
  'c7.shadow.ask': [
    { narrate: 'Deep in the wood, where the moths don’t go, another freewheel ticks behind him in the dark.' },
    { narrate: 'A rider comes up alongside, with no light. Tall. A long coat. And where his face should be, steel, with the moon on it.' },
    { narrate: 'An iron mask. The Hogfather.' },
    { narrate: 'Loin has been waiting two chapters for this. He doesn’t think. He goes.' },
    { narrate: 'Go as hard as you like, for as long as you can. He’ll be on your wheel. Stop when you have to.' },
    { choice: ['After him (no target, ride as hard and as long as you can)'], cancel: null, then: [[{ ride: 'c7.shadow' }]] },
  ],
  'c7.shadow.done': [
    { fade: 'out' },
    { warp: { map: 'gloamwood.edge', x: 6, y: 7, dir: 'right' } },
    { checkpoint: true },
    { camera: 'hogfather.road' },
    { fade: 'in' },
    { narrate: 'He goes until there’s nothing left, and then he goes a bit more, and then he stops. At the side of the road, over the bars, sick, with the wood going round.' },
    { narrate: 'He never once came round. Every effort, every attack, Loin looked back and the steel face was there, on his wheel, a few inches off, never closer, never gone.' },
    { narrate: 'A few lengths on, in the dark, the masked rider has stopped too. He’s breathing as hard as Loin is.' },
    { say: 'leader', text: 'Breathe out on climbs.', mood: 0 },
    { narrate: 'Four words, through the iron, in a voice he can’t place.' },
    { narrate: 'Loin goes for him, bike and all.' },
    { walk: 'hogfather.road', path: ['right', 'up', 'up'], off: true, together: true },
    { walk: 'loin', to: [[8, 7]], path: [], facing: 'right' },
    { camera: null },
    { narrate: 'Gone. Into the trees, where there isn’t a road, without a sound, as if the wood opened for him and shut behind.' },
    { narrate: 'Breathe out on climbs. Barnaby’s words. Barnaby said them up every hill in the valley, every day of Loin’s life, until the night he didn’t.' },
    { narrate: 'Loin screams at the trees until he has no voice. Every filthy word he knows. That he’ll find him. That he’ll hang him up in a barn, and make him watch.' },
    { narrate: 'Sitting in the road afterwards, he decides it. The man who killed his brother is wearing his brother’s words to laugh at him.' },
    { narrate: 'It’s the angriest he’s ever been.' },
    { say: 'gristle', text: '...', mood: 1 },
    { narrate: 'Gristle stands over him in the road till he gets up.' },
    { set: 'c7.shadow' },
    { checkpoint: true },
  ],
  'c7.edge.back': [{ narrate: 'Back into the wood? Not after that. Not tonight.' }, { back: true }],

  /* Sable at the far gate */
  'c7.far.gate': [
    { if: ['c7.shadow'], then: [{ narrate: 'Barred. Sable’s beside it with her lantern, and she hasn’t lifted it yet.' }], else: [] },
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
  'c7.owls.ask': [
    { narrate: 'Barn owls are spinners, quick and quiet, and there are two of them. A climber is what catches a spinner, and a spinner’s hits do little to one: put Gristle on them, and save his Grit for the big moves.' },
    { choice: ['Let the owls have your pets (your pets against two barn owls)', 'Not yet'], then: [
      [{ checkpoint: true }, { fight: 'c7-sable', phase: 1 }],
      [{ say: 'sable', text: 'It’s nearly light. I can wait till it is.', mood: 0 }],
    ] },
  ],
  'c7-sable.p1': [
    { if: ['c7-sable.p1.won'], then: [
      { narrate: 'The owls go back up onto the gateposts and fold themselves away, and look at your pets as if they’d never been anywhere.' },
    ], else: [
      { narrate: 'The owls come down without a sound, and when they go back up your pets are lying in the road and don’t know what happened.' },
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
        [{ checkpoint: true }, { fight: 'c7-sable', phase: 1 }],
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
  'c7.sable.go': [{ checkpoint: true }, { narrate: 'She takes her bike off the fence without a sound.' }, { run: 'c7.sable.tip' }, { fight: 'c7-sable', phase: 2 }],
  'c7.sable.tip': [{ narrate: 'Sable is a diesel: easy beside you for as long as it takes, then round you at the tick of a freewheel. A sprinter’s punch is what hurts a diesel. Don’t panic.' }],
  'c7-sable.after': [
    { if: ['c7-sable.won'], then: [
      { narrate: 'All the way round the wood’s edge in the last of the dark she sat beside him and never once looked at him, and three times she came round at the sound of a freewheel, and three times he was there.' },
      { narrate: 'At the gate she stops, and gets off, and lifts the bar.' },
      { say: 'sable', text: 'You didn’t panic. You’re angrier than anyone I’ve let through, and you didn’t panic. Good.', mood: 0 },
      { run: 'c7.listen' },
    ], else: [
      { fade: 'out' },
      { warp: { map: 'gloamwood.edge', x: 15, y: 7, dir: 'right' } },
      { fade: 'in' },
      { if: ['c7-sable.close'], then: [
        { say: 'sable', text: 'Nearly. The third time, you looked round. Don’t look round.', mood: 0 },
      ], else: [
        { say: 'sable', text: 'You went at the first freewheel like it owed you money. Again. Slower.', mood: 0 },
      ] },
      { narrate: 'She’s back by her gate, with the lantern. You can go again.' },
    ] },
  ],
  'c7.listen': [
    { camera: 'sable.far' },
    { face: 'sable.far', dir: 'left' },
    { say: 'sable', text: 'Midsummer. The night your lot died.', mood: 0 },
    { say: 'sable', text: 'Every Family rider in this valley was at the Keep that night, for his council. Every one. I was there. I can name them for you, all of them, if you want.', mood: 0 },
    { choice: ['Listen', 'Don’t'], cancel: null, then: [
      [
        { set: 'c7.choice' }, { set: 'c7.sable.listened' },
        { narrate: 'She names them. It takes a long time. Brannock’s there, and Fell, and Agathe, and people he’s never heard of, and every one of them was at the Keep, a day’s ride from Lowfield, all night.' },
        { narrate: 'He doesn’t believe her. He hears every name.' },
        { say: 'sable', text: 'Somebody was in your yard that night. It wasn’t us. Ask yourself who.', mood: 0 },
      ],
      [
        { set: 'c7.choice' }, { set: 'c7.sable.walked' },
        { narrate: 'He walks past her and through the gate. She lets him.' },
        { say: 'sable', text: 'When you want them, the names will keep. I won’t forget one.', mood: 0 },
      ],
    ] },
    { camera: null },
    { fade: 'out' },
    { leave: 'sable.far' },
    { unset: 'night' },
    { fade: 'in' },
    { narrate: 'When he looks round she’s gone, and the lantern with her, and the wood is just a wood, grey in the first light.' },
    { narrate: 'Loin learns The Long Dark (10:00 at 75 %) and Freewheel Click (30 s easy, at 70 %). They’re on the bike from now on.' },
    { set: 'c7.done' },
    { checkpoint: true },
    { say: 'gristle', text: '...', mood: 1 },
    { narrate: 'Past the gate, the heath. Somewhere out on it, a long way off, horns, and riders shouting.' },
  ],
  'c7.east.later': [{ narrate: 'The heath, and the shouting somewhere out on it. Chapter 8 isn’t built yet; this is as far as the story goes for now.' }, { back: true }],
  'c7.back.through': [{ narrate: 'Back through Gloamwood? Not by daylight. The gate on the Sawtooth side is shut till dark, and the wood’s not his.' }, { back: true }],
  'c7.through': [{ narrate: 'Shut till dark. And the night’s over.' }, { back: true }],

  /* Gristle */
  'c7.gristle.with': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle looks at the wall of trees, and then at the woman by the gate, and keeps his length back.' }],
  'c7.gristle.with.twice': [{ narrate: 'Gristle snorts at the dark under the trees.' }],
  'c7.gristle.with.wood': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle doesn’t like the moths, and he doesn’t like the dark, and he doesn’t like the branch that wasn’t there. He stays close.' }],
  'c7.gristle.with.wood.twice': [{ narrate: 'Gristle presses up against Loin’s leg, which he has never once done before.' }],
  'c7.gristle.with.rider': [{ say: 'gristle', text: '...', mood: 1 }, { narrate: 'Gristle is looking at the rider with no light. He knows the smell of a Family rider. He’s been chained up by one.' }],
  'c7.gristle.with.rider.twice': [{ narrate: 'Gristle paws at the road, looking north.' }],
  'c7.gristle.with.edge': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle sniffs at the trees where the masked rider went in. He sniffs for a long time. Then he looks at Loin, as if there’s something he can’t say.' }],
  'c7.gristle.with.edge.twice': [{ narrate: 'Gristle goes back to the place in the trees, and sniffs, and comes away.' }],
  'c7.gristle.with.done': [{ say: 'gristle', text: '...', mood: 0 }, { narrate: 'Gristle looks out over the heath toward the shouting, ears up.' }],
  'c7.gristle.with.done.twice': [{ narrate: 'Gristle stamps. Out there, on the heath, something’s happening.' }],
}
