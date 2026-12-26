// Which drawing is which pet's, and how big each stands in the arena.
import { ducks, geese, goose, phoenix, pigeon } from './birds'
import { dragon, drake, elder, hatchling } from './dragons'
import { Ink, mix, type Mood } from './ink'
import type { Hide } from './paint'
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

/** What the outline, the fur's tips and a wobble need past the shapes themselves. */
export const EDGE = 4
const frames = new WeakMap<PetDrawing, readonly [number, number, number, number]>()
/** The box a drawing never leaves, however it moves: left, top, right, bottom in its own units. Whatever shows one fits this in, so nothing is cut off. */
export function frameOf(d: PetDrawing): readonly [number, number, number, number] {
  const had = frames.get(d)
  if (had) return had
  const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]
  for (let i = 0; i < 20; i++) {
    const ink = new Ink()
    d.draw(ink, { t: i * 0.61, hurt: i % 8 === 7, tired: i % 8 === 6 })
    const f = ink.bounds()
    for (const j of [0, 1] as const) b[j] = Math.min(b[j], f[j] - EDGE)
    for (const j of [2, 3] as const) b[j] = Math.max(b[j], f[j] + EDGE)
  }
  frames.set(d, b)
  return b
}

/** One of the first ones, drawn by hand whole: what it's covered in, but for a beak, legs, claws and horns in the colours given. */
const wearing = (hide: Hide, d: PetDrawing, bare = ''): PetDrawing => ({
  ...d,
  draw: (k, m) => {
    k.hide = hide
    k.bare = bare
    d.draw(k, m)
  },
})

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
      // a light that breathes, with a few soft shafts in it
      k.glow(0, mid, r * (1.32 + 0.04 * Math.sin(m.t * 1.8)), glow, 0.62)
      for (let i = 0; i < 9; i++) k.at(0, mid, (i / 9) * Math.PI * 2 + m.t * 0.12, () => k.at(r * 0.72, 0, 0, () => k.glow(0, 0, r * 0.5, glow, 0.5), 1, 0.14 + 0.08 * (i % 3)))
      d.draw(k, m)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + m.t * 0.35
        k.glow(Math.cos(a) * r, mid + Math.sin(a) * r * 0.84, 2.4 + 1.6 * Math.abs(Math.sin(m.t * 1.6 + i)), mix(glow, '#ffffff', 0.5))
      }
    },
  }
}

export const PET_DRAWINGS: Readonly<Record<string, PetDrawing>> = {
  'pet.pigeon': wearing('feather', { draw: pigeon, h: 52, w: 68, size: 1.02, flies: false }, '#c4543e #d9644a #3a4152'),
  'pet.dog': wearing('fur', { draw: dog, h: 58, w: 104, size: 0.9, flies: false }),
  'pet.crab': wearing('shell', { draw: crab, h: 56, w: 88, size: 0.94, flies: false }),
  'pet.goose': wearing('feather', { draw: goose, h: 69, w: 74, size: 0.92, flies: false }, '#d0600f #ec7a1c #c8590c'),
  'pet.geese': wearing('feather', { draw: geese, h: 66, w: 112, size: 0.84, flies: false }, '#d0600f #ec7a1c #c8590c'),
  'pet.ducks': wearing('feather', { draw: ducks, h: 47, w: 92, size: 0.98, flies: false }, '#ec7a1c #d0600f #f0902a #2f6fe0'),
  'pet.ghost': wearing('glass', { draw: ghost, h: 58, w: 60, size: 0.96, flies: true }),
  'pet.drone': wearing('metal', { draw: drone, h: 46, w: 98, size: 0.86, flies: true }),
  'pet.ufo': wearing('metal', { draw: ufo, h: 54, w: 70, size: 1, flies: true }),
  'pet.hatchling': wearing('scale', { draw: hatchling, h: 60, w: 78, size: 0.86, flies: false }, '#f4efdc #f0b43a #f4e38a #e58a3a #a6a4a4 #ffffff #f3ead2'),
  'pet.drake': wearing('scale', { draw: drake, h: 74, w: 112, size: 0.74, flies: true }, '#f4efdc #f0b43a #f4e38a #e58a3a #a6a4a4 #ffffff'),
  'pet.dragon': wearing('scale', { draw: dragon, h: 82, w: 122, size: 0.8, flies: true }, '#f4efdc #e8a52c #f4e38a #a6a4a4 #ffffff'),
  'pet.elder': wearing('scale', { draw: elder, h: 90, w: 132, size: 0.84, flies: true }, '#fff8e4 #fff2cf #adaaa9 #ffffff #f6f1e2'),
  'pet.phoenix': wearing('feather', { draw: phoenix, h: 76, w: 116, size: 0.78, flies: true }, '#d9a01e'),
  // the five that hours of riding bring
  'pet.firstlight': wearing('fur', { draw: firstlight, h: 60, w: 92, size: 0.9, flies: false }),
  'pet.galecrest': wearing('feather', { draw: galecrest, h: 84, w: 114, size: 0.84, flies: true }, '#f2c23a'),
  'pet.centurion': wearing('fur', { draw: centurion, h: 92, w: 122, size: 0.86, flies: false }),
  'pet.longroad': wearing('scale', { draw: longroad, h: 104, w: 140, size: 0.86, flies: false }, '#5a7a6a #48687a #f2c23a #e8dcc0'),
  'pet.perpetua': { draw: perpetua, h: 104, w: 124, size: 0.92, flies: true },
  // the ladder's new pets, drawn from their parts
  ...Object.fromEntries(LADDER.flatMap((p) => (p.body && p.col ? [[p.id, partsDrawing({ body: p.body, col: p.col, f: p.f ?? [] })]] : []))),
  ...Object.fromEntries(FEAT_PETS.map((p) => [p.id, partsDrawing({ body: p.body, col: p.col, f: p.f })])),
  ...Object.fromEntries(WILD_PETS.map((p) => [p.id, wildDrawing(p)])),
  // the ones you can only grow, bigger the grander the stage
  ...Object.fromEntries(GROWN_PETS.map((p) => [p.id, wildDrawing({ ...p, rarity: p.stage })])),
  // the Sausage dog's own line, off its own drawing
  'pet.frankfurther': wearing('fur', { draw: longfurter, h: 58, w: 130, size: 0.86, flies: false }),
  'pet.daschhund': wearing('fur', { draw: dashHound, h: 60, w: 156, size: 0.84, flies: false }),
}
