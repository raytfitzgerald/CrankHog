// The sandwalk, a hidden thing to find on Rustback Canyon: a minute straight with no rhythm in the legs while the giant
// worm is out in the dunes at Singing Sands. It's drawn in by the walk and comes up under the rider, who rides it for a
// while and is set down again. A steady beat brings it too, and then it hunts. Kept out of What's new and the README.

/** Where the road is in the dunes, m round the lap (where `sandAt` covers it; a test checks). */
export const SANDWALK_FROM_M = 32_300
export const SANDWALK_TO_M = 35_700
/** The furthest a rider goes between two readings, m: further is another place on the road. */
const JUMP_M = 400

/** How much riding the cadence is judged over, s, and the least of it needed for a say. */
const WINDOW_S = 20
const JUDGE_FROM_S = 10
/**
 * How far the cadence strays from its own middle (standard deviation, rpm) for there to be no beat in it. Steady legs keep
 * within about 3; going between 75 and 90 every few seconds is 7.
 */
export const UNEVEN_RPM = 6
/** The same once they're walking: legs that waver about the line don't lose the minute. */
const STILL_UNEVEN_RPM = 4.5
/** Of the window, how much has to be pedalled: stops are part of the walk, rolling across isn't. */
const PEDALLED = 0.5
/** By the time the window hears an uneven beat there have been this many seconds of it. */
const HEARD_S = 5
/** The walk, straight through, s. */
export const WALK_S = 60
/** Seconds of steady riding that bring it all the way to hunt, and of uneven that send that off again. */
const COMES_S = 45
const GOES_S = 60
/** How long it is before it's out again after it had them, s. */
const HAD_S = 40
/** How long it carries them, s: less where the sand runs out, never less than the least. And how long it takes to set them down and dive. */
const RIDE_S = 46
const LEAST_RIDE_S = 24
export const DOWN_S = 15

export type SandwalkState =
  /** Not in the dunes. */
  | 'away'
  | 'crossing'
  /** A steady beat brought it, hunting: it comes back out if there are dunes left. */
  | 'caught'
  /** They walked: it carries them. */
  | 'riding'
  /** It's setting them down on the road again. */
  | 'landing'
  /** They rode it: nothing more on this lap. */
  | 'ridden'

/** One ride's crossings. Fed a reading about once a second. */
export class Sandwalk {
  state: SandwalkState = 'away'
  /** How near it has come, 0 (far off) to 1 (here): for the beat in their legs, or for how much of the walk they've done. */
  near = 0
  private hunts = 0
  private at: { m: number; s: number } | null = null
  private beat: { s: number; rpm: number }[] = []
  private walkedS = 0
  private forS = 0

  /** `m` round the lap, `movingS` of riding so far, and the cadence, null with no reading. */
  update(m: number, movingS: number, cadence: number | null): void {
    const last = this.at
    this.at = { m, s: movingS }
    if (!last || movingS < last.s || Math.abs(m - last.m) > JUMP_M) return this.go('away')
    const dt = movingS - last.s
    this.forS += dt
    // it sees them down wherever the sand ends
    if (this.state === 'riding') {
      if (this.forS >= RIDE_S || (m > SANDWALK_TO_M && this.forS >= LEAST_RIDE_S)) this.go('landing')
      return
    }
    if (this.state === 'landing') {
      if (this.forS >= DOWN_S) this.go('ridden')
      return
    }
    if (m < SANDWALK_FROM_M || m > SANDWALK_TO_M) return this.go('away')
    if (this.state === 'away' || (this.state === 'caught' && this.forS >= HAD_S)) this.go('crossing')
    if (this.state === 'crossing' && dt > 0) this.listen(movingS, dt, cadence)
  }

  private listen(movingS: number, dt: number, cadence: number | null): void {
    if (cadence !== null) this.beat.push({ s: movingS, rpm: cadence })
    while (this.beat.length > 0 && this.beat[0]!.s <= movingS - WINDOW_S) this.beat.shift()
    const uneven = unevenIn(this.beat, this.walkedS > 0 ? STILL_UNEVEN_RPM : UNEVEN_RPM)
    this.walkedS = uneven ? (this.walkedS || HEARD_S) + dt : 0
    if (uneven !== null) this.hunts = Math.max(0, this.hunts + (uneven ? -dt / GOES_S : dt / COMES_S))
    if (this.walkedS >= WALK_S) return this.go('riding')
    if (this.hunts >= 1) return this.go('caught')
    this.near = Math.max(this.hunts, this.walkedS / WALK_S)
  }

  private go(to: SandwalkState): void {
    if (to === 'away' && this.state === 'away') return
    this.state = to
    this.forS = 0
    this.near = to === 'away' || to === 'crossing' ? 0 : 1
    this.hunts = this.walkedS = 0
    this.beat = []
  }
}

/** Whether there's no beat in these readings; null when there's too little pedalling in them to say. */
function unevenIn(beat: readonly { s: number; rpm: number }[], byRpm: number): boolean | null {
  if (beat.length < 2 || beat.at(-1)!.s - beat[0]!.s < JUDGE_FROM_S) return null
  if (beat.filter((b) => b.rpm > 0).length < beat.length * PEDALLED) return null
  const mean = beat.reduce((t, b) => t + b.rpm, 0) / beat.length
  return Math.sqrt(beat.reduce((t, b) => t + (b.rpm - mean) ** 2, 0) / beat.length) >= byRpm
}
