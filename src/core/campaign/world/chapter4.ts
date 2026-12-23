// Act I, Chapter 4: Midsummer. The family in the yard on the shortest night, the lights up the lane, the night in the
// barn, the morning after, and the road out. Ray's story, r02.md. The night is not playable. It plays in the story's
// full version as a film (December 2026, Ray: "LIke we want this to be a full movie scene basically", "the action
// without the facial closeups"; before that, "this is supposed to be very explicit"): each act between the lines is
// played as animated shots, side on at the stills' closer scale, in the barn, the yard, the lane and at the river
// (art/night-film.ts), every death and every line as in the shorter version, shown in full, the camera cutting back to
// Loin at the post. Hester is never in the film: her one picture is the still of her running, and afterwards only
// something small under sacking. A game started before keeps the shorter
// one it was warned of (`c4.short`, on Loin's face: only `c4.full` gets the stage), so a save mid-night plays on as it
// began. A warning comes first, and there's no skip. Flag names, map ids, script ids and checkpoints are save keys:
// never rename one.

import { type MapAdds } from './extend'
import { Painter } from './paint'
import { type Dir, type GameMap, type Script, type TileDef } from './types'

const T = (art: string, walk: boolean): TileDef => ({ art, walk })

const ALIVE = ['c4', '!c4.dawn']
const NIGHT_RIDERS = ['c4.lights', '!c4.dawn']
const AFTER = ['c4.dawn', '!c4.road']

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
 * The barn on the night, in the full version (December 2026, Ray: "get rid of all the face close up shots in the family
 * butcher scenes and make it more action and less still frames", "kind of like how we had it in the mock up but
 * better"): the barn from above as the riders have it, and out of its door the yard, the plough, the field and the
 * river at the bend. The night itself plays as a film over it (art/night-film.ts); nobody walks it. A save made in the
 * night lands here, at the post, and the film is put back as it stood at the checkpoint.
 */
const barnNight = new Painter(24, 23, 'g')
  .rect(0, 0, 24, 12, ':')
  .rect(0, 0, 24, 2, 'P').rect(0, 0, 1, 12, 'P').rect(23, 0, 1, 12, 'P').rect(0, 11, 24, 1, 'P')
  .rect(11, 11, 2, 1, 'O') // the door, open on the yard
  .rect(1, 2, 3, 2, 'Y') // the hay
  .set(5, 1, 'l') // the loft ladder
  .rect(2, 1, 2, 1, 'N') // the long knives, on the rack on the wall
  .rect(17, 2, 3, 1, 'E') // Barnaby's bench
  .rect(1, 9, 2, 1, 'Z') // Bracken's bed
  // the yard out of the door, the lane away to the left, the hedge and its gate, the field and the river at the bend
  .rect(8, 12, 9, 4, 'p').rect(2, 13, 7, 2, 'p').rect(2, 15, 2, 8, 'p')
  .rect(5, 17, 19, 1, 'h').rect(12, 17, 2, 1, 'p')
  .rect(17, 19, 7, 2, '~').rect(13, 20, 6, 2, '~').rect(10, 21, 5, 2, '~').rect(14, 22, 10, 1, '~')

export const BARN_NIGHT: GameMap = {
  id: 'lowfield.barn.night',
  name: 'The barn',
  indoors: true,
  rows: barnNight.rows(),
  legend: {
    P: T('plank', false), ':': T('straw', true), Y: T('hay', false), l: T('ladder', false), N: T('rack', false), E: T('bench', false),
    Z: T('sacks', false), O: T('barndoorin', true), g: T('grass', true), p: T('path', true), h: T('hedge', false), '~': T('water', false),
  },
  // out of the door into the yard, should anyone ever stand here outside the night
  warps: [
    { x: 11, y: 11, to: { map: 'lowfield.yard', x: 5, y: 6, dir: 'down' } },
    { x: 12, y: 11, to: { map: 'lowfield.yard', x: 6, y: 6, dir: 'down' } },
  ],
  npcs: [],
}

/** Loin at the post on the night's stage: where a save made in the night puts him. */
const AT_POST = { map: BARN_NIGHT.id, x: 12, y: 6, dir: 'down' as Dir }

/**
 * The night begun before the full version (`c4.short`, a save from before): on Loin's face, every line as it was. A
 * game that began the night in the shorter version it was warned of keeps it.
 */
const SHORT_NIGHT: Script = [
  { closeup: 'loin', mood: 2 },
  { narrate: 'Everyone in Lowfield knows what the tub is for. And the hooks in the barn roof, and the block, and the long knives on the rack by the door that come down once a year in autumn.' },
  { closeup: 'loin', mood: 2 },
  { narrate: 'He starts screaming before anyone has touched him. A rider hits him in the mouth with a glove full of something hard, and he stops.' },
  { closeup: 'loin.hurt', mood: 2 },
  { narrate: 'They tie him to the post in the middle of the barn, under the hooks, facing the door. They break two of his ribs so he won\u2019t pull at the rope.' },
  { narrate: 'A rider stands behind him with a fist in the bristles at the back of his neck, holding his head up. They tell him he\u2019s going to watch.' },
  { narrate: 'The leader pulls up a stool, sits down in front of him, and asks him where his mother keeps her papers.' },
  { closeup: 'loin.hurt', mood: 2 },
  { say: 'loin', text: 'I don\u2019t know. I don\u2019t know. I don\u2019t know what you mean.', mood: 2 },
  { say: 'leader', text: 'That\u2019s a shame.', mood: 2 },
  { narrate: 'He nods to someone behind him.' },
  { narrate: 'Tusker. They take him first because he fights. Four of them drag him in, and he breaks one rider\u2019s arm on the way to the block, and laughs about it, bleeding.' },
  { say: 'tusker', text: 'Look at me, son. Not at them. Look at me.', mood: 2 },
  { closeup: 'loin.hurt', mood: 2 },
  { narrate: 'Loin does.' },
  { say: 'tusker', text: 'That bend at the bottom of the lane. You\u2019re the best of the three of them down it, did you know that? I never said. You\u2019re the best\u2026', mood: 0 },
  { narrate: 'He means to finish the sentence. He doesn\u2019t.' },
  { narrate: 'They hang him from the first hook.' },
  { narrate: 'The sound the knife makes is a sound Loin has heard every autumn of his life, from the other side of the barn wall. He will never stop hearing it.' },
  // the hours after are a scene of their own, and so is Barnaby at the end: a reload late in the night comes back to
  // the nearest, not to the riders' arrival
  { run: 'c4.night.hours' },
]

/**
 * The night's checkpoints the film plays straight on into, without stopping for Z (film round 2): the nod, the leader
 * sending for Marjoram and "That was untidy" run on, so the film stops only at the end of Tusker's death, of
 * Marjoram's, of Barnaby's and of the brand and the handkerchief, and at the crate. Each is saved as it starts all the same.
 */
export const FILM_RUNS_ON: ReadonlySet<string> = new Set(['c4.night.tusker', 'c4.night.marjoram', 'c4.night.barnaby', 'c4.dawn.yard', 'c4.dawn.graves'])

/**
 * The night, played out on the stage: the barn, Loin dragged in and tied to the post, the leader on his stool, Tusker
 * fighting all the way to the block, the knife, the first hook. A checkpoint, so a reload in it comes back to the barn
 * rather than to the yard. Every line is the shorter version's, in order; the acts go between them, at the player's
 * pace, and the camera comes back to Loin at the post after each.
 */
const FULL_NIGHT: Script = [
  { checkpoint: true },
  { fade: 'out' },
  { warp: AT_POST },
  { stage: 'c4.barn' },
  { fade: 'in' },
  { act: 'barn.in' },
  { narrate: 'Everyone in Lowfield knows what the tub is for. And the hooks in the barn roof, and the block, and the long knives on the rack by the door that come down once a year in autumn.' },
  { act: 'loin.punched' },
  { narrate: 'He starts screaming before anyone has touched him. A rider hits him in the mouth with a glove full of something hard, and he stops.' },
  { act: 'loin.tied' },
  { narrate: 'They tie him to the post in the middle of the barn, under the hooks, facing the door. They break two of his ribs so he won\u2019t pull at the rope.' },
  { act: 'loin.held' },
  { narrate: 'A rider stands behind him with a fist in the bristles at the back of his neck, holding his head up. They tell him he\u2019s going to watch.' },
  { act: 'stool' },
  { narrate: 'The leader pulls up a stool, sits down in front of him, and asks him where his mother keeps her papers.' },
  { say: 'loin', text: 'I don\u2019t know. I don\u2019t know. I don\u2019t know what you mean.', mood: 2 },
  { say: 'leader', text: 'That\u2019s a shame.', mood: 2 },
  { act: 'nod' },
  { narrate: 'He nods to someone behind him.' },
  { run: 'c4.night.tusker' },
]

/**
 * Tusker on the stage, from the door to the first hook: a checkpoint of its own (round 22), so a reload in it comes back
 * to the nod rather than to Loin being dragged in. Played through, the warp and the rebuild change nothing.
 */
const FULL_TUSKER: Script = [
  { checkpoint: true },
  { warp: AT_POST },
  { stage: 'c4.barn', at: 'nod' },
  { act: 'tusker.in' },
  { narrate: 'Tusker. They take him first because he fights. Four of them drag him in, and he breaks one rider\u2019s arm on the way to the block, and laughs about it, bleeding.' },
  { act: 'tusker.block' },
  { say: 'tusker', text: 'Look at me, son. Not at them. Look at me.', mood: 2 },
  { act: 'loin.looks' },
  { narrate: 'Loin does.' },
  { say: 'tusker', text: 'That bend at the bottom of the lane. You\u2019re the best of the three of them down it, did you know that? I never said. You\u2019re the best\u2026', mood: 0 },
  { act: 'tusker.cut' },
  { narrate: 'He means to finish the sentence. He doesn\u2019t.' },
  { act: 'tusker.hook' },
  { narrate: 'They hang him from the first hook.' },
  { act: 'tusker.open' },
  { narrate: 'The sound the knife makes is a sound Loin has heard every autumn of his life, from the other side of the barn wall. He will never stop hearing it.' },
  { run: 'c4.night.hours' },
]

/** The whole night, from the riders' fire under the tub: on the stage in the full version, on Loin's face in the shorter. */
const NIGHT: Script = [{ if: ['c4.full'], then: [{ run: 'c4.night.barn' }], else: SHORT_NIGHT }]

/** The hours after Tusker in the shorter version: on his hurt face. */
const SHORT_HOURS: Script = [
  { closeup: 'loin.hurt', mood: 2 },
  { narrate: 'Every hour after that the leader comes back to the stool and takes his gloves off, one finger at a time.' },
  { say: 'leader', text: 'Where is the receipt?', mood: 0 },
  { closeup: 'loin.hurt', mood: 2 },
  { say: 'loin', text: 'I\u2019ll find it. I\u2019ll get it. Please. Fucking please. I don\u2019t know what it is. I swear on my dad. I swear on him.', mood: 2 },
  { narrate: 'His father is hanging behind the leader\u2019s head. The leader listens to all of it, as if it\u2019s interesting, and nods. They bring someone else in.' },
  { narrate: 'Marjoram. She walks in. She won\u2019t be dragged. She doesn\u2019t beg and she doesn\u2019t cry and she doesn\u2019t say a word to them.' },
  { narrate: 'She looks at Loin the whole time, steady, the way she looked at him when he was small and had fallen off the bike and was deciding whether to cry.' },
  { narrate: 'She never once looks at the crate on the back of the bike against the barn.' },
  { say: 'leader', text: 'Where is the receipt, Mrs Lowfield?', mood: 0 },
  { narrate: 'She spits in the eye-slit of his mask.' },
  { narrate: 'They put her in the tub.' },
  { narrate: 'Hester gets out of the house through the scullery window and runs for the bridge, for Old Coyle, in her nightdress, barefoot, the way she ran in every race she ever lost.' },
  { closeup: 'loin.hurt', mood: 2 },
  { narrate: 'A rider goes out of the yard after her on his bike. Loin hears it go down the lane, and the bend at the bottom, and a short sound he will spend the rest of his life telling himself was the bike going into the hedge.' },
  { narrate: 'Later he hears it come back up the lane, slowly, alone.' },
  { narrate: 'The rider hangs something small on the last hook without a word.' },
  { closeup: 'loin.hurt', mood: 2 },
  { say: 'leader', text: 'That was untidy.', mood: 0 },
]

/**
 * The hours after Tusker on the stage: the leader back on his stool, Marjoram walking in, the tub, the second hook,
 * Hester out of the window (her picture, the one still left: she is never on the stage, and never shown hurt), the
 * rider after her and back, and the last hook.
 */
const FULL_HOURS: Script = [
  { warp: AT_POST },
  { stage: 'c4.barn', at: 'tusker.open' },
  { act: 'hours' },
  { narrate: 'Every hour after that the leader comes back to the stool and takes his gloves off, one finger at a time.' },
  { say: 'leader', text: 'Where is the receipt?', mood: 0 },
  { act: 'loin.begs' },
  { say: 'loin', text: 'I\u2019ll find it. I\u2019ll get it. Please. Fucking please. I don\u2019t know what it is. I swear on my dad. I swear on him.', mood: 2 },
  { act: 'leader.listens' },
  { narrate: 'His father is hanging behind the leader\u2019s head. The leader listens to all of it, as if it\u2019s interesting, and nods. They bring someone else in.' },
  { run: 'c4.night.marjoram' },
]

/**
 * Marjoram on the stage, from the door to the second hook: a checkpoint of its own (film round 1), so a reload in the
 * tub comes back to her walking in rather than to the stool an hour before.
 */
const FULL_MARJORAM: Script = [
  { checkpoint: true },
  { warp: AT_POST },
  { stage: 'c4.barn', at: 'leader.listens' },
  { act: 'marjoram.in' },
  { narrate: 'Marjoram. She walks in. She won\u2019t be dragged. She doesn\u2019t beg and she doesn\u2019t cry and she doesn\u2019t say a word to them.' },
  { act: 'marjoram.looks' },
  { narrate: 'She looks at Loin the whole time, steady, the way she looked at him when he was small and had fallen off the bike and was deciding whether to cry.' },
  { act: 'crate.door' },
  { narrate: 'She never once looks at the crate on the back of the bike against the barn.' },
  { act: 'leader.asks' },
  { say: 'leader', text: 'Where is the receipt, Mrs Lowfield?', mood: 0 },
  { act: 'marjoram.spits' },
  { narrate: 'She spits in the eye-slit of his mask.' },
  // her held under in the tub, the steam off it, then what's left of her lifted out and hung
  { act: 'marjoram.tub' },
  { narrate: 'They put her in the tub.' },
  { act: 'marjoram.hook' },
  { narrate: 'They lift her out of the tub and hang her on the next hook, beside him.' },
  { run: 'c4.night.hester' },
]

/**
 * Hester, the rider after her and back, and the last hook: a checkpoint of its own (round 22), so a reload late in the
 * hours comes back to her picture rather than to the stool. On the stage it puts the barn back as it stood after
 * Marjoram's hook.
 */
const FULL_HESTER: Script = [
  { warp: AT_POST },
  { stage: 'c4.barn', at: 'marjoram.hook' },
  { still: 'c4.hester' },
  { wait: 1.2 },
  { narrate: 'Hester gets out of the house through the scullery window and runs for the bridge, for Old Coyle, in her nightdress, barefoot, the way she ran in every race she ever lost.' },
  { still: null },
  { act: 'rider.after' },
  { narrate: 'A rider goes out of the yard after her on his bike. Loin hears it go down the lane, and the bend at the bottom, and a short sound he will spend the rest of his life telling himself was the bike going into the hedge.' },
  { act: 'lamp.back' },
  { narrate: 'Later he hears it come back up the lane, slowly, alone.' },
  { act: 'lamp.hook' },
  { narrate: 'The rider hangs something small on the last hook without a word.' },
  { act: 'untidy' },
  { say: 'leader', text: 'That was untidy.', mood: 0 },
]

/**
 * The hours after Tusker, the leader's questions, Marjoram, Hester and the lamp coming back up the lane to the last
 * hook: a checkpoint.
 */
const NIGHT_HOURS: Script = [
  { checkpoint: true },
  // the full version goes on through Hester's checkpoint, which goes on to Barnaby's; the shorter straight to Barnaby
  { if: ['c4.full'], then: FULL_HOURS, else: [...SHORT_HOURS, { run: 'c4.night.barnaby' }] },
]

/** Hester and the last hook, in the full version: a checkpoint, then Barnaby. */
const NIGHT_HESTER: Script = [
  { checkpoint: true },
  { if: ['c4.full'], then: FULL_HESTER },
  { run: 'c4.night.barnaby' },
]

/** Barnaby and the brand in the shorter version, on Loin's face. */
const SHORT_BARNABY: Script = [
  { closeup: 'loin.hurt', mood: 2 },
  { narrate: 'Barnaby. They save him for the end because he\u2019s the strongest. They\u2019ve had him tied in the yard all night, listening.' },
  { narrate: 'Near dawn he gets his hands free on the edge of the plough, and kills one of them with it, a rider who never gets up again.' },
  { narrate: 'Then he fights the rest of them all the way down the yard and across the field to the river, roaring Loin\u2019s name.' },
  { narrate: 'Four of them hold him under at the bend. It takes a long time. Loin can see it through the barn door, past his father, and the rider holding his head makes sure he does.' },
  { narrate: 'The current takes Barnaby round the bend.' },
  { say: 'leader', text: 'The river can have what\u2019s left.', mood: 0 },
  // (round 26: in two, as the full version has it; the box split it at the same sentence anyway)
  { narrate: 'In the grey light the leader comes back into the barn one last time.' },
  { narrate: 'He takes an iron from the forge, white at the tip, and presses it into Loin\u2019s shoulder, and holds it there while Loin screams himself hoarse.' },
  { closeup: 'loin.branded', mood: 2 },
  { narrate: 'The Hogfather\u2019s mark. So that everyone who ever sees it will know who did this.' },
  { narrate: 'Then he crouches in front of the post, and wipes Loin\u2019s face with his own handkerchief, and tells him he\u2019s going to live, because someone has to tell the valley what the Family does.' },
  { say: 'leader', text: 'Tell them everything. Leave nothing out.', mood: 1 },
  { say: 'leader', text: 'I\u2019ll know if you do.', mood: 1 },
]

/**
 * Barnaby on the stage: tied at the plough in the yard all night, free near dawn, the rider he kills, the fight down
 * the yard and across the field, the river at the bend; then on to the iron's checkpoint.
 */
const FULL_BARNABY: Script = [
  { warp: AT_POST },
  { stage: 'c4.barn', at: 'untidy' },
  { act: 'barnaby.yard' },
  { narrate: 'Barnaby. They save him for the end because he\u2019s the strongest. They\u2019ve had him tied in the yard all night, listening.' },
  { act: 'barnaby.free' },
  { narrate: 'Near dawn he gets his hands free on the edge of the plough, and kills one of them with it, a rider who never gets up again.' },
  // round 23: the run to the river is an act of its own, under its own line
  { act: 'barnaby.fights' },
  { narrate: 'Then he fights the rest of them all the way down the yard and across the field to the river, roaring Loin\u2019s name.' },
  { act: 'barnaby.river' },
  { narrate: 'Four of them hold him under at the bend. It takes a long time. Loin can see it through the barn door, past his father, and the rider holding his head makes sure he does.' },
  { act: 'river.after' },
  { narrate: 'The current takes Barnaby round the bend.' },
  { say: 'leader', text: 'The river can have what\u2019s left.', mood: 0 },
  { run: 'c4.night.iron' },
]

/**
 * The iron, the brand and the handkerchief, in the full version: a checkpoint of its own (round 23), so a reload at the
 * post comes back to the leader walking in for the iron rather than to Barnaby at the plough; then the riders going.
 */
const NIGHT_IRON: Script = [
  { checkpoint: true },
  { warp: AT_POST },
  { stage: 'c4.barn', at: 'river.after' },
  // round 25: the walk in and the forge under the line that tells it, the iron into him after it; round 26: the line
  // in two, the press and the scream played before the second, the scream going on under it, then the aftermath
  { act: 'iron.walk' },
  { narrate: 'In the grey light the leader comes back into the barn one last time.' },
  { act: 'iron' },
  { narrate: 'He takes an iron from the forge, white at the tip, and presses it into Loin\u2019s shoulder, and holds it there while Loin screams himself hoarse.' },
  { act: 'iron.hold' },
  { narrate: 'The Hogfather\u2019s mark. So that everyone who ever sees it will know who did this.' },
  { act: 'branded' },
  { act: 'handkerchief' },
  { narrate: 'Then he crouches in front of the post, and wipes Loin\u2019s face with his own handkerchief, and tells him he\u2019s going to live, because someone has to tell the valley what the Family does.' },
  { say: 'leader', text: 'Tell them everything. Leave nothing out.', mood: 1 },
  { say: 'leader', text: 'I\u2019ll know if you do.', mood: 1 },
  { run: 'c4.night.end' },
]

/** Barnaby, near dawn, and the brand: a checkpoint. */
const NIGHT_BARNABY: Script = [
  { checkpoint: true },
  // the night's last lines and the morning are scenes of their own: a reload late in the night comes back here, not
  // to the riders' arrival (the full version through the iron's checkpoint, which goes on to the end)
  { if: ['c4.full'], then: FULL_BARNABY, else: [...SHORT_BARNABY, { run: 'c4.night.end' }] },
]

/**
 * The riders going and the crate: a checkpoint, so a reload on the night's last line plays only these. On the stage,
 * the riders file out of the door and away down the lane as the sun comes up, and the camera goes to the bike.
 */
const NIGHT_END: Script = [
  { checkpoint: true },
  { if: ['c4.full'], then: [
    { warp: AT_POST },
    { stage: 'c4.barn', at: 'handkerchief' },
    { act: 'riders.go' },
    { narrate: 'He puts his gloves back on, one finger at a time, and they ride away down the lane in no hurry at all, and the sun comes up on the farm.' },
    { act: 'crate' },
    { narrate: 'They never looked in the crate.' },
  ], else: [
    { closeup: 'loin.branded', mood: 2 },
    { narrate: 'He puts his gloves back on, one finger at a time, and they ride away down the lane in no hurry at all, and the sun comes up on the farm.' },
    { narrate: 'They never looked in the crate.' },
  ] },
  { run: 'c4.dawn' },
]

/** The morning after: Coyle, the yard, the funeral. */
const DAWN_LINES: Script = [
    { narrate: 'Old Coyle finds Loin in the morning.' },
    { narrate: 'Loin\u2019s got himself off the post somehow, ribs and all, and he\u2019s taken them down off the hooks, one at a time, all of them, which takes him most of the morning. He\u2019s sitting in the yard with them under a sheet from the line.' },
    { narrate: 'Coyle is sick in the hedge. Then he goes and gets a cart.' },
]
const DAWN: Script = [
    { checkpoint: true },
    { unset: 'night' },
    { set: 'c4.dawn' },
    // (round 23) them under the sheet from the line, and Loin sat beside them, till Coyle's cart takes them
    { set: 'c4.dawn.sheet' },
    { if: ['c4.full'], then: [
      // (film round 5) the morning in the film's frame, one scene with the night: the yard in the sun, Coyle finding
      // him, the lines as subtitles over it; the film fades out only as the game takes over in the yard
      { closeup: null },
      { still: null },
      { warp: AT_POST },
      { stage: 'c4.barn', at: 'crate' },
      { act: 'dawn' },
      ...DAWN_LINES,
      // (film round 6) and on into the yard's lines in the same frame: Coyle back with the cart, Bracken at the door,
      // Pip down beside him, the graves; the film hands over to the yard only at the end
      { run: 'c4.dawn.yard' },
    ], else: [
      // his face fades with the night, and the yard never shows in between
      { fade: 'out' },
      { closeup: null },
      { stage: null },
      { still: null },
      // told over the dark, before the farm comes back
      ...DAWN_LINES,
      { warp: { map: 'lowfield.yard', x: 12, y: 9, dir: 'right' } },
      { run: 'c4.dawn.yard' },
    ] },
  ]

/** The yard's lines in the morning, the same in the film and in the box. */
const YARD_LINES: Script = [
  { narrate: 'He sits beside them in the grass with one hand on the sheet, and doesn\u2019t move.' },
  { narrate: 'Bracken lay across the barn door all night. They stepped over her. She hasn\u2019t let anyone near Barnaby\u2019s bench since.' },
  // (film round 7) two lines, so the film shows each: Pip on the last hook in the barn, then down to him in the yard
  { narrate: 'Pip came back from the loft at first light and sat on the last hook in the barn, where Hester had been, and wouldn\u2019t come down.' },
  { narrate: 'Then, when Loin went out to the yard, she wouldn\u2019t leave him.' },
]
const BURIAL = 'The village buries them in the top field. Four graves, one with nobody in it. Loin doesn\u2019t speak at the funeral. He doesn\u2019t speak to anyone for a week.'

const YARD_BOX: Script = [
    { fade: 'in' },
    // (round 24) the yard comes up on Loin and the sheet, framed clear of the box, before the camera goes to Bracken
    YARD_LINES[0]!,
    { camera: 'bracken.after' },
    YARD_LINES[1]!,
    { camera: null },
    // (film round 8) Pip up on the last hook in the barn through her line, off Loin's heel, and down to him on the next
    { set: 'c4.pip.hook' },
    YARD_LINES[2]!,
    { unset: 'c4.pip.hook' },
    YARD_LINES[3]!,
    // the cart's been: the sheet goes back on the line over the dark
    { fade: 'out' },
    { unset: 'c4.dawn.sheet' },
    { narrate: BURIAL },
    { fade: 'in' },
  ]

/**
 * The morning after in the yard: a checkpoint of its own (film round 1), so a reload on a line in the yard comes back
 * to the yard, not to Coyle finding him over the dark again.
 */
const DAWN_YARD: Script = [
    { checkpoint: true },
    { if: ['c4.full'], then: [
      // (film round 6: the morning's lines kept in the film's frame, one scene with the dawn, rather than five lines and
      // the burial in the box over the yard with no control) the film as the dawn left it (a reload rebuilds it there)
      { stage: 'c4.barn', at: 'dawn' },
      { act: 'dawn.yard' },
      ...YARD_LINES,
      { unset: 'c4.dawn.sheet' },
      // (film round 7) the burial is a scene of its own, in a new place on a new day: its own checkpoint, so a reload
      // in it comes back to the top field, not to the whole yard act again
      { run: 'c4.dawn.graves' },
    ], else: YARD_BOX },
  ]

/**
 * The burial in the top field, in the full version's film: a checkpoint of its own (film round 7). The film put back as
 * the yard act left it, then the graves, the line over them, and the hand-off to the yard.
 */
const DAWN_GRAVES: Script = [
    { checkpoint: true },
    { stage: 'c4.barn', at: 'dawn.yard' },
    { unset: 'c4.dawn.sheet' },
    { act: 'dawn.graves' },
    { narrate: BURIAL },
    { fade: 'out' },
    { stage: null },
    // (film round 7) facing down the yard, away from Pip, so a Z still pressed from the film opens nothing
    { warp: { map: 'lowfield.yard', x: 12, y: 9, dir: 'down' } },
    { fade: 'in' },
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
      { who: 'sheet', x: 18, y: 7, when: ['c4.dawn', '!c4.dawn.sheet'], block: true },
      // round 23: as the yard comes up in the morning, them under that sheet in the grass, Loin sat beside them
      { who: 'sheet.over', x: 13, y: 9, when: ['c4.dawn.sheet'], block: true },
      { who: 'sheet.over.end', x: 14, y: 9, when: ['c4.dawn.sheet'], block: true },
      // (film round 6) Coyle's back with the cart while they're still under the sheet, its shafts in his hands
      { who: 'cart', x: 18, y: 11, dir: 'left', when: ['c4.dawn.sheet'], block: true },
      // one of their bikes, left lying in the grass by the fence: its rider never got up again (Barnaby and the plough)
      // (round 25: by the hedge on the left, where it lay all night on the stage, not over by the right-hand fence)
      { who: 'bike.rider.down', x: 7, y: 13, dir: 'left', when: ['c4.dawn'], block: true, dy: 4 },
      // (film round 11) the plough beside it, where the film's dawn leaves them: Barnaby killed him with it
      { who: 'plough', x: 5, y: 13, when: ['c4.dawn'], block: true },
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
      { x: 7, y: 13, talk: [{ when: ['c4.dawn'], script: 'c4.riderbike' }] },
      // (film round 12) the plough beside it answers too
      { x: 5, y: 13, talk: [{ when: ['c4.dawn'], script: 'c4.plough' }] },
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
    { narrate: 'It plays as a film of the whole night, shown in full and explicit: Loin tied to the post, every death as it happens, the blood, the wounds and what is done to the bodies. There\u2019s no skip.' },
    // the cursor starts on Not yet, so a key held from the line before never walks into the night
    { choice: ['Go on', 'Not yet'], start: 1, cancel: 1, then: [
      [{ run: 'c4.open' }],
      [{ narrate: 'Whenever you\u2019re ready.' }],
    ] },
  ],
  // a scene of its own, so it's saved as it starts (game.ts): closing the page brings it back from its first line
  // (`c4.full`: the night acted out in the barn; a game from before set `c4.short` here, and keeps its night as it began)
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
  'c4.night.barn': FULL_NIGHT,
  // round 22: two more checkpoints in the full version, Tusker from the door and Hester (add only: save keys)
  'c4.night.tusker': FULL_TUSKER,
  'c4.night.hester': NIGHT_HESTER,
  'c4.night.hours': NIGHT_HOURS,
  'c4.night.marjoram': FULL_MARJORAM,
  'c4.night.barnaby': NIGHT_BARNABY,
  // round 23: one more, at the iron (add only: save keys)
  'c4.night.iron': NIGHT_IRON,
  // the morning after the night: a checkpoint of its own
  'c4.dawn': DAWN,
  'c4.dawn.yard': DAWN_YARD,
  'c4.dawn.graves': DAWN_GRAVES,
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
  'c4.tub': [{ narrate: 'The tub is on its side by the barn wall, where they dragged it out and left it. Nobody has righted it.' }],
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
  'c4.riderbike': [{ narrate: 'One of their black bikes, lying in the grass by the fence where it went down. Its rider didn\u2019t ride away with the others. They took their dead with them and left the bike. Nobody in Lowfield will touch it.' }],
  'c4.plough': [{ narrate: 'The plough, dragged out of line. Barnaby\u2019s rope is still round the frame where he sawed through it on the edge. The edge is dark.' }],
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
