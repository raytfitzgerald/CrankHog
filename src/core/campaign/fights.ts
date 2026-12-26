// Every fight in the campaign, in story order (the draft:
// crankhog.app/draftwork/pet-battles/campaign/). Kinds:
// - beast: your team of three against animals, off the bike, on banked charges
//   (one on a road ride is fought after it, within 24 hours);
// - man: Loin against a person, live on the bike, set from the rider's FTP;
// - boss: a beast phase, then a man phase, with the beasts left standing
//   joining the man phase (boss.ts);
// - wild: a beast that can be caught;
// - set: Loin against the road, a ride with a pass line, no opponent;
// - scripted: can't be won; how far the rider got is kept.
// Ids are kept in saves: never rename one.

import type { BattleType } from '../battles/types'

export type FightKind = 'beast' | 'man' | 'boss' | 'wild' | 'set' | 'scripted'

export interface Beast {
  readonly name: string
  readonly type: BattleType
  readonly level: number
  /** A type whose strikes glance off it (battles' GLANCE): Gristle's hide against spinners. */
  readonly glances?: BattleType
  /** The level its card shows, when its numbers are those of a higher one (Chapter 6 round 3: the kidlet is hard by its type, not its age). */
  readonly shown?: number
  /** Legs on top of its level's, and a share off its Punch (Chapter 6 round 3: the kidlet lasts longer and hits a little softer). */
  readonly extraLegs?: number
  readonly softer?: number
  /** Its moves, when they aren't its type's usual three (Chapter 7 round 3: the owlet's quick, not the lamp moth's twin). */
  readonly moves?: readonly string[]
}

export interface Man {
  readonly name: string
  /** His Legs, in the points Loin's moves hit for. Null when the fight can't be won. */
  readonly legs: number | null
  /** 1 to 10. */
  readonly grade: number
  /** Training load of the ride as written, roughly. */
  readonly tss?: number
  /** How he's named mid-sentence when the name is no name ("the door guard"); else his name. */
  readonly called?: string
}

export interface Fight {
  readonly id: string
  readonly chapter: number
  readonly kind: FightKind
  readonly name: string
  readonly beasts?: readonly Beast[]
  readonly man?: Man
  /** Pets that join (by story id) when it's won. */
  readonly joins?: readonly string[]
  readonly sideQuest?: boolean
  /** A boss's pet phase, on the fight screen's banner, when it isn't the man's fight (Gristle, then Brannock). */
  readonly beastsName?: string
}

const b = (name: string, type: BattleType, level: number): Beast => ({ name, type, level })
const pair = (name: string, type: BattleType, level: number, type2: BattleType = type): Beast[] => [b(`${name} 1`, type, level), b(`${name} 2`, type2, level)]

export const FIGHTS: readonly Fight[] = [
  // Act I
  { id: 'c1-fox', chapter: 1, kind: 'beast', name: 'The fox in the hen house', beasts: [b('Fox', 'sprint', 3)] },
  { id: 'c1-beans', chapter: 1, kind: 'set', name: 'The bean field' },
  { id: 'c2-badger', chapter: 2, kind: 'beast', name: 'The badger on the lane', beasts: [b('Badger', 'climb', 5)], joins: ['mouse'] },
  { id: 'c2-lane', chapter: 2, kind: 'set', name: 'The lane' },
  { id: 'c2-hester', chapter: 2, kind: 'man', name: "Hester's race to the bridge", man: { name: 'Hester', legs: 330, grade: 1 } },
  { id: 'c3-coyle', chapter: 3, kind: 'set', name: "Coyle's tricycle", sideQuest: true },
  { id: 'c3-fair', chapter: 3, kind: 'boss', name: 'The Lowfield Fair', beasts: [b('Bracken', 'spin', 10)], man: { name: 'Barnaby', legs: null, grade: 2, tss: 55 } },
  { id: 'c4-road-out', chapter: 4, kind: 'set', name: 'The road out' },
  // Act II
  { id: 'c5-toll-riders', chapter: 5, kind: 'man', name: 'Toll-riders on the bridge', man: { name: 'Family toll-rider', legs: 80, grade: 1, called: 'a Family toll-rider' } },
  { id: 'c5-toll-dogs', chapter: 5, kind: 'beast', name: 'Toll dogs', beasts: pair('Yard dog', 'sprint', 8) },
  // Gristle on the bridge, four years on a chain and fed on scraps: beaten by Push on (Diesel), never by spinning at him
  // (a spinner glances off his hide)
  { id: 'c5-brannock', chapter: 5, kind: 'boss', name: 'Brannock on the bridge', beastsName: 'Gristle on the bridge', beasts: [{ ...b('Gristle', 'climb', 8), glances: 'spin' }], man: { name: 'Brannock', legs: 240, grade: 2, tss: 45 } },
  { id: 'c5-counting-house', chapter: 5, kind: 'man', name: 'The counting house', man: { name: 'Door guard', legs: 110, grade: 1, called: 'the door guard' } },
  // (Chapter 6 round 2) a spinner glances right off its hard little head: Pip and the mouse sent at it one after the
  // other (Z mashed) lose it; Gristle on it, saving his Grit for the big moves, wins it
  { id: 'c6-kidlet', chapter: 6, kind: 'wild', name: 'Kidlet on the switchbacks', beasts: [{ ...b('Kidlet', 'climb', 19), glances: 'spin', shown: 14, extraLegs: 20, softer: 0.15 }] },
  { id: 'c6-climb', chapter: 6, kind: 'set', name: 'The climb up' },
  { id: 'c6-agathe', chapter: 6, kind: 'boss', name: 'Mother Agathe', beasts: [b('Bell', 'climb', 15), b('Moss', 'diesel', 15)], man: { name: 'Mother Agathe', legs: 320, grade: 4, tss: 55 } },
  { id: 'c7-ambush', chapter: 7, kind: 'man', name: 'The rider with no light', man: { name: 'The night rider', legs: 160, grade: 3, called: 'the night rider' } },
  { id: 'c7-hootlet', chapter: 7, kind: 'wild', name: 'The owlet', beasts: [{ ...b('Owlet', 'spin', 20), moves: ['spin-up', 'whirl', 'cyclone'] }] },
  { id: 'c7-moth', chapter: 7, kind: 'beast', name: 'The lamp moth', beasts: [b('Lamp moth', 'spin', 21)], joins: ['moth'] },
  { id: 'c7-shadow', chapter: 7, kind: 'scripted', name: 'The Hogfather, shadow', man: { name: 'The Hogfather', legs: null, grade: 3 } },
  { id: 'c7-sable', chapter: 7, kind: 'boss', name: 'Sable', beasts: pair('Barn owl', 'spin', 22), man: { name: 'Sable', legs: 300, grade: 4, tss: 60 } },
  { id: 'c8-heath', chapter: 8, kind: 'man', name: 'The heath hold-up', man: { name: 'Family rider', legs: 235, grade: 3 } },
  // (optional) Wren's bet at the road company's camp: loop gate to the fire, a standing start, washing-up for a week
  { id: 'c8-wren', chapter: 8, kind: 'man', name: 'Wren\u2019s bet', man: { name: 'Wren', legs: 180, grade: 4 } },
  // (Chapter 8 round 1) slow and stubborn, and a spinner's strikes skate off its claws as off Gristle's hide: Gristle on
  // it wins it; spinners sent at it one after another, or the top move every round, lose it
  { id: 'c8-crab', chapter: 8, kind: 'wild', name: 'The salt crab', beasts: [{ ...b('Salt crab', 'climb', 17), glances: 'spin', extraLegs: 10, softer: -0.2 }] },
  { id: 'c8-twins', chapter: 8, kind: 'boss', name: 'The Dacre twins', beasts: [b('Ivo\u2019s lurcher', 'sprint', 16), b('Squall', 'sprint', 16)], man: { name: 'Fenn Dacre', legs: 280, grade: 4, tss: 45 }, joins: ['squall'] },
  // (Chapter 9) the banner painter's gull, off the rail: optional, a level each
  { id: 'c9-gulls', chapter: 9, kind: 'wild', name: 'The bridge gull', beasts: [b('Bridge gull', 'spin', 18)] },
  { id: 'c9-vey', chapter: 9, kind: 'boss', name: 'Baron Lucan Vey', beasts: [b('Pride', 'diesel', 22), b('Vanity', 'spin', 22)], man: { name: 'Baron Lucan Vey', legs: 260, grade: 5, tss: 85 } },
  // Act III
  { id: 'c10-fans', chapter: 10, kind: 'man', name: 'Fans on the road', man: { name: 'A fan', legs: 90, grade: 2 } },
  { id: 'c11-raid', chapter: 11, kind: 'set', name: 'The dawn raid' },
  { id: 'c11-dogs', chapter: 11, kind: 'beast', name: 'The counting house dogs', beasts: [b('Yard dog', 'sprint', 22), b('Yard dog', 'sprint', 22), b('Yard dog', 'sprint', 22)] },
  { id: 'c12-agathe-dogs', chapter: 12, kind: 'beast', name: "Agathe's dogs, feral", beasts: [b('Bell', 'climb', 15), b('Moss', 'diesel', 15)] },
  { id: 'c12-quartermaster', chapter: 12, kind: 'man', name: "The quartermaster's men", man: { name: "Quartermaster's guard", legs: 200, grade: 3 } },
  { id: 'c12-sawtooth', chapter: 12, kind: 'set', name: 'The Sawtooth, again' },
  { id: 'c13-duel', chapter: 13, kind: 'boss', name: 'The Hogfather, the duel', beasts: [b('Black lurcher', 'sprint', 26), b('Black lurcher', 'climb', 26)], man: { name: 'The Hogfather', legs: null, grade: 6, tss: 85 } },
  { id: 'c14-hounds', chapter: 14, kind: 'beast', name: 'Warden war-hounds', beasts: [b('War-hound', 'sprint', 28), b('War-hound', 'climb', 28), b('War-hound', 'diesel', 28)] },
  { id: 'c14-column', chapter: 14, kind: 'scripted', name: 'The Warden column', man: { name: 'The Warden column', legs: null, grade: 6, tss: 60 } },
  // Act IV: no team
  { id: 'c15-marsh', chapter: 15, kind: 'set', name: 'Halden to the marsh' },
  { id: 'c16-tide', chapter: 16, kind: 'set', name: 'The tide', joins: ['gosling'] },
  { id: 'c17-storm', chapter: 17, kind: 'set', name: 'The storm ride' },
  // Act V
  { id: 'c18-rats', chapter: 18, kind: 'beast', name: 'Scrapyard rats', beasts: [b('Rat', 'spin', 27), b('Rat', 'spin', 27), b('Rat', 'spin', 27)] },
  { id: 'c18-patrol', chapter: 18, kind: 'man', name: 'Warden patrol', man: { name: 'Bridgewater Warden', legs: 150, grade: 3 } },
  { id: 'c19-perimeter', chapter: 19, kind: 'set', name: 'The perimeter road', joins: ['gristle'] },
  { id: 'c19-mastiffs', chapter: 19, kind: 'beast', name: "The kennel master's mastiffs", beasts: pair('Mastiff', 'climb', 31) },
  { id: 'c20-drain', chapter: 20, kind: 'set', name: 'Courthouse drain' },
  { id: 'c20-rats', chapter: 20, kind: 'beast', name: 'Drain rats', beasts: [b('Rat', 'spin', 30), b('Rat', 'spin', 30), b('Rat', 'spin', 30)] },
  { id: 'c21-gaol', chapter: 21, kind: 'man', name: 'Sawtooth gaol', man: { name: 'Gaoler', legs: 240, grade: 4 } },
  { id: 'c21-hootspin', chapter: 21, kind: 'wild', name: 'Gloamwood without the moths', beasts: [b('Hootspin', 'spin', 32)] },
  { id: 'c21-vey', chapter: 21, kind: 'boss', name: 'Vey, the rematch', beasts: [b('Pride', 'diesel', 35), b('Vanity', 'diesel', 35)], man: { name: 'Baron Lucan Vey', legs: 560, grade: 7, tss: 95 } },
  { id: 'c22-leopard', chapter: 22, kind: 'wild', name: 'Snow line leopard', beasts: [b('Snow Line Leopard', 'climb', 35)] },
  { id: 'c22-spine', chapter: 22, kind: 'set', name: 'The Spine' },
  // Act VI
  { id: 'c23-hogfather', chapter: 23, kind: 'boss', name: 'The Hogfather', beasts: [b('Black lurcher', 'sprint', 35), b('Black lurcher', 'climb', 35), b('Bracken', 'spin', 40)], man: { name: 'The Hogfather', legs: 700, grade: 9, tss: 115 } },
  { id: 'c24-descent', chapter: 24, kind: 'set', name: "Barnaby's descent" },
  { id: 'c26-wardens', chapter: 26, kind: 'man', name: 'Wardens on every leg', man: { name: 'Warden rider', legs: 150, grade: 4 } },
  { id: 'c26-merrow', chapter: 26, kind: 'boss', name: 'Warden-General Merrow', beasts: [b('Hawk', 'sprint', 37), b('Hawk', 'sprint', 37), b('Hawk', 'sprint', 37)], man: { name: 'Aldous Merrow', legs: 800, grade: 10, tss: 100 } },
]

export const fightById = (id: string): Fight | undefined => FIGHTS.find((f) => f.id === id)
export const fightsIn = (chapter: number): Fight[] => FIGHTS.filter((f) => f.chapter === chapter)

/**
 * Where a fight menu's cursor opens: on the move it was on last time, by name, when that can be used now; else the
 * nearest one that can (the one above on a tie); else the top.
 */
export function menuCursor(opts: readonly { readonly label: string; readonly ok: boolean }[], picked: string | null): number {
  const at = picked === null ? -1 : opts.findIndex((o) => o.label === picked)
  if (at < 0) return 0
  if (opts[at]!.ok) return at
  for (let d = 1; d < opts.length; d++) {
    if (at - d >= 0 && opts[at - d]!.ok) return at - d
    if (at + d < opts.length && opts[at + d]!.ok) return at + d
  }
  return 0
}
