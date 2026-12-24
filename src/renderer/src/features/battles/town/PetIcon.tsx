// A little picture of a pet for the town's menus: the fight's own sharp drawing where it has one, else its Locker
// pixels, sized to the text around it.
import { useMemo } from 'react'
import { arenaPetArt } from '@core/battles/arena-pet'
import { PET_DRAWINGS } from '../arena/pets'
import { Ink } from '../arena/pets/ink'

/** The canvas the sharp drawing is made on: big enough to stay crisp on a retina screen. */
const PX = 192

function drawn(id: string): string {
  const d = PET_DRAWINGS[id]
  if (!d) return ''
  const c = document.createElement('canvas')
  c.width = c.height = PX
  const g = c.getContext('2d')
  if (!g) return ''
  // a margin for noses, tails and outlines that reach past the drawing's stated width
  const k = (PX * 0.78) / Math.max(d.w, d.h)
  const ink = new Ink()
  d.draw(ink, { t: 0, hurt: false, tired: false })
  g.translate(PX / 2, PX - (PX - d.h * k) / 2)
  g.scale(k, k)
  ink.draw(g, 3 / k)
  return c.toDataURL()
}

const made = new Map<string, string>()

/** The pet's picture as a data URL, made once per kind. */
function pictureOf(id: string): string | null {
  const had = made.get(id)
  if (had !== undefined) return had || null
  if (typeof document === 'undefined') return null
  let url = drawn(id)
  const a = url ? null : arenaPetArt(id)
  if (a) {
    const c = document.createElement('canvas')
    c.width = a.art.w
    c.height = a.art.h
    const g = c.getContext('2d')
    if (g) {
      const img = g.createImageData(a.art.w, a.art.h)
      for (let i = 0; i < a.art.w * a.art.h; i++) {
        const v = a.art.px[i] ?? 0
        img.data[i * 4] = v & 255
        img.data[i * 4 + 1] = (v >> 8) & 255
        img.data[i * 4 + 2] = (v >> 16) & 255
        img.data[i * 4 + 3] = v >>> 24
      }
      g.putImageData(img, 0, 0)
      url = c.toDataURL()
    }
  }
  made.set(id, url)
  return url || null
}

export function PetIcon({ id, size = '1.8em', className = '' }: { id: string; size?: string; className?: string }) {
  const url = useMemo(() => pictureOf(id), [id])
  return (
    <span className={`inline-flex shrink-0 items-end justify-center ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      {url && (
        <img
          src={url}
          alt=""
          className="max-h-full max-w-full object-contain"
          style={{ imageRendering: PET_DRAWINGS[id] ? 'auto' : 'pixelated', width: '100%', height: '100%' }}
        />
      )}
    </span>
  )
}
