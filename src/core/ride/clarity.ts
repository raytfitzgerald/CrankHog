// Post crank clarity (December 2026, Jackson's ask: "your character relaxing on a couch with post crank clarity"): what
// the finish screen says after a ride, and how its rider sits. Deadpan, and the joke is never explained. A line may only
// claim what the ride really was, so each kind of ride has its own. Lines go round in order, so none comes back until
// the others have had their turn. The scene itself is renderer/src/features/ride/clarity/.

export type ClarityKind = 'friends' | 'ftp' | 'quick' | 'long' | 'again' | 'usual'
export type ClaritySky = 'day' | 'dusk' | 'night'
/** Where an arm goes: along the couch's back, on the lap, hanging, on the belly, the hand to the head. */
export type CouchArm = 'back' | 'lap' | 'limp' | 'belly' | 'head'

/** How someone sits, degrees where it's an angle (`right` is their own right arm, on the screen's left). */
export interface CouchPose {
  right: CouchArm
  left: CouchArm
  /** The head turned to their left. */
  yaw: number
  /** The head down. */
  pitch: number
  /** The head to one side. */
  tilt: number
  /** The back bent forward. */
  lean: number
  eyes: 'half' | 'open' | 'closed'
}

export interface Clarity {
  kind: ClarityKind
  line: string
  wearsOff: string
  sky: ClaritySky
  /** More than one tissue. */
  many: boolean
  /** The rider's own pose. */
  pose: CouchPose
}

export interface ClarityRide {
  startedAt: number
  endedAt: number
  movingS: number
  /** An FTP test ridden. */
  ftpTest: boolean
  /** How many friends rode along. */
  friends: number
  /** Rides before this one, in all: what the lines go round by. */
  before: number
  /** When the first ride of the same day started, or null when this was it. */
  firstTodayAt: number | null
}

export const QUICK_S = 12 * 60
export const LONG_S = 2.5 * 3600

const LINES: Record<Exclude<ClarityKind, 'again'>, readonly string[]> = {
  usual: [
    'You don’t need new wheels.',
    'You have nine tabs open about chain wax.',
    'You own more bibs than pants.',
    'The bike didn’t go anywhere. Neither did you.',
    'You could have just gone for a walk.',
    'Nobody noticed you shaved your legs.',
    'You told a stranger about your cadence.',
    'That was a lot of eye contact with a fan.',
    'You should drink some water.',
    'You don’t have to tell anyone about this.',
  ],
  quick: ['That was quick. It happens.', 'You got changed for that.', 'It’s normally longer than this.', 'You were thinking about something else.'],
  long: ['You told everyone you’d be a minute.', 'Everyone has eaten without you.', 'You can’t feel it. Give it time.', 'Nobody asked you to go that long.'],
  ftp: ['Nobody has ever asked what your FTP is.', 'It’s just a number. You’ll bring it up anyway.', 'You made a noise. The neighbors heard it.', 'You did that to yourself.'],
  friends: ['Nobody needs to talk about it.', 'You all saw each other’s faces.', 'Someone should say something.', 'This stays between friends.'],
}

const WEARS_OFF: Record<Exclude<ClarityKind, 'usual' | 'again'>, string> = {
  quick: 'Wears off in about 2 minutes',
  long: 'Wears off when you can do stairs',
  ftp: 'Wears off by the next test',
  friends: 'Wears off in the group chat',
}

const POSE: Record<ClarityKind, CouchPose> = {
  usual: { right: 'back', left: 'lap', yaw: -6, pitch: 4, tilt: 5, lean: 0, eyes: 'half' },
  quick: { right: 'lap', left: 'lap', yaw: -6, pitch: 26, tilt: 5, lean: 8, eyes: 'half' },
  long: { right: 'back', left: 'back', yaw: -6, pitch: -16, tilt: 9, lean: 0, eyes: 'half' },
  ftp: { right: 'limp', left: 'belly', yaw: -6, pitch: -10, tilt: 5, lean: 0, eyes: 'half' },
  again: { right: 'lap', left: 'head', yaw: -6, pitch: 22, tilt: 5, lean: 10, eyes: 'closed' },
  friends: { right: 'limp', left: 'lap', yaw: -26, pitch: 4, tilt: 5, lean: 0, eyes: 'half' },
}

/** The friends on the couch, in the order they sit: none of them looks at anyone. */
export const FRIEND_POSES: readonly CouchPose[] = [
  { right: 'lap', left: 'lap', yaw: 0, pitch: 24, tilt: 5, lean: 6, eyes: 'half' },
  { right: 'lap', left: 'limp', yaw: 24, pitch: 4, tilt: 5, lean: 0, eyes: 'open' },
]

/** Which kind of ride it was: the rarer thing about it first. */
export function clarityKind(r: ClarityRide): ClarityKind {
  if (r.friends > 0) return 'friends'
  if (r.ftpTest) return 'ftp'
  if (r.movingS < QUICK_S) return 'quick'
  if (r.movingS >= LONG_S) return 'long'
  return r.firstTodayAt !== null ? 'again' : 'usual'
}

/** The sky in the window at `hour` (0 to 23) on the rider's clock. */
export function claritySky(hour: number): ClaritySky {
  if (hour >= 7 && hour < 17) return 'day'
  return hour >= 5 && hour < 20 ? 'dusk' : 'night'
}

const turn = <T,>(list: readonly T[], n: number): T => list[Math.max(0, n) % list.length]!

/** The second ride of a day: what was said earlier, by when that was, and when it wears off, by when it is now. */
function again(r: ClarityRide, hourOf: (ms: number) => number): { line: string; wearsOff: string } {
  const now = hourOf(r.endedAt)
  const morning = r.firstTodayAt !== null && hourOf(r.firstTodayAt) < 12 && now >= 12
  return {
    line: turn([`${morning ? 'This morning' : 'Earlier'} you said that was the last time.`, 'Twice in one day. You had plans.', 'The shorts weren’t even dry.'], r.before),
    wearsOff: now >= 17 ? 'Wears off by breakfast' : now >= 12 ? 'Wears off by dinner' : 'Wears off by lunch',
  }
}

/** What the finish screen says and shows for a ride. `hourOf` reads the hour on the rider's clock. */
export function clarityFor(r: ClarityRide, hourOf: (ms: number) => number = (ms) => new Date(ms).getHours()): Clarity {
  const kind = clarityKind(r)
  const words =
    kind === 'again'
      ? again(r, hourOf)
      : { line: turn(LINES[kind], r.before), wearsOff: kind === 'usual' ? `Wears off in about ${9 + ((Math.max(0, r.before) * 5) % 14)} minutes` : WEARS_OFF[kind] }
  return { kind, ...words, sky: claritySky(hourOf(r.endedAt)), many: kind === 'long' || kind === 'again' || kind === 'friends', pose: POSE[kind] }
}
