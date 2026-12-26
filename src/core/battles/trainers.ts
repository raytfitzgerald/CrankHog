// Trainers in the town (the hub): riders out with their pets, up for a friendly bout. A practice fight is played by
// the same rules as a gym (the trainer's turns are wild pets' rules, `wildTurn`), at the rider's own team's level,
// with nothing to lose: no charges spent and nobody tired after, and a little XP for a win (earn-xp.ts). The road guards
// (GUARDS) fight at a fixed level and open the road on past them once beaten. Ids are kept: never rename.

import { newBout, petForBout, type Bout, type BoutEvent, type BoutPet } from './bout'
import { wildTurn } from './catching'
import { turnProblem, type TeamPick, type Turn } from './match'
import { GEL_TURN, gelProblem, playFight } from './items'
import { grownAs } from './evolve'
import { petDef } from './pets'
import { clampLevel } from './stats'
import { GYMS } from './gyms'

export interface Trainer {
  readonly id: string
  readonly name: string
  /** Three pets by kind. */
  readonly team: readonly [string, string, string]
  /** Levels over (or under) the rider's team's average. */
  readonly over: number
  /** A road guard's fixed level: their team is this strong whoever comes, and the road past them opens once beaten. */
  readonly level?: number
  /** Their arena. */
  readonly arena: string
  /** What they say before. */
  readonly says: string
  /** What they say after, won or lost. */
  readonly won: string
  readonly lost: string
  /** A gym trainer's gym (GYM_TRAINERS): they stand between its door and its leader. */
  readonly gym?: string
}

export const TRAINERS: readonly Trainer[] = [
  {
    id: 'tr.kit',
    name: 'Kit',
    team: ['pet.pigeon', 'pet.dog', 'pet.pigeon'],
    over: -3,
    arena: 'pen',
    says: 'I only do short ones. Sprint, sprint, home.',
    won: 'Told you. Short.',
    lost: 'Fine. Longer next time.',
  },
  {
    id: 'tr.moss',
    name: 'Moss',
    team: ['pet.crab', 'pet.ducks', 'pet.crab'],
    over: -1,
    arena: 'reef',
    says: 'Crabs don’t go round. They go through.',
    won: 'Through.',
    lost: 'Round, then. Noted.',
  },
  {
    id: 'tr.vee',
    name: 'Vee',
    team: ['pet.drone', 'pet.pigeon', 'pet.ufo'],
    over: 0,
    arena: 'neon',
    says: 'Smile. The drone’s filming.',
    won: 'Got that from three angles.',
    lost: 'Deleting that one.',
  },
  {
    id: 'tr.gus',
    name: 'Gus',
    team: ['pet.ducks', 'pet.ghost', 'pet.ducks'],
    over: 1,
    arena: 'forest',
    says: 'Steady does it. Always has.',
    won: 'Steady.',
    lost: 'Too steady. Happens.',
  },
  {
    id: 'tr.ash',
    name: 'Ash',
    team: ['pet.goose', 'pet.geese', 'pet.dog'],
    over: 3,
    arena: 'velodrome',
    says: 'The geese have had a long day. Good luck.',
    won: 'HONK.',
    lost: 'They’ll be talking about this all week.',
  }, // out on the roads between the towns (December 2026: a far bigger town), harder the further out
  {
    id: 'tr.pip',
    name: 'Pip',
    team: ['pet.pigeon', 'pet.pigeon', 'pet.pigeon'],
    over: -2,
    arena: 'pen',
    says: 'Three pigeons. Same pigeon? You’ll never know.',
    won: 'Coo.',
    lost: 'They flew off anyway.',
  },
  {
    id: 'tr.dell',
    name: 'Dell',
    team: ['pet.dog', 'pet.crab', 'pet.dog'],
    over: -1,
    arena: 'canyon',
    says: 'Just got my first clipless pedals. Fell over twice getting here.',
    won: 'Three times now. Worth it.',
    lost: 'Four times. Not worth it.',
  },
  {
    id: 'tr.juno',
    name: 'Juno',
    team: ['pet.goose', 'pet.pigeon', 'pet.goose'],
    over: 0,
    arena: 'velodrome',
    says: 'I do Spoke Lane every morning. Every single morning.',
    won: 'Every morning, that’s why.',
    lost: 'Tomorrow morning, then.',
  },
  {
    id: 'tr.hollis',
    name: 'Hollis',
    team: ['pet.ducks', 'pet.crab', 'pet.ducks'],
    over: 1,
    arena: 'reef',
    says: 'Ducks float. Crabs sink. Between them they cover it.',
    won: 'Covered.',
    lost: 'Something in the middle got me.',
  },
  {
    id: 'tr.marlo',
    name: 'Marlo',
    team: ['pet.crab', 'pet.crab', 'pet.ghost'],
    over: 1,
    arena: 'reef',
    says: 'Mind the nets. And the crabs. Mostly the crabs.',
    won: 'Told you about the crabs.',
    lost: 'The crabs forgive you. I don’t.',
  },
  {
    id: 'tr.sunny',
    name: 'Sunny',
    team: ['pet.drone', 'pet.dog', 'pet.pigeon'],
    over: 2,
    arena: 'neon',
    says: 'My power meter says I’m on fire today.',
    won: 'Meter was right.',
    lost: 'Recalibrating.',
  },
  {
    id: 'tr.bram',
    name: 'Bram',
    team: ['pet.ghost', 'pet.ducks', 'pet.ghost'],
    over: 2,
    arena: 'forest',
    says: 'The pines go on for ever up here. So do I.',
    won: 'For ever.',
    lost: 'Well. Nearly for ever.',
  },
  {
    id: 'tr.tess',
    name: 'Tess',
    team: ['pet.hatchling', 'pet.crab', 'pet.drake'],
    over: 3,
    arena: 'volcano',
    says: 'Climbed this pass eleven times this week. You?',
    won: 'Twelve.',
    lost: 'I’ll do it again to forget that.',
  },
  {
    id: 'tr.cole',
    name: 'Cole',
    team: ['pet.ufo', 'pet.drone', 'pet.ufo'],
    over: 3,
    arena: 'neon',
    says: 'They’re not lights in the sky. They’re mine.',
    won: 'Beamed up.',
    lost: 'Back to the mothership.',
  },
  {
    id: 'tr.fern',
    name: 'Fern',
    team: ['pet.geese', 'pet.goose', 'pet.dog'],
    over: 4,
    arena: 'ice',
    says: 'Out on the salt you can see a goose coming for miles. Doesn’t help.',
    won: 'Didn’t help, did it.',
    lost: 'The geese are furious with me.',
  },
  {
    id: 'tr.rowan',
    name: 'Rowan',
    team: ['pet.drake', 'pet.ghost', 'pet.drake'],
    over: 5,
    arena: 'summit',
    says: 'The Warden sent me down to see who’s coming. You, apparently.',
    won: 'Go home.',
    lost: 'Fine. Go up.',
  },
  {
    id: 'tr.quill',
    name: 'Quill',
    team: ['pet.dragon', 'pet.hatchling', 'pet.drake'],
    over: 6,
    arena: 'summit',
    says: 'Last bend before the top. Nobody gets round it fresh.',
    won: 'Nobody.',
    lost: 'Somebody, then.',
  },
  // Bramble Way and Fernhollow, between Millbrook and the pines (December 2026)
  {
    id: 'tr.hazel',
    name: 'Hazel',
    team: ['pet.twigby', 'pet.bramblefox', 'pet.acornet'],
    over: -1,
    arena: 'forest',
    says: 'I pick blackberries. The brambles pick me back.',
    won: 'Thorns and all.',
    lost: 'Ow. Fair.',
  },
  {
    id: 'tr.tansy',
    name: 'Tansy',
    team: ['pet.peatfrog', 'pet.marshlight', 'pet.mudlet'],
    over: 0,
    arena: 'forest',
    says: 'Mind the bog. Mind me more.',
    won: 'Squelch.',
    lost: 'I’ll dry off.',
  },
  {
    id: 'tr.fennel',
    name: 'Fennel',
    team: ['pet.toadstooltim', 'pet.gloomcap', 'pet.dewweaver'],
    over: 0,
    arena: 'forest',
    says: 'Everything in the hollow glows if you wait long enough.',
    won: 'See? Glowing.',
    lost: 'You dimmed us.',
  },
  {
    id: 'tr.sorrel',
    name: 'Sorrel',
    team: ['pet.stingbriar', 'pet.hootenant', 'pet.barkmoth'],
    over: 1,
    arena: 'forest',
    says: 'My gran planted these ferns. Taller than the houses now.',
    won: 'Gran would be proud.',
    lost: 'Gran would laugh.',
  },
  {
    id: 'tr.marrow',
    name: 'Old Marrow',
    team: ['pet.muddobbin', 'pet.gemback', 'pet.pinemarvin'],
    over: 2,
    arena: 'forest',
    says: 'Eighty years in the hollow. I’ve seen riders like you come and go. Mostly go.',
    won: 'Told you. Go.',
    lost: 'Hm. Stay a while.',
  },
  // the Frostfall and Skyhold, past the Summit
  {
    id: 'tr.halvard',
    name: 'Halvard',
    team: ['pet.avalanchehound', 'pet.glaciersaint', 'pet.corniceram'],
    over: 3,
    arena: 'ice',
    says: 'The wind up here takes a little of you every day. I have very little left.',
    won: 'The wind wins again.',
    lost: 'Take some of mine.',
  },
  {
    id: 'tr.sigrun',
    name: 'Sigrun',
    team: ['pet.stalagmaw', 'pet.whiteout', 'pet.cliffdrake'],
    over: 3,
    arena: 'ice',
    says: 'I came up for the view in 1987. Still waiting for the cloud to lift.',
    won: 'Still cloudy.',
    lost: 'Huh. A break in it.',
  },
  {
    id: 'tr.vesper',
    name: 'Vesper',
    team: ['pet.obsidiancondor', 'pet.prismarch', 'pet.thornmonarch'],
    over: 4,
    arena: 'summit',
    says: 'Above the clouds there are only two kinds of rider. Fast, and walking down.',
    won: 'Start walking.',
    lost: 'Fast, then.',
  },
  {
    id: 'tr.aldous',
    name: 'Aldous',
    team: ['pet.landslip', 'pet.tunnelregent', 'pet.glaciersaint'],
    over: 5,
    arena: 'summit',
    says: 'I held the Warden’s badge before the Warden did. Show me why it’s yours now.',
    won: 'It isn’t, yet.',
    lost: 'It’s yours. Keep it polished.',
  },
  // Saltmarsh Quay's new streets (25 December 2026)
  {
    id: 'tr.brin',
    name: 'Stevedore Brin',
    team: ['pet.bollardcrab', 'pet.tugling', 'pet.crab'],
    over: 0,
    arena: 'reef',
    says: 'I lift crates all day. Your Hoggeymon are lighter than crates.',
    won: 'Stacked.',
    lost: 'Heavier than they look, yours.',
  },
  {
    id: 'tr.oona',
    name: 'Oona',
    team: ['pet.skimray', 'pet.puddlepenguin', 'pet.kelpony'],
    over: 1,
    arena: 'reef',
    says: 'The shipwright says I can have the next boat if I win ten in a row. This is number one.',
    won: 'Number one.',
    lost: 'Back to zero. Again.',
  },
  {
    id: 'tr.pell',
    name: 'Old Pell',
    team: ['pet.peatfrog', 'pet.bogmidge', 'pet.marshlight'],
    over: -1,
    arena: 'forest',
    says: 'I’ve walked that marsh every morning for sixty years. The things in it know me.',
    won: 'The marsh knows.',
    lost: 'Hm. The marsh knows you now too.',
  },
]

/**
 * The road guards (Ray, 24 December 2026): one at the way out of each part of the world, at a fixed level, so a rider
 * goes further as their pets get good enough to beat them. Beaten once, the road stays open (kv `battles.guards`).
 */
export const GUARDS: readonly Trainer[] = [
  guardOf('tr.guard.millbrook', 'Constable Pratt', 12, ['pet.goose', 'pet.dog', 'pet.ducks'], 'pen', 'Millbrook', 'Rules are rules.', 'Go on then. Mind the geese.'),
  guardOf('tr.guard.gravel', 'Big Lou', 7, ['pet.crab', 'pet.pigeon', 'pet.crab'], 'canyon', 'Gravel Run', 'Gravel eats beginners.', 'Fair enough. The gravel’s all yours.'),
  guardOf('tr.guard.flats', 'Dockmaster Hale', 34, ['pet.drone', 'pet.ducks', 'pet.ufo'], 'reef', 'the Flats Road', 'Paperwork. Come back with better pets.', 'Stamped. Through you go.'),
  guardOf('tr.guard.saltpan', 'Sergeant Ruiz', 45, ['pet.geese', 'pet.drone', 'pet.goose'], 'ice', 'Saltpan', 'Out there it’s flat and fast. You’re neither.', 'All right. Drink water out there.'),
  guardOf('tr.guard.pines', 'Ranger Odile', 28, ['pet.ghost', 'pet.hatchling', 'pet.crab'], 'forest', 'Pinewood Climb', 'The woods aren’t for everyone.', 'The trees will have you. Off you go.'),
  guardOf('tr.guard.crag', 'Old Fitch', 34, ['pet.ghost', 'pet.pinchpress', 'pet.drake'], 'volcano', 'Crag End', 'Crag End is uphill both ways.', 'Hm. Maybe you’ll make it.'),
  guardOf('tr.guard.pass', 'Marshal Ines', 50, ['pet.drake', 'pet.ghost', 'pet.ufo'], 'storm', 'Switchback Pass', 'Thirty-one hairpins. You’d be the thirty-second.', 'The pass is open. Count the bends.'),
  guardOf('tr.guard.peak', 'The Gatekeeper', 58, ['pet.dragon', 'pet.drake', 'pet.ghost'], 'summit', 'the Summit', 'Above here, nobody helps you.', 'Go up. The Warden’s waiting.'),
  guardOf('tr.guard.bramble', 'Keeper Ash', 16, ['pet.bramblefox', 'pet.twigby', 'pet.peatfrog'], 'forest', 'Bramble Way', 'The brambles are mine to keep.', 'Mind the thorns, then.'),
  guardOf('tr.guard.fern', 'Elder Rue', 20, ['pet.dewweaver', 'pet.gloomcap', 'pet.marshlight'], 'forest', 'Fernhollow', 'The hollow keeps to itself.', 'The hollow will have you. Wipe your feet.'),
  guardOf('tr.guard.frost', 'Sentinel Brand', 66, ['pet.whiteout', 'pet.avalanchehound', 'pet.glaciersaint'], 'ice', 'the Frostfall', 'Past the Summit the mountain stops being kind.', 'Go on. Keep moving or freeze.'),
  guardOf('tr.guard.sky', 'The Last Keeper', 74, ['pet.aurorox', 'pet.landslip', 'pet.tunnelregent'], 'summit', 'Skyhold', 'Nobody has walked past me in years.', 'Then you’re the first in years. Go up.'),
]

function guardOf(
  id: string,
  name: string,
  level: number,
  team: readonly [string, string, string],
  arena: string,
  past: string,
  won: string,
  lost: string,
): Trainer {
  return { id, name, team, over: 0, level, arena, says: `Nobody goes on to ${past} until they’ve beaten me. My Hoggeymon are level ${level}.`, won, lost }
}

/**
 * A gym's trainers (Ray, 25 December 2026: "to get to the gym you have to go through some certain battles as well in
 * order to make it to the head guy"): they stand in its rooms between the door and the leader, at six, four and two
 * levels under the leader's, and each shuts the way on until they're beaten, as a road guard does. Beaten once, they
 * stay beaten (kept with the guards in kv `battles.guards`, so their ids start `tr.guard.`, which every version keeps).
 * A rider with the gym's badge already, or in the middle of its fight, walks past them.
 */
export const GYM_TRAINERS: readonly Trainer[] = [
  // the first gym has one, and a gentle one: Nell is level 5
  gymTrainer('gym.yard', 1, 'Farmhand Dob', ['pet.bidotter', 'pet.dandyclock', 'pet.pigeon'], 'canyon', 'Nell says I’m to go easy on new riders. I don’t know how.', 'Back to the bales with you.', 'Fair enough. Nell’s through there. She won’t go easy either.', 3),
  gymTrainer('gym.quay', 1, 'Deckhand Tam', ['pet.sogsprat', 'pet.clampet', 'pet.crab'], 'reef', 'Rook says I mind the loft. I mind it with crabs.', 'Back to coiling rope, you.', 'Fine. Up the ladder. Mind the slipway.'),
  gymTrainer('gym.quay', 2, 'Bosun Cleat', ['pet.bollardcrab', 'pet.tubelessturtle', 'pet.puddlepenguin'], 'reef', 'Nobody gets past the slipway without getting wet.', 'Dripping. As promised.', 'You’re still dry. Rook won’t like that.'),
  gymTrainer('gym.quay', 3, 'Pilot Neve', ['pet.clampet', 'pet.potholefrog', 'pet.bollardcrab'], 'reef', 'I bring every boat in past the wall. You’re a small boat.', 'Back out to sea with you.', 'All right. Rook’s through there. Brace.'),
  gymTrainer('gym.green', 1, 'Gander Gwen', ['pet.larkspurt', 'pet.grassnip', 'pet.goose'], 'velodrome', 'I mind the geese. The geese mind you.', 'Honk. That means go home, in goose.', 'Through you go. Don’t look the big one in the eye.'),
  gymTrainer('gym.green', 2, 'Hedger Hob', ['pet.bramblefox', 'pet.fawnwheel', 'pet.grassnip'], 'velodrome', 'I clip this maze every morning. Most riders are still in it by lunch.', 'Lost again. They always are.', 'You found the way. Took me a year.'),
  gymTrainer('gym.green', 3, 'Sprinter Sal', ['pet.courierchimp', 'pet.larkspurt', 'pet.dog'], 'velodrome', 'Mags beat me to the line nine years in a row. You won’t beat me to it once.', 'Too slow. Mags would have seen that coming.', 'Fine. You’re quick. She’s quicker. Go on.'),
  gymTrainer('gym.mill', 1, 'Sackman Bram', ['pet.balehop', 'pet.muckfoal', 'pet.ducks'], 'scrap', 'I carry sacks. All day. Up and down. You look like a sack.', 'Back on the pile with you.', 'Up the stairs. Mind the flour, it gets everywhere.'),
  gymTrainer('gym.mill', 2, 'Grinder Gil', ['pet.cowpatbeetle', 'pet.strawman', 'pet.balehop'], 'scrap', 'These stones ground flour for a hundred years. They can grind you for an afternoon.', 'Fine as flour, you are.', 'Coarse, but you got through. Up you go.'),
  gymTrainer('gym.mill', 3, 'Wheelwright Ivy', ['pet.hootenant', 'pet.tugling', 'pet.ghost'], 'scrap', 'Every cog in this loft I cut by hand. Every one of them turns slower than me.', 'Round and round you go. Out.', 'You kept turning. Otto’s through the gap, at the far end.'),
  gymTrainer('gym.mast', 1, 'Rigger Sparks', ['pet.spokeworm', 'pet.virtualvole', 'pet.lintling'], 'neon', 'I run every cable up this mast. Iris says I’m to tie you up in them.', 'Down you go, the quick way.', 'All right, up the ladder. Mind the live ones.'),
  gymTrainer('gym.mast', 2, 'Operator Juno', ['pet.metromantis', 'pet.cassettepillar', 'pet.rollerbat'], 'neon', 'Every signal off this headland goes through my deck. Yours stops here.', 'Signal lost. Try again later.', 'You’re coming through loud and clear. One more.'),
  gymTrainer('gym.mast', 3, 'Camera Oz', ['pet.drone', 'pet.cageparrot', 'pet.derdragonfly'], 'neon', 'I film Iris’s fights. Yours is going on the blooper reel.', 'Cut. That’s a wrap. For you.', 'Fine, you’ve got your close-up. She’s up top. Smile.'),
  gymTrainer('gym.flats', 1, 'Windman Kit', ['pet.tumblewheel', 'pet.sunskink', 'pet.geese'], 'ice', 'Wren built this tunnel to ride into a headwind. I stand in it so she has something to pass.', 'Blown away. Mind the door.', 'You held your line. Up to the sail loft.'),
  gymTrainer('gym.flats', 2, 'Sailmaker Ora', ['pet.mirage', 'pet.saltflamingo', 'pet.tumblewheel'], 'ice', 'I stitch every sail on the flats. I can stitch you up too.', 'Torn. I’ll patch you later.', 'Fair winds. One more of us before Wren.'),
  gymTrainer('gym.flats', 3, 'Skipper Dex', ['pet.sunskink', 'pet.constablecactus', 'pet.goose'], 'ice', 'I race the land yachts. They’re faster than you, and they don’t even pedal.', 'Left in the dust. Literally, it’s everywhere.', 'All right. Wren’s up there. Don’t blink.'),
  gymTrainer('gym.quarry', 1, 'Sorter Bede', ['pet.chipshell', 'pet.cartlet', 'pet.potholer'], 'volcano', 'Good stone in the cart, rubbish on the heap. Guess where you’re going.', 'On the heap with you.', 'Good stone after all. Up the ladder to the wall.'),
  gymTrainer('gym.quarry', 2, 'Climber Rhee', ['pet.gemback', 'pet.lampworm', 'pet.minecartmoll'], 'volcano', 'I’ve topped every route on this wall. You’re just a route.', 'Off the wall. Mind the mat.', 'You topped me. One more of us, then the man himself.'),
  gymTrainer('gym.quarry', 3, 'Foreman Gault', ['pet.stalagmaw', 'pet.chipshell', 'pet.gemback'], 'volcano', 'Thirty years in the quarry. You’d be my first rider who didn’t walk.', 'Walk it home, then.', 'Rode it. Brannock’s up top. He’ll have a rock with him.'),
  gymTrainer('gym.peak', 1, 'Guide Fell', ['pet.ptarmageddon', 'pet.drifter', 'pet.coldsnap'], 'summit', 'I bring riders up the last mile. Most of them I carry.', 'Down you go. Mind the ice.', 'You walked it. Up the ladder to the bunks.', 57),
  gymTrainer('gym.peak', 2, 'Hutkeeper Bryn', ['pet.avalanchehound', 'pet.iceskua', 'pet.erminecount'], 'summit', 'Lights out was an hour ago. You’re keeping the whole hut up.', 'Back to your bunk.', 'Fine. The lookout’s up the ladder. Two more up there.', 59),
  gymTrainer('gym.peak', 3, 'Spotter Wynn', ['pet.whiteout', 'pet.ptarmageddon', 'pet.avalanchehound'], 'summit', 'I watched you all the way up the switchbacks. You stopped twice.', 'I’ll note that in the logbook.', 'Noted: didn’t stop this time.', 61),
  gymTrainer('gym.peak', 4, 'Ranger Tarn', ['pet.glaciersaint', 'pet.erminecount', 'pet.whiteout'], 'summit', 'The Warden taught me everything. Not everything. Enough for you.', 'Too much wind for you.', 'The Warden’s through there. Nobody rides up here by accident.', 63),
]

function gymTrainer(
  gymId: string,
  n: number,
  name: string,
  team: readonly [string, string, string],
  arena: string,
  says: string,
  won: string,
  lost: string,
  level?: number,
): Trainer {
  const leader = GYMS.find((g) => g.id === gymId)!
  return { id: `tr.guard.${gymId}.${n}`, name, team, over: 0, level: level ?? leader.level - 8 + n * 2, arena, says, won, lost, gym: gymId }
}

export const isGuard = (t: Trainer): boolean => t.level !== undefined

export const trainerById = (id: string): Trainer | undefined =>
  TRAINERS.find((t) => t.id === id) ?? GUARDS.find((t) => t.id === id) ?? GYM_TRAINERS.find((t) => t.id === id)

/** A practice fight under way. Not kept: walk away and it's gone. */
export interface Practice {
  readonly trainerId: string
  readonly team: readonly TeamPick[]
  readonly turns: readonly Turn[]
  /** The rounds a gel was taken in (items.ts): road guards only. */
  readonly gels?: readonly number[]
  /** Its luck seed (luck.ts). */
  readonly luck?: string
}

/** The trainer's level against a team: the team's average, give or take theirs. */
export function practiceLevel(trainer: Trainer, team: readonly TeamPick[]): number {
  if (trainer.level !== undefined) return clampLevel(trainer.level)
  const avg = team.reduce((a, t) => a + t.level, 0) / Math.max(1, team.length)
  return clampLevel(Math.round(avg) + trainer.over)
}

export function startPractice(p: Practice): Bout | null {
  const tr = trainerById(p.trainerId)
  if (!tr || p.team.length !== 3) return null
  const pets = (picks: readonly TeamPick[]): BoutPet[] | null => {
    const out: BoutPet[] = []
    for (const t of picks) {
      const def = petDef(t.id, clampLevel(t.level), t.moves)
      if (!def) return null
      out.push(petForBout(def))
    }
    return out
  }
  const lvl = practiceLevel(tr, p.team)
  const mine = pets(p.team)
  const theirs = pets(tr.team.map((id) => ({ id: grownAs(id, lvl), level: lvl })))
  return mine && theirs ? newBout(mine, theirs) : null
}

export function replayPractice(p: Practice): { bout: Bout; logs: BoutEvent[][] } | null {
  const bout = startPractice(p)
  return bout ? playFight(bout, p.turns, p.gels, wildTurn, p.luck) : null
}

/** A turn in a practice fight: no bank, so every move a pet knows can be used while it has the Grit. */
export function takePracticeTurn(p: Practice, turn: Turn, gel = false): { practice: Practice; problem: string | null } {
  const r = replayPractice(p)
  if (!r) return { practice: p, problem: 'No fight on.' }
  const tr = trainerById(p.trainerId)
  const t = gel ? GEL_TURN : turn
  const problem =
    turnProblem(r.bout, 'a', t) ?? (gel ? (tr && isGuard(tr) ? gelProblem(r.bout, p.gels) : 'Gels are for road guards, gyms and the wild.') : null)
  if (problem) return { practice: p, problem }
  const gels = gel ? [...(p.gels ?? []), p.turns.length] : p.gels
  return { practice: { ...p, turns: [...p.turns, t], ...(gels ? { gels } : {}) }, problem: null }
}

/**
 * A gym trainer the rider no longer has to beat: they hold the gym's badge already (a save from before gyms had
 * trainers, or a rider back for a look round). Beaten ones are kept with the road guards.
 */
export function gymTrainerPassed(id: string, badges: Readonly<Record<string, unknown>>): boolean {
  const g = GYM_TRAINERS.find((t) => t.id === id)?.gym
  return !!g && g in badges
}
