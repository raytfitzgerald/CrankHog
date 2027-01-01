// The Spartan war chariot parked behind the avatar, side on and facing left as
// every bike of theirs stands: the bronze-shod car on its tall wheel, and its
// pair of black horses waiting at the pole.
import type { BikeLook } from '../wardrobe'
import { hex, mix, type Pixel } from '../pixel-road/color'
import { BRAND } from '../pixel-road/palettes'
import type { Art } from './art'

type Vec = readonly [number, number]

const NIGHT = hex(BRAND.night)
const HIDE = hex('#5a3a1e')
const PALE = hex('#8a5a30')
const STEEL = hex('#c9ccd1')

function path(art: Art, pts: readonly Vec[], c: Pixel, th = 2): void {
  for (let i = 1; i < pts.length; i++) art.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], c, th)
}

/** One of the pair, standing, `dx` across and `dy` up from the near one's place; the far one (`far`) in its shade. */
function horse(art: Art, b: BikeLook, g: number, dx: number, far: boolean): void {
  const dim = (c: Pixel): Pixel => (far ? mix(c, NIGHT, 0.4) : c)
  const coat = dim(hex('#40343a'))
  const coatD = dim(hex('#2b2329'))
  const sheen = dim(hex('#5b4a50'))
  const mane = dim(hex('#1d181c'))
  const hoof = dim(hex('#8b7a66'))
  const bronze = dim(hex(b.trim))
  const red = dim(hex(b.spokes ?? '#a8212b'))
  const up = far ? 3 : 0
  const at = (x: number, y: number): Vec => [x + dx, g - y - up]
  const leg = (x: number, back: boolean, c: Pixel) => {
    path(art, back ? [at(x - 1, 27), at(x + 2, 14), at(x + 1, 3)] : [at(x, 27), at(x, 13), at(x, 3)], c, 2)
    path(art, [at(x, 27), at(x + (back ? 1 : 0), 20)], c, 4)
    const [hx] = at(back ? x + 1 : x, 0)
    art.rect(hx - 2, g - 2 - up, 4, 3 + (far ? 1 : 0), hoof)
  }
  leg(26, false, coatD)
  leg(54, true, coatD)
  path(art, [at(59, 34), at(63, 28), at(63, 14)], mane, 3)
  // the body, the neck and the head
  art.ellipse(41 + dx, g - 31 - up, 17, 7, coat)
  art.ellipse(26 + dx, g - 32 - up, 7, 8, coat)
  art.ellipse(54 + dx, g - 32 - up, 7, 8, coat)
  art.line(34 + dx, g - 36 - up, 50 + dx, g - 36 - up, sheen, 1)
  art.poly([at(20, 34), at(30, 37), at(20, 51), at(14, 53), at(12, 47)], coat)
  art.poly([at(18, 53), at(12, 53), at(4, 43), at(4, 39), at(9, 38), at(13, 43), at(17, 46)], coat)
  path(art, [at(18, 52), at(24, 45), at(30, 38)], mane, 3)
  // the ears; bronze down the face, the collar and breastplate, the strap round the barrel
  path(art, [at(14, 53), at(12, 58)], coatD, 2)
  path(art, [at(14, 53), at(6, 43)], bronze, 2)
  path(art, [at(29, 38), at(24, 31), at(20, 26)], bronze, 3)
  path(art, [at(33, 36), at(33, 22)], red, 2)
  // the plume, falling back over the mane
  path(art, [at(16, 54), at(19, 59), at(24, 58), at(27, 53)], red, 3)
  path(art, [at(7, 40), at(20, 41), at(32, 37)], HIDE, 1)
  leg(23, false, coat)
  leg(51, true, coat)
}

/** The whole rig, outlined. */
export function drawChariot(art: Art, b: BikeLook, g: number): Art {
  const wood = hex(b.colour)
  const bronze = hex(b.trim)
  const red = hex(b.spokes ?? '#a8212b')
  const eye = hex('#f4e6c8')
  const axle: Vec = [92, g - 15]
  horse(art, b, g, 8, true)
  path(art, [[78, g - 15], [54, g - 20], [32, g - 34]], PALE, 2)
  horse(art, b, g, 0, false)
  // the car's side, sweeping up to the front rail
  art.poly([[109, g - 14], [108, g - 26], [98, g - 30], [84, g - 33], [76, g - 42], [71, g - 41], [73, g - 14]], wood)
  path(art, [[109, g - 15], [108, g - 26], [98, g - 30], [84, g - 33], [76, g - 42], [71, g - 42]], bronze, 3)
  path(art, [[71, g - 41], [73, g - 14]], bronze, 2)
  path(art, [[105, g - 23], [97, g - 26], [83, g - 29], [76, g - 36]], red, 1)
  // the wheel, and the blade off its hub
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + 0.4
    art.line(axle[0] - Math.cos(a) * 11, axle[1] - Math.sin(a) * 11, axle[0] + Math.cos(a) * 11, axle[1] + Math.sin(a) * 11, red, 2)
  }
  art.ring(axle[0], axle[1], 14, hex('#171b26'), 2)
  art.ring(axle[0], axle[1], 12, PALE, 2)
  path(art, [axle, [100, g - 12], [107, g - 6]], STEEL, 2)
  art.ellipse(axle[0], axle[1], 2.5, 2.5, bronze)
  // the reins, looped over the rail
  path(art, [[76, g - 42], [54, g - 39], [32, g - 37]], HIDE, 1)
  art.outline(NIGHT)
  art.dot(12, g - 48, eye)
  return art
}
