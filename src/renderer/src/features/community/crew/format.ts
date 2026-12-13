// Words and numbers the crew race's parts share.
import { wireLine } from '@core/hogbucks/dares'
import { readLegs, type CrewPost } from '@cloud/crew-race'
import { describeBet, formatSplit } from '@core/crew-race/book'
import { formatOdds } from '@core/crew-race/odds'
import { bribeLine, isSkipKind } from '@core/hogbucks/coach-shop'
import { friendCoach } from '../../../community/friend-coach'
import { coachLabel } from '../../../hogbucks/coach-label'

/** A swim as swimmers say it: metres, or yards in imperial units. */
export const swimDistance = (m: number, imperial: boolean): string => (imperial ? `${Math.round(m / 0.9144).toLocaleString()} yd` : `${Math.round(m).toLocaleString()} m`)

/** A line's coach's note as the crew reads it, with the coach's name as this build may show it (friend-coach.ts). */
export function coachSays(line: { note: string | null; coachName: string | null; coachId?: string | null }): string {
  if (!line.note) return ''
  if (line.coachId && line.coachName && friendCoach({ id: line.coachId, name: line.coachName }).hidden) return ''
  return line.coachName ? `${line.coachName}: ${line.note}` : line.note
}

/** The crew page's tabs. */
export type CrewTab = 'home' | 'book' | 'board' | 'smack'
/** The id of a tab's panel, for aria-controls (CrewPage gives its panels these ids). */
export const crewPanelId = (t: CrewTab) => `crew-panel-${t}`

/** Play money: "$10", "$13.50". */
export const money = (x: number) => `$${Number.isInteger(x) ? x : x.toFixed(2)}`

/** A change in time as h:mm:ss with its sign: "−0:02:30" faster, "+0:01:00" slower (the real minus sign). */
export function signedTime(s: number): string {
  const a = Math.round(Math.abs(s))
  const t = `${Math.floor(a / 3600)}:${String(Math.floor((a % 3600) / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`
  return a === 0 ? `±${t}` : `${s < 0 ? '−' : '+'}${t}`
}

/** A short change in time with its sign, m:ss under an hour: "−6:13", "+0:45", "±0:00". */
export function signedShort(s: number): string {
  const a = Math.round(Math.abs(s))
  if (a >= 3600) return signedTime(s)
  const t = `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`
  return a === 0 ? `±${t}` : `${s < 0 ? '−' : '+'}${t}`
}

/** Each rider's mark on a chart of the crew: the brand's series colours in their checked order, then plain ink. */
const RIDER_COLOURS = ['var(--color-power)', 'var(--color-hr)', 'var(--color-cadence)', 'var(--color-speed)', 'var(--color-wbal)'] as const
export const riderColour = (i: number): string => RIDER_COLOURS[i] ?? 'var(--color-ink-faint)'

/** The colour of a change: faster is good, slower is bad, a few seconds is nothing. */
export const changeTone = (s: number) => (s < -4 ? 'text-good' : s > 4 ? 'text-bad' : 'text-ink-faint')

/** Lines about the book: left off where the book is (the iPhone build). */
export const BOOK_LINES: ReadonlySet<CrewPost['kind']> = new Set(['bet', 'took', 'bookie', 'square'])

/** What one of the app's lines on the smack board says; null for a post, or a line out of shape. `name` names a rider inside a sentence. */
export function postLine(p: CrewPost, me: string | null, name: (id: string) => string): string | null {
  const d = p.data ?? {}
  const who = p.author === me ? 'You' : p.name
  switch (p.kind) {
    case 'joined':
      return `${who} joined the race.`
    case 'result': {
      const s = d.status
      if (s === 'finished' && typeof d.seconds === 'number') return `${who} ${d.changed ? 'changed their result to' : 'finished with'} a ${formatSplit(d.seconds, true)} bike split.`
      return `${who} ${s === 'dnf' ? 'didn’t finish' : 'didn’t start'}.`
    }
    case 'bet': {
      const legs = readLegs(d.legs)
      if (!legs.length || typeof d.stake !== 'number' || typeof d.odds !== 'number') return null
      return `${who} put ${money(d.stake)} on ${describeBet({ legs }, name)} (${formatOdds(d.odds)})${d.via === 'book' ? ' with the book' : ''}.`
    }
    case 'took': {
      const legs = readLegs(d.legs)
      if (!legs.length || typeof d.bettor !== 'string') return null
      return `${who} took ${name(d.bettor)}’s bet on ${describeBet({ legs }, name)}.`
    }
    case 'bookie':
      return `${who} ${p.author === me ? 'run' : 'runs'} the book.`
    case 'dares': {
      // a ride's dares (Hogbucks, supabase/migrations/*_hogbucks_dares.sql): "Dana grounded three bolts."
      const n = (k: unknown) => (typeof k === 'number' && Number.isInteger(k) && k >= 0 ? k : 0)
      return wireLine(who, { boltsPassed: n(d.bolts), passed: n(d.passed), failed: n(d.failed) })
    }
    case 'square':
      return typeof d.payer === 'string' && typeof d.amount === 'number' ? `${d.payer === me ? 'You' : name(d.payer)} paid ${p.author === me ? 'you' : p.name} ${money(d.amount)}. Square.` : null
    // the coach took a bribe to skip a workout (the Hogbucks shop's, core/hogbucks/coach-shop.ts), in the coach's voice
    case 'bribe':
      return isSkipKind(d.what) ? `${coachLabel(typeof d.coach === 'string' ? d.coach : null).name}: “${bribeLine(who, d.what)}”` : null
    default:
      return null
  }
}
