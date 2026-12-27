// Fuel and drink reminders on moving time: drink every N minutes, and eat
// every 20 minutes from minute 30 (a third of the hourly carbohydrate target
// each time). Pure: the caller asks what fell due since the last call.

export interface FuelingPrefsLike {
  enabled: boolean
  carbsPerHourG: number
  drinkEveryMin: number
}

export type FuelingReminder = { kind: 'drink' } | { kind: 'eat'; grams: number }

export const EAT_EVERY_S = 20 * 60
export const FIRST_EAT_S = 30 * 60

export class FuelingTimer {
  private lastS = 0

  constructor(private readonly prefs: FuelingPrefsLike) {}

  /** Reminders whose time was crossed since the previous call (moving seconds). */
  due(movingS: number): FuelingReminder[] {
    const from = this.lastS
    this.lastS = Math.max(this.lastS, movingS)
    const p = this.prefs
    if (!p.enabled || movingS <= from) return []
    const out: FuelingReminder[] = []
    const drinkS = Math.max(60, p.drinkEveryMin * 60)
    if (Math.floor(movingS / drinkS) > Math.floor(from / drinkS)) out.push({ kind: 'drink' })
    const grams = Math.round(p.carbsPerHourG / 3 / 5) * 5
    const eatSlot = (s: number) => (s < FIRST_EAT_S ? -1 : Math.floor((s - FIRST_EAT_S) / EAT_EVERY_S))
    if (grams > 0 && eatSlot(movingS) > eatSlot(from)) out.push({ kind: 'eat', grams })
    return out
  }
}

/**
 * The flashing alarm (Settings → Coach → Flash the screen): one slow pulse of the whole window every FLASH_PERIOD_MS,
 * for ALARM_SHOW_MS or until the rider puts it away. Photosensitive epilepsy: never more than three flashes a second
 * (WCAG 2.3.1), and this stays well under it. A test holds it there.
 */
export const FLASH_PERIOD_MS = 1000
export const ALARM_SHOW_MS = 30_000

/**
 * What the flashing alarm shows, and when. Reminders that fall due together make one alarm, and during an FTP-test
 * effort (`hold`) they wait for its end, so nothing flashes over the pace.
 */
export class FuelAlarmQueue {
  private waiting: FuelingReminder[] = []

  /** The alarm to show now, or null. `due` is null while the alarm is off, which drops anything waiting. */
  next(due: readonly FuelingReminder[] | null, hold: boolean): FuelingReminder[] | null {
    if (due === null) {
      this.waiting = []
      return null
    }
    // the latest of each kind: two drinks missed are still one drink
    for (const r of due) this.waiting = [...this.waiting.filter((w) => w.kind !== r.kind), r]
    if (hold || this.waiting.length === 0) return null
    const out = this.waiting
    this.waiting = []
    return out
  }
}

/** A reminder in words, for the corner note and the alarm alike. */
export function fuelingWords(reminders: readonly FuelingReminder[]): { title: string; body: string } {
  const eat = reminders.find((r) => r.kind === 'eat')
  const drink = reminders.some((r) => r.kind === 'drink')
  if (!eat) return { title: 'Drink', body: 'A few good sips.' }
  return { title: `Eat about ${eat.grams} g of carbs`, body: drink ? 'A gel, a bar or a banana, and a few good sips.' : 'A gel, a bar or a banana.' }
}
