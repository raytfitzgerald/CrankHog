// Which drawing is which pet's, and how big each stands in the arena.
import { ducks, geese, goose, phoenix, pigeon } from './birds'
import { dragon, drake, elder, hatchling } from './dragons'
import { type Ink, type Mood, oval } from './ink'
import { crab, dashHound, dog, drone, longfurter, ghost, ufo } from './others'
import { LADDER } from '@core/battles/dex/text-ladder'
import { FEAT_PETS } from '@core/battles/dex/text-feats'
import { WILD_PETS, type WildPet } from '@core/battles/dex/text-wild'
import { GROWN_PETS } from '@core/battles/dex/text-grown'
import { centurion, firstlight, galecrest, longroad, perpetua } from './specials'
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

/** A wild one: the rarer, the bigger it stands, and a legendary one has a light of its own behind it. */
function wildDrawing(p: Pick<WildPet, 'body' | 'col' | 'f' | 'rarity'>): PetDrawing {
  const d = partsDrawing({ body: p.body, col: p.col, f: p.f })
  if (p.rarity === 'e') return { ...d, size: 0.92 }
  if (p.rarity !== 'l') return d
  const [glow, mid, r] = [p.col[1], -d.h * 0.52, d.w * 0.6]
  return {
    ...d,
    size: 1,
    draw: (k: Ink, m: Mood) => {
      for (let i = 0; i < 12; i++)
        k.at(0, mid, (i / 12) * Math.PI * 2 + m.t * 0.12, () => k.mark(`M0,-3L${r * (i % 2 ? 1.02 : 1.2)},-5V5L0,3Z`, glow, 0.2))
      k.mark(oval(0, mid, r * (0.86 + 0.03 * Math.sin(m.t * 1.8))), glow, 0.2)
      k.mark(oval(0, mid, r * 0.62), glow, 0.22)
      d.draw(k, m)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + m.t * 0.35
        k.mark(oval(Math.cos(a) * r, mid + Math.sin(a) * r * 0.84, 0.9 + 0.7 * Math.abs(Math.sin(m.t * 1.6 + i))), '#ffffff', 0.9)
      }
    },
  }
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
  // the five that hours of riding bring
  'pet.firstlight': { draw: firstlight, h: 60, w: 92, size: 0.9, flies: false },
  'pet.galecrest': { draw: galecrest, h: 84, w: 114, size: 0.84, flies: true },
  'pet.centurion': { draw: centurion, h: 92, w: 122, size: 0.86, flies: false },
  'pet.longroad': { draw: longroad, h: 104, w: 140, size: 0.86, flies: false },
  'pet.perpetua': { draw: perpetua, h: 104, w: 124, size: 0.92, flies: true },
  // the ladder's new pets, drawn from their parts
  ...Object.fromEntries(LADDER.flatMap((p) => (p.body && p.col ? [[p.id, partsDrawing({ body: p.body, col: p.col, f: p.f ?? [] })]] : []))),
  ...Object.fromEntries(FEAT_PETS.map((p) => [p.id, partsDrawing({ body: p.body, col: p.col, f: p.f })])),
  ...Object.fromEntries(WILD_PETS.map((p) => [p.id, wildDrawing(p)])),
  // the ones you can only grow, bigger the grander the stage
  ...Object.fromEntries(GROWN_PETS.map((p) => [p.id, wildDrawing({ ...p, rarity: p.stage })])),
  // the Sausage dog's own line, off its own drawing
  'pet.frankfurther': { draw: longfurter, h: 58, w: 130, size: 0.86, flies: false },
  'pet.daschhund': { draw: dashHound, h: 60, w: 156, size: 0.84, flies: false },
}
