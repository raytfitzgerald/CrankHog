// Small helpers the training screen and the full-screen ride share.
import type { Training } from '@core/battles/track-live'
import type { RideNews } from '@core/battles/synced-rides'
import { movesOf, type Member } from '../../../battles/team'

/** The first of the team who knows a move, for its picture. */
export const knowerOf = (team: readonly Member[], moveId: string): Member | undefined => team.find((m) => movesOf(m).includes(moveId))

/** The move after the step ridden now, for the picture while warming up or spinning easy. */
export function nextMove(t: Training): string | null {
  for (let i = (t.at ?? -1) + 1; i < t.steps.length; i++) {
    const s = t.steps[i]!
    if (s.kind === 'move') return s.moveId
  }
  return null
}

/** A move part's cadence rule in words: "75 rpm or less", "105 rpm or more", "95–100 rpm". */
export function rpmWords(p: { rpmMin?: number; rpmMax?: number }): string {
  if (p.rpmMin !== undefined && p.rpmMax !== undefined) return `${p.rpmMin}–${p.rpmMax} rpm`
  return p.rpmMax !== undefined ? `${p.rpmMax} rpm or less` : `${p.rpmMin} rpm or more`
}

/** Everyone on the team who knows a move: a move two of them share trains both. */
export const knowersOf = (team: readonly Member[], moveId: string): Member[] => team.filter((m) => movesOf(m).includes(moveId))

/** What rides synced from elsewhere gave the team, in a few lines for the town to say. */
export function syncedNewsLines(news: readonly RideNews[]): string[] {
  const lines: string[] = []
  for (const n of news.slice(-3)) {
    const h = Math.floor(n.minutes / 60)
    const m = n.minutes % 60
    const len = h ? (m ? `${h} h ${m} min` : `${h} h`) : `${n.minutes} min`
    const what = `${n.indoor ? 'indoor ride' : 'outdoor ride'} from ${n.source === 'garmin' ? 'Garmin Connect' : 'intervals.icu'}`
    const same = n.gains.length > 0 && n.gains.every((g) => g.gained === n.gains[0]!.gained)
    const who = !n.gains.length
      ? 'Your team was full of XP already.'
      : same
        ? `${names(n.gains.map((g) => g.name))} got ${n.gains[0]!.gained} XP${n.gains.length > 1 ? ' each' : ''}.`
        : `${n.gains.map((g) => `${g.name} got ${g.gained} XP`).join(', ')}.`
    const ups = n.gains.filter((g) => g.to > g.from).map((g) => `${g.name} reached level ${g.to}.`)
    const banked = n.charges ? ` Its power banked ${n.charges} charge${n.charges === 1 ? '' : 's'}.` : ''
    lines.push(`Your ${len} ${what} counted. ${who}${banked}${ups.length ? ` ${ups.join(' ')}` : ''}`)
  }
  if (news.length > 3) lines.unshift(`${news.length} rides from elsewhere counted while you were out. The latest:`)
  return lines
}

const names = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
