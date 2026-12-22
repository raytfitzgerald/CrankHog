// A battle pet's picture as a canvas, from the Locker's own drawing (core/battles/arena-pet.ts), kept once per kind.
import { arenaPetArt } from '@core/battles/arena-pet'
import type { ArenaPet } from '@core/battles/arena-script'
import { petKind } from '@core/battles/pets'
import type { StagePet } from './stage'

const made = new Map<string, { img: HTMLCanvasElement; flies: boolean }>()

function picture(id: string): { img: HTMLCanvasElement; flies: boolean } {
  const had = made.get(id)
  if (had) return had
  const c = document.createElement('canvas')
  const a = arenaPetArt(id)
  c.width = a?.art.w ?? 16
  c.height = a?.art.h ?? 16
  const ctx = c.getContext('2d')
  if (ctx && a) {
    const img = new ImageData(a.art.w, a.art.h)
    new Uint32Array(img.data.buffer).set(a.art.px)
    ctx.putImageData(img, 0, 0)
  } else if (ctx) {
    ctx.fillStyle = '#9aadc4'
    ctx.fillRect(4, 4, 8, 8)
  }
  const got = { img: c, flies: a?.flies ?? false }
  made.set(id, got)
  return got
}

/** A pet in the ring, ready for the stage. */
export function stagePet(p: ArenaPet): StagePet {
  const { img, flies } = picture(p.id)
  return { ...p, kind: petKind(p.id)?.name ?? p.name, img, flies }
}
