// Every Hoggeymon that roams the walking world, with where it hides, how rare it is and its levels (habitats.ts).
// The ladder's 114 live at their home area's levels (areas.ts HOMES); within an area the gentlest of the ladder are
// the common ones and the last few the rare ones, so the plain low ones turn up far more often than the impressive.

import { AREAS, HOMES } from './areas'
import type { Habitat, Rarity, Roamer } from './habitats'
import { WILD_PETS } from './dex/text-wild'
import { lineOf } from './evolve'
import { ALL_KINDS } from './pets'

/** Where each of the ladder's Hoggeymon hides, by id without its `pet.`. */
const LADDER_HABITAT: Readonly<Record<string, Habitat>> = {
  // the Locker's own
  elder: 'cave',
  phoenix: 'rock',
  dragon: 'cave',
  geese: 'grass',
  ufo: 'rock',
  ghost: 'wood',
  drone: 'town',
  ducks: 'water',
  drake: 'cave',
  crab: 'water',
  dog: 'town',
  goose: 'water',
  pigeon: 'town',
  hatchling: 'cave',
  caveBear: 'cave',
  // Pen Town
  dustbunny: 'town',
  sockrat: 'town',
  gelslug: 'mud',
  spokeworm: 'mud',
  tubetoad: 'water',
  prestabeetle: 'grass',
  lintling: 'town',
  sweatbee: 'grass',
  chamoismole: 'mud',
  cleatcricket: 'grass',
  bartapemoth: 'wood',
  bonkmouse: 'grass',
  // Spoke Lane
  lycracat: 'town',
  potholefrog: 'water',
  feedmonkey: 'wood',
  rollerbat: 'wood',
  chafehog: 'grass',
  tailferret: 'grass',
  wheelleech: 'mud',
  segsquirrel: 'wood',
  metromantis: 'grass',
  // Gravel Run
  headhare: 'grass',
  gravelgecko: 'sand',
  puddlepenguin: 'water',
  repeatram: 'rock',
  kudoskoala: 'wood',
  tubelessturtle: 'water',
  virtualvole: 'grass',
  pacelemmings: 'grass',
  restsloth: 'wood',
  // Saltmarsh Quay
  intiguana: 'sand',
  wattweasel: 'grass',
  leadlynx: 'grass',
  domdonkey: 'mud',
  soigneurseal: 'water',
  echeloneel: 'water',
  bunnyhop: 'grass',
  // Millbrook
  crosscrane: 'water',
  cobblearmadillo: 'town',
  flammefox: 'grass',
  lanternfly: 'wood',
  bidonbadger: 'mud',
  switchsnake: 'grass',
  tucktoucan: 'wood',
  discbeetle: 'mud',
  cassettepillar: 'grass',
  // Pinewood Climb
  derdragonfly: 'water',
  cageparrot: 'wood',
  pelopine: 'wood',
  solowolverine: 'rock',
  snackraccoon: 'grass',
  tempotortoise: 'water',
  kickcheetah: 'grass',
  polkaleopard: 'rock',
  pointsmantis: 'grass',
  // Crag End
  stagecamel: 'rock',
  trackstork: 'grass',
  velviper: 'cave',
  hourhorse: 'grass',
  tunnelwalrus: 'cave',
  hcyak: 'rock',
  // Flats Road
  pavetroll: 'mud',
  wattrhino: 'grass',
  gruppettogorilla: 'grass',
  descentfalcon: 'sand',
  hammerman: 'mud',
  punckraken: 'water',
  // Saltpan
  thermcondor: 'rock',
  echelonorca: 'water',
  bidondjinn: 'sand',
  torqueminotaur: 'rock',
  pelohydra: 'water',
  jaunelion: 'sand',
  cadqilin: 'sand',
  thunderbird: 'rock',
  lapleviathan: 'water',
  // Switchback Pass
  colmarmot: 'rock',
  alpeibex: 'rock',
  icebear: 'snow',
  snowleopard: 'snow',
  colgriffin: 'rock',
  switchsasquatch: 'cave',
  summityeti: 'snow',
  sprintunicorn: 'rock',
  bonkbasilisk: 'cave',
  velosphinx: 'cave',
  cogcolossus: 'rock',
  kjkaiju: 'cave',
  tailwyvern: 'rock',
  dompegasus: 'snow',
  // The Summit
  tourbehemoth: 'snow',
  nightkitsune: 'snow',
  summitseraph: 'rock',
  ouroboros: 'cave',
  kraken: 'cave',
  peaktitan: 'rock',
  hogspirit: 'snow',
  watthorse: 'rock',
  cosmicbike: 'rock',
}

/** Set by hand over the ladder's order: the starters stay common, the great beasts legendary. */
const RARITY_OVER: Readonly<Record<string, Rarity>> = {
  pigeon: 'c',
  dog: 'c',
  crab: 'c',
  dragon: 'e',
  drake: 'r',
  hatchling: 'u',
  elder: 'l',
  phoenix: 'l',
  cosmicbike: 'l',
  watthorse: 'l',
  hogspirit: 'l',
}

/** A share of the way through an area's ladder to a rarity: the first 40 % common, the last few legendary. */
export function rarityByRank(share: number): Rarity {
  return share < 0.4 ? 'c' : share < 0.7 ? 'u' : share < 0.85 ? 'r' : share < 0.95 ? 'e' : 'l'
}

const ORDER: readonly Rarity[] = ['c', 'u', 'r', 'e', 'l']

/** Rarer than whatever it grows from, however its area ranks it: a grown one is a lucky find, never the usual one. */
function rarerThanBefore(list: readonly Roamer[]): Roamer[] {
  const own = new Map(list.map((r) => [r.id, r.rarity]))
  const rarity = (id: string): Rarity => {
    const before = lineOf(id).at(-2)
    const mine = ORDER.indexOf(own.get(id) ?? 'c')
    return ORDER[before ? Math.min(ORDER.length - 1, Math.max(mine, ORDER.indexOf(rarity(before)) + 1)) : mine]!
  }
  return list.map((r) => ({ ...r, rarity: rarity(r.id) }))
}

export const LADDER_ROAMERS: readonly Roamer[] = (() => {
  const out: Roamer[] = []
  for (const area of AREAS) {
    const here = ALL_KINDS.filter((k) => HOMES.get(k.id) === area.map).sort((a, b) => a.unlockMin - b.unlockMin || a.id.localeCompare(b.id))
    here.forEach((k, i) => {
      const short = k.id.slice(4)
      const habitat = LADDER_HABITAT[short]
      if (!habitat) return
      out.push({ id: k.id, habitat, rarity: RARITY_OVER[short] ?? rarityByRank(i / here.length), levels: area.levels })
    })
  }
  return rarerThanBefore(out)
})()

/**
 * A wild one's level as written (up to 88), with room left above (Ray, 25 December 2026: "leave a good amount of room for
 * scaling up in the future"): past the Summit's 60 the levels close up, so today's world tops out at 76.
 */
export const withRoom = (level: number): number => (level <= 60 ? level : Math.round(60 + ((level - 60) * 16) / 28))

/** Every roaming Hoggeymon: the ladder's, and the wild ones, who carry their own places and levels. */
export const ROAMERS: readonly Roamer[] = [
  ...LADDER_ROAMERS,
  ...WILD_PETS.map((p): Roamer => ({ ...p, levels: [withRoom(p.levels[0]), withRoom(p.levels[1])] })),
]
