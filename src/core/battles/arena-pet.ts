// A pet as the arena draws it: the Locker's own drawing (avatar/pets.ts), on its own, cropped to what's drawn, so a
// pet in a bout is the same pet the rider wears.

import { Art } from '../avatar/art'
import { layPetBehind, petAlone } from '../avatar/pets'
import { alpha } from '../pixel-road/color'
import { petFlies } from '../pixel-road/extras/pet-acts'
import type { PetKind } from '../wardrobe/look'

const W = 160
const H = 150
const FEET = 140
const FLY = 80

/** The Locker's pet for a battle pet id ('pet.dog' is the dog), or null for one it doesn't draw. */
export function lockerKind(id: string): Exclude<PetKind, 'none'> | null {
  const k = id.startsWith('pet.') ? id.slice(4) : id
  const known: readonly string[] = ['pigeon', 'dog', 'crab', 'goose', 'ducks', 'drone', 'ghost', 'hatchling', 'ufo', 'drake', 'geese', 'dragon', 'elder', 'phoenix', 'shark', 'croc']
  return known.includes(k) ? (k as Exclude<PetKind, 'none'>) : null
}

export interface ArenaPetArt {
  readonly art: Art
  /** Whether it flies: the arena hovers it over its pad. */
  readonly flies: boolean
}

/** A pet's picture at animation tick `t`, facing right, cropped to what's drawn; null for an id the Locker doesn't draw. */
export function arenaPetArt(id: string, t = 0): ArenaPetArt | null {
  const kind = lockerKind(id)
  if (!kind) return null
  const flies = petFlies(kind)
  const pen = petAlone({ kind }, W / 2, flies ? FLY : FEET, t, W, H, null, true, { sky: 0, ground: FEET })
  if (!pen) return null
  const full = new Art(W, H)
  layPetBehind(full, pen) // onto nothing: its glows stay see-through
  let x0 = W
  let y0 = H
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (alpha(full.px[y * W + x] ?? 0)) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  if (x1 < 0) return null
  const art = new Art(x1 - x0 + 1, y1 - y0 + 1)
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) art.px[(y - y0) * art.w + (x - x0)] = full.px[y * W + x] ?? 0
  return { art, flies }
}
