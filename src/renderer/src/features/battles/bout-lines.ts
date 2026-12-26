// What a bout's rounds said, in words: the log, and the last round shown while the next move is picked.
import type { BoutEvent, SideId } from '@core/battles/bout'
import { cleanGrade } from '@core/battles/clean'
import { bestHit } from '@core/battles/together'
import { moveById } from '@core/battles/moves'
import { kindWords } from '@core/battles/pets'

/** What one round said, a line each. */
export function roundLines(round: readonly BoutEvent[], side: SideId, them: string, names?: Readonly<Record<string, string>>): string[] {
  const lines = round.map((e) => eventWords(e, side, them, names)).filter((w): w is string => !!w)
  // a round where both rested says so, rather than standing empty
  return lines.length ? lines : ['Both rested.']
}

/**
 * A round in one short line, for while the next move is picked on the bike: "You hit 12 (50 %), they hit 16.", the share being how much of
 * the move was ridden as asked.
 * The log keeps the whole of it.
 */
/** `ridden`: the moves were ridden on the bike, so each says how it landed, perfect too; off it, only a soft one does. */
export function roundSummary(round: readonly BoutEvent[], side: SideId, ridden = false): string {
  const part = (s: SideId, you: boolean): string => {
    const move = round.find((e) => e.k === 'move' && e.side === s)
    const dealt = round.reduce((n, e) => n + ((e.k === 'hit' || e.k === 'extra') && e.side === s ? e.damage : 0), 0)
    const who = you ? 'you' : 'they'
    // knocked out: the one coming in after is a replacement, not a swap
    const out = round.some((e) => e.k === 'bonk' && e.side === s)
    if (move && move.k === 'move') {
      // how it landed in a word, the share with it when it wasn't full strength: "you hit 12, glancing (72 %)"
      const grade = cleanGrade(move.clean)
      const soft = grade === 'perfect' ? (ridden ? ', perfect' : '') : `, ${grade} (${Math.round(move.clean * 100)} %)`
      const did = dealt > 0 ? `${who} hit ${Math.round(dealt)}${soft}` : `${who} moved${soft}`
      return out ? `${did} and were knocked out` : did
    }
    if (out) return `${who} were knocked out`
    if (round.some((e) => e.k === 'missed' && e.side === s)) return `${who} missed the clock`
    if (round.some((e) => e.k === 'in' && e.side === s)) return `${who} swapped`
    if (round.some((e) => e.k === 'heal' && e.side === s)) return `${who} healed`
    return `${who} rested`
  }
  const mine = part(side, true)
  const theirs = part(side === 'a' ? 'b' : 'a', false)
  if (mine === 'you rested' && theirs === 'they rested') return 'Both rested.'
  const line = `${mine}, ${theirs}.`
  return line[0]!.toUpperCase() + line.slice(1)
}

export function eventWords(e: BoutEvent, side: SideId, them: string, names?: Readonly<Record<string, string>>): string | null {
  const who = (s: SideId) => (s === side ? 'Your' : them === 'The wild' ? 'The wild' : `${them}’s`)
  const nm = (id: string, s: SideId = 'side' in e ? e.side : side) => (s === side && names?.[id]) || kindWords(id, id)
  switch (e.k) {
    case 'move':
      return `${who(e.side)} ${nm(e.pet)} used ${moveById(e.move)?.name ?? e.move}.${softWords(e.clean, e.side === side)}`
    case 'rest':
      return `${who(e.side)} ${nm(e.pet)} rested.`
    case 'missed':
      return e.side === side ? 'You missed the clock, so it was a rest. Miss the next one too and the bout is lost.' : `${them} missed the clock, so it was a rest.`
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
  return ` ${mine ? 'Ridden' : 'They rode it'} under what it asked: ${gradeWords(clean)} at ${Math.round(clean * 100)} %.`
}

/** "a solid hit", "a glancing hit", "a weak hit": how a move ridden under its ask landed. */
export function gradeWords(clean: number): string {
  return `a ${cleanGrade(clean)} hit`
}

/**
 * What a finished friend bout adds under how it ended (idea 6 of the multiplayer playtest): the rating it moved, your hardest hit and
 * where you stand with them now. Each a sentence; none when there's nothing to say.
 */
export function endingLines(
  end: { readonly ranked: boolean; readonly swing: number | null; readonly won: boolean | null },
  logs: readonly (readonly BoutEvent[])[],
  side: SideId,
  record: string | null,
  names?: Readonly<Record<string, string>>,
): string[] {
  const out: string[] = []
  if (end.ranked && end.swing && end.won !== null) out.push(`Your rating went ${end.won ? 'up' : 'down'} ${end.swing}.`)
  const hit = bestHit(logs, side)
  if (hit) {
    const who = names?.[hit.pet] || kindWords(hit.pet, hit.pet)
    out.push(`Your best hit: ${who}’s ${moveById(hit.move)?.name ?? hit.move} for ${hit.damage}${hit.crit ? ', a critical' : ''}, in round ${hit.round}.`)
  }
  if (record) out.push(record)
  return out
}
