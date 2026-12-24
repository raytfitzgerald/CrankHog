// Which drawing is which pet's, and how big each stands in the arena.
import { ducks, geese, goose, phoenix, pigeon } from './birds'
import { dragon, drake, elder, hatchling } from './dragons'
import type { Ink, Mood } from './ink'
import { crab, dog, drone, ghost, ufo } from './others'
import { LADDER } from '@core/battles/dex/text-ladder'
import { FEAT_PETS } from '@core/battles/dex/text-feats'
import { partsDrawing } from './parts'

export { Ink, type Mood } from './ink'

export interface PetDrawing {
  readonly draw: (k: Ink, m: Mood) => void
  /** How tall it stands and how wide it is, in the drawing's own units (its feet at 0, 0). */
  readonly h: number
  readonly w: number
  /** Drawn at this many arena pixels a unit at the front. */
  readonly size: number
  readonly flies: boolean
}

export const PET_DRAWINGS: Readonly<Record<string, PetDrawing>> = {
  'pet.pigeon': { draw: pigeon, h: 52, w: 68, size: 1.02, flies: false },
  'pet.dog': { draw: dog, h: 58, w: 104, size: 0.9, flies: false },
  'pet.crab': { draw: crab, h: 56, w: 88, size: 0.94, flies: false },
  'pet.goose': { draw: goose, h: 69, w: 74, size: 0.92, flies: false },
  'pet.geese': { draw: geese, h: 66, w: 112, size: 0.84, flies: false },
  'pet.ducks': { draw: ducks, h: 47, w: 92, size: 0.98, flies: false },
  'pet.ghost': { draw: ghost, h: 58, w: 60, size: 0.96, flies: true },
  'pet.drone': { draw: drone, h: 46, w: 98, size: 0.86, flies: true },
  'pet.ufo': { draw: ufo, h: 54, w: 70, size: 1, flies: true },
  'pet.hatchling': { draw: hatchling, h: 60, w: 78, size: 0.86, flies: false },
  'pet.drake': { draw: drake, h: 74, w: 112, size: 0.74, flies: true },
  'pet.dragon': { draw: dragon, h: 82, w: 122, size: 0.8, flies: true },
  'pet.elder': { draw: elder, h: 90, w: 132, size: 0.84, flies: true },
  'pet.phoenix': { draw: phoenix, h: 76, w: 116, size: 0.78, flies: true },
  // the ladder's new pets, drawn from their parts
  ...Object.fromEntries(LADDER.flatMap((p) => (p.body && p.col ? [[p.id, partsDrawing({ body: p.body, col: p.col, f: p.f ?? [] })]] : []))),
  ...Object.fromEntries(FEAT_PETS.map((p) => [p.id, partsDrawing({ body: p.body, col: p.col, f: p.f })])),
}
