// The Home page hero's words: a time-of-day line and a headline that reads
// the rider's week and form. Last night's recovery goes before form, so the
// headline never says go hard over a readiness card that says go easy. Plain interface voice (the coach gets the jokes,
// and Sir Loin gets a mention when the week is empty).
import type { ReadinessLevel } from '../health/readiness'
import { HOG } from '../mascot/hog'

export interface HeroInput {
  now: Date
  /** Non-simulated rides since Monday. */
  ridesThisWeek: number
  /** Non-simulated rides ever. */
  ridesEver: number
  /** Form (TSB) today, when there is any history. */
  tsb: number | null
  /** Last night's recovery (health/readiness.ts): null when nothing was measured, 'reading' while it's being read. */
  recovery?: ReadinessLevel | 'reading' | null
}

export interface HeroWords {
  eyebrow: string
  title: string
  sub: string
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

export function partOfDay(h: number): string {
  if (h < 5) return 'night'
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  if (h < 22) return 'evening'
  return 'night'
}

export function heroWords(i: HeroInput): HeroWords {
  const eyebrow = `${DAYS[i.now.getDay()]} ${partOfDay(i.now.getHours())}`
  const n = i.ridesThisWeek
  if (i.ridesEver === 0) return { eyebrow, title: "You're not on the track yet.", sub: `Your first ride puts you on it. ${HOG.name} is already out there.` }
  const form = i.tsb === null ? null : Math.round(i.tsb)
  const fresh = i.tsb !== null && i.tsb > 5
  const tired = i.tsb !== null && i.tsb < -25
  if (i.recovery === 'rest') {
    const why = fresh ? `Form is +${form}, but last night's recovery was low` : "Last night's recovery was low"
    return { eyebrow, title: 'Go easy today.', sub: `${why}: spin, or take the day off.` }
  }
  if (i.recovery === 'steady' && !tired) {
    const why = fresh ? `Form is +${form}, but last night took something out of you` : 'Last night took something out of you'
    return { eyebrow, title: 'Keep it steady today.', sub: `${why}: save the hard stuff for another day.` }
  }
  if (n === 0) return { eyebrow, title: "You're not on the track this week.", sub: `Lap one is the hardest one. ${HOG.name} is on about his eleventh.` }
  const laps = `${n} ride${n === 1 ? '' : 's'} on the track this week.`
  if (tired) return { eyebrow, title: "You've earned an easy one.", sub: `${laps} Your form is ${form}: spin, don't sprint.` }
  if (fresh && i.recovery !== 'reading') return { eyebrow, title: 'Fresh legs. Spend them.', sub: `${laps} Form is +${form}, which is a polite way of saying go hard.` }
  return { eyebrow, title: n >= 4 ? 'The track is getting crowded.' : 'Keep the wheels turning.', sub: laps }
}
