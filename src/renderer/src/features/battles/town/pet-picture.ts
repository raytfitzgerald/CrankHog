// A pet's picture for the town's menus and scenes: the fight's own drawing where it has one, else its Locker
// pixels, sized to the text around it.
import { arenaPetArt } from '@core/battles/arena-pet'
import { EDGE, PET_DRAWINGS } from '../arena/pets'
import { Ink } from '../arena/pets/ink'

/** The picture made for an icon, and how many pixels of it make one of the art's: 96 across. */
const PX = 192
const PIXEL = 2
/** One shown large is 128 of them across. */
const LARGE = 128

function drawn(id: string, px: number): string {
  return drawnCanvas(id, px)?.toDataURL() ?? ''
}

function drawnCanvas(id: string, px: number, asleep = false): HTMLCanvasElement | null {
  const d = PET_DRAWINGS[id]
  if (!d) return null
  const c = document.createElement('canvas')
  c.width = c.height = px
  const g = c.getContext('2d')
  if (!g) return null
  const ink = new Ink()
  d.draw(ink, { t: 0, hurt: false, tired: asleep, asleep })
  if (px <= PX) ink.withoutHalo()
  // the whole of it in the picture, whatever sticks out
  const [x0, y0, x1, y1] = ink.bounds()
  const pixel = px <= PX ? PIXEL : px / LARGE
  const k = px / (Math.max(x1 - x0, y1 - y0) + EDGE)
  g.translate(px / 2 - ((x0 + x1) / 2) * k, px / 2 - ((y0 + y1) / 2) * k)
  g.scale(k, k)
  ink.draw(g, pixel)
  return c
}

const canvases = new Map<string, HTMLCanvasElement | null>()

/** The pet's picture as a canvas, for drawing straight into a scene (the paddock): made once per kind and size. */
export function petCanvas(id: string, px: number, asleep = false): HTMLCanvasElement | null {
  const key = `${id} ${px}${asleep ? ' asleep' : ''}`
  if (canvases.has(key)) return canvases.get(key)!
  if (typeof document === 'undefined') return null
  let c = drawnCanvas(id, px, asleep)
  if (!c) {
    const url = pictureOf(id, px)
    if (url) {
      // the Locker's pixels: drawn when the image has loaded, so the first frames go without
      const img = new Image()
      img.src = url
      const out = document.createElement('canvas')
      out.width = out.height = px
      img.onload = () => {
        const g = out.getContext('2d')
        if (!g) return
        g.imageSmoothingEnabled = false
        const k = px / Math.max(img.width, img.height)
        g.drawImage(img, (px - img.width * k) / 2, (px - img.height * k) / 2, img.width * k, img.height * k)
      }
      c = out
    }
  }
  canvases.set(key, c)
  return c
}

const made = new Map<string, string>()

/** The menu picture if it's been made already, without making it. */
export const madePicture = (id: string): string | null => made.get(`${id} ${PX}`) || null

/** The pet's picture as a data URL, made once per kind and size. */
export function pictureOf(id: string, px = PX): string | null {
  const key = `${id} ${px}`
  const had = made.get(key)
  if (had !== undefined) return had || null
  if (typeof document === 'undefined') return null
  let url = drawn(id, px)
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
  made.set(key, url)
  return url || null
}
