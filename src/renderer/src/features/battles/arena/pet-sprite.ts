// A battle pet as the arena draws it: its own drawing (pets/), or, for one that hasn't got one yet, the Locker's pixel
// picture (core/battles/arena-pet.ts) at a size to match.
import { arenaPetArt } from '@core/battles/arena-pet'
import type { ArenaPet } from '@core/battles/arena-script'
import { petKind } from '@core/battles/pets'
import { PET_DRAWINGS, type PetDrawing } from './pets'
import type { StagePet } from './stage'

const fallbacks = new Map<string, PetDrawing>()

/** The Locker's picture as a drawing: a box for each run of one colour along a row. */
function fromLocker(id: string): PetDrawing {
  const had = fallbacks.get(id)
  if (had) return had
  const a = arenaPetArt(id)
  const w = a?.art.w ?? 16
  const h = a?.art.h ?? 16
  const runs: { path: string; fill: string; alpha: number }[] = []
  if (a)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; ) {
        const c = a.art.px[y * w + x] ?? 0
        let end = x + 1
        while (end < w && a.art.px[y * w + end] === c) end++
        if (c >>> 24) runs.push({ path: `M${x - w / 2},${y - h}h${end - x + 0.04}v1.04h${x - end - 0.04}Z`, fill: `#${[c & 255, (c >> 8) & 255, (c >> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('')}`, alpha: (c >>> 24) / 255 })
        x = end
      }
  const made: PetDrawing = { w, h, size: 2, flies: a?.flies ?? false, draw: (k) => runs.forEach((r) => k.mark(r.path, r.fill, r.alpha)) }
  fallbacks.set(id, made)
  return made
}

/** A pet in the ring, ready for the stage. */
export function stagePet(p: ArenaPet): StagePet {
  return { ...p, kind: petKind(p.id)?.name ?? p.name, art: PET_DRAWINGS[p.id] ?? fromLocker(p.id) }
}
