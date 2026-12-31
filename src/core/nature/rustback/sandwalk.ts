// The sandwalk, a hidden thing to find on Rustback Canyon: cross the dunes at Singing Sands with no rhythm in the legs,
// since what lives under them comes to a steady beat. Kept out of What's new and the README.

/** Where the road is in the dunes, m round the lap (where `sandAt` covers it; a test checks). */
export const SANDWALK_FROM_M = 32_300
export const SANDWALK_TO_M = 35_700
/** How far a reading may first be seen past the start and still have come in by it, m: a few seconds of riding. */
const IN_BY_M = 120
/** The furthest a rider goes between two readings, m: further is another place on the road, not a crossing. */
const JUMP_M = 400

/** How much riding the cadence is judged over, s, and the least of it needed for a say. */
const WINDOW_S = 20
const JUDGE_FROM_S = 10
/**
 * How far the cadence strays from its own middle (standard deviation, rpm) for there to be no beat in it. Steady legs keep
 * within about 3; going between 75 and 90 every few seconds is 7.
 */
export const UNEVEN_RPM = 6
/** Of the window, how much has to be pedalled: stops are part of the walk, rolling across isn't. */
const PEDALLED = 0.5
/** Seconds of steady riding that bring it all the way, and of uneven that send it all the way off again. */
const COMES_S = 45
const GOES_S = 60
/** Of the time in the dunes, how much has to have been walked for the crossing to count. */
const WALKED = 0.6

export type SandwalkState =
  /** Not in the dunes, or come into them part of the way across. */
  | 'away'
  | 'crossing'
  /** A steady beat brought it: nothing more on this lap. */
  | 'caught'
  | 'crossed'

/** One ride's crossings. Fed a reading about once a second. */
export class Sandwalk {
  state: SandwalkState = 'away'
  /** How near it has come, 0 (far off) to 1 (here). */
  near = 0
  private at: { m: number; s: number } | null = null
  private beat: { s: number; rpm: number }[] = []
  private inS = 0
  private walkedS = 0

  /** `m` round the lap, `movingS` of riding so far, and the cadence, null with no reading. True the once a crossing is made. */
  update(m: number, movingS: number, cadence: number | null): boolean {
    const last = this.at
    this.at = { m, s: movingS }
    if (!last || movingS < last.s || m - last.m > JUMP_M) return this.leave()
    if (m < SANDWALK_FROM_M || (m > SANDWALK_TO_M && last.m > SANDWALK_TO_M)) return this.leave()
    if (last.m < SANDWALK_FROM_M && m <= SANDWALK_FROM_M + IN_BY_M) {
      this.leave()
      this.state = 'crossing'
    }
    if (this.state !== 'crossing') return false

    const dt = movingS - last.s
    if (dt > 0) {
      if (cadence !== null) this.beat.push({ s: movingS, rpm: cadence })
      while (this.beat.length > 0 && this.beat[0]!.s <= movingS - WINDOW_S) this.beat.shift()
      const uneven = unevenIn(this.beat)
      this.inS += dt
      if (uneven === true) this.walkedS += dt
      if (uneven !== null) this.near = Math.min(1, Math.max(0, this.near + (uneven ? -dt / GOES_S : dt / COMES_S)))
      if (this.near >= 1) {
        this.state = 'caught'
        return false
      }
    }
    if (m <= SANDWALK_TO_M) return false
    const made = this.walkedS >= this.inS * WALKED
    this.leave()
    if (made) this.state = 'crossed'
    return made
  }

  private leave(): false {
    this.state = 'away'
    this.near = 0
    this.beat = []
    this.inS = this.walkedS = 0
    return false
  }
}

/** Whether there's no beat in these readings; null when there's too little pedalling in them to say. */
function unevenIn(beat: readonly { s: number; rpm: number }[]): boolean | null {
  if (beat.length < 2 || beat.at(-1)!.s - beat[0]!.s < JUDGE_FROM_S) return null
  if (beat.filter((b) => b.rpm > 0).length < beat.length * PEDALLED) return null
  const mean = beat.reduce((t, b) => t + b.rpm, 0) / beat.length
  return Math.sqrt(beat.reduce((t, b) => t + (b.rpm - mean) ** 2, 0) / beat.length) >= UNEVEN_RPM
}
