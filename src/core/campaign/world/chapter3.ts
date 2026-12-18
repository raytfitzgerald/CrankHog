// Act I, Chapter 3: The fair. Barnaby's letter from Halden, the Lowfield Fair (the sheepdog trial, then the race,
// which can't be won), and the oilcloth packet Marjoram straps into the crate. Ray's story, r02.md.
// Flag names and map ids are save keys: never rename one.

import { type MapAdds } from './extend'
import { Painter } from './paint'
import { type GameMap, type Script, type TileDef } from './types'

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
    d: T('shutdoor', false), '|': T('startline', true), A: T('stall', false), C: T('cheese', false), f: T('stonewall', false),
  },
  warps: [{ x: 23, y: 8, to: { map: 'lowfield.lane', x: 1, y: 26, dir: 'right' } }],
  npcs: [
    { id: 'ebb', who: 'ebb', x: 7, y: 6, dir: 'down', when: ['c3.letter', '!c3-fair.done'], talk: [{ script: 'c3.ebb' }] },
    { id: 'mags', who: 'mags', x: 18, y: 10, dir: 'down', talk: [{ when: ['c3-fair.done'], script: 'c3.mags.after' }, { script: 'c3.mags' }] },
    { id: 'pell', who: 'pell', x: 4, y: 7, dir: 'right', when: ['c3.letter', '!c3-fair.done'], talk: [{ script: 'c3.pell' }] },
    { id: 'hob', who: 'hob', x: 12, y: 12, dir: 'up', when: ['!c4.lights'], talk: [{ script: 'c3.hob' }] },
    { id: 'lark', who: 'lark', x: 9, y: 9, dir: 'up', when: ['c3.letter', '!c3-fair.done'], wander: 2, talk: [{ script: 'c3.lark' }] },
    { id: 'dot', who: 'dot', x: 5, y: 4, dir: 'down', talk: [{ script: 'c3.dot' }] },
    { id: 'bess', who: 'bess', x: 12, y: 4, dir: 'down', talk: [{ script: 'c3.bess' }] },
    { id: 'ottery', who: 'ottery', x: 20, y: 4, dir: 'down', talk: [{ script: 'c3.ottery' }] },
    { id: 'tam', who: 'tam', x: 15, y: 9, dir: 'left', wander: 3, talk: [{ script: 'c3.tam' }] },
    { id: 'coyle.fair', who: 'coyle', x: 3, y: 9, dir: 'right', when: ['c3.letter', '!c3-fair.done'], talk: [{ when: ['!c3.coyle'], script: 'c3.coyle' }, { script: 'c3.coyle.after' }] },
    { id: 'hester.fair', who: 'hester', x: 7, y: 10, dir: 'left', when: ['c3.letter', '!c3-fair.done'], talk: [{ script: 'c3.hester' }] },
    { id: 'barnaby.fair', who: 'barnaby', x: 5, y: 9, dir: 'right', when: ['c3.letter', '!c3-fair.done'], talk: [{ script: 'c3.barnaby' }] },
    { id: 'tusker.fair', who: 'tusker', x: 13, y: 7, dir: 'down', when: ['c3.letter', '!c3-fair.done'], talk: [{ script: 'c3.tusker' }] },
    { id: 'bracken.fair', who: 'bracken', x: 6, y: 10, dir: 'down', when: ['c3.letter', '!c3-fair.done'], talk: [{ script: 'c1.bracken' }] },
  ],
  things: [
    { x: 18, y: 11, talk: [{ when: ['c3-fair.done'], script: 'c3.cheese.after' }, { script: 'c3.cheese' }] },
    { x: 19, y: 11, talk: [{ when: ['c3-fair.done'], script: 'c3.cheese.after' }, { script: 'c3.cheese' }] },
    ...[3, 4, 8, 9, 14, 15].map((x) => ({ x, y: 11, talk: [{ script: 'c3.stall' }] })),
  ],
  triggers: [{ x: 22, y: 8, script: 'c3.green.in', when: ['c3.letter', '!c3.green'] }],
}

/* ---------- what Chapter 3 adds to the maps before it ---------- */
export const CHAPTER3_ADDS: Readonly<Record<string, MapAdds>> = {
  'lowfield.house': {
    things: [1, 2].map((y) => ({ x: 1, y, talk: [
      { when: ['c3', '!c3.packet'], script: 'c3.bed.notyet' },
    ] })),
    // at the fair all day
    hide: { tusker: ['!away'], marjoram: ['!away'] },
    npcs: [
      { id: 'barnaby.letter', who: 'barnaby', x: 9, y: 4, dir: 'right', when: ['c3', '!c3.letter'], talk: [{ script: 'c3.letter' }] },
      { id: 'hester.letter', who: 'hester', x: 7, y: 6, dir: 'up', when: ['c3', '!c3.letter'], talk: [{ script: 'c3.hester.breakfast' }] },
    ],
  },
  'lowfield.barn': {
    npcs: [{ id: 'marjoram.barn', who: 'marjoram', x: 12, y: 6, dir: 'left', when: ['c3-fair.done', '!c3.packet'], talk: [{ script: 'c3.packet' }] }],
  },
}

export const CHAPTER3_SCRIPTS: Readonly<Record<string, Script>> = {
  'c3.open': [
    { fade: 'out' },
    { chapter: 3, title: 'The fair' },
    { set: 'c3' },
    { warp: { map: 'lowfield.house', x: 6, y: 3, dir: 'down' } },
    { fade: 'in' },
    { narrate: 'Fair day. The one day a year the village races. The course is the valley loop, the prize is a cheese, and the Lowfield family has won it nineteen years running.' },
    { narrate: 'Barnaby is at the table with a letter. It came yesterday with the post rider, and he hasn\u2019t said a word about it.' },
  ],
  'c3.bed.notyet': [{ narrate: 'Not now.' }, { if: ['!c3.letter'], then: [{ narrate: 'Barnaby\u2019s got something to say. He\u2019s been trying to say it since yesterday.' }] }, { if: ['c3.letter', '!c3-fair.done'], then: [{ narrate: 'The Fair. On the green, over the bridge.' }] }, { if: ['c3-fair.done', '!c3.packet'], then: [{ narrate: 'Marjoram wants you in the barn.' }] }],
  'c3.hester.breakfast': [{ say: 'hester', text: 'I\u2019m riding it this year. The proper race. Not the children\u2019s start.', mood: 0 }, { say: 'marjoram', text: 'The children\u2019s start.' }, { say: 'hester', text: 'MUM.', mood: 2 }],
  'c3.letter': [
    { say: 'barnaby', text: 'It\u2019s from Halden.' },
    { narrate: 'He reads it out. He\u2019s been invited to try out for the Wardens\u2019 road company. In Halden. In the spring.' },
    { narrate: 'Tusker cries, and pretends he isn\u2019t, and blows his nose on a tea towel.' },
    { say: 'tusker', text: 'Dust. There\u2019s dust in here. Marjoram, this house is filthy.', mood: 1 },
    { say: 'marjoram', text: 'The Wardens are a lot of banners with nobody under them.', mood: 0 },
    { narrate: 'Then she hugs Barnaby for much longer than usual.' },
    { say: 'barnaby', text: 'Loin. On the hill today. Breathe out.' },
    { say: 'loin', text: 'I do.' },
    { say: 'barnaby', text: 'You don\u2019t.', mood: 1 },
    { narrate: 'Loin learns Breathe Out.' },
    { set: 'c3.letter' },
    { set: 'away' },
    { narrate: 'The Fair is on the green, over the bridge and west. Everyone\u2019s already gone.' },
  ],
  'c3.green.in': [{ narrate: 'Lowfield green, on fair day. Bunting, hay bikes, a cheese the size of a cartwheel, and the whole village shouting at once.' }, { set: 'c3.green' }],
  'c3.ebb': [
    { say: 'ebb', text: 'Bless the road, and all who ride it. Sheepdog trial first, Loin, then the race. Ready?' },
    { choice: ['Ride the Fair (about 50 minutes: the trial, then the race)', 'Not yet'], then: [
      [{ say: 'ebb', text: 'Then I\u2019ll ring the bell.' }, { narrate: 'Before the race, the sheepdog trial. Barnaby says Bracken will go easy on your pets. Bracken has never gone easy on anything.' }, { fight: 'c3-fair', phase: 1 }],
      [{ say: 'ebb', text: 'The bell will wait. Gaffer Pell won\u2019t.' }],
    ] },
  ],
  'c3-fair.p1': [
    { if: ['c3-fair.p1.won'], then: [
      { narrate: 'Bracken lies down in the middle of the green and rolls over, which in sheepdog means you won. Barnaby looks at her as if she\u2019s betrayed the family.' },
    ], else: [
      { narrate: 'Bracken herds your pets into a corner of the green and sits on them. The whole village claps. She\u2019ll be at Barnaby\u2019s wheel all race.' },
    ] },
    { narrate: 'Then Brother Ebb rings the bell, and the whole village goes off together.' },
    { narrate: 'THE START. Three minutes hard to get clear of the hay bikes. Gaffer Pell is already shouting \u201cthis is my year\u201d.' },
    { narrate: 'THE LONG HILL. Eight minutes. Tusker drops here, on his bad hip, and spends the rest of the race heckling.' },
    { say: 'tusker', text: 'PEDAL, YOU PUDDINGS. ALL OF YOU. NOT YOU, BARNABY.', mood: 2 },
    { narrate: 'Hester doesn\u2019t drop. At the top of the hill, she attacks.' },
    { choice: ['Go with her (30 s at 140 %)', 'Let her go'], then: [
      [{ set: 'c3.with.hester' }, { narrate: 'You go with her. She looks back and sees you there and laughs out loud, the whole way, thrilled.' }, { say: 'hester', text: 'SLOW ONE! YOU CAME!', mood: 1 }],
      [{ narrate: 'You let her go. She wins the children\u2019s race by a mile and tells everyone you were scared.' }],
    ] },
    { narrate: 'THE LAST KILOMETRE. It\u2019s you and Barnaby, alone. For the first time in your life you think you might win.' },
    { fight: 'c3-fair', phase: 2 },
  ],
  'c3-fair.after': [
    { if: ['c3-fair.close'], then: [{ narrate: 'Barnaby wins by a length. A length.' }], else: [
      { if: ['c3-fair.dropped'], then: [{ narrate: 'Barnaby wins by the length of the green. You finish with your head on the bars.' }], else: [{ narrate: 'Barnaby wins by a few lengths.' }] },
    ] },
    { say: 'barnaby', text: '...' },
    { say: 'barnaby', text: 'Well ridden.', mood: 1 },
    { narrate: 'He\u2019s never said that before. Not to anyone.' },
    { narrate: 'Loin learns Fair Day.' },
    { if: ['c3.with.hester'], then: [{ say: 'hester', text: 'I beat you up the hill. Write that down. Somebody write it down.', mood: 1 }] },
    { narrate: 'Twenty years running, now. Mags Tolley gives Barnaby the cheese as if she\u2019s handing over a child.' },
    { fade: 'out' },
    { narrate: 'That evening, while everyone is at the fair supper, Marjoram takes Loin aside.' },
    { unset: 'away' },
    { warp: { map: 'lowfield.barn', x: 9, y: 6, dir: 'right' } },
    { fade: 'in' },
  ],
  'c3.packet': [
    { narrate: 'She has an oilcloth packet, flat, tied with string. She puts it in the crate on the back of your bike, under the mouse, and straps it in.' },
    { say: 'marjoram', text: 'Don\u2019t open it. Don\u2019t lose it.', mood: 2 },
    { say: 'marjoram', text: 'If anyone asks, you don\u2019t know anything about it. Which is true.', mood: 2 },
    { say: 'loin', text: 'What is it?' },
    { say: 'marjoram', text: 'It\u2019s the reason I\u2019m tired.', mood: 2 },
    { narrate: 'She kisses the top of your head, which she hasn\u2019t done since you were small, and goes back to the supper.' },
    { set: 'c3.packet' },
  ],
  'c3.coyle': [
    { say: 'coyle', text: 'One more year, Loin. I built this trike in my twenties and I\u2019ll ride it round the loop if it kills me. Which it might.', mood: 1 },
    { say: 'coyle', text: 'Pace me? Not a wheel ahead of me, mind. I\u2019ll know.' },
    { choice: ['Pace Coyle round the loop (40 min at 55 %, the band tight)', 'Not now'], then: [
      [{ ride: 'c3.coyle' }],
      [{ say: 'coyle', text: 'Suit yourself. I\u2019ll be here. I\u2019m always here.' }],
    ] },
  ],
  'c3.coyle.done': [
    { if: ['c3.coyle.steady'], then: [{ say: 'coyle', text: 'Not once ahead of me. Not once. Your dad couldn\u2019t do that.', mood: 1 }], else: [{ say: 'coyle', text: 'You went ahead of me on the flat. Twice. I saw.', mood: 0 }] },
    { set: 'c3.coyle' },
  ],
  'c3.coyle.after': [{ say: 'coyle', text: 'Same time next year. If I\u2019m spared.', mood: 1 }],
  'c3.coyle.loft': [{ narrate: 'The loft\u2019s shut. Coyle\u2019s at the Fair, on the tricycle he built in his twenties.' }],
  'c3.pell': [{ say: 'pell', text: 'This is my year.' }],
  'c3.hob': [{ say: 'hob', text: 'Pedal, you pudding!' }, { narrate: 'Hob Danter has never once been on a bike.' }],
  'c3.lark': [{ say: 'lark', text: 'Hester cheats. Everyone knows.' }],
  'c3.dot': [{ say: 'dot', text: 'If it\u2019s warm, it\u2019s not for you.' }],
  'c3.bess': [{ say: 'bess', text: 'Tusker\u2019s tab? Ask his wife.' }],
  'c3.ottery': [{ say: 'ottery', text: 'Loin. Sit down. No, the other way.' }],
  'c3.tam': [{ say: 'tam', text: 'We didn\u2019t!' }, { narrate: 'Somewhere behind them, a hen screams.' }],
  'c3.mags': [{ say: 'mags', text: 'Nineteen years. It\u2019s a good cheese.' }],
  'c3.mags.after': [{ say: 'mags', text: 'Twenty years. It\u2019ll be a better cheese next year. You\u2019ll see.' }],
  'c3.cheese': [{ narrate: 'The cheese. The size of a cartwheel. Nobody is allowed to touch it. Tam and Tibb have touched it.' }],
  'c3.cheese.after': [{ narrate: 'Where the cheese was there\u2019s a round mark on the cloth, and some crumbs, and Tam and Tibb.' }],
  'c3.stall': [{ narrate: 'Honey from Nan Briar\u2019s bees, flour from the mill, and a raffle nobody has ever seen drawn.' }],
  'c3.hester': [{ say: 'hester', text: 'The CHILDREN\u2019S start. I\u2019m going to win it by so much they have to change the rules.', mood: 2 }],
  'c3.barnaby': [{ say: 'barnaby', text: 'Don\u2019t race me up the hill.' }],
  'c3.tusker': [{ say: 'tusker', text: 'Nineteen years, son. First me, then your brother. Don\u2019t you dare be the one who loses it.', mood: 1 }, { say: 'tusker', text: 'Unless it\u2019s to Barnaby. That\u2019s allowed.' }],
}
