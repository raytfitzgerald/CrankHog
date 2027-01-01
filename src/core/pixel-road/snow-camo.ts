import { HOARFROST_KIT as K } from '../wardrobe/hoarfrost'
import { mhash } from './extras/pen'

// The snow camo of Operation Hoarfrost's outfit in pixels, for the Pixel Road and the avatar: soft patches of shadow on
// the white, and a twig here and there.

/** The camo's colour at a pixel of the cloth, or null where it's plain snow. */
export function snowCamo(x: number, y: number): string | null {
  const patch = Math.sin(x * 0.95 + y * 0.4 + 1) + Math.sin(y * 0.75 - x * 0.5 + 2.3)
  if (patch > 1.45) return K.slate
  if (patch > 0.75) return K.shade
  return mhash(Math.round(x) + 41, Math.round(y) + 17) < 0.05 ? K.twig : null
}
