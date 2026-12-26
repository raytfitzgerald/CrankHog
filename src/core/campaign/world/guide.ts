// What the player needs between scenes: where to go next (the quiet "Today" line), who walks at Loin's heel, and what
// the act added up to (its end card). Pure: everything is read from the story flags.

import { holds, type Flags } from '../../world/flags'
import { RIDES } from './rides'
import { type TalkRule } from '../../world/types'

/**
 * Where to go next, in a line, or null when there's nothing to tell (the opening, the night, the end). `map` is where
 * Loin is, so the line never sends him somewhere he's standing.
 */
export function objective(flags: Flags, map?: string): string | null {
  const has = (f: string) => flags.has(f)
  if (has('c9')) return chapterNine(has, map)
  if (has('c8')) return chapterEight(has, map)
  if (has('c7')) return chapterSeven(has, map)
  if (has('c6')) return chapterSix(has, map)
  if (has('c5')) return chapterFive(has, map)
  if (has('act1.done')) return null
  if (has('c4.dawn')) return 'The bike\u2019s against the barn. When you\u2019re ready.'
  if (has('c4.lights')) return null
  if (has('c4')) return 'Midsummer. Sit up with them as long as you like. Sit down by Tusker when you\u2019re ready.'
  if (has('c3.packet')) return has('c3.supper') ? 'Bed.' : 'Supper on the green, if you like. Then bed.'
  if (has('c3-fair.done')) return map === 'lowfield.barn' ? 'Marjoram wants a word.' : 'Marjoram wants you in the barn.'
  if (has('c3.letter')) {
    if (map === 'lowfield.green' || has('c3.green')) return 'Brother Ebb has the bell. Talk to him when you\u2019re ready.'
    return 'The Fair. Down the lane, over the bridge and west to the green.'
  }
  if (has('c3')) return 'Barnaby\u2019s got a letter. He\u2019s at the table.'
  if (has('c2')) {
    if (!has('c2.lane')) return 'Tusker\u2019s waiting at the bend in the lane.'
    if (!has('c2-hester.done')) return 'Hester wants a race. She\u2019s in the yard.'
    if (!has('c2-badger.won')) return 'A badger is sitting in the lane, halfway down.'
    return 'That\u2019s the day. Bed.'
  }
  if (has('c1.home')) {
    const beans = !has('c1.beans'), loop = !has('c1.loop')
    if (beans && loop) return 'Bed, when you like. Tusker\u2019s out at the beans, and Barnaby\u2019s going round the loop.'
    if (beans) return 'Bed, when you like. Tusker\u2019s out at the beans.'
    if (loop) return 'Bed, when you like. Barnaby\u2019s going round the loop.'
    return 'That\u2019s the day. Bed.'
  }
  if (has('c1.haul') && map === 'bramblecross.bridge' && (has('c1.pear.shared') || has('c1.pear.eaten'))) return 'Barnaby\u2019s on the road west of the bridge. Home.'
  if (has('c1.haul')) return map === 'bramblecross.bridge' ? 'Ned\u2019s cart is past the stalls, east. Then back to Barnaby, and home.' : 'Barnaby\u2019s on the road west of the bridge. Sell the beans and go home.'
  if (has('c1.told')) return 'The market haul. Barnaby\u2019s by the barn, with the bike.'
  if (has('c1.awake')) return 'Marjoram wants you. She\u2019s at the stove.'
  return null
}

/** Chapter 9's lines: Bridgewater, the night before, race day, and the night after. */
function chapterNine(has: (f: string) => boolean, map?: string): string | null {
  if (has('c9.done')) return 'That\u2019s the end of Act II. Act III isn\u2019t built yet.'
  if (has('c9.night')) return null
  if (has('c9-vey.lost')) return 'The Baron\u2019s at the foot of Bridge One. The last bridges again, when you\u2019re ready.'
  if (has('c9-vey.p1.won') || has('c9-vey.p1.lost')) return 'The Baron\u2019s at the foot of Bridge One.'
  if (has('c9.morning')) return map === 'bridgewater.square' ? 'The Baron\u2019s at the foot of Bridge One. Noon.' : 'Noon. Bridge One, over the river in the square.'
  if (!has('c9.arrived')) return null
  const extras: string[] = []
  if (has('c9.sick.1') && !has('c9.sick.done')) extras.push(has('c9.bark') ? 'The willow bark for the sick, in the billet.' : 'Willow bark from Edda\u2019s stall for the sick list.')
  if (has('c9.painter.1') && !has('c9-gulls.won')) extras.push('The painter\u2019s gull, if your pets want it.')
  const bed = map === 'bridgewater.billet' ? 'Isolde\u2019s at the table. Bed.' : map === 'bridgewater.east' ? 'The billet, on this side. Bed.' : 'The billet\u2019s over Bridge One, on the east bank. Bed.'
  return [bed, ...extras].join(' ')
}

/** Chapter 8's lines: the hold-up, the chase, the road company's camp, the line, the drills, the Pan. */
function chapterEight(has: (f: string) => boolean, map?: string): string | null {
  if (has('c8.done')) return 'Bridgewater is east of the Pan, over the hills.'
  // (round 1) the raid stops at Isolde's question: hear the twins out, then tell her
  if (has('c8.raid.ask') && !has('c8.choice')) return 'Your call. Hear the twins out if you want, then tell Isolde.'
  if (has('c8.raid')) return null
  if (has('c8-twins.p1.won') || has('c8-twins.p1.lost') || has('c8-twins.lost')) return 'Ivo\u2019s at his book. The final again, when you\u2019re ready.'
  if (has('c8.bracket')) return 'The final. Ivo\u2019s at his book.'
  if (has('c8.pan')) {
    const crab = has('c8-crab.won') ? '' : ' Something\u2019s scuttling under the start line, if your pets want it.'
    return has('c8.ivo.1') ? `Ivo\u2019s bracket, at his book.${crab}` : `Put your name down with Ivo, at the book by the line.${crab}`
  }
  if (has('c8.drills')) {
    const bet = has('c8-wren.won') ? '' : ' Wren\u2019s by the fire, if you want her bet.'
    return map === 'heath.camp' ? `Isolde, outside her tent. The Pan.${bet}` : 'Isolde, at the road company\u2019s camp, east.'
  }
  if (has('c8.form')) {
    const bet = has('c8-wren.won') ? '' : ' Wren\u2019s by the fire, if you want her bet.'
    return `Isolde wants you for drills.${bet}`
  }
  if (has('c8.isolde.morning')) return 'Isolde, outside her tent. The line.'
  if (has('c8.isolde')) return map === 'heath.camp' ? 'Isolde says bed. Talk to her when you\u2019re ready to sleep.' : 'The road company\u2019s camp, east along the heath road.'
  if (has('c8.chase.ridden')) return 'A Warden captain, looking down at you.'
  if (has('c8-heath.won')) return null
  if (has('c8-heath.lost')) return 'The Family riders are still across the road. Again, when you\u2019re ready.'
  return 'Family riders, holding up a Warden column in the road.'
}

/** Chapter 7's lines: the gate at dusk, the wood, the rider with no light, the Hogfather, Sable at the far gate. */
function chapterSeven(has: (f: string) => boolean, map?: string): string | null {
  // (round 3) on the edge he's at the far gate, or past it; anywhere else it's through the wood and out by it
  // (Chapter 8 round 1) the heath is built now: straight on east
  if (has('c7.done')) return map === 'gloamwood.edge' ? 'That\u2019s Chapter 7. The heath, out through the far gate.' : 'That\u2019s Chapter 7. The heath is east, through Gloamwood and out past the far gate.'
  if (has('c7.choice')) return null
  if (has('c7-sable.p1.won') || has('c7-sable.p1.lost')) return 'Sable, at her gate. Again, when you\u2019re ready.'
  if (has('c7.shadow')) return 'Sable\u2019s at the far gate, east. Nobody goes out by it who panics.'
  if (has('c7.through')) return null
  if (has('c7.in')) {
    if (!has('c7-ambush.won')) return has('c7-ambush.lost') ? 'The rider with no light is still in the road north. Again, when you\u2019re ready.' : 'A rider with no light, in the road north.'
    return map === 'gloamwood.clearing' ? 'On north through the wood. Easy, or it\u2019ll turn you round.' : 'On through the wood.'
  }
  if (has('c7.sable.1')) return 'Sable\u2019s heard your wheel. Talk to her when you\u2019re ready to ride in.'
  // (round 1) not by name till the story's given it: Jem does, or she's named as she speaks
  if (has('c7.jem.1')) return 'Sable, at the gate, with the lantern. She lets riders in at dark, one at a time.'
  return 'The woman at the gate, with the lantern. She lets riders in at dark, one at a time.'
}

/** Chapter 6's lines: the climb, the gate, supper, the crosses, the cot, the morning, the descent. */
function chapterSix(has: (f: string) => boolean, map?: string): string | null {
  if (has('c6.done')) return 'Gloamwood is east along the Sawtooth road. The Family only opens it at dark.'
  if (has('c6-agathe.won')) return null
  if (has('c6.morning')) return map === 'sawtooth.farm' ? 'Agathe\u2019s waiting in the yard. The price of supper.' : 'Agathe\u2019s out in the yard, waiting.'
  if (has('c6.crosses')) return map === 'sawtooth.house' ? 'Bed. The cot by the stove.' : 'Bed. The cot by Agathe\u2019s stove.'
  if (has('c6.supper')) return null
  if (has('c6.gate')) return map === 'sawtooth.house' ? 'Agathe\u2019s at the stove. Supper.' : 'Agathe\u2019s pot is on. In the house.'
  if (has('c6.top')) return null
  if (has('c6.half')) return map === 'sawtooth.hairpin' ? (has('c6-kidlet.won') ? 'The rest of the Sawtooth, up from the bend.' : 'The rest of the Sawtooth, up from the bend. The goat kid on the rocks first, if your pets want it.') : 'Up the Sawtooth, past the hairpin.'
  if (map === 'sawtooth.road') return 'Up the Sawtooth. The switchbacks start past the waystone.'
  return 'The Sawtooth road, out of the east end of town.'
}

/** Chapter 5's lines: the dogs, the bridge, the ditch, the counting house, the inn. */
function chapterFive(has: (f: string) => boolean, map?: string): string | null {
  if (has('c5.done')) return 'That\u2019s Chapter 5. The Sawtooth road goes east out of town, when the next chapter\u2019s built.'
  if (has('c5.stew')) return 'Bed. The one in the back corner of the Toll Gate.'
  if (has('c5.ledgers')) return map === 'bramblecross.inn' ? 'Wenna\u2019s behind the counter. Fell\u2019s paying.' : 'The Toll Gate, at the east end of the street. Fell\u2019s paying.'
  // once the Valley ledger has shown the page cut out, what's left is what else the shelves can tell him
  const what = has('c5.shelf.valley') ? 'The Lowfield page is cut out. What else do the ledgers say?' : 'The Lowfield page.'
  if (has('c5.shelf.n3')) return `${what} One shelf of ledgers left.`
  if (has('c5.shelf.n2')) return `${what} Two shelves of ledgers left.`
  if (has('c5.shelf.n1')) return `${what} Three shelves of ledgers left.`
  if (has('c5.fell')) return 'The Lowfield page. Four shelves of ledgers along the back wall.'
  if (has('gristle')) return map === 'bramblecross.counting' ? 'Tobin Fell, at his desk.' : 'The counting house, on the street above the square. The Family keeps its books there.'
  if (has('c5.unclipped')) return 'Back up the river road to Bramblecross.'
  if (has('c5-brannock.won')) return null
  if (has('c5-toll-dogs.won')) return 'Brannock is on the bridge.'
  return 'Brannock\u2019s on the bridge at Bramblecross. His dogs are on the road.'
}

/** The light outdoors: the evenings go gold, midsummer and Hester's night are dark. */
export function timeOfDay(flags: Flags): 'day' | 'dusk' | 'night' {
  const has = (f: string) => flags.has(f)
  if (has('night')) return 'night'
  if (has('dusk')) return 'dusk'
  // the evening Loin goes to the Toll Gate
  if (has('c5.ledgers') && !has('c5.done')) return 'dusk'
  // the evening on the Sawtooth: supper, then the hairpin in the dark (the scripts set dusk and night themselves)
  // the first evening: home from Bramblecross, supper, then bed
  if (has('c1.slice') && !has('c2')) return 'dusk'
  // the evening before the Fair: both of Chapter 2's afternoons done, the stalls going up on the green (the window says so)
  if (has('c2-badger.won') && has('c2-hester.done') && !has('c3')) return 'dusk'
  return 'day'
}

/* ---------- what was ridden ---------- */

const RIDDEN = 'ridden:'
const FURY = 'fury:'
const ROAD = 'road:'

const counted = (flags: Flags, prefix: string): number | null => {
  for (const f of flags) if (f.startsWith(prefix)) return Number(f.slice(prefix.length)) || 0
  return null
}

/** Seconds ridden in the story so far (rides, and Loin's asks in his fights), or null for a save from before it was kept. */
export const riddenSeconds = (flags: Flags): number | null => counted(flags, RIDDEN)

/** Seconds ridden over the Fury line on the road out. */
export const furySeconds = (flags: Flags): number => counted(flags, FURY) ?? 0

/** The flags with how long the road out was ridden, for the end card. */
export function withRoadOut(flags: Flags, seconds: number): Set<string> {
  const out = new Set([...flags].filter((f) => !f.startsWith(ROAD)))
  out.add(`${ROAD}${Math.round(seconds)}`)
  return out
}

/** A save from before the minutes were kept: each ride it has done, as written. */
const asWritten = (flags: Flags): number => Object.values(RIDES).reduce((a, r) => a + (flags.has(r.flag) ? r.minutes * 60 : 0), 0)

/** The flags with `seconds` more ridden (and `fury` more seconds of it angry). */
export function withRidden(flags: Flags, seconds: number, fury = 0): Set<string> {
  const out = new Set([...flags].filter((f) => !f.startsWith(RIDDEN) && !(fury > 0 && f.startsWith(FURY))))
  out.add(`${RIDDEN}${Math.round((riddenSeconds(flags) ?? asWritten(flags)) + Math.max(0, seconds))}`)
  if (fury > 0) out.add(`${FURY}${Math.round(furySeconds(flags) + fury)}`)
  return out
}

/** Where Loin is, as a flag his companion's talk can hold to: `at:<map id>`, and `at:sawtooth.top` on Agathe's farm or in her kitchen. */
const AT_TOP = 'at:sawtooth.top'
export function withPlace(flags: Flags, map: string): Set<string> {
  const out = new Set(flags)
  out.add(`at:${map}`)
  if (map === 'sawtooth.farm' || map === 'sawtooth.house') out.add(AT_TOP)
  return out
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
  // from the tenth day she won't get off the bike's handlebars (chapter4.ts draws her there)
  // (film round 8: not while the short version's line has her up on the last hook in the barn)
  { id: 'pip.after', who: 'pip', when: ['c4.dawn', '!c4.road', '!c4.ny.3', '!c4.pip.hook'], talk: [{ script: 'c4.pip' }] },
  // Act II: Gristle a length behind once he's chosen to come; Pip until then (she rides on Loin's shoulder after that)
  { id: 'gristle.with', who: 'gristle', when: ['gristle'], talk: [{ when: ['c9.done'], script: 'c9.gristle.with.done' }, { when: ['c9.morning', 'at:bridgewater.square'], script: 'c9.gristle.with.race' }, { when: ['c9', 'at:bridgewater.billet'], script: 'c9.gristle.with.billet' }, { when: ['c9', 'at:bridgewater.east'], script: 'c9.gristle.with.east' }, { when: ['c9', 'at:bridgewater.square'], script: 'c9.gristle.with' }, { when: ['c8.done', 'at:pan.flats'], script: 'c8.gristle.with.done' }, { when: ['c8.done', 'at:heath.camp'], script: 'c8.gristle.with.done' }, { when: ['c8.done', 'at:heath.road'], script: 'c8.gristle.with.done' }, { when: ['c8.pan', 'at:pan.flats'], script: 'c8.gristle.with.pan' }, { when: ['c8.isolde', 'at:heath.camp'], script: 'c8.gristle.with.camp' }, { when: ['c8', '!c8-heath.won', 'at:heath.road'], script: 'c8.gristle.with' }, { when: ['c8', 'at:heath.road'], script: 'c8.gristle.with.heath' }, { when: ['c8.isolde', 'at:gloamwood.edge'], script: 'c8.gristle.with.edge' }, { when: ['c7.done', 'at:gloamwood.edge'], script: 'c7.gristle.with.done' }, { when: ['c7.done', 'at:gloamwood.gate'], script: 'c7.gristle.with.done.gate' }, { when: ['c7.shadow', 'at:gloamwood.edge'], script: 'c7.gristle.with.edge' }, { when: ['c7.through', 'at:gloamwood.edge'], script: 'c7.gristle.with.edge' }, { when: ['c7.in', '!c7-ambush.won', 'at:gloamwood.clearing'], script: 'c7.gristle.with.rider' }, { when: ['c7.in', 'at:gloamwood.clearing'], script: 'c7.gristle.with.wood' }, { when: ['c7', 'at:gloamwood.gate'], script: 'c7.gristle.with' }, { when: ['c7.done', 'at:sawtooth.road'], script: 'c7.gristle.with.done.west' }, { when: ['c7.done', 'at:bramblecross.town'], script: 'c7.gristle.with.done.west' }, { when: ['c6.done', 'at:sawtooth.house'], script: 'c6.gristle.with.done.house' }, { when: ['c6.done', AT_TOP], script: 'c6.gristle.with.done.top' }, { when: ['c6.done', 'at:sawtooth.hairpin'], script: 'c6.gristle.with.done.hairpin' }, { when: ['c6.done', 'at:sawtooth.road'], script: 'c6.gristle.with.done' }, { when: ['c6.done', 'at:bramblecross.town'], script: 'c6.gristle.with.done' }, { when: ['c6.done'], script: 'c6.gristle.with.done.in' }, { when: ['c6.morning', AT_TOP], script: 'c6.gristle.with.morning' }, { when: ['c6.crosses', AT_TOP], script: 'c6.gristle.with.night' }, { when: ['c6.top', 'at:sawtooth.house'], script: 'c6.gristle.with.house' }, { when: ['c6.top', AT_TOP], script: 'c6.gristle.with.farm' }, { when: ['c6', 'at:sawtooth.hairpin', '!c6-kidlet.won', '!c6.supper'], script: 'c6.gristle.with.kidlet' }, { when: ['c6', 'at:sawtooth.hairpin'], script: 'c6.gristle.with.hairpin' }, { when: ['c6', 'at:sawtooth.road'], script: 'c6.gristle.with' }, { when: ['c6', 'at:bramblecross.town'], script: 'c6.gristle.with.town' }, { when: ['c6'], script: 'c6.gristle.with.in' }, { when: ['c5.done'], script: 'c5.gristle.with.morning' }, { when: ['c5.stew'], script: 'c5.gristle.with.stew' }, { when: ['c5.ledgers'], script: 'c5.gristle.with.after' }, { when: ['c5.gristle.with.1'], script: 'c5.gristle.with.again' }, { script: 'c5.gristle.with' }] },
  { id: 'pip.act2', who: 'pip', when: ['c5', '!gristle'], talk: [{ when: ['c5-brannock.won'], script: 'c5.pip.after' }, { script: 'c5.pip' }] },
]

export function companionNow(flags: Flags): Companion | null {
  return COMPANIONS.find((c) => holds(flags, c.when)) ?? null
}

/** The end of Act I: the minutes ridden (whole), the roads taken, and the Fury the road out built. */
export function actOneSummary(flags: Flags): { minutes: number; lines: string[]; fury: number } {
  const has = (f: string) => flags.has(f)
  // what was really ridden; a save from before that was kept counts each ride once, as written
  const secs = riddenSeconds(flags) ?? asWritten(flags)
  const lines: string[] = []
  lines.push(has('c1.haul.steady') ? 'The market haul: the hills ridden steady.' : 'The market haul: Barnaby said nothing up the last hill.')
  if (has('c1.gristle.touched')) lines.push('Gristle: you held out a hand. He let you.')
  if (has('c1.pear.shared')) lines.push('Ned\u2019s pear: the bigger half saved for Barnaby.')
  else if (has('c1.pear.eaten')) lines.push('Ned\u2019s pear: eaten. Marjoram knew.')
  lines.push(has('c1.beans') ? (has('c1.beans.fast') ? 'The far rows: six runs, and Tusker counted.' : has('c1.beans.over') ? 'The far rows: the crate nearly off, four times.' : 'The far rows: six runs, two of them walks.') : 'The far rows: not picked.')
  lines.push(has('c1.loop') ? (has('c1.loop.easy') ? 'The evening loop: easy, with Barnaby.' : has('c1.loop.under') ? 'The evening loop: a walk, not a loop.' : 'The evening loop: racing the hedge.') : 'The evening loop: not ridden.')
  lines.push(has('c2.lane.steady') ? 'The lane: into the hedge, smoothly.' : has('c2.lane.under') ? 'The lane: into the hedge, slowly.' : 'The lane: into the hedge.')
  lines.push(has('c2.road') ? (has('c2.road.unseen') ? 'The collector: followed, never seen.' : has('c2.road.under') ? 'The collector: followed, and lost.' : 'The collector: followed, and seen.') : 'The collector: let go.')
  if (has('c2.hester.let')) lines.push('Hester\u2019s sixth: given to her.')
  else if (has('c2.hester.beaten')) lines.push('Hester\u2019s sixth: taken. Her chain slipped.')
  else lines.push('Hester\u2019s race: six out of six, to her.')
  if (has('c2-badger.won')) lines.push('The badger: Pip learned what it\u2019s for. The field mouse moved in.')
  lines.push(!has('c3.coyle') ? 'Coyle\u2019s tricycle: not ridden.'
    : has('c3.coyle.steady') ? (has('c3.coyle.ahead') ? 'Coyle\u2019s tricycle: ahead once. He let it go.' : 'Coyle\u2019s tricycle: never once ahead of him.')
      : has('c3.coyle.mixed') ? 'Coyle\u2019s tricycle: ahead of him, then behind him.'
        : `Coyle\u2019s tricycle: ${has('c3.coyle.over') ? 'ahead of' : 'behind'} him${timesWords(flags, has('c3.coyle.over') ? 'c3.coyle.ahead' : 'c3.coyle.behind')}`)
  lines.push(has('c3-fair.p1.won') ? 'The sheepdog trial: Bracken rolled over.' : 'The sheepdog trial: Bracken sat on your pets.')
  lines.push(has('c3.with.hester') ? 'The long hill: over the top with Hester.' : has('c3.attack') ? 'The long hill: after Hester. She went again.' : 'The long hill: you let Hester go.')
  lines.push(has('c3-fair.close') ? 'The last kilometre: a length behind Barnaby.' : has('c3-fair.dropped') ? 'The last kilometre: head on the bars.' : 'The last kilometre: a few lengths behind Barnaby.')
  if (has('c4.jumper')) lines.push('Midsummer: you put a proper jumper on.')
  const road = counted(flags, ROAD)
  if (has('c4.road')) lines.push(road !== null ? `The road out: ${Math.max(1, Math.round(road / 60))} minutes. Pip went with you.` : 'The road out: Pip went with you.')
  return { minutes: Math.round(secs / 60), lines, fury: furySeconds(flags) }
}

/** How often, for the end card: ` on the flat. Twice.`, ` the whole way round.` (an old save without the count: on the flat). */
function timesWords(flags: Flags, prefix: string): string {
  if (flags.has(`${prefix}.all`)) return ' the whole way round.'
  if (flags.has(`${prefix}.once`)) return ' on the flat. Once.'
  if (flags.has(`${prefix}.twice`)) return ' on the flat. Twice.'
  if (flags.has(`${prefix}.often`)) return ' on the flat, again and again.'
  return ' on the flat.'
}
