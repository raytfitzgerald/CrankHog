// What a Hoggeymon's card says about its kind (Ray, 25 December 2026: "a card for them that shows all the regular
// stuff, the weight ... all the moves, all the stats"): its line about itself, how rare it is, how it's met, and how
// big and heavy it stands. Sizes are made up here, by body, and never change for a kind once shipped: a rider may
// remember them.

import { RARITY, FEAT_PETS } from './dex/text-feats'
import { GROWN_PETS } from './dex/text-grown'
import { HOURS_PETS } from './dex/text-hours'
import { LADDER } from './dex/text-ladder'
import { WILD_PETS } from './dex/text-wild'
import { grewAt, lineOf } from './evolve'
import type { Habitat, Rarity } from './habitats'
import { kindWords, petKind } from './pets'
import { ROAMERS } from './roamers'

export interface DexCard {
  readonly id: string
  readonly name: string
  /** Its line about itself, where it has one. */
  readonly blurb?: string
  readonly rarity?: Rarity
  readonly rarityName?: string
  /** How it's met, a short sentence or two. */
  readonly found: string
  /** Standing height, metres, and weight, kilograms (0 for one that weighs nothing). */
  readonly heightM: number
  readonly weightKg: number
  /** Where it's at home, for the card's picture: where it lives, else where its line starts, else by its type. */
  readonly habitat: Habitat
  /** The picture behind it: its habitat, unless the drawing is of a swimmer or stands in a puddle, which go in water. */
  readonly scene: Habitat
}

const TYPE_HOME: Readonly<Record<string, Habitat>> = { sprint: 'grass', climb: 'rock', diesel: 'mud', spin: 'town' }

function habitatOf(id: string, type: string): Habitat {
  for (const at of [id, ...[...lineOf(id)].reverse()]) {
    const r = ROAMERS.find((x) => x.id === at)
    if (r) return r.habitat
  }
  return TYPE_HOME[type] ?? 'grass'
}

/** Bodies drawn swimming, which look wrong standing on grass or a street. */
const SWIMMERS: ReadonlySet<string> = new Set(['whale', 'fish', 'serpent', 'jelly', 'squid', 'ray', 'seahorse', 'star', 'clam'])

function drawing(id: string): { body: string; f: readonly string[] } {
  const p = WILD_PETS.find((x) => x.id === id) ?? GROWN_PETS.find((x) => x.id === id) ?? FEAT_PETS.find((x) => x.id === id) ?? LADDER.find((x) => x.id === id)
  return { body: p?.body ?? 'quad', f: p?.f ?? [] }
}

/** Where the card draws it: water for a swimmer or one in a puddle, its habitat otherwise. Never where it's found. */
function sceneOf(id: string, habitat: Habitat): Habitat {
  const d = drawing(id)
  return SWIMMERS.has(d.body) || d.f.includes('puddle') ? 'water' : habitat
}

/** Height (m) and weight (kg) of an ordinary one of each body the drawings use. */
const BODY: Readonly<Record<string, readonly [number, number]>> = {
  whale: [2.2, 180],
  fish: [0.5, 2],
  serpent: [3, 40],
  otter: [0.9, 9],
  jelly: [0.4, 1.5],
  squid: [1, 12],
  ray: [1.2, 15],
  crab: [0.3, 2.5],
  clam: [0.3, 4],
  seahorse: [0.3, 0.4],
  urchin: [0.25, 1.2],
  star: [0.3, 0.8],
  croc: [2.5, 120],
  snake: [1.8, 6],
  bird: [0.4, 1.2],
  hoof: [1.3, 150],
  blob: [0.5, 8],
  bulk: [1.6, 220],
  worm: [0.6, 0.5],
  frog: [0.2, 0.4],
  snail: [0.2, 0.3],
  golem: [2, 600],
  wisp: [0.4, 0],
  bug: [0.15, 0.2],
  bin: [1, 18],
  bat: [0.3, 0.4],
  spider: [0.3, 0.6],
  crystal: [0.8, 45],
  newt: [0.25, 0.3],
  wyrm: [4, 400],
  shroom: [0.5, 3],
  moth: [0.3, 0.15],
  quad: [0.7, 18],
  sprout: [0.3, 1],
  ape: [1.5, 90],
  puff: [0.4, 1],
  log: [1.8, 70],
  treant: [4, 900],
  shell: [0.6, 30],
  scorpion: [0.4, 1.5],
  cactus: [1.2, 25],
}

/** The Locker's own and the hours specials, which have no body in the dex: each given its size by hand. */
const BY_HAND: Readonly<Record<string, readonly [number, number]>> = {
  'pet.pigeon': [0.33, 0.35],
  'pet.dog': [0.25, 9],
  'pet.crab': [0.25, 1.8],
  'pet.goose': [0.9, 5],
  'pet.ducks': [0.5, 7],
  'pet.drone': [0.3, 1.2],
  'pet.ghost': [1.6, 0],
  'pet.hatchling': [0.4, 3],
  'pet.ufo': [2, 450],
  'pet.drake': [1.4, 60],
  'pet.geese': [0.9, 20],
  'pet.dragon': [5, 1800],
  'pet.elder': [12, 9000],
  'pet.phoenix': [2.5, 12],
  'pet.firstlight': [0.6, 0.5],
  'pet.galecrest': [1.4, 35],
  'pet.centurion': [1.9, 140],
  'pet.longroad': [2.4, 300],
  'pet.perpetua': [3, 0],
}

const HABITAT_WORDS: Readonly<Record<Habitat, string>> = {
  grass: 'in the long grass',
  water: 'in the water',
  mud: 'in the mud',
  cave: 'in caves',
  sand: 'in the dunes',
  rock: 'among rubble and rock',
  snow: 'in the snow',
  wood: 'in the woods',
  town: 'about town',
}

const GROWN_SCALE: Readonly<Record<'u' | 'r' | 'e', number>> = { u: 1.3, r: 1.6, e: 2 }

/** 0..1 from an id, the same every time. */
function hashOf(id: string, salt: number): number {
  let h = 2166136261 ^ salt
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return ((h >>> 0) % 10_000) / 10_000
}

const round = (n: number, places: number): number => Math.round(n * 10 ** places) / 10 ** places
/** Two figures at most past a metre or a kilogram, whole ones past 10. */
const neat = (n: number): number => (n >= 10 ? Math.round(n) : n >= 1 ? round(n, 1) : round(n, 2))

function sizeOf(id: string): readonly [number, number] {
  const hand = BY_HAND[id]
  if (hand) return hand
  const wild = WILD_PETS.find((p) => p.id === id)
  const grown = GROWN_PETS.find((p) => p.id === id)
  const feat = FEAT_PETS.find((p) => p.id === id)
  const ladder = LADDER.find((p) => p.id === id)
  const body = wild?.body ?? grown?.body ?? feat?.body ?? ladder?.body ?? 'quad'
  const f = wild?.f ?? grown?.f ?? feat?.f ?? ladder?.f ?? []
  const [h0, w0] = BODY[body] ?? BODY.quad!
  let k = grown ? GROWN_SCALE[grown.stage] : 1
  if (f.includes('big')) k *= 1.4
  if (f.includes('tiny')) k *= 0.6
  // each kind a little its own: up to 15 % taller or shorter, and 20 % heavier or lighter for its height
  k *= 0.85 + 0.3 * hashOf(id, 1)
  const heavy = 0.8 + 0.4 * hashOf(id, 2)
  return [neat(h0 * k), w0 === 0 ? 0 : neat(w0 * k ** 2.5 * heavy)]
}

function foundWords(id: string): string {
  const feat = FEAT_PETS.find((p) => p.id === id)
  if (feat) return `Turns up on a ride once you've done this: ${feat.unlock.charAt(0).toLowerCase()}${feat.unlock.slice(1).replace(/\.$/, '')}.`
  const hours = HOURS_PETS.find((p) => p.id === id)
  if (hours) return `Comes to you after ${hours.hours.toLocaleString('en-US')} hours of riding. Never found in the wild.`
  const grown = GROWN_PETS.find((p) => p.id === id)
  const line = lineOf(id)
  if (grown || (line.length > 1 && !ROAMERS.some((r) => r.id === id))) {
    const from = line[line.length - 2]
    const at = grewAt(id)
    return from ? `Only ever grown: ${kindWords(from)} becomes one at level ${at ?? '?'}.` : 'Only ever grown, never found.'
  }
  const roam = ROAMERS.find((r) => r.id === id)
  const ladder = LADDER.find((p) => p.id === id)
  const parts: string[] = []
  if (roam) parts.push(`Lives ${HABITAT_WORDS[roam.habitat]}, at levels ${roam.levels[0]} to ${roam.levels[1]}.`)
  if (ladder) parts.push(`Shows itself once you've ridden ${ladder.min.toLocaleString('en-US')} minutes.`)
  if (line.length > 1) {
    const from = line[line.length - 2]!
    const at = grewAt(id)
    parts.push(`Also grows from ${kindWords(from)} at level ${at ?? '?'}.`)
  }
  return parts.join(' ') || 'Nobody knows where these come from.'
}

function rarityOf(id: string): Rarity | undefined {
  return FEAT_PETS.find((p) => p.id === id)?.rarity ?? ROAMERS.find((r) => r.id === id)?.rarity ?? GROWN_PETS.find((p) => p.id === id)?.stage
}

const LOCKER_BLURBS: Readonly<Record<string, string>> = {
  'pet.pigeon': 'Your first follower. Walks most of the way, flaps when you sprint, judges your form.',
  'pet.dog': 'Tiny legs, absolute blur. Somehow always right behind you, tongue out.',
  'pet.crab': 'Only moves sideways. Keeps up anyway. Nobody knows how.',
  'pet.goose': 'It is not following you. It is chasing you. Honks when you ease off.',
  'pet.ducks': 'Mum and a line of ducklings, waddling behind in single file.',
  'pet.drone': 'Hovers behind and films you for content. Flashes when you sprint.',
  'pet.ghost': 'Floats along behind you. Brighter at night. Says nothing, which is more than the coach manages.',
  'pet.hatchling': 'A tiny dragon with a bit of shell still on its head, hopping along behind you.',
  'pet.ufo': 'Hovers right over you, beaming you up a little on every climb. The aliens are just here for the watts.',
  'pet.drake': 'It can fly now, low behind your back wheel. Puffs smoke when you nail an interval.',
  'pet.geese': 'The goose brought friends. Three of them now, in formation, very angry.',
  'pet.dragon': 'Full grown, wings beating with your cadence. Breathes fire whenever you go over your FTP.',
  'pet.elder': 'Gold and huge. The road shakes. Breathes fire on every climb.',
  'pet.phoenix': 'A bird made of fire. Burns up when the ride ends and is reborn at the next one.',
}

/** The card's facts about a kind, or null for one this build doesn't know. */
export function dexCard(id: string): DexCard | null {
  const k = petKind(id)
  if (!k) return null
  const blurb =
    WILD_PETS.find((p) => p.id === id)?.blurb ??
    GROWN_PETS.find((p) => p.id === id)?.blurb ??
    FEAT_PETS.find((p) => p.id === id)?.blurb ??
    HOURS_PETS.find((p) => p.id === id)?.blurb ??
    LADDER.find((p) => p.id === id)?.blurb ??
    LOCKER_BLURBS[id]
  const rarity = rarityOf(id)
  const [heightM, weightKg] = sizeOf(id)
  const habitat = habitatOf(id, k.type)
  return {
    id,
    name: k.name,
    ...(blurb ? { blurb } : {}),
    ...(rarity ? { rarity, rarityName: RARITY[rarity][0] } : {}),
    found: foundWords(id),
    heightM,
    weightKg,
    habitat,
    scene: sceneOf(id, habitat),
  }
}

/** A height in metres as a card shows it: "35 cm", "1.4 m". */
export const heightWords = (m: number): string => (m < 1 ? `${Math.round(m * 100)} cm` : `${round(m, 1)} m`)
/** A weight as a card shows it: "350 g", "5 kg", "1,800 kg", or "Weighs nothing". */
export const weightWords = (kg: number): string =>
  kg === 0 ? 'Weighs nothing' : kg < 1 ? `${Math.round(kg * 1000)} g` : `${(kg >= 10 ? Math.round(kg) : round(kg, 1)).toLocaleString('en-US')} kg`
