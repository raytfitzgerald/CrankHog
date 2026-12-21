// Act I, Chapter 4: Midsummer. The family in the yard on the shortest night, the lights up the lane, the night in the
// barn, the morning after, and the road out. Ray's story, r02.md. The night is not playable. It plays in the story's
// full version (December 2026, Ray: "why is the family butchering scene only on sir loins face"): pictures of the barn
// and the night (the renderer's stills, art/stills.ts) between Loin's close-ups, every death and every line as in the
// shorter version, shown in full (Ray: "this is supposed to be very explicit"). A game started before keeps the
// shorter one it was warned of (`c4.short`, no pictures: only `c4.full` shows them), so a save mid-night plays on as
// it began. A warning comes first, and there's no skip. Flag names and map ids are save keys: never rename one.

import { type MapAdds } from './extend'
import { type Dir, type Script, type Step } from './types'

const ALIVE = ['c4', '!c4.dawn']
const NIGHT_RIDERS = ['c4.lights', '!c4.dawn']
const AFTER = ['c4.dawn', '!c4.road']

/**
 * A picture of the night (the full version's), held for a moment with no box up so it can be seen whole, then under
 * the lines that follow until the next picture or close-up. Only in the full version: a night begun in the shorter
 * one (a save from before) stays on Loin's face.
 */
const still = (id: string, hold = 1.2): Step => ({ if: ['c4.full'], then: [{ still: id }, ...(hold ? [{ wait: hold }] : [])] })

/**
 * The eleven riders behind their leader, each astride his own bike: either side of the yard level with the leader, and
 * a line across behind him. The ones side on (their masks show) sit over their bikes, two tiles apart so no two bikes
 * cross; the ones facing up the yard at the family sit astride theirs end on, the near wheel between their legs.
 */
const RIDERS: readonly (readonly [number, number, Dir])[] = [
  [3, 11, 'right'], [5, 11, 'right'], [7, 11, 'right'], [15, 11, 'left'], [17, 11, 'left'], [19, 11, 'left'],
  [8, 13, 'right'], [10, 13, 'up'], [12, 13, 'up'], [14, 13, 'up'], [16, 13, 'left'],
]
/** Where the leader comes into the yard, astride his bike, before he gets off it (to the tile on its left). */
const LEADER_BIKE = [12, 11] as const

/**
 * The whole night, on Loin's face, with the full version's pictures between: the barn, the leader on his stool,
 * Tusker at the block, the first hook.
 */
const NIGHT: Script = [
    { closeup: 'loin', mood: 2 },
    still('c4.barn', 1.5),
    { narrate: 'Everyone in Lowfield knows what the tub is for. And the hooks in the barn roof, and the block, and the long knives on the rack by the door that come down once a year in autumn.' },
    { closeup: 'loin', mood: 2 },
    { narrate: 'He starts screaming before anyone has touched him. A rider hits him in the mouth with a glove full of something hard, and he stops.' },
    { closeup: 'loin.hurt', mood: 2 },
    { narrate: 'They tie him to the post in the middle of the barn, under the hooks, facing the door. They break two of his ribs so he won\u2019t pull at the rope.' },
    { narrate: 'A rider stands behind him with a fist in the bristles at the back of his neck, holding his head up. They tell him he\u2019s going to watch.' },
    still('c4.stool'),
    { narrate: 'The leader pulls up a stool, sits down in front of him, and asks him where his mother keeps her papers.' },
    { closeup: 'loin.hurt', mood: 2 },
    { say: 'loin', text: 'I don\u2019t know. I don\u2019t know. I don\u2019t know what you mean.', mood: 2 },
    { say: 'leader', text: 'That\u2019s a shame.', mood: 2 },
    { narrate: 'He nods to someone behind him.' },
    still('c4.tusker'),
    { narrate: 'Tusker. They take him first because he fights. Four of them drag him in, and he breaks one rider\u2019s arm on the way to the block, and laughs about it, bleeding.' },
    { say: 'tusker', text: 'Look at me, son. Not at them. Look at me.', mood: 2 },
    { closeup: 'loin.hurt', mood: 2 },
    { narrate: 'Loin does.' },
    { say: 'tusker', text: 'That bend at the bottom of the lane. You\u2019re the best of the three of them down it, did you know that? I never said. You\u2019re the best\u2026', mood: 0 },
    { narrate: 'He means to finish the sentence. He doesn\u2019t.' },
    still('c4.hook', 1.5),
    { narrate: 'They hang him from the first hook. The sound the knife makes is a sound Loin has heard every autumn of his life, from the other side of the barn wall. He will never stop hearing it.' },
    // the hours after are a scene of their own, and so is Barnaby at the end: a reload late in the night comes back to
    // the nearest, not to the riders' arrival
    { run: 'c4.night.hours' },
  ]

/**
 * The hours after Tusker, on his hurt face, and in the full version the leader's bloody gloves, Marjoram walking in,
 * her held under in the tub, Hester at the scullery window and the lamp coming back up the lane to the last hook: a
 * checkpoint.
 */
const NIGHT_HOURS: Script = [
    { checkpoint: true },
    { closeup: 'loin.hurt', mood: 2 },
    still('c4.gloves'),
    { narrate: 'Every hour after that the leader comes back to the stool and takes his gloves off, one finger at a time.' },
    { say: 'leader', text: 'Where is the receipt?', mood: 0 },
    { closeup: 'loin.hurt', mood: 2 },
    { say: 'loin', text: 'I\u2019ll find it. I\u2019ll get it. Please. Fucking please. I don\u2019t know what it is. I swear on my dad. I swear on him.', mood: 2 },
    still('c4.gloves', 0),
    { narrate: 'His father is hanging behind the leader\u2019s head. The leader listens to all of it, as if it\u2019s interesting, and nods. They bring someone else in.' },
    still('c4.marjoram'),
    { narrate: 'Marjoram. She walks in. She won\u2019t be dragged. She doesn\u2019t beg and she doesn\u2019t cry and she doesn\u2019t say a word to them.' },
    { narrate: 'She looks at Loin the whole time, steady, the way she looked at him when he was small and had fallen off the bike and was deciding whether to cry.' },
    { narrate: 'She never once looks at the crate on the back of the bike against the barn.' },
    { say: 'leader', text: 'Where is the receipt, Mrs Lowfield?', mood: 0 },
    { narrate: 'She spits in the eye-slit of his mask. They put her in the tub.' },
    // held a while with no words: her held under in the tub, the steam off it
    still('c4.tub', 2.5),
    still('c4.hester'),
    { narrate: 'Hester gets out of the house through the scullery window and runs for the bridge, for Old Coyle, in her nightdress, barefoot, the way she ran in every race she ever lost.' },
    { closeup: 'loin.hurt', mood: 2 },
    { narrate: 'A rider goes out of the yard after her on his bike. Loin hears it go down the lane, and the bend at the bottom, and a short sound he will spend the rest of his life telling himself was the bike going into the hedge.' },
    still('c4.lamp', 2),
    { narrate: 'Later he hears it come back up the lane, slowly, alone. The rider hangs something small on the last hook without a word.' },
    { closeup: 'loin.hurt', mood: 2 },
    { say: 'leader', text: 'That was untidy.', mood: 0 },
    { run: 'c4.night.barnaby' },
  ]

/**
 * Barnaby, near dawn, and the brand, with the full version's plough at dawn, the river bend, the iron and the
 * handkerchief: a checkpoint.
 */
const NIGHT_BARNABY: Script = [
    { checkpoint: true },
    { closeup: 'loin.hurt', mood: 2 },
    { narrate: 'Barnaby. They save him for the end because he\u2019s the strongest. They\u2019ve had him tied in the yard all night, listening.' },
    still('c4.plough'),
    { narrate: 'Near dawn he gets his hands free on the edge of the plough, and kills one of them with it, a rider who never gets up again. Then he fights the rest of them all the way down the yard and across the field to the river, roaring Loin\u2019s name.' },
    still('c4.river'),
    { narrate: 'Four of them hold him under at the bend. It takes a long time. Loin can see it through the barn door, past his father, and the rider holding his head makes sure he does.' },
    still('c4.river.after', 0),
    { narrate: 'The current takes Barnaby round the bend.' },
    { say: 'leader', text: 'The river can have what\u2019s left.', mood: 0 },
    still('c4.iron'),
    { narrate: 'In the grey light the leader comes back into the barn one last time. He takes an iron from the forge, white at the tip, and presses it into Loin\u2019s shoulder, and holds it there while Loin screams himself hoarse.' },
    { closeup: 'loin.branded', mood: 2 },
    { narrate: 'The Hogfather\u2019s mark. So that everyone who ever sees it will know who did this.' },
    still('c4.handkerchief'),
    { narrate: 'Then he crouches in front of the post, and wipes Loin\u2019s face with his own handkerchief, and tells him he\u2019s going to live, because someone has to tell the valley what the Family does.' },
    { say: 'leader', text: 'Tell them everything. Leave nothing out.', mood: 1 },
    { say: 'leader', text: 'I\u2019ll know if you do.', mood: 1 },
    // the night's last lines and the morning are scenes of their own: a reload late in the night comes back here, not
    // to the riders' arrival
    { run: 'c4.night.end' },
  ]

/**
 * The riders going, on his branded face, and in the full version down the lane at sunrise, then the crate in the
 * morning sun: a checkpoint, so a reload on the night's last line plays only these.
 */
const NIGHT_END: Script = [
    { checkpoint: true },
    { closeup: 'loin.branded', mood: 2 },
    still('c4.sunrise', 1.5),
    { narrate: 'He puts his gloves back on, one finger at a time, and they ride away down the lane in no hurry at all, and the sun comes up on the farm.' },
    still('c4.crate', 0),
    { narrate: 'They never looked in the crate.' },
    { run: 'c4.dawn' },
  ]

/** The morning after: Coyle, the yard, the funeral. */
const DAWN: Script = [
    { checkpoint: true },
    // his face fades with the night, and the yard never shows in between
    { fade: 'out' },
    { closeup: null },
    { unset: 'night' },
    { set: 'c4.dawn' },
    // told over the dark, before the farm comes back
    { narrate: 'Old Coyle finds Loin in the morning.' },
    { narrate: 'Loin\u2019s got himself off the post somehow, ribs and all, and he\u2019s taken them down off the hooks, one at a time, all of them, which takes him most of the morning. He\u2019s sitting in the yard with them under a sheet from the line.' },
    { narrate: 'Coyle is sick in the hedge. Then he goes and gets a cart.' },
    { warp: { map: 'lowfield.yard', x: 12, y: 9, dir: 'down' } },
    { fade: 'in' },
    { camera: 'bracken.after' },
    { narrate: 'Bracken lay across the barn door all night. They stepped over her. She hasn\u2019t let anyone near Barnaby\u2019s bench since.' },
    { camera: null },
    { narrate: 'Pip came back from the loft at first light and sat on the last hook in the barn, where Hester had been, and wouldn\u2019t come down. Then, when Loin went out to the yard, she wouldn\u2019t leave him.' },
    { narrate: 'The village buries them in the top field. Four graves, one with nobody in it. Loin doesn\u2019t speak at the funeral. He doesn\u2019t speak to anyone for a week.' },
  ]

export const CHAPTER4_ADDS: Readonly<Record<string, MapAdds>> = {
  'lowfield.house': {
    things: [
      ...[1, 2].map((y) => ({ x: 1, y, talk: [
        { when: ['c3.packet', '!c4'], script: 'c4.warn' },
        { when: ['c4.jumper.told', '!c4.jumper', ...ALIVE], script: 'c4.jumper' },
        { when: ALIVE, script: 'c4.bed' },
        { when: ['c4.dawn'], script: 'c4.bed.after' },
      ] })),
      // the shortest night: everyone out in the yard
      ...[10, 11].map((x) => ({ x, y: 1, talk: [{ when: ALIVE, script: 'c4.stove.night' }] })),
      ...[8, 9].map((x) => ({ x, y: 9, talk: [{ when: ALIVE, script: 'c4.boots.night' }] })),
      ...[1, 2].map((y) => ({ x: 17, y, talk: [{ when: ALIVE, script: 'c4.barnabybed.night' }] })),
      ...[8, 9].map((y) => ({ x: 1, y, talk: [{ when: ALIVE, script: 'c4.hesterbed.night' }] })),
      ...[4, 10, 15].map((x) => ({ x, y: 0, talk: [{ when: ALIVE, script: 'c4.window.night' }] })),
      // the morning after: the house as it was left
      ...[[10, 1], [11, 1]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c4.dawn'], script: 'c4.stove' }] })),
      ...[[7, 1], [8, 1]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c4.dawn'], script: 'c4.dresser' }] })),
      ...[8, 9].map((y) => ({ x: 1, y, talk: [{ when: ['c4.dawn'], script: 'c4.hesterbed' }] })),
      ...[1, 2].map((y) => ({ x: 17, y, talk: [{ when: ['c4.dawn'], script: 'c4.barnabybed' }] })),
      { x: 15, y: 4, talk: [{ when: ['c4.dawn'], script: 'c4.chair' }] },
      ...[[6, 4], [7, 4], [8, 4], [6, 5], [7, 5], [8, 5]].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, talk: [{ when: ['c4.dawn'], script: 'c4.table' }] })),
      ...[8, 9].map((x) => ({ x, y: 9, talk: [{ when: ['c4.dawn'], script: 'c4.boots' }] })),
      ...[4, 10, 15].map((x) => ({ x, y: 0, talk: [{ when: ['c4.dawn'], script: 'c4.window' }] })),
    ],
    hide: { tusker: ['!c4'], marjoram: ['!c4'] },
  },
  'lowfield.yard': {
    hide: { bracken: ['!c4'] },
    npcs: [
      { id: 'tusker.mid', who: 'tusker', x: 11, y: 8, dir: 'right', when: ALIVE, talk: [{ when: ['c4.tusker.asked'], script: 'c4.tusker.again' }, { script: 'c4.tusker' }] },
      { id: 'marjoram.mid', who: 'marjoram', x: 13, y: 7, dir: 'down', when: [...ALIVE, '!c4.hester.in'], talk: [{ when: ['c4.jumper', '!c4.m.jumper'], script: 'c4.marjoram.jumper' }, { when: ['c4.m.1'], script: 'c4.marjoram.2' }, { script: 'c4.marjoram' }] },
      // back from carrying Hester in, beside Tusker's chair, for the night
      { id: 'marjoram.night', who: 'marjoram', x: 10, y: 8, dir: 'right', when: ['c4.hester.in', '!c4.dawn'], talk: [{ script: 'c4.nothing' }] },
      { id: 'barnaby.mid', who: 'barnaby', x: 14, y: 9, dir: 'left', when: ALIVE, talk: [{ when: ['c4.b.1'], script: 'c4.barnaby.2' }, { script: 'c4.barnaby' }] },
      // asleep against Barnaby, lying on her own tile with her head on his arm, until Marjoram carries her in
      { id: 'hester.mid', who: 'hester', x: 15, y: 9, dir: 'left', when: ['c4', '!c4'], talk: [{ script: 'c4.hester' }] },
      { id: 'hester.asleep', who: 'hester.asleep', x: 15, y: 9, dir: 'left', when: ['c4', '!c4.lights', '!c4.hester.in'], talk: [{ when: ['c4.h.1'], script: 'c4.hester.2' }, { script: 'c4.hester' }] },
      // twelve riders: the leader, who comes in astride his bike and gets off it to its left, and eleven more on
      // theirs (RIDERS), staggered so nobody stands in the tile under another (the sprites are taller than a tile)
      { id: 'leader', who: 'leader', x: LEADER_BIKE[0], y: LEADER_BIKE[1], dir: 'up', when: NIGHT_RIDERS, talk: [{ script: 'c4.nothing' }] },
      ...RIDERS.map(([x, y, dir], i) => ({ id: `rider.${i}`, who: 'rider', x, y, dir, when: NIGHT_RIDERS, talk: [{ script: 'c4.nothing' }] })),
      { id: 'coyle.after', who: 'coyle', x: 17, y: 11, dir: 'left', when: AFTER, talk: [{ script: 'c4.coyle' }] },
      // kept for old saves' sake but never shown: Pip follows Loin in the morning (guide.ts)
      { id: 'pip.after', who: 'pip', x: 10, y: 7, dir: 'down', when: ['c4.dawn', '!c4.dawn'], talk: [{ script: 'c4.pip' }] },
      // lying across the barn door, as she lay all night: the barn's other door tile still lets Loin by
      { id: 'bracken.after', who: 'bracken.lying', x: 6, y: 5, dir: 'right', when: AFTER, talk: [{ script: 'c4.bracken' }] },
    ],
    decor: [
      { who: 'chair', x: 11, y: 8, dir: 'right', when: ALIVE, dy: -3 },
      // on its post a row up, clear of whoever stands under it
      { who: 'lantern', x: 12, y: 7, when: ALIVE, block: true },
      // the washing line stands in the way like the bikes do
      { who: 'sheet', x: 18, y: 7, when: ['c4.dawn'], block: true },
      // one of their bikes, left lying in the grass by the fence: its rider never got up again (Barnaby and the plough)
      { who: 'bike.rider.down', x: 21, y: 13, dir: 'left', when: ['c4.dawn'], block: true, dy: 4 },
      { who: 'tubtipped', x: 3, y: 7, when: ['c4.dawn'] },
      // Pip on the handlebars of the bike against the barn, from the tenth day: she won't get off
      { who: 'pip', x: 10, y: 6, dir: 'right', when: ['c4.ny.3', '!c4.road'], dx: 3, dy: -14 },
      // the riders' black bikes, each under its rider: side on, over him (held), so he sits astride it; end on, only the
      // near wheel over him, between his legs. The leader's stands end on where he got off it: the whole bike under
      // him, its near wheel over him, so it's the same bike once he's off it
      { who: 'bike.rider', x: LEADER_BIKE[0], y: LEADER_BIKE[1], dir: 'up', when: NIGHT_RIDERS },
      ...[LEADER_BIKE, ...RIDERS.filter(([, , d]) => d === 'up')].map(([x, y]) => ({ who: 'bike.rider.near', x, y, dir: 'up' as Dir, when: NIGHT_RIDERS, held: true, dy: 1 })),
      ...RIDERS.filter(([, , d]) => d !== 'up').map(([x, y, dir]) => ({ who: 'bike.rider', x, y, dir, when: NIGHT_RIDERS, held: true })),
    ],
    things: [
      ...[9, 10].map((x) => ({ x, y: 6, talk: [{ when: AFTER, script: 'c4.bike' }, { when: ALIVE, script: 'c4.bike.night' }] })),
      { x: 15, y: 9, talk: [{ when: ['c4.h.1', '!c4.lights'], script: 'c4.hester.2' }, { when: ['c4', '!c4.lights'], script: 'c4.hester' }] },
      { x: 3, y: 7, talk: [{ when: ['c4.dawn'], script: 'c4.tub' }] },
      { x: 18, y: 7, talk: [{ when: ['c4.dawn'], script: 'c4.sheet' }] },
      { x: 21, y: 13, talk: [{ when: ['c4.dawn'], script: 'c4.riderbike' }] },
      // the lantern everyone sits under on the shortest night
      { x: 12, y: 7, talk: [{ when: ['c4.lights', '!c4.dawn'], script: 'c4.lantern.lights' }, { when: ALIVE, script: 'c4.lantern' }] },
    ],
    // nobody leaves the yard on the shortest night
    triggers: [{ x: 15, y: 14, script: 'c4.gate', when: ALIVE }],
  },
  'lowfield.barn': {
    things: [
      ...[7, 8, 9, 10].map((x) => ({ x, y: 0, talk: [{ when: ['c4.lights'], script: 'c4.hooks' }] })),
      { x: 8, y: 3, talk: [{ when: ['c4.lights'], script: 'c4.block' }] },
      { x: 9, y: 3, talk: [{ when: ['c4.lights'], script: 'c4.block' }] },
      ...[14, 15, 16].map((x) => ({ x, y: 1, talk: [{ when: ['c4.dawn'], script: 'c4.barn.bench' }] })),
      ...[2, 3].map((x) => ({ x, y: 8, talk: [{ when: ['c4.dawn'], script: 'c4.barn.sacks' }] })),
      ...[10, 11].map((x) => ({ x, y: 10, talk: [{ when: ['c4.lights'], script: 'c4.barn.rack' }] })),
      { x: 4, y: 1, talk: [{ when: ['c4.dawn'], script: 'c4.barn.ladder' }] },
      { x: 9, y: 5, talk: [{ when: ['c4.dawn'], script: 'c4.barn.post' }] },
    ],
  },
  'lowfield.lane': {
    npcs: [
      ...[11, 13, 15, 17].map((x, i) => ({ id: `grave.${i}`, who: i === 3 ? 'grave.empty' : 'grave', x, y: 3, dir: 'down' as const, when: ['c4.dawn'], talk: [{ script: i === 3 ? 'c4.grave.empty' : `c4.grave.${i}` }] })),
    ],
  },
}

export const CHAPTER4_SCRIPTS: Readonly<Record<string, Script>> = {
  'c4.beans': [{ narrate: 'Unpicked. They\u2019ll go over.' }],
  'c4.woodpile': [{ narrate: 'Tusker\u2019s crooked top row. You leave it.' }],
  'c4.flowers': [{ narrate: 'The marigolds. She was wrong about the flies.' }],
  'c4.barn.hay': [{ narrate: 'Barnaby\u2019s bales. Nobody else stacks them now.' }],
  'c4.chalk': [{ narrate: 'The heights, the scores, FAIR. BARNABY. TWENTY. The rain hasn\u2019t got to it yet. You don\u2019t want it to, and you do.' }],
  'c4.jumper': [
    { narrate: 'Your jumper, the proper one, on the end of the bed. Marjoram knitted it two winters ago, too big, so you\u2019d grow into it.' },
    { choice: ['Put it on', 'Leave it'], then: [
      [{ set: 'c4.jumper' }, { narrate: 'You put it on. It still smells of the cupboard. It\u2019s still too big.' }],
      [{ narrate: 'It\u2019s Midsummer. You\u2019re not cold.' }],
    ] },
  ],
  'c4.marjoram.jumper': [{ say: 'marjoram', text: 'That\u2019s the one. Look at you. You\u2019ll grow into it.', mood: 1 }, { set: 'c4.m.jumper' }],
  'c4.warn': [
    // the bed first, like every other night's, and what's left of the evening
    { narrate: 'Your bed. Fair night, and the house is quiet with everyone down on the green.' },
    { if: ['!c3.supper'], then: [{ narrate: 'The supper\u2019s still going. Marjoram said she\u2019d see you there.' }] },
    { narrate: 'Before Chapter 4. This chapter shows the killing of Loin\u2019s family: torture, and butchery the way a farm would see it. It is the longest scene in the game, and it is not playable.' },
    { narrate: 'It is shown in pictures between close-ups of Loin\u2019s face, and the pictures show all of it in full: the blood, the wounds and what is done to the bodies. Every death is in it. There\u2019s no skip.' },
    // the cursor starts on Not yet, so a key held from the line before never walks into the night
    { choice: ['Go on', 'Not yet'], start: 1, cancel: 1, then: [
      [{ run: 'c4.open' }],
      [{ narrate: 'Whenever you\u2019re ready.' }],
    ] },
  ],
  // a scene of its own, so it's saved as it starts (game.ts): closing the page brings it back from its first line
  // (`c4.full`: the night with its pictures; a game from before set `c4.short` here, and keeps its night as it began)
  'c4.open': [{ set: 'c4.full' }, { fade: 'out' }, { chapter: 4, title: 'Midsummer' }, { set: 'c4' }, { unset: 'dusk' }, { set: 'night' }, { warp: { map: 'lowfield.yard', x: 12, y: 9, dir: 'up' } }, { fade: 'in' },
    { narrate: 'Midsummer night, a few weeks after the Fair. The family sits up late in the yard, because it\u2019s the shortest night of the year and Tusker says it\u2019s bad luck to sleep through it.' },
    { narrate: 'Hester has fallen asleep anyway, on Barnaby. Pip is at the bridge loft. Loin is happy.' },
    { narrate: 'Stay out here with them as long as you want. When you\u2019re ready, sit down by Tusker.' }],
  // the night, from sitting down by Tusker: its own scene, saved as it starts
  'c4.night': [{ set: 'c4.sat' }, { warp: { map: 'lowfield.yard', x: 12, y: 8, dir: 'down' } }, { narrate: 'You sit down in the grass with your back against his chair. He puts his hand on your head and leaves it there.' }, { narrate: 'Then the lights come up the lane.' }, { say: 'tusker', text: 'Marjoram. Take Hester in.', mood: 0 },
    // she goes round to Hester, picks her up, and carries her across the yard and in at the door
    { camera: 'marjoram.mid' }, { walk: 'marjoram.mid', path: ['right', 'right', 'down'], toward: 'hester.asleep' }, { leave: 'hester.asleep' }, { look: 'marjoram.mid', as: 'marjoram.carry' },
    { walk: 'marjoram.mid', to: [[22, 5]], off: true },
    // a moment inside, then back out of the same door and across to Tusker while the line's up
    { wait: 0.8 }, { come: 'marjoram.night', at: [22, 5], dir: 'down' }, { camera: 'marjoram.night' },
    { walk: 'marjoram.night', to: [[10, 8]], together: true, toward: 'tusker.mid' },
    { narrate: 'Marjoram carries Hester into the house, still asleep, and puts her to bed, and bolts the door behind her as she comes back out to stand by Tusker.' },
    { wait: 0, walks: true }, { camera: null },
    // the riders come up the lane and into the yard under a short fade, never by a cut
    { set: 'c4.hester.in' }, { fade: 'out' }, { set: 'c4.lights' }, { warp: { map: 'lowfield.yard', x: 12, y: 8, dir: 'down' } }, { camera: 'tusker.mid+leader+marjoram.night' }, { fade: 'in' }, { wait: 2.5 }, { narrate: 'Twelve riders, in black, in the Hogfather\u2019s iron masks. No colours, no banners, no hurry.' },
    // he steps off his bike, to the side of it, as the line comes up, and turns back to the family
    { walk: 'leader', path: ['left'], together: true }, { narrate: 'Their leader gets off his bike in the yard and takes his gloves off one finger at a time.' }, { wait: 0, walks: true }, { face: 'leader', dir: 'up' }, { say: 'leader', text: 'The Family has come to collect.', mood: 0 }, { say: 'tusker', text: 'The fuck you have. That debt\u2019s paid. Get off my yard.', mood: 2 }, { say: 'leader', text: 'It is. Paid in full. I\u2019m not here for the debt.', mood: 0 }, { say: 'leader', text: 'I\u2019m here for the receipt.', mood: 2 }, { narrate: 'Nobody in the family says anything. Marjoram doesn\u2019t look at the bike leaning against the barn.' }, { narrate: 'They put the fire under the scalding tub first.' }, { narrate: 'That\u2019s how Loin knows.' }, { camera: null }, ...NIGHT],
  'c4.night.hours': NIGHT_HOURS,
  'c4.night.barnaby': NIGHT_BARNABY,
  // the morning after the night: a checkpoint of its own
  'c4.dawn': DAWN,
  'c4.night.end': NIGHT_END,
  'c4.stove.night': [{ narrate: 'Supper\u2019s pot, scraped clean. Hester scraped it, and then fell asleep.' }],
  'c4.boots.night': [{ narrate: 'Nobody\u2019s boots. Everyone\u2019s out in the yard in theirs.' }],
  'c4.barnabybed.night': [{ narrate: 'Nobody\u2019s in bed tonight. Barnaby\u2019s is made anyway.' }],
  'c4.hesterbed.night': [{ narrate: 'Hester\u2019s bed, turned down for her. She\u2019ll be carried to it.' }],
  'c4.window.night': [{ narrate: 'Out of the window: the lantern in the yard, and the four of them round it. The lane beyond, dark.' }],
  'c4.bed': [{ narrate: 'Not tonight. Nobody sleeps tonight.' }],
  'c4.bed.after': [{ narrate: 'You haven\u2019t slept in it. You sleep in the yard, where Coyle can find you.' }],
  'c4.stove': [{ narrate: 'Cold. Nobody has lit it since. Supper\u2019s pot is still on it, scraped clean. Hester scraped it.' }],
  'c4.dresser': [{ narrate: 'Twenty years of Tusker\u2019s race numbers on the back of the cupboard door. You leave them.' }],
  'c4.hesterbed': [{ narrate: 'Hospital corners. The pigeon feather is still on the pillow.' }],
  'c4.barnabybed': [{ narrate: 'Barnaby\u2019s bed, made. The training diary is under the pillow. You don\u2019t read it. You will, one day.' }],
  'c4.chair': [{ narrate: 'His book, face down, keeping the page. Nobody will turn it now.' }],
  'c4.table': [{ narrate: 'The table, scrubbed white. The end Tusker sat at.' }],
  'c4.boots': [{ narrate: 'Your boots by the door, and the space beside them where the others stood.' }],
  'c4.window': [{ narrate: 'Out of the window: the yard, and the barn, and the beans going uphill in rows, unpicked.' }],
  'c4.tub': [{ narrate: 'The tub is on its side where somebody kicked it over. Coyle, probably. Nobody has righted it.' }],
  'c4.lantern': [{ narrate: 'Mags lent it for the night. Moths have found it already.' }],
  'c4.lantern.lights': [{ narrate: 'The lantern is still burning. The moths haven\u2019t noticed anything.' }],
  'c4.sheet': [{ narrate: 'The sheet from the line, washed, and hung back on the line. Coyle did that too.' }],
  'c4.bracken.twice': [{ narrate: 'Bracken\u2019s ears go up at something down the yard, and then down again. She doesn\u2019t look round.' }],
  'c4.bracken': [{ narrate: 'Bracken lies across the barn door with her chin on her paws, looking down the yard toward the river. She lets you sit with her. She doesn\u2019t look at you, and she doesn\u2019t get off the door.' }],
  'c4.barn.bench': [{ narrate: 'Barnaby\u2019s bench. THINGS LOIN HAS BROKEN. Two pages. Bracken growls if you touch it, so you don\u2019t.' }],
  'c4.barn.sacks': [{ narrate: 'Bracken\u2019s bed. She hasn\u2019t slept in it. She sleeps at the door.' }],
  'c4.barn.rack': [{ narrate: 'The rack by the door. Two of the long knives aren\u2019t on it.' }],
  'c4.barn.post': [{ narrate: 'The post in the middle of the barn. The rope\u2019s gone. Somebody has cut it away and scrubbed the floor round the post, and you know who.' }],
  'c4.barn.ladder': [{ narrate: 'The loft ladder. Hester\u2019s pigeons are quiet up there. Pip won\u2019t go up.' }],
  'c4.gate': [{ say: 'tusker', text: 'Where are you off to? Shortest night of the year. Nobody leaves the yard.', mood: 1 }, { warp: { map: 'lowfield.yard', x: 15, y: 13, dir: 'up' } }],
  'c4.marjoram.2': [{ say: 'marjoram', text: 'You were a terrible baby. Loud. Loudest in the house, and that\u2019s saying something in this house.', mood: 1 }, { say: 'marjoram', text: 'Still are.', mood: 1 }],
  'c4.marjoram.2.twice': [{ narrate: 'Marjoram pulls her shawl round her and watches the lane. You stay where she can see you.' }],
  'c4.barnaby.2': [
    { if: ['c1.pear.shared'], then: [{ say: 'barnaby', text: 'You gave me the big half of Ned\u2019s pear. I know you didn\u2019t mean to.', mood: 1 }, { say: 'barnaby', text: 'I\u2019m keeping it anyway.' }], else: [{ say: 'barnaby', text: 'You ate Ned\u2019s pear. Behind the cart. I could see your ears.', mood: 1 }] },
  ],
  'c4.barnaby.2.twice': [{ narrate: 'Barnaby\u2019s looking at the sky, getting light already at the edges. Hester snores on his arm.' }],
  'c4.hester.2': [{ narrate: 'Hester turns over on Barnaby\u2019s arm and says, clearly, \u201cSLOW ONE\u201d, and goes on sleeping.' }, { unset: 'c4.h.1' }],
  'c4.bike.ny.1': [{ narrate: 'The ninth day. Coyle\u2019s bread is on the step. You eat some of it, which is new.' }, { set: 'c4.ny.2' }],
  'c4.bike.ny.2': [{ narrate: 'The tenth day. Pip sits on the handlebars and won\u2019t get off. She\u2019s ready. You\u2019re not. You\u2019re not going to be.' }],
  'c4.bike.ny.3': [{ narrate: 'Not yet. Another day. Nobody counts them now. Pip has stopped getting off the handlebars; she sleeps there.' }],
  'c4.bike.night': [{ narrate: 'Your bike, leaning against the barn. The crate\u2019s on the back, strapped down, with the mouse asleep in it on top of something flat.' }],
  'c4.tusker': [
    { say: 'tusker', text: 'Shortest night of the year. Bad luck to sleep through it. Ask anyone.', mood: 1 },
    { say: 'tusker', text: 'Your mother slept through one in \u201909 and that was the year of the flood. I\u2019m not saying. I\u2019m just saying.', mood: 0 },
    { say: 'marjoram', text: 'Tusker.' },
    { set: 'c4.tusker.asked' },
    { run: 'c4.tusker.choice' },
  ],
  'c4.tusker.again': [
    { if: ['c4.t.1'], then: [{ say: 'tusker', text: 'Back again. Sit down, you\u2019re making the place look untidy.', mood: 1 }, { unset: 'c4.t.1' }], else: [{ say: 'tusker', text: 'Still up? Good lad. Pull up some grass.', mood: 1 }, { set: 'c4.t.1' }] },
    { run: 'c4.tusker.choice' },
  ],
  'c4.tusker.choice': [
    { choice: ['Stay up a bit longer', 'Sit down with them'], cancel: 0, then: [
      [{ say: 'tusker', text: 'That\u2019s my boy.', mood: 1 }],
      [{ run: 'c4.night' }],
    ] },
  ],
  'c4.marjoram': [{ say: 'marjoram', text: 'Go and put a jumper on. No, a proper one. It\u2019s on your bed. Midsummer\u2019s still a night.', mood: 1 }, { set: 'c4.m.1' }, { set: 'c4.jumper.told' }],
  'c4.barnaby': [{ narrate: 'Barnaby doesn\u2019t move. Hester is asleep on his arm and he\u2019d rather lose it.' }, { say: 'barnaby', text: 'Halden\u2019s in the spring.', mood: 1 }, { say: 'barnaby', text: 'You\u2019ll come and watch.' }, { say: 'barnaby', text: 'Bracken\u2019s off after something in the top field. She\u2019ll be back when she\u2019s caught it, or it\u2019s caught her.' }, { set: 'c4.b.1' }],
  'c4.hester': [
    { if: ['c2.hester.beaten'], then: [{ narrate: 'Hester is asleep, with her mouth open, on Barnaby. She\u2019s muttering. It sounds like \u201cmy chain slipped\u201d.' }], else: [{ narrate: 'Hester is asleep, with her mouth open, on Barnaby. She\u2019s muttering. It sounds like \u201csix out of six\u201d.' }] },
    { set: 'c4.h.1' },
  ],
  'c4.nothing': [{ narrate: 'Iron. No eyes behind it you can see.' }],
  'c4.riderbike': [{ narrate: 'One of their black bikes, lying in the grass by the fence where it went down. Its rider didn\u2019t ride away with the others. Nobody in Lowfield will touch it.' }],
  'c4.hooks': [{ narrate: 'The hooks.' }],
  'c4.block': [{ narrate: 'The block.' }],
  'c4.coyle.twice': [{ narrate: 'Coyle sits with you a while. Neither of you says anything.' }],
  'c4.coyle': [{ say: 'coyle', text: '...', mood: 2 }, { narrate: 'Coyle comes every day. He doesn\u2019t say anything either. He brings bread, and leaves it, and takes yesterday\u2019s away untouched.' }],
  'c4.pip': [{ say: 'pip', text: '...', mood: 0 }, { narrate: 'Pip won\u2019t leave you. She sits where she can see you, and when you move, she moves.' }],
  'c4.grave.0': [{ narrate: 'TUSKER. Somebody has scratched HALDEN CLASSIC under it, and then, under that, ROBBED.' }],
  'c4.grave.1': [{ narrate: 'MARJORAM.' }, { narrate: 'Nothing else would be right. She\u2019d have said so.' }],
  'c4.grave.2': [{ narrate: 'HESTER. There\u2019s a pigeon feather on it. There\u2019s a pigeon feather on it every morning.' }],
  'c4.grave.empty': [{ narrate: 'BARNABY. There\u2019s nobody in this one. The river kept him.' }],
  'c4.bike': [
    { if: ['c4.ny.1'], then: [{ narrate: 'You wheel the bike away from the barn wall again. Crate and all.' }], else: [{ narrate: 'On the eighth day you wheel the bike away from the barn wall. Crate and all.' }] },
    { choice: ['Ride the road out (as long as you want)', 'Not yet'], then: [
      [{ narrate: 'Down the lane, past the bend. Over the bridge, past the waystone, and up the valley road toward the Family. Pip rides on the handlebars as far as the bridge, and then flies on ahead.' }, { ride: 'c4.road' }],
      // the week said once, then a day at a time to the tenth, then days that stop being counted
      [{ if: ['c4.ny.3'], then: [{ run: 'c4.bike.ny.3' }], else: [{ if: ['c4.ny.2'], then: [{ narrate: 'Not yet.' }, { set: 'c4.ny.3' }, { run: 'c4.bike.ny.2' }], else: [{ if: ['c4.ny.1'], then: [{ narrate: 'Not yet.' }, { run: 'c4.bike.ny.1' }], else: [{ narrate: 'Not yet. Tomorrow. It\u2019s been tomorrow for a week.' }, { set: 'c4.ny.1' }] }] }] }],
    ] },
  ],
  'c4.road.done': [
    { fade: 'out' },
    { narrate: 'Old Coyle stands at the bridge and watches him go. He is the last person in Lowfield to see him for two years.' },
    { narrate: 'Loin learns Barn Door.' },
    { set: 'act1.done' },
    { end: 1 },
  ],
}
