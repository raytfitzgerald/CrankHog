// What a bout's rounds said, in words: the log, and the last round shown while the next move is picked.
import type { BoutEvent, SideId } from '@core/battles/bout'
import { moveById } from '@core/battles/moves'
import { kindWords } from '@core/battles/pets'

/** What one round said, a line each. */
export function roundLines(round: readonly BoutEvent[], side: SideId, them: string, names?: Readonly<Record<string, string>>): string[] {
  return round.map((e) => eventWords(e, side, them, names)).filter((w): w is string => !!w)
}

export function eventWords(e: BoutEvent, side: SideId, them: string, names?: Readonly<Record<string, string>>): string | null {
  const who = (s: SideId) => (s === side ? 'Your' : them === 'The wild' ? 'The wild' : `${them}’s`)
  const nm = (id: string, s: SideId = 'side' in e ? e.side : side) => (s === side && names?.[id]) || kindWords(id, id)
  switch (e.k) {
    case 'move':
      return `${who(e.side)} ${nm(e.pet)} used ${moveById(e.move)?.name ?? e.move}.${softWords(e.clean, e.side === side)}`
    case 'rest':
      return `${who(e.side)} ${nm(e.pet)} rested.`
    case 'hit':
      return `  ${e.damage} damage${e.crit ? ', a critical hit' : ''}${e.eff > 1 ? ', very effective' : e.eff < 1 ? ', not very effective' : ''}.`
    case 'reflect':
      return `  A quarter came back: ${e.damage}.`
    case 'bonk':
      return `${who(e.side)} ${nm(e.pet)} bonked.`
    case 'in':
      return `${who(e.side)} ${nm(e.pet)} comes in.`
    case 'win':
      return e.side === side ? 'You won the bout.' : them === 'The wild' ? 'It beat your team. Try again.' : `${them} won the bout.`
    default:
      return null
  }
}

function softWords(clean: number, mine: boolean): string {
  if (clean >= 0.995) return ''
  return ` ${mine ? 'Ridden' : 'They rode it'} under what it asked, so it hit at ${Math.round(clean * 100)} %.`
}
