// The rides the story asks for. In the app a story ride is a real workout; the dev panel and the demo stand in with
// a power slider or auto-ride. Each is judged on what the story cares about, never on watts over the band.

export interface RideLine {
  /** Share of the ride done, 0 to 1. */
  readonly at: number
  readonly who: string
  readonly text: string
  /**
   * Said only when the last half minute was ridden this way: in the band, over it (`hard`), under it (`easy`), or
   * either (`off`). Lines that judge the riding come in pairs at the same `at`, so what's said fits what was ridden.
   */
  readonly when?: Judged | 'off'
  /** Said only while these story flags hold. */
  readonly if?: readonly string[]
  /**
   * Up until the ride is this far on (a share, 0 to 1), and taken down then however long it's been up: a goodbye that's
   * over, a question about what's in view while it's in view.
   */
  readonly until?: number
}

/** How the last stretch of a ride went. */
export type Judged = 'in' | 'hard' | 'easy'

/** Rides and asks this short get a 3, 2, 1 before the clock starts (seconds). */
export const COUNTDOWN_UNDER = 120

export interface StoryRide {
  readonly id: string
  readonly title: string
  /** What the screen says the ride is. */
  readonly brief: string
  readonly minutes: number
  /** The band, as shares of FTP. */
  readonly low: number
  readonly high: number
  /** Who rides along as a ghost. */
  readonly ghost?: string
  readonly lines: readonly RideLine[]
  /** The share of the ride in the band that counts as riding it well. */
  readonly goodShare: number
  readonly goodLine: RideLine
  readonly flag: string
  readonly goodFlag: string
  /** Shows the Fury bar, filling every second over this share of FTP. */
  readonly fury?: number
  /** Where the ghost rides: on your wheel (the default), beside you, or ahead. */
  readonly ghostAt?: 'behind' | 'beside' | 'ahead'
  /** An open ride: no band to judge, the clock counts up, and it can be stopped after this many minutes. */
  readonly open?: { readonly stopAfter: number }
  /** Pip flies alongside. */
  readonly pip?: boolean
  /** The farm in a mirror, shrinking until it's gone. */
  readonly mirror?: boolean
  /** Something the road reaches near its end. */
  readonly arrive?: 'bridge' | 'green'
  /** Ridden in the evening: the sky goes gold. */
  readonly evening?: boolean
  /** What's at the roadside: the bean rows and Tusker in his chair, the hedge on the lane, the Fair's crowd. */
  readonly scene?: 'beans' | 'lane' | 'fair' | 'loop'
  /**
   * How the road lies: short descents with level recoveries (the lane), one long climb (the Fair's hill), runs up the
   * rows and back down (the beans), or gentle hills ridden steady (the haul). Flat when left out.
   */
  readonly grade?: 'descents' | 'climb' | 'rows' | 'rolling' | 'switchbacks' | 'switchbacks.steeper' | 'switchbacks.top'
  /** Where it's ridden, when not the valley's farmland: up the Sawtooth, the Pixel Road's mountains, with nobody's
   * cabin in the pines; `mountains.top`, the last set, above the tree line, rock only; `gloamwood`, the wood east of it,
   * all pines and no cabins, ridden at night; (Chapter 8 round 1) `heath`, the open heath past it, bracken and heather
   * and a dirt track, and `pan`, the salt flat under the full moon, both pokeHog's own over a plain meadow frame;
   * (Chapter 9) `city`, Bridgewater's streets and its gold bridges over the rivers. */
  readonly world?: 'mountains' | 'mountains.top' | 'gloamwood' | 'heath' | 'pan' | 'city'
  /** A cadence the ride asks to stay under, rpm: shown with the cadence, and the stand-in's legs turn under it. */
  readonly cadenceUnder?: number
  /** A second rider, further back on your wheel. */
  readonly also?: string
  /** For a ghost ahead: how far up the road it rides while you're in the band, in grid pixels (330 when left out). */
  readonly ghostGap?: number
  /** (Chapter 8 round 1) For a ride with no end (`open`): minutes it has to be ridden for its good flag. */
  readonly goodAfter?: number
  /** (Chapter 8 round 1) Riders further up a line ahead of the ghost, a wheel apart, nearest first. */
  readonly line?: readonly string[]
  /**
   * (Chapter 8 round 2) Stretches of a line ride, as shares of it, when Loin takes his pull: he's at the front, the line
   * dropped in behind him, and back on the wheel after.
   */
  readonly pulls?: readonly (readonly [number, number])[]
  /** (Chapter 8 round 2) A ghost that changes as the ride goes on, by share: from each share on, that rider (the bracket's three). */
  readonly ghosts?: readonly (readonly [number, string])[]
  /**
   * (Chapter 8 round 4) A flag left when the ride never went over the Fury line early (`surgedEarly`), so a line
   * after can tell a rider who paced it from one who blew up. Missing on an older save: taken as surged, as the story
   * was written.
   */
  readonly evenFlag?: string
  /**
   * (Chapter 8 round 9) A flag left when the ride stayed up to its end (`keptUp`): its last half at the Fury line or
   * over, never under its band. The chase "kept there, the whole heath of it", not out hard and faded or stopped.
   * Missing on an older save: taken as faded.
   */
  readonly keptFlag?: string
  /**
   * (Chapter 8 round 16) A flag left when the ride was never pedalled at all (no second at NO_POWER or more), sat to the
   * clock or stopped: the chase told as never got going, neither a surge nor ridden with sense. Missing on an older save:
   * taken as pedalled.
   */
  readonly stillFlag?: string
  /**
   * (Chapter 8 extras) A flag left when the ride was pedalled, but nearly all of it at a crawl (`crawled`: four fifths of
   * the seconds pedalled under the band's floor): the chase told as gone after at a walk, never the whole heath, nor
   * ridden with sense. Missing on an older save: taken as ridden as the other flags say.
   */
  readonly crawlFlag?: string
  /**
   * (Chapter 8 round 6) Sprints inside the ride, [share of its go, seconds]: the bracket's drags. Their seconds are left
   * out of the band and every judgement of it (`easyPart`), and judged on their own against DRAG_SPRINT (`dragFlags`).
   */
  readonly drags?: readonly (readonly [number, number])[]
}

export const RIDES: Readonly<Record<string, StoryRide>> = {
  'c1.haul': {
    id: 'c1.haul',
    title: 'The market haul',
    brief: '45 minutes in Zone 2 with Barnaby on your wheel. He never tells you to slow down.',
    minutes: 45,
    low: 0.56,
    high: 0.75,
    ghost: 'barnaby',
    lines: [
      { at: 0.04, who: 'loin', text: 'Do you think Bramblecross has the good pears this week? Ned had the good pears last week.' },
      { at: 0.12, who: 'loin', text: 'Barnaby. Barnaby. Do you think Mum likes Hester more? She does, doesn\u2019t she.' },
      { at: 0.3, who: 'loin', text: 'If I got a new bike I\u2019d get a red one. Redder than this one. This one\u2019s more of a brown.' },
      { at: 0.48, who: 'barnaby', text: 'Breathe out on climbs.' },
      { at: 0.5, who: 'loin', text: 'I do.' },
      { at: 0.52, who: 'barnaby', text: 'You don\u2019t.' },
      // as Brannock and Gristle come into view on the deck (about 3:00 left), up until about 1:30 left
      { at: 0.933, who: 'loin', text: 'Is that the bridge? That\u2019s the bridge. Why is there a pig on a chain on the bridge?', until: 0.967 },
    ],
    goodShare: 0.8,
    goodLine: { at: 1, who: 'barnaby', text: 'Good. You rode the hills steady.' },
    flag: 'c1.haul',
    goodFlag: 'c1.haul.steady',
    arrive: 'bridge',
    grade: 'rolling',
  },
  'c1.beans': {
    id: 'c1.beans',
    title: 'The far rows',
    brief: 'Optional. Six runs up the bean rows with a full crate and back down, 7 minutes at 60 to 120 %. Tusker counts from his chair.',
    minutes: 7,
    low: 0.6,
    high: 1.2,
    lines: [
      { at: 0.08, who: 'tusker', text: 'One. Out of the saddle. Like a Lowfield.' },
      { at: 0.42, who: 'tusker', text: 'Three. That\u2019s a Lowfield run, that is. Your grandfather would have said nothing, which from him was a medal.', when: 'in' },
      { at: 0.42, who: 'tusker', text: 'Three. That was a walk. I\u2019m counting it, but I saw.', when: 'easy' },
      { at: 0.42, who: 'tusker', text: 'Three. Steady on, son, you\u2019ll have the crate off.', when: 'hard' },
      { at: 0.58, who: 'tusker', text: 'Four. Your grandfather did these with a hundredweight of turnips. Uphill. In the snow.' },
      { at: 0.62, who: 'loin', text: 'In summer?' },
      { at: 0.64, who: 'tusker', text: 'It snowed more then.' },
      { at: 0.92, who: 'tusker', text: 'Six. Last one. Empty the tank.' },
    ],
    evening: true,
    scene: 'beans',
    grade: 'rows',
    goodShare: 0.75,
    goodLine: { at: 1, who: 'tusker', text: 'Six runs. Not bad.' },
    flag: 'c1.beans',
    goodFlag: 'c1.beans.fast',
  },
  'c1.loop': {
    id: 'c1.loop',
    title: 'The evening loop',
    brief: 'Optional. 20 minutes easy round the valley loop with Barnaby, under 65 %. Easy means easy.',
    minutes: 20,
    low: 0.45,
    high: 0.65,
    ghost: 'barnaby',
    ghostAt: 'beside',
    lines: [
      { at: 0.15, who: 'loin', text: 'Do you think Brannock\u2019s pig has a name?' },
      { at: 0.2, who: 'barnaby', text: 'Gristle.' },
      { at: 0.22, who: 'loin', text: 'How do you know that?' },
      { at: 0.24, who: 'barnaby', text: 'I asked.' },
      { at: 0.6, who: 'barnaby', text: 'Easy. Good. You can hear the river from here when you\u2019re not breathing like a bellows.', when: 'in' },
      { at: 0.6, who: 'barnaby', text: 'Easy. You\u2019re racing the hedge again.', when: 'hard' },
      { at: 0.6, who: 'barnaby', text: 'Easy, I said. Not asleep.', when: 'easy' },
      { at: 0.85, who: 'loin', text: 'Do you ever think about leaving? Going somewhere?' },
      { at: 0.88, who: 'barnaby', text: '...' },
    ],
    evening: true,
    scene: 'loop',
    goodShare: 0.8,
    goodLine: { at: 1, who: 'barnaby', text: 'Easy. Good.' },
    flag: 'c1.loop',
    goodFlag: 'c1.loop.easy',
  },
  'c2.lane': {
    id: 'c2.lane',
    title: 'The lane',
    brief: '30 minutes of short descents: the road tilts down, you hold cadence and stay smooth. Judged on staying in the band, 55 to 75 %: smooth, not fast.',
    minutes: 30,
    low: 0.55,
    high: 0.75,
    ghost: 'hester',
    ghostAt: 'ahead',
    lines: [
      { at: 0.05, who: 'tusker', text: 'Hester! Brakes! Those things on your bars! Six out of ten, for nerve.' },
      { at: 0.2, who: 'tusker', text: 'Barnaby. Ten. Of course ten. Show-off.' },
      { at: 0.35, who: 'tusker', text: 'Loin. Look where you want to go. Not at the hedge. NOT AT THE HEDGE.' },
      { at: 0.4, who: 'loin', text: 'I wasn\u2019t looking at the hedge.' },
      { at: 0.42, who: 'tusker', text: 'You\u2019re IN the hedge, son.' },
      { at: 0.65, who: 'hester', text: 'Again! Again! I\u2019m going without hands this time!' },
      { at: 0.67, who: 'tusker', text: 'You are NOT.' },
      { at: 0.85, who: 'tusker', text: 'Be heavier, Loin. Sit into it. That\u2019s it. That\u2019s it.', when: 'in' },
      { at: 0.85, who: 'tusker', text: 'Be heavier, Loin. Sit into it. Smooth, not fast. SMOOTH.', when: 'off' },
    ],
    scene: 'lane',
    grade: 'descents',
    also: 'barnaby',
    goodShare: 0.75,
    goodLine: { at: 1, who: 'tusker', text: 'Smooth going in, and smooth coming out.' },
    flag: 'c2.lane',
    goodFlag: 'c2.lane.steady',
  },
  'c2.road': {
    id: 'c2.road',
    title: 'The collector\u2019s road',
    brief: 'Optional. Follow the collector down the valley road at a distance: 20 minutes under 70 %. Don\u2019t close the gap.',
    minutes: 20,
    low: 0.4,
    high: 0.7,
    // bareheaded, with his hat in his hand, a long way up the road ahead
    ghost: 'collector.bare',
    ghostAt: 'ahead',
    ghostGap: 410,
    lines: [
      { at: 0.2, who: 'loin', text: 'He rides like Dad does after market. Like he\u2019s doing sums.' },
      { at: 0.4, who: 'loin', text: 'Still a long way back. Good. Keep it there.', when: 'in' },
      { at: 0.4, who: 'loin', text: 'Too close. He\u2019ll hear the crate rattle. Back off.', when: 'hard' },
      { at: 0.4, who: 'loin', text: 'Where\u2019s he gone? There. Don\u2019t lose him either.', when: 'easy' },
      { at: 0.6, who: 'loin', text: 'If he looks back I\u2019m picking blackberries. I\u2019m just a boy picking blackberries.' },
    ],
    goodShare: 0.8,
    goodLine: { at: 1, who: 'loin', text: 'He never looked back once.' },
    flag: 'c2.road',
    goodFlag: 'c2.road.unseen',
  },
  'c3.coyle': {
    id: 'c3.coyle',
    title: 'Coyle\u2019s tricycle',
    brief: 'Side quest. Pace Old Coyle round the valley loop at exactly his speed: 40 minutes at 55 %, the band tight. Never get ahead.',
    minutes: 40,
    low: 0.52,
    high: 0.58,
    ghost: 'coyle',
    ghostAt: 'beside',
    lines: [
      { at: 0.1, who: 'coyle', text: 'The back wheels are from a pram. Don\u2019t ask whose.' },
      { at: 0.25, who: 'coyle', text: 'The slow one, are you? I\u2019ve a note that says so. In Hester\u2019s hand.', if: ['pip'] },
      { at: 0.4, who: 'coyle', text: 'Your dad rode this loop with me once. Got bored on the flat and went. Didn\u2019t speak to him for a year.' },
      { at: 0.75, who: 'coyle', text: 'Steady. Steady. That\u2019s a good lad.', when: 'in' },
      { at: 0.75, who: 'coyle', text: 'I can see your back wheel, Loin. I shouldn\u2019t be able to see your back wheel.', when: 'hard' },
      { at: 0.75, who: 'coyle', text: 'Keep up, lad. I\u2019m older than the bridge.', when: 'easy' },
    ],
    goodShare: 0.8,
    goodLine: { at: 1, who: 'coyle', text: 'Not once ahead of me.' },
    flag: 'c3.coyle.ridden',
    goodFlag: 'c3.coyle.steady',
  },
  // the Fair, ridden: the start, the long hill, Hester's attack; the last kilometre is the fight
  'c3.start': {
    id: 'c3.start',
    title: 'The Fair: the start',
    brief: 'Three minutes hard, 95 to 110 %, to get clear of the hay bikes.',
    minutes: 3,
    low: 0.95,
    high: 1.1,
    ghost: 'barnaby',
    ghostAt: 'beside',
    lines: [
      { at: 0.2, who: 'pell', text: 'This is my year.' },
      { at: 0.6, who: 'hob', text: 'Pedal, you pudding!' },
      { at: 0.8, who: 'pell', text: 'MY YEAR. Out of my road, Lowfield.', when: 'easy' },
    ],
    scene: 'fair',
    goodShare: 0.7,
    goodLine: { at: 1, who: 'barnaby', text: 'Clear.' },
    flag: 'c3.start',
    goodFlag: 'c3.start.clean',
    arrive: 'green',
  },
  'c3.hill': {
    id: 'c3.hill',
    title: 'The Fair: the long hill',
    brief: 'Eight minutes at 85 to 95 %. Breathe out.',
    minutes: 8,
    low: 0.85,
    high: 0.95,
    ghost: 'barnaby',
    also: 'hester',
    grade: 'climb',
    lines: [
      { at: 0.15, who: 'tusker', text: 'That\u2019s me. That\u2019s my hip. Go on without me. GO ON.' },
      { at: 0.4, who: 'tusker', text: 'PEDAL, YOU PUDDINGS. ALL OF YOU. NOT YOU, BARNABY.' },
      { at: 0.5, who: 'tusker', text: 'LOIN. I can see you from the hedge, and I\u2019m sat down in it.', when: 'easy' },
      { at: 0.65, who: 'barnaby', text: 'Breathe out.' },
      { at: 0.67, who: 'loin', text: 'I DO.' },
      { at: 0.9, who: 'hester', text: 'SLOW ONE. I\u2019M STILL HERE.' },
      // ridden too easy, the time runs out short of the top: Barnaby's still a few bikes up the slope, nearly over it
      // (round 24: he said he was at the top while still climbing on screen, with the top still 169 ft off)
      { at: 0.96, who: 'barnaby', text: 'Nearly over. Crawl the rest. I\u2019ll wait at the top.', when: 'easy' },
    ],
    goodShare: 0.7,
    goodLine: { at: 1, who: 'barnaby', text: 'Top.' },
    flag: 'c3.hill',
    goodFlag: 'c3.hill.steady',
  },
  'c3.attack': {
    id: 'c3.attack',
    title: 'The Fair: Hester goes',
    brief: '30 seconds at 130 to 150 %. Stay on her wheel.',
    minutes: 0.5,
    low: 1.3,
    high: 1.5,
    ghost: 'hester',
    ghostAt: 'ahead',
    ghostGap: 250,
    lines: [{ at: 0.3, who: 'hester', text: 'COME ON THEN.' }],
    goodShare: 0.6,
    goodLine: { at: 1, who: 'hester', text: 'SLOW ONE. YOU CAME.' },
    flag: 'c3.attack',
    goodFlag: 'c3.with.hester',
  },
  'c4.road': {
    id: 'c4.road',
    title: 'The road out',
    brief: 'As long as you want, with nobody to pace. The farm in the mirror until it\u2019s gone. The red bar fills when you ride angry.',
    minutes: 60,
    open: { stopAfter: 10 },
    pip: true,
    mirror: true,
    low: 0.5,
    high: 1.5,
    lines: [
      // the bridge, two minutes out: Coyle on it, the last of home
      // taken down as Coyle goes off the back of the picture (the screen takes it down the moment he's gone; this is
      // the latest, about 18 s after it comes), so the empty road after it gets the quiet
      { at: 0.04, who: 'loin', text: '...Bye, Coyle.', until: 0.045 },
      { at: 0.1, who: 'loin', text: '...' },
      { at: 0.5, who: 'loin', text: '...' },
    ],
    goodShare: 0,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c4.road',
    goodFlag: 'c4.road.ridden',
    fury: 1.05,
  },
  'c6.climb.1': {
    id: 'c6.climb.1',
    title: 'The Sawtooth: switchbacks 1 of 3',
    brief: '10 minutes at 88 to 95 %, low cadence, under 75 rpm. The red bar fills when you ride angry.',
    minutes: 10,
    low: 0.88,
    high: 0.95,
    grade: 'switchbacks',
    world: 'mountains',
    cadenceUnder: 75,
    fury: 0.96,
    lines: [
      { at: 0.1, who: 'loin', text: 'A farm at the top. They said. A farm at the top.' },
      { at: 0.5, who: 'loin', text: '...' },
      { at: 0.6, who: 'loin', text: 'Slower. Barnaby said. Breathe out.', when: 'hard' },
      { at: 0.9, who: 'loin', text: 'That\u2019s not the top. That\u2019s not even nearly the top.', when: 'easy' },
    ],
    goodShare: 0.7,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c6.climb.1',
    goodFlag: 'c6.climb.1.steady',
  },
  'c6.climb.2': {
    id: 'c6.climb.2',
    title: 'The Sawtooth: switchbacks 2 of 3',
    brief: '10 minutes at 88 to 95 %, low cadence, under 75 rpm. The red bar fills when you ride angry.',
    minutes: 10,
    low: 0.88,
    high: 0.95,
    grade: 'switchbacks.steeper',
    world: 'mountains',
    cadenceUnder: 75,
    fury: 0.96,
    lines: [
      { at: 0.2, who: 'loin', text: '...' },
      { at: 0.55, who: 'loin', text: 'Lowfield. Lowfield. Lowfield.', when: 'hard' },
      { at: 0.55, who: 'loin', text: '...', when: 'in' },
    ],
    goodShare: 0.7,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c6.climb.2',
    goodFlag: 'c6.climb.2.steady',
  },
  'c6.climb.3': {
    id: 'c6.climb.3',
    title: 'The Sawtooth: switchbacks 3 of 3',
    brief: '10 minutes at 88 to 95 %, low cadence, under 75 rpm. The red bar fills when you ride angry.',
    minutes: 10,
    low: 0.88,
    high: 0.95,
    grade: 'switchbacks.top',
    world: 'mountains.top',
    cadenceUnder: 75,
    fury: 0.96,
    lines: [
      { at: 0.3, who: 'loin', text: '...' },
      { at: 0.7, who: 'loin', text: 'The crate. The knife\u2019s in the crate.' },
      { at: 0.96, who: 'agathe', text: 'Bloody hell.', until: 1 },
    ],
    goodShare: 0.7,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c6.climb.3',
    goodFlag: 'c6.climb.3.steady',
  },
  'c7.wood.1': {
    id: 'c7.wood.1',
    title: 'Gloamwood: into the dark',
    brief: '15 minutes easy, at 60 to 75 %, in the dark. Ride it too hard and the wood will let you know. The red bar fills when you ride angry.',
    minutes: 15,
    low: 0.6,
    high: 0.75,
    world: 'gloamwood',
    grade: 'rolling',
    pip: true,
    fury: 0.85,
    lines: [
      { at: 0.08, who: 'loin', text: '...' },
      { at: 0.3, who: 'loin', text: 'Easy. She said easy.', when: 'hard' },
      { at: 0.3, who: 'loin', text: 'Trees. Trees. Trees.', when: 'in' },
      { at: 0.55, who: 'loin', text: 'That oak. I passed that oak.', when: 'hard' },
      { at: 0.75, who: 'loin', text: 'Little lights, up in the branches. Watching the bird. Not me. Fine.' },
    ],
    goodShare: 0.6,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c7.wood.1',
    goodFlag: 'c7.wood.1.easy',
  },
  'c7.wood.2': {
    id: 'c7.wood.2',
    title: 'Gloamwood: on through',
    brief: '15 minutes easy, at 60 to 75 %. Ride it too hard and the wood brings you back to the clearing. The red bar fills when you ride angry.',
    minutes: 15,
    low: 0.6,
    high: 0.75,
    world: 'gloamwood',
    grade: 'rolling',
    pip: true,
    fury: 0.85,
    lines: [
      { at: 0.1, who: 'loin', text: '...' },
      { at: 0.35, who: 'loin', text: 'Lights. On the road. The moths.', if: ['c7-moth.won'] },
      { at: 0.5, who: 'loin', text: 'Slower. Or round again.', when: 'hard' },
      { at: 0.5, who: 'loin', text: 'Easy. Easy. The wood keeps the ones who hurry.', when: 'in' },
      { at: 0.85, who: 'loin', text: 'The ashes again. No. No. Not again.', when: 'hard' },
    ],
    goodShare: 0.6,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c7.wood.2',
    goodFlag: 'c7.wood.2.easy',
  },
  'c7.shadow': {
    id: 'c7.shadow',
    title: 'Gloamwood: the masked rider',
    brief: 'As hard and as long as you can, with nobody to pace. He sits on your wheel. Stop when you have to.',
    minutes: 20,
    open: { stopAfter: 3 },
    ghost: 'leader',
    ghostAt: 'behind',
    world: 'gloamwood',
    // (low enough he never comes round however it's ridden: he sits on the wheel the whole way)
    low: 0.2,
    high: 2,
    lines: [
      { at: 0.03, who: 'loin', text: 'You. YOU.' },
      { at: 0.12, who: 'loin', text: 'Come round. Come round, you coward.' },
      { at: 0.25, who: 'loin', text: '...' },
      { at: 0.4, who: 'loin', text: 'Why won\u2019t you come round.' },
      { at: 0.6, who: 'loin', text: '...' },
    ],
    goodShare: 0,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c7.shadow.ridden',
    goodFlag: 'c7.shadow.all',
    fury: 1.0,
  },
  // Chapter 8: after the hold-up, Loin goes after the riders across the heath till he falls off
  'c8.chase': {
    id: 'c8.chase',
    world: 'heath',
    title: 'The heath: after them',
    brief: 'As hard and as long as you can, after the Family riders. Nobody tells you to stop. Stop when you have to.',
    minutes: 20,
    open: { stopAfter: 3 },
    ghost: 'tollrider',
    ghostAt: 'ahead',
    low: 0.2,
    high: 2,
    lines: [
      { at: 0.03, who: 'loin', text: 'Come back. COME BACK.' },
      { at: 0.15, who: 'loin', text: 'Off the road. Into the bracken. I can see you.' },
      { at: 0.3, who: 'loin', text: '...' },
      { at: 0.5, who: 'loin', text: 'Where. Where did he.' },
      { at: 0.7, who: 'loin', text: '...' },
    ],
    goodShare: 0,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c8.chase.ridden',
    goodFlag: 'c8.chase.all',
    // (round 1) the whole heath means the whole heath: half the clock at least
    goodAfter: 10,
    fury: 1.0,
    // (round 4) ridden without going out over the line in the first minutes: Isolde can't show him the heath's surge
    evenFlag: 'c8.chase.even',
    // (round 9) and stayed up to the end, rather than going out hard and fading
    keptFlag: 'c8.chase.kept',
    // (round 16) never pedalled at all: no surge to show him, and nothing ridden with sense either
    stillFlag: 'c8.chase.still',
    // (extras) pedalled throughout, but at a crawl: gone after at a walk
    crawlFlag: 'c8.chase.crawl',
  },
  // the road company's line: six riders a wheel apart, a pull at the front and the rest sat in, all morning
  'c8.form': {
    id: 'c8.form',
    world: 'heath',
    title: 'The road company: in the line',
    brief: '20 minutes in the line, at 70 to 95 %: your pulls at the front, then sat in on Wren\u2019s wheel. Don\u2019t go through your pulls like you\u2019re chasing somebody. The red bar fills when you ride angry.',
    minutes: 20,
    low: 0.7,
    high: 0.95,
    ghost: 'wren',
    ghostAt: 'ahead',
    // (Chapter 8 round 1) a clear wheel ahead of him: Loin's sprite is at 180 and a bike is under 60 wide
    ghostGap: 252,
    // (round 2) six of them, as the brief says: Wren, Hask and two more ahead, Isolde behind, and Loin
    line: ['company', 'squire', 'company.2'],
    also: 'isolde',
    fury: 1.0,
    pulls: [[0.2, 0.3], [0.85, 0.95]],
    lines: [
      { at: 0.05, who: 'wren', text: 'A wheel apart. Not half. A wheel.' },
      { at: 0.2, who: 'isolde', text: 'Lowfield. Your pull. Two minutes, then off.' },
      { at: 0.32, who: 'wren', text: 'Off! Swing off! You\u2019re on my line!', when: 'hard' },
      { at: 0.32, who: 'isolde', text: 'Off, and to the back. Sit in. Recover.', when: 'in' },
      // (round 4) ridden too easy, the line says so as it happens, as the debrief will
      { at: 0.32, who: 'wren', text: 'Lowfield! You\u2019ve let a gap go. Close it. Gently.', when: 'easy' },
      // (round 5) and the lines between judge too, so a rider dawdling off her wheel isn't told not to touch it
      { at: 0.5, who: 'loin', text: 'Her wheel. Don\u2019t touch her wheel.', when: 'in' },
      { at: 0.5, who: 'loin', text: 'Her wheel. Don\u2019t touch her wheel.', when: 'hard' },
      { at: 0.5, who: 'loin', text: 'Where\u2019s her wheel. Get on her wheel.', when: 'easy' },
      { at: 0.65, who: 'wren', text: 'You did it again.', when: 'hard' },
      { at: 0.65, who: 'isolde', text: 'Better. Again.', when: 'in' },
      { at: 0.65, who: 'wren', text: 'Wheel, Lowfield. I\u2019m not waiting.', when: 'easy' },
      { at: 0.85, who: 'isolde', text: 'Last pull. Make it a pull, not a fight.', when: 'in' },
      { at: 0.85, who: 'isolde', text: 'Last pull. Make it a pull, not a fight.', when: 'hard' },
      { at: 0.85, who: 'isolde', text: 'Last pull. Make it a pull this time.', when: 'easy' },
    ],
    goodShare: 0.6,
    goodLine: { at: 1, who: 'isolde', text: 'Hm.' },
    flag: 'c8.form.ridden',
    goodFlag: 'c8.form.easy',
  },
  // Isolde's drills, ending in the Warden pull: ten minutes at the front and nobody past
  'c8.drills': {
    id: 'c8.drills',
    world: 'heath',
    title: 'The road company: the Warden pull',
    brief: '12 minutes at 90 to 100 %, Isolde on your wheel. Nobody comes past. If you go over, you\u2019ll pay for it later.',
    minutes: 12,
    low: 0.9,
    high: 1.0,
    ghost: 'isolde',
    ghostAt: 'behind',
    fury: 1.02,
    lines: [
      { at: 0.05, who: 'isolde', text: 'Nobody past. That includes me.' },
      { at: 0.25, who: 'isolde', text: 'Too hard. I\u2019m writing it down.', when: 'hard' },
      { at: 0.25, who: 'isolde', text: 'That. Hold that.', when: 'in' },
      // (round 4) and sat in, she comes by and says it
      { at: 0.25, who: 'isolde', text: 'Past you. Nobody past, I said.', when: 'easy' },
      { at: 0.5, who: 'loin', text: '...' },
      { at: 0.7, who: 'isolde', text: 'You\u2019re paying for the start now. Feel it?', when: 'hard' },
      { at: 0.7, who: 'isolde', text: 'Still on you. Still not past.', when: 'in' },
      { at: 0.7, who: 'isolde', text: 'Still past you.', when: 'easy' },
      { at: 0.92, who: 'isolde', text: 'Last minute. Not one watt more than you\u2019ve got.', when: 'in' },
      { at: 0.92, who: 'isolde', text: 'Last minute. Not one watt more than you\u2019ve got.', when: 'hard' },
      { at: 0.92, who: 'isolde', text: 'Last minute. Everything you were saving. Now.', when: 'easy' },
    ],
    goodShare: 0.6,
    goodLine: { at: 1, who: 'isolde', text: 'Nobody past.' },
    flag: 'c8.drills.ridden',
    goodFlag: 'c8.drills.held',
  },
  // the Pan's bracket under the full moon: three drags on the salt, short and nasty, the easy riding between
  'c8.bracket': {
    id: 'c8.bracket',
    world: 'pan',
    title: 'The Pan: the bracket',
    brief: '15 minutes on the salt: three drag races, flat out (120 % and up), 12, 15 and 20 seconds, with the easy riding between at 55 to 80 %. Go when the lamp drops.',
    minutes: 15,
    low: 0.55,
    high: 0.8,
    ghost: 'tollrider',
    ghostAt: 'beside',
    // (round 2) the rider Ivo calls in each round, and the Fury bar, the one ride after it's named where surging's the point
    ghosts: [[0, 'pan.boy'], [0.3, 'tollrider'], [0.62, 'pan.woman']],
    // (round 6) the three drags, from each "Go.": judged on their own, never as the easy riding
    drags: [[0.1, 12], [0.4, 15], [0.73, 20]],
    fury: 1.0,
    lines: [
      { at: 0.05, who: 'ivo', text: 'Round one! A boy from the hill farms! Twelve seconds! Lamp\u2019s up!' },
      { at: 0.1, who: 'loin', text: 'Go.' },
      { at: 0.35, who: 'ivo', text: 'Round two! Fifteen seconds! A gold tooth and a filthy mouth! Lamp\u2019s up!' },
      { at: 0.4, who: 'loin', text: 'Go.' },
      { at: 0.68, who: 'ivo', text: 'Round three! Twenty! Two moons unbeaten! Lamp\u2019s up!' },
      { at: 0.73, who: 'loin', text: 'Go.' },
      // (round 4) by how the easy riding is going: easy now only to a rider who's going too hard
      { at: 0.9, who: 'wren', text: 'Don\u2019t look at me. Easy. Easy now.', when: 'hard' },
      { at: 0.9, who: 'wren', text: 'Don\u2019t look at me. That\u2019s it. Steady.', when: 'in' },
      { at: 0.9, who: 'wren', text: 'Don\u2019t look at me. And don\u2019t fall asleep on it now.', when: 'easy' },
    ],
    goodShare: 0.6,
    goodLine: { at: 1, who: 'ivo', text: 'Three for three! Who saw that coming? Not me! I had money on it!' },
    flag: 'c8.bracket.ridden',
    goodFlag: 'c8.bracket.won',
  },
  // (Chapter 9) the Baron's eleven bridges: the first six, each a hard go over the bridge with the streets between them
  // easy on his wheel. Seven's the market bridge (the script's, after this ride); eight to eleven are the fight.
  'c9.bridges': {
    id: 'c9.bridges',
    world: 'city',
    title: 'Bridgewater: the bridges, one to six',
    brief: '18 minutes over the Baron\u2019s bridges: six hard goes over them at 120 % and up, 30 s to a minute each, and the streets between at 70 to 80 % on his wheel. Don\u2019t fight him on the short ones.',
    minutes: 18,
    low: 0.7,
    high: 0.8,
    ghost: 'vey',
    ghostAt: 'ahead',
    ghostGap: 200,
    drags: [[0.08, 40], [0.22, 30], [0.36, 60], [0.5, 30], [0.65, 45], [0.82, 60]],
    fury: 1.2,
    lines: [
      { at: 0.03, who: 'vey', text: 'Bridge One. Keep up, Lowfield. They\u2019re watching.' },
      { at: 0.08, who: 'loin', text: 'Go.' },
      { at: 0.2, who: 'vey', text: 'Two\u2019s short. Watch.' },
      { at: 0.34, who: 'loin', text: 'Three. The long one. Now.' },
      { at: 0.48, who: 'vey', text: 'Four. Thirty seconds. You won\u2019t have me on four.' },
      { at: 0.62, who: 'wren', text: 'Carts on Seven! Coming through! Mind!' },
      { at: 0.8, who: 'loin', text: 'Six. Long. Go now.' },
      { at: 0.9, who: 'vey', text: 'Seven next. The market. Let\u2019s see what you do in traffic.' },
    ],
    goodShare: 0.6,
    goodLine: { at: 1, who: 'vey', text: 'Six, and still on my wheel. Good. Very good.' },
    flag: 'c9.bridges.ridden',
    goodFlag: 'c9.bridges.held',
  },
  // (Chapter 9) bridge seven, the cart, and Wren under it: two minutes easy, a hand on her collar, back to the kerb
  'c9.pullout': {
    id: 'c9.pullout',
    world: 'city',
    title: 'Bridge Seven: pull her out',
    brief: '2 minutes easy, 55 to 65 %, getting Wren out from under the cart and to the side of the bridge. Then go.',
    minutes: 2,
    low: 0.55,
    high: 0.65,
    ghost: 'wren',
    ghostAt: 'beside',
    lines: [
      { at: 0.1, who: 'loin', text: 'I\u2019ve got you. I\u2019ve got you.' },
      { at: 0.5, who: 'wren', text: 'My bike. Get my... no. Leave it. LEAVE it.' },
      { at: 0.85, who: 'wren', text: 'You stupid pig. Go. GO.' },
    ],
    goodShare: 0.6,
    goodLine: { at: 1, who: 'loin', text: '...' },
    flag: 'c9.pullout.ridden',
    goodFlag: 'c9.pullout.steady',
  },
}

/** (Chapter 8 round 6) A drag ridden under this share of FTP was sat up in, not sprinted. */
export const DRAG_SPRINT = 1.2

/** (Chapter 8 round 6) The seconds of each of a ride's drags, [from, to) by sample, from its go for its length. */
export function dragSpans(ride: Pick<StoryRide, 'drags' | 'minutes'>): (readonly [number, number])[] {
  return (ride.drags ?? []).map(([at, s]) => { const from = Math.round(at * ride.minutes * 60); return [from, from + s] as const })
}

/** (Chapter 8 round 6) The ride's samples with its drags' seconds left out: what the band judges. */
export function easyPart(samples: readonly number[], ride: Pick<StoryRide, 'drags' | 'minutes'>): number[] {
  const spans = dragSpans(ride)
  if (!spans.length) return [...samples]
  return samples.filter((_, i) => !spans.some(([a, b]) => i >= a && i < b))
}

/**
 * (Chapter 8 round 6) How the drags ridden so far went: `<id>.sat` when any one was ridden under DRAG_SPRINT on
 * average, `<id>.sat.all` when every one was. A drag not reached yet doesn't count.
 * (round 7) And each drag by itself, `<id>.sat.<n>` (from 1, in the ride's order), with `<id>.sat.most` for two or
 * more, so each round's line follows its own drag and the count is right.
 */
export function dragFlags(samples: readonly number[], ride: StoryRide): string[] {
  const ridden = dragSpans(ride).map((s, i) => [s, i + 1] as const).filter(([[, b]]) => b <= samples.length)
  if (!ridden.length) return []
  const sat = ridden.filter(([[a, b]]) => samples.slice(a, b).reduce((x, y) => x + y, 0) / (b - a) < DRAG_SPRINT).map(([, n]) => n)
  if (!sat.length) return []
  return [`${ride.id}.sat`, ...(sat.length === ridden.length ? [`${ride.id}.sat.all`] : []), ...(sat.length >= 2 ? [`${ride.id}.sat.most`] : []), ...sat.map((n) => `${ride.id}.sat.${n}`)]
}

/**
 * (Chapter 8 round 8) A Fury ride's seconds over its Fury line, its drags' asked-for seconds left out: the Fury tile's
 * count, and what goes into the act's Fury total. A drag ridden flat out is what was asked, not Fury.
 */
export function furyOf(samples: readonly number[], ride: Pick<StoryRide, 'fury' | 'drags' | 'minutes'>): number {
  if (!ride.fury) return 0
  const line = ride.fury
  return easyPart(samples, ride).filter((x) => x > line).length
}

/** Whether a flag is one of a ride's `dragFlags`, to clear before the next go. */
export const isDragFlag = (ride: Pick<StoryRide, 'id'>, flag: string): boolean => flag === `${ride.id}.sat` || flag.startsWith(`${ride.id}.sat.`)

/**
 * The share of FTP auto-ride rides a stand-in ride at its `n`th second: a wander about the band's middle.
 * (Chapter 7 round 1) Gloamwood's easy stretches, their band well under the Fury line, wander inside the band, so
 * auto-ride rides them as asked; the rest of the Fury rides swing wide, to show the Fury.
 * (Chapter 8 round 6) The bracket's drags sprinted at 150 %; (round 7) and its easy minutes between them in the band.
 */
export function autoRide(ride: Pick<StoryRide, 'fury' | 'world' | 'open' | 'drags' | 'minutes' | 'low' | 'high'>, n: number): number {
  if (dragSpans(ride).some(([a, b]) => n >= a && n < b)) return 1.5
  const wide = !!ride.fury && !(ride.world === 'gloamwood' && !ride.open) && !ride.drags?.length
  return (ride.open ? 0.7 : (ride.low + ride.high) / 2) + Math.sin(n / 40) * (wide ? 0.5 : 0.05)
}

/** (Chapter 8 round 7) What a ride's power tile shows during one of its drags: its ask, from DRAG_SPRINT up. */
export interface DragNow {
  /** Which drag, from 1. */
  readonly n: number
  /** Seconds of it left, counting down. */
  readonly left: number
  /** Whether the power now is a sprint (DRAG_SPRINT or more). */
  readonly sprinting: boolean
  /** Its first second: the lamp's just dropped, and the power shown is still the second before it. */
  readonly fresh: boolean
}

/**
 * (Chapter 8 round 7) The drag being ridden at `done` seconds into the ride, if any, judged by the power now (`share`).
 * Null between drags, so the easy band's tile shows there.
 */
export function dragNow(ride: Pick<StoryRide, 'drags' | 'minutes'>, done: number, share: number): DragNow | null {
  const spans = dragSpans(ride)
  const i = spans.findIndex(([a, b]) => done >= a && done < b)
  if (i < 0) return null
  return { n: i + 1, left: Math.max(1, Math.ceil(spans[i]![1] - done)), sprinting: share >= DRAG_SPRINT, fresh: done - spans[i]![0] < 1 }
}

/** How a stand-in ride went: the share of its seconds in the band (its drags left out). */
export function rideShare(all: readonly number[], ride: StoryRide): number {
  const samples = easyPart(all, ride)
  if (samples.length === 0) return 0
  return samples.filter((s) => s >= ride.low && s <= ride.high).length / samples.length
}

/** A ride not ridden well because it was ridden too hard (on average over the band), as opposed to too easy. */
export function rodeOver(all: readonly number[], ride: StoryRide): boolean {
  const samples = easyPart(all, ride)
  if (!samples.length || rideShare(all, ride) >= ride.goodShare) return false
  return samples.reduce((a, b) => a + b, 0) / samples.length > ride.high
}

/** The flag a ride leaves when it was ridden too hard: `<id>.over`. */
export const overFlag = (ride: Pick<StoryRide, 'id'>): string => `${ride.id}.over`

/** A ride not ridden well because it was ridden too easy (on average under the band). */
export function rodeUnder(all: readonly number[], ride: StoryRide): boolean {
  const samples = easyPart(all, ride)
  if (!samples.length || rideShare(all, ride) >= ride.goodShare) return false
  return samples.reduce((a, b) => a + b, 0) / samples.length < ride.low
}

/** (Chapter 8 round 4) How early, and how far over FTP for how long, counts as going out too hard at the start. */
export const EARLY_S = 300
export const EARLY_OVER = 1.05
/**
 * (Chapter 8 round 4) Whether a ride went out over the top in its first minutes: some half minute in the first
 * EARLY_S seconds averaging EARLY_OVER of FTP or more (the chase across the heath, all of it out at once).
 */
export function surgedEarly(samples: readonly number[], seconds = 30): boolean {
  const early = samples.slice(0, EARLY_S)
  if (!early.length) return false
  const w = Math.min(seconds, early.length)
  for (let end = w; end <= early.length; end++) {
    const part = early.slice(end - w, end)
    if (part.reduce((a, b) => a + b, 0) / part.length >= EARLY_OVER) return true
  }
  return false
}

/**
 * (Chapter 8 round 9) Whether a ride stayed up to its end: the last half of it averaging the Fury line (FTP when the
 * ride has none) or more, and no stretch of it under the band. A sprint then a fade, or pedalling stopped, isn't.
 */
export function keptUp(samples: readonly number[], ride: Pick<StoryRide, 'low' | 'high' | 'fury'>): boolean {
  if (samples.length < 2) return false
  const last = samples.slice(Math.floor(samples.length / 2))
  return last.reduce((a, b) => a + b, 0) / last.length >= (ride.fury ?? 1) && timesOff(samples, ride, 'easy') === null
}

/**
 * (Chapter 8 round 13) A ride with no end (`open`) is over where the rider stopped: STOPPED_S seconds in a row with no
 * power (under NO_POWER of FTP) count as stopping, so the chase ridden hard for two minutes and then coasted to the clock
 * is told as two minutes, never the whole heath. Shorter freewheels are still riding.
 * (round 14) Only the last stretch counts as the stop: one he pedals on from (a drink, a slow clip-in) isn't the end.
 */
export const STOPPED_S = 60
export const NO_POWER = 0.05
/** The seconds of an open ride up to where the rider stopped for good (all of them when the end isn't a stop). */
export function untilStopped(samples: readonly number[], stop = STOPPED_S): readonly number[] {
  let last = samples.length - 1
  while (last >= 0 && samples[last]! < NO_POWER) last--
  return samples.length - 1 - last >= stop ? samples.slice(0, last + 1) : samples
}

/** (Chapter 8 round 14) What an open ride is judged on, and how long it was ridden. */
export interface Pedalled {
  /**
   * The seconds he pedalled (NO_POWER or more), up to the stop: no freewheel, long or short, counts against him.
   * (round 15) Unless he freewheeled more than he pedalled: then his short freewheels are judged too, so a chase mostly
   * coasted is never told as kept up.
   */
  readonly judged: readonly number[]
  /**
   * How long he rode: from his first turn of the pedals to the stop, longer stops out. (round 15) Freewheels under
   * STOPPED_S count as riding only while he pedalled at least as long as he freewheeled, so a few seconds a minute is
   * never the whole heath.
   */
  readonly seconds: number
  /** (round 15) Only the seconds he pedalled, up to the stop: whether he went out over the top early is told from these. */
  readonly pushed: readonly number[]
}
export function pedalled(samples: readonly number[], stop = STOPPED_S): Pedalled {
  const until = untilStopped(samples, stop)
  // the seconds pedalled, and the short freewheels between them (with each stretch, so they can be judged)
  let pushed = 0, free = 0, run = 0, started = false
  const spans: number[] = []
  let gap: number[] = []
  for (const s of until) {
    if (s < NO_POWER) { if (started) { run++; gap.push(s) } continue }
    if (started && run < stop) { free += run; spans.push(...gap) }
    started = true
    run = 0
    gap = []
    pushed++
    spans.push(s)
  }
  if (started && run < stop) { free += run; spans.push(...gap) }
  const coasted = free > pushed
  const only = until.filter((s) => s >= NO_POWER)
  return { judged: coasted ? spans : only, seconds: coasted ? pushed : pushed + free, pushed: only }
}

/**
 * (Chapter 8 extras) Whether a ride was pedalled only at a crawl: some seconds pedalled (`pushed`, NO_POWER or more),
 * and CRAWL_SHARE of them under the band's floor. A chase ridden at 10 % of FTP is a crawl; never pedalled is still,
 * not a crawl; bursts with freewheels between are pedalled hard, not a crawl; nor is a hard start (`surgedEarly`)
 * that crawled after it.
 */
export const CRAWL_SHARE = 0.8
export function crawled(pushed: readonly number[], ride: Pick<StoryRide, 'low'>): boolean {
  // (c8x1) and never after going out over the top early: a hard start then a crawl is told as the surge it was
  if (!pushed.length || surgedEarly(pushed)) return false
  return pushed.filter((s) => s < ride.low).length / pushed.length >= CRAWL_SHARE
}

/** The flag a ride leaves when it was ridden too easy: `<id>.under`. */
export const underFlag = (ride: Pick<StoryRide, 'id'>): string => `${ride.id}.under`

/**
 * Whether any half minute of the ride was ridden over the band, even one that passed: Coyle can say "not once ahead
 * of me" only when it's true.
 */
export function wentOver(all: readonly number[], ride: Pick<StoryRide, 'low' | 'high' | 'drags' | 'minutes'>, seconds = 30): boolean {
  const samples = easyPart(all, ride)
  for (let end = seconds; end <= samples.length; end += 5) if (judge(samples.slice(0, end), ride, seconds) === 'hard') return true
  return samples.length > 0 && samples.length < seconds && judge(samples, ride, seconds) === 'hard'
}

/** The flag a ride leaves when some stretch of it went over the band: `<id>.ahead`. */
export const aheadFlag = (ride: Pick<StoryRide, 'id'>): string => `${ride.id}.ahead`

/** How often a ride went off the band one way: one stretch, two, more, or (nearly) the whole way. */
export type Times = 'once' | 'twice' | 'often' | 'all'

/**
 * How often the ride went over (`hard`) or under (`easy`) the band, judged a half minute at a time every 5 s: each
 * time the judgement turns that way counts once, and four fifths of the ride that way is the whole way. Null: never.
 */
export function timesOff(samples: readonly number[], ride: Pick<StoryRide, 'low' | 'high'>, way: 'hard' | 'easy', seconds = 30): Times | null {
  let turns = 0, off = 0, all = 0, was = false
  for (let end = Math.min(seconds, samples.length); end <= samples.length && end > 0; end += 5) {
    const now = judge(samples.slice(Math.max(0, end - seconds), end), ride, seconds) === way
    if (now && !was) turns++
    if (now) off++
    all++
    was = now
  }
  if (!turns) return null
  if (off / all >= 0.8) return 'all'
  return turns === 1 ? 'once' : turns === 2 ? 'twice' : 'often'
}

/**
 * The flags that say how often a ride went off the band, so a line can count what really happened:
 * `<id>.ahead.<times>`, `<id>.behind.<times>`, and `<id>.mixed` when it went both ways.
 */
export function timesFlags(all: readonly number[], ride: StoryRide): string[] {
  const samples = easyPart(all, ride)
  const over = timesOff(samples, ride, 'hard'), under = timesOff(samples, ride, 'easy')
  return [...(over ? [`${ride.id}.ahead.${over}`] : []), ...(under ? [`${ride.id}.behind.${under}`] : []), ...(over && under ? [`${ride.id}.mixed`] : [])]
}

/** Whether a flag is one of a ride's `timesFlags`, to clear before the next go. */
export const isTimesFlag = (ride: Pick<StoryRide, 'id'>, flag: string): boolean =>
  flag === `${ride.id}.mixed` || flag.startsWith(`${ride.id}.ahead.`) || flag.startsWith(`${ride.id}.behind.`)

/** How the last `seconds` of samples were ridden: mostly in the band, or over it, or under it, on average. */
export function judge(samples: readonly number[], ride: Pick<StoryRide, 'low' | 'high'>, seconds = 30): Judged {
  const recent = samples.slice(-seconds)
  if (!recent.length) return 'in'
  const inBand = recent.filter((s) => s >= ride.low && s <= ride.high).length / recent.length
  if (inBand >= 0.6) return 'in'
  const mean = recent.reduce((a, b) => a + b, 0) / recent.length
  return mean > ride.high ? 'hard' : mean < ride.low ? 'easy' : 'in'
}

/**
 * The lines due as the ride goes from `from` to `to` (shares of the ride). A line that judges the riding is said only
 * when the last half minute (`samples`) was ridden its way; one with story flags only while they hold.
 */
export function linesBetween(ride: StoryRide, from: number, to: number, samples: readonly number[] = [], flags: ReadonlySet<string> = new Set()): RideLine[] {
  const now = judge(samples, ride)
  return ride.lines.filter((l) => l.at > from && l.at <= to && (!l.when || l.when === now || (l.when === 'off' && now !== 'in')) && (!l.if || l.if.every((f) => (f.startsWith('!') ? !flags.has(f.slice(1)) : flags.has(f)))))
}
