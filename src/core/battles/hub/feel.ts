// Each part of the world has a feel of its own (Ray, 24 December 2026: "so the player really feels like they unlocked
// something when they make it to a new town"): the light over it, what's in the air, and the card that goes up the first
// time the rider walks into a town. A road takes the feel of where it's going. Pure data; the town draws it.

export type Air = 'none' | 'petals' | 'leaves' | 'spray' | 'shimmer' | 'pollen' | 'dust' | 'snow'

export interface Feel {
  /** A wash of colour over the whole picture, as CSS rgba; none for plain daylight. */
  readonly tint: string | null
  /** What drifts through the air. */
  readonly air: Air
  /** The wash once a side quest has lit the place (Crag End's caves, quests.ts LAMPS), in place of `tint`. */
  readonly lit?: string
}

export interface TownCard {
  readonly map: string
  readonly name: string
  /** One line, under the name. */
  readonly tagline: string
  /** What's here that wasn't before, in a few words each. */
  readonly here: readonly string[]
}

const FEELS: Readonly<Record<string, Feel>> = {
  'hub.town': { tint: null, air: 'petals' },
  'hub.route1': { tint: 'rgba(255,190,90,0.06)', air: 'leaves' },
  'hub.millbrook': { tint: 'rgba(255,150,60,0.12)', air: 'leaves' },
  'hub.route2': { tint: 'rgba(140,190,255,0.06)', air: 'spray' },
  'hub.quay': { tint: 'rgba(90,150,230,0.14)', air: 'spray' },
  'hub.route5': { tint: 'rgba(255,245,210,0.1)', air: 'shimmer' },
  'hub.saltpan': { tint: 'rgba(255,250,230,0.2)', air: 'shimmer' },
  'hub.route3': { tint: 'rgba(40,110,60,0.14)', air: 'pollen' },
  'hub.crag': { tint: 'rgba(200,90,40,0.16)', air: 'dust' },
  'hub.route4': { tint: 'rgba(150,170,220,0.14)', air: 'snow' },
  'hub.peak': { tint: 'rgba(190,210,255,0.22)', air: 'snow' },
  'hub.route6': { tint: 'rgba(70,130,60,0.12)', air: 'leaves' },
  'hub.fern': { tint: 'rgba(60,150,140,0.18)', air: 'pollen' },
  'hub.route7': { tint: 'rgba(170,200,255,0.26)', air: 'snow' },
  'hub.sky': { tint: 'rgba(200,180,255,0.2)', air: 'snow' },
  'hub.cave.crag': { tint: 'rgba(12,8,24,0.32)', air: 'dust', lit: 'rgba(60,36,10,0.1)' },
}

const PLAIN: Feel = { tint: null, air: 'none' }

/** The feel of an outdoor map or a cave; indoors is plain. */
export const feelOf = (map: string): Feel => FEELS[map] ?? PLAIN

export const TOWN_CARDS: readonly TownCard[] = [
  {
    map: 'hub.town',
    name: 'Pen Town',
    tagline: 'Where every rider starts, and comes back.',
    here: ['The Pen', 'Nell’s gym', 'The post office', 'The live hall'],
  },
  {
    map: 'hub.millbrook',
    name: 'Millbrook',
    tagline: 'A mill town in an autumn that never ends.',
    here: ['Mags’s gym on the green', 'Otto’s gym in the old mill'],
  },
  {
    map: 'hub.quay',
    name: 'Saltmarsh Quay',
    tagline: 'Gulls, nets, and crabs that won’t move.',
    here: ['Rook’s gym on the harbour wall', 'Iris’s gym at the radio mast'],
  },
  { map: 'hub.saltpan', name: 'Saltpan', tagline: 'Flat, white and fast as far as you can see.', here: ['Wren’s gym on the salt flats'] },
  { map: 'hub.crag', name: 'Crag End', tagline: 'A quarry town at the end of the road, red with dust.', here: ['Brannock’s gym, floor by floor', 'The quarry caves, dark until someone lights them'] },
  {
    map: 'hub.fern',
    name: 'Fernhollow',
    tagline: 'A village under ferns taller than its houses, where the mist never lifts.',
    here: ['The Glowcap Ring', 'The herbalist out on the bog', 'The teahouse by the pond'],
  },
  { map: 'hub.peak', name: 'The Summit', tagline: 'Snow, thin air, and nobody here by accident.', here: ['The Warden’s hut, floor by floor', 'A cold bothy that wants its stove lit'] },
  {
    map: 'hub.sky',
    name: 'Skyhold',
    tagline: 'The last place on the map, above the clouds, where the strongest Hoggeymon live.',
    here: ['The bell under the aurora arch', 'Rope bridges over the clouds', 'Epic and legendary Hoggeymon only'],
  },
]

export const townCard = (map: string): TownCard | undefined => TOWN_CARDS.find((c) => c.map === map)
