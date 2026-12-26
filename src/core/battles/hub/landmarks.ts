// Each town's landmark (December 2026, Ray: "make each town have its own little feel"): one big thing you see as you
// walk in and nowhere else, standing on a footprint of tiles nobody walks through. Pen Town has its fountain already.
// The renderer draws them (features/battles/town/landmarks.ts); they stand in the picture's depth by their bottom row.

export type LandmarkKind = 'waterwheel' | 'lighthouse' | 'saltheaps' | 'hogstone' | 'cairn' | 'glowcaps' | 'aurora' | 'landyacht' | 'dynamo'

export interface Landmark {
  readonly map: string
  readonly kind: LandmarkKind
  /** The footprint, in tiles. */
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  /** What it says when you face it from below. */
  readonly says: string
}

export const LANDMARKS: readonly Landmark[] = [
  {
    map: 'hub.millbrook',
    kind: 'waterwheel',
    x: 39,
    y: 3,
    w: 2,
    h: 3,
    says: 'Otto’s old wheel, stuck fast. The mill stopped grinding years ago.',
  },
  {
    map: 'hub.quay',
    kind: 'lighthouse',
    x: 59,
    y: 30,
    w: 2,
    h: 2,
    // it's dark until a rider lights it again (quests.ts LAMP): the quest says what it's like then
    says: 'The old Quay light, dark for years.',
  },
  {
    map: 'hub.saltpan',
    kind: 'saltheaps',
    x: 20,
    y: 17,
    w: 3,
    h: 2,
    says: 'Salt, raked into heaps to dry. Riders come from all over to lick it after a long one. Please don’t lick it.',
  },
  {
    map: 'hub.saltpan',
    kind: 'landyacht',
    x: 34,
    y: 19,
    w: 4,
    h: 3,
    // on her side in the dunes until a rider rigs her again (quests.ts YACHT): the quest says what she's like then
    says: 'A land yacht on her side in the dunes, SALT HOG on the hull.',
  },
  {
    map: 'hub.crag',
    kind: 'dynamo',
    x: 23,
    y: 36,
    w: 2,
    h: 2,
    // bolted to the quarry's north face beside the cave mouth; it spins once a rider has charged it (quests.ts LAMPS)
    says: 'The old dynamo, bolted to the rock, a belt off its wheel and its cables running into the cave.',
  },
  {
    map: 'hub.crag',
    kind: 'hogstone',
    x: 31,
    y: 10,
    w: 3,
    h: 3,
    says: 'The Hog Stone. Stand just here and squint, and it’s a hog. Nobody knows who balanced it. Nobody wants to be under it when it goes.',
  },
  {
    map: 'hub.peak',
    kind: 'cairn',
    x: 22,
    y: 11,
    w: 2,
    h: 2,
    says: 'The summit cairn. Everyone who rides up here adds a stone. The flags are for the ones who said they would and didn’t.',
  },
  {
    map: 'hub.fern',
    kind: 'glowcaps',
    x: 19,
    y: 11,
    w: 4,
    h: 3,
    says: 'The Glowcap Ring. Mushrooms the size of umbrellas, glowing in a circle. They brighten when something strong walks by. They’re dim for you. For now.',
  },
  {
    map: 'hub.sky',
    kind: 'aurora',
    x: 15,
    y: 4,
    w: 4,
    h: 3,
    says: 'An arch of old ice, and the northern lights pouring through it. Every rider who gets this far rings the bell under it. It hasn’t rung in years.',
  },
]

export const landmarksOf = (map: string): readonly Landmark[] => LANDMARKS.filter((l) => l.map === map)
