// The Spartan war chariot in pixels (the Roman set's; 3D's is the renderer's
// wardrobe/chariot/): a wooden car shod in bronze on tall red-spoked wheels, two
// black horses ahead of it in bronze and red plumes, galloping a stride to each
// turn of the cranks, and the rider standing in the car with the reins.
//
// sprites-shop-more.ts reads this module only as it draws: the two import each
// other, so neither can while it's still loading.
import { hex, mix, type Pixel } from './color'
import { BRAND } from './palettes'
import { Canvas, PART } from './sprite-parts'
import { PEDAL_FRAMES, SPOKE_FRAMES } from './sprites'
import { tools, type ShopSpriteCtx, type Skeleton } from './sprites-shop'
import { chariotWheel, flutter, gallopRise, landsOn, mountLeg } from './sprites-shop-more'
import * as Wd from './sprites-wardrobe'

type Vec = readonly [number, number]

/** Where the rider stands, on their feet in the car whatever the pedals do. */
export function chariotSkeleton(): Skeleton {
  return { hip: [-17, -23], shoulder: [-15, -34], head: [-12, -38] }
}

/** How far the far horse is ahead of the near one in its stride, pedal frames. */
function farBehind(): number {
  return 2
}

/** One of the pair: `x0` is the middle of its back, `f` its frame of the gallop, `far` in the other's shade. */
function pairHorse(c: ShopSpriteCtx, x0: number, f: number, far: boolean): void {
  const t = tools(c)
  const { look, key } = c
  const night = hex(BRAND.night)
  const dim = (p: Pixel): Pixel => (far ? mix(p, night, 0.4) : p)
  const coat = dim(hex('#40343a'))
  const coatD = dim(hex('#2b2329'))
  const bronze = dim(hex(look.bike.trim))
  const red = dim(hex(look.bike.spokes ?? '#a8212b'))
  const mane = dim(hex('#1d181c'))
  const hoof = dim(hex('#8b7a66'))
  const r = gallopRise(f) + (far ? 2 : 0)
  const at = (x: number, y: number): Vec => [x0 + x * 0.84, y - r]
  const ph = key.phase ?? 0
  const wave = (i: number): number => flutter(ph, i + (far ? 2 : 0))
  const leg = (x: number, lands: number, back: boolean, col: Pixel) =>
    mountLeg(t, at(x, -13), lands, f, { l1: 6.5, l2: 7, reach: 5, lift: 5, back, col, hoof, th: [3, 1] })
  leg(8, landsOn('farFore'), false, coatD)
  leg(-10, landsOn('farHind'), true, coatD)
  // the tail, streaming or hanging
  if (ph) t.path([at(-14, -19), at(-19, -18 + wave(1)), at(-23, -15 + wave(2))], mane, 2)
  else t.path([at(-14, -19), at(-17, -15), at(-17, -9)], mane, 2)
  // the body, the neck and the head
  t.fill([at(-15, -18), at(-12, -21), at(-4, -20), at(5, -21), at(12, -19), at(13, -14), at(8, -12), at(-5, -13), at(-12, -12), at(-16, -15)], coat)
  t.L(at(-9, -12), at(6, -13), coatD, 1)
  t.fill([at(4, -20), at(12, -31), at(15, -30), at(16, -26), at(12, -17)], coat)
  t.fill([at(12, -31), at(16, -31), at(22, -25), at(22, -22), at(18, -21), at(15, -24), at(14, -28)], coat)
  // the mane along the crest
  for (let i = 0; i < 4; i++) {
    const b = at(11 - i * 2, -29 + i * 2.6)
    t.L(b, ph ? [b[0] - 4, b[1] + 1 + wave(i)] : [b[0] - 2, b[1] + 3], mane, 2)
  }
  // an ear, then bronze down the face and across the chest, the collar the pole pulls from
  t.L(at(15, -32), at(16, -35), coatD, 1)
  t.L(at(15, -31), at(21, -25), bronze, 2)
  t.path([at(13, -19), at(12, -15), at(8, -12)], bronze, 2)
  t.L(at(5, -20), at(8, -13), red, 1)
  t.D(at(16, -27), hex('#f4e6c8'))
  // the plume on its poll
  t.path(ph ? [at(13, -33), at(10, -35 + wave(0)), at(6, -34 + wave(1))] : [at(13, -33), at(11, -35), at(8, -33)], red, 2)
  leg(8, landsOn('nearFore'), false, coat)
  leg(-10, landsOn('nearHind'), true, coat)
}

/** A cape that hangs from the shoulders into the car, its hem lifting behind as it rolls. */
function carCape(c: ShopSpriteCtx, shoulder: Vec): void {
  const { look, key } = c
  if (!look.jersey.cape) return
  const t = tools(c)
  const [x, y] = shoulder
  const w = flutter(key.phase ?? 0, 0)
  const out = key.phase ? 6 : 0
  t.fill([[x + 1, y - 1], [x - 4, y - 1], [x - 8 - out, y + 8 + w], [x - 11 - out, y + 15 + w], [x - 6, y + 17], [x - 1, y + 14]], hex(look.jersey.cape))
}

/** The chariot, its pair and the rider, drawn back to front. */
export function chariotSprite(c: ShopSpriteCtx): Skeleton {
  const t = tools(c)
  const { key, K, look, body, P } = c
  const f = key.frame % PEDAL_FRAMES
  const sk = chariotSkeleton()
  const wood = K.frame
  const bronze = hex(look.bike.trim)
  const red = hex(look.bike.spokes ?? '#a8212b')
  const steel = hex('#c9ccd1')
  const pale = hex('#8a5a30')
  const leather = hex('#5a3a1e')
  pairHorse(c, 9, (f + farBehind()) % PEDAL_FRAMES, true)
  // the pole from under the car to the yoke between them
  t.path([[-8, -9], [2, -11], [15, -19]], pale, 2)
  pairHorse(c, 5.5, f, false)
  carCape(c, sk.shoulder)
  // on their feet in the car, one ahead of the other
  t.leg(sk.hip, [-13, -8], true)
  t.torso(sk.hip, sk.shoulder, new Canvas())
  t.leg(sk.hip, [-18, -8], false)
  Wd.tunic(t.pen, look.pants, sk.hip)
  // the car's side, rising to the front rail
  t.fill([[-27, -8], [-26, -13], [-20, -16], [-11, -18], [-7, -23], [-5, -22], [-6, -8]], wood)
  t.path([[-27, -9], [-26, -13], [-20, -16], [-11, -18], [-7, -23], [-5, -23]], bronze, 2)
  t.L([-5, -22], [-6, -8], bronze, 2)
  t.L([-24, -12], [-9, -15], red, 1)
  // the near wheel over it, turning
  const w = chariotWheel()
  const [cx, cy] = P(w.at[0], w.at[1])
  const a = (key.spoke / SPOKE_FRAMES) * (Math.PI / 2)
  for (let i = 0; i < 4; i++) {
    const s = a + (i * Math.PI) / 4
    body.line(cx - Math.cos(s) * 6, cy - Math.sin(s) * 6, cx + Math.cos(s) * 6, cy + Math.sin(s) * 6, red, 1, PART.wheel)
  }
  body.circle(cx, cy, w.r, K.tire, PART.wheel)
  body.circle(cx, cy, w.r - 1, pale, PART.wheel)
  // the hub and the blade off it
  t.path([w.at, [-21, -6], [-25, -3]], steel, 1)
  t.L([-17, -9], [-16, -9], bronze, 2)
  // the reins, from the hands to the bits
  const hand: Vec = [-5, -27]
  const sag = key.phase ? 0 : 2
  t.path([hand, [8, -25 + sag], [22.5, -24 - gallopRise(f)]], leather, 1)
  t.arm(sk.shoulder, hand)
  return sk
}
