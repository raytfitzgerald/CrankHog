// What the player needs between scenes: where to go next (the quiet "Today" line), who walks at Loin's heel, and what
// the act added up to (its end card). Pure: everything is read from the story flags.

import { holds, type Flags } from './flags'
import { RIDES } from './rides'
import { type TalkRule } from './types'

/** Where to go next, in a line, or null when there's nothing to tell (the opening, the night, the end). */
export function objective(flags: Flags): string | null {
  const has = (f: string) => flags.has(f)
  if (has('act1.done')) return null
  if (has('c4.dawn')) return 'The bike\u2019s against the barn. When you\u2019re ready.'
  if (has('c4.lights')) return null
  if (has('c4')) return 'Midsummer. Sit up with them as long as you like.'
  if (has('c3.packet')) return 'Supper on the green, if you like. Then bed.'
  if (has('c3-fair.done')) return 'Marjoram wants you in the barn.'
  if (has('c3.letter')) return 'The Fair. Down the lane, over the bridge and west to the green.'
  if (has('c3')) return 'Barnaby\u2019s got a letter. He\u2019s at the table.'
  if (has('c2')) {
    if (!has('c2.lane')) return 'Tusker\u2019s waiting at the bend in the lane.'
    if (!has('c2-hester.done')) return 'Hester wants a race. She\u2019s in the yard.'
    if (!has('c2-badger.won')) return 'A badger is sitting in the lane, halfway down.'
    return 'That\u2019s the day. Bed.'
  }
  if (has('c1.home')) return 'That\u2019s the day. Bed.'
  if (has('c1.haul')) return 'Barnaby\u2019s on the road west of the bridge. Sell the beans and go home.'
  if (has('c1.told')) return 'The market haul. Barnaby\u2019s by the barn, with the bike.'
  if (has('c1.awake')) return 'Marjoram wants you. She\u2019s at the stove.'
  return null
}

/** Someone who walks at Loin's heel on every map while their flags hold, and what they say. */
export interface Companion {
  readonly id: string
  readonly who: string
  readonly when: readonly string[]
  readonly talk: readonly TalkRule[]
}

/** Pip, from Hester's night until she goes back to the loft on midsummer, and again from the morning after. */
export const COMPANIONS: readonly Companion[] = [
  { id: 'pip.with', who: 'pip', when: ['pip', '!c4'], talk: [{ when: ['!c2-badger.won'], script: 'c2.pip' }, { when: ['c3-fair.done'], script: 'c3.pip.after' }, { when: ['c3'], script: 'c3.pip' }, { script: 'c2.pip.after' }] },
  { id: 'pip.after', who: 'pip', when: ['c4.dawn', '!c4.road'], talk: [{ script: 'c4.pip' }] },
]

export function companionNow(flags: Flags): Companion | null {
  return COMPANIONS.find((c) => holds(flags, c.when)) ?? null
}

/** The end of Act I: the minutes ridden and the roads taken, as lines for the card. */
export function actOneSummary(flags: Flags): { minutes: number; lines: string[] } {
  const has = (f: string) => flags.has(f)
  let minutes = 0
  for (const r of Object.values(RIDES)) if (has(r.flag)) minutes += r.minutes
  const lines: string[] = []
  lines.push(has('c1.haul.steady') ? 'The market haul: the hills ridden steady.' : 'The market haul: Barnaby said nothing up the last hill.')
  if (has('c1.pear.shared')) lines.push('Ned\u2019s pear: shared with Barnaby.')
  else if (has('c1.pear.eaten')) lines.push('Ned\u2019s pear: eaten. Barnaby knew.')
  lines.push(has('c2.lane.steady') ? 'The lane: into the hedge, smoothly.' : 'The lane: into the hedge.')
  if (has('c2.road')) lines.push(has('c2.road.unseen') ? 'The collector: followed, never seen.' : 'The collector: followed, and seen.')
  if (has('c2.hester.let')) lines.push('Hester\u2019s sixth: given to her.')
  else if (has('c2.hester.beaten')) lines.push('Hester\u2019s sixth: taken. Her chain slipped.')
  else lines.push('Hester\u2019s race: six out of six, to her.')
  if (has('c3.coyle')) lines.push(has('c3.coyle.steady') ? 'Coyle\u2019s tricycle: never once ahead of him.' : 'Coyle\u2019s tricycle: ahead of him on the flat. Twice.')
  lines.push(has('c3-fair.p1.won') ? 'The sheepdog trial: Bracken rolled over.' : 'The sheepdog trial: Bracken sat on your pets.')
  if (has('c3.with.hester')) lines.push('The Fair: up the hill with Hester.')
  lines.push(has('c3-fair.close') ? 'The last kilometre: a length behind Barnaby.' : has('c3-fair.dropped') ? 'The last kilometre: head on the bars.' : 'The last kilometre: a few lengths behind Barnaby.')
  return { minutes, lines }
}
