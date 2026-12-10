// Whether the rider is over FTP, for what switches on there (laser eyes, a
// dragon's fire, the drake's smoke), with some give: on at FTP, off only below
// 95 % and not within 2 s of coming on. In ERG at FTP the 3 s power crosses it
// several times a second, and the beams would flicker.

/** On at this share of FTP… */
export const OVER_ON = 1
/** …off below this one… */
export const OVER_OFF = 0.95
/** …and not until it's been on this long, s. */
export const OVER_HOLD_S = 2

export class OverFtp {
  private on = false
  private since = -Infinity

  /** Whether it's on now, given power over FTP (null when unknown) at `nowS` seconds. */
  update(effort: number | null, nowS: number): boolean {
    const e = effort ?? 0
    if (!this.on && e >= OVER_ON) {
      this.on = true
      this.since = nowS
    } else if (this.on && e < OVER_OFF && nowS - this.since >= OVER_HOLD_S) this.on = false
    return this.on
  }
}
