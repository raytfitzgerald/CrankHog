// Where Rustback Canyon's rock walls stand, and its river: read from the file
// scripts/nature/rustback-land.py writes. rock.ts builds the walls from it.

/** The foot of one cliff or butte, followed with the rock on its left. */
export interface Wall {
  count: number
  /** It comes back round to where it began: a butte. */
  closed: boolean
  x: Float32Array
  y: Float32Array
  /** The ground at its foot, the ground at its top, and how far back the top is from the foot, m. */
  foot: Float32Array
  top: Float32Array
  run: Float32Array
  /** How much of it is scooped out under a roof, 0 to 1. */
  alcove: Float32Array
  /** How it's built, an index into rock.ts's STYLES. */
  style: Uint8Array
  /** Metres along to each point, and to the end. */
  along: Float32Array
  lengthM: number
}

export interface River {
  count: number
  x: Float32Array
  y: Float32Array
  /** The water's height, and how far it goes to each side. */
  z: Float32Array
  half: Float32Array
}

export interface Rock {
  walls: Wall[]
  river: River
  /** The arch over the road: where the road is under it and which way it goes there. */
  arch: { x: number; y: number; z: number; hx: number; hy: number }
}

export function decodeRock(bytes: Uint8Array): Rock {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let at = 0
  const int = () => v.getInt32((at += 4) - 4, true)
  const float = () => v.getFloat32((at += 4) - 4, true)
  const howMany = int()
  const bends = int()
  const heads = Array.from({ length: howMany }, () => ({ count: int(), closed: int() === 1 }))
  const arch = { x: float(), y: float(), z: float(), hx: float(), hy: float() }
  const total = heads.reduce((s, h) => s + h.count, 0)
  if (bytes.length !== at + (total * 7 + bends * 4) * 4) throw new Error(`Rock file: ${bytes.length} bytes for ${total} points`)
  const column = (count: number, scale: number, from = 0): Float32Array => {
    const out = new Float32Array(count)
    let sum = 0
    for (let i = 0; i < count; i++) out[i] = (sum += int()) / scale + from
    return out
  }
  const plane = (scale: number, from = 0) => heads.map((h) => column(h.count, scale, from))
  const [x, y, foot, top, run, alcove, style] = [plane(4), plane(4), plane(10, 1000), plane(10, 1000), plane(10), plane(200), plane(1)] as const
  const walls = heads.map((h, i) => {
    const along = new Float32Array(h.count)
    const [px, py] = [x[i]!, y[i]!]
    for (let k = 1; k < h.count; k++) along[k] = along[k - 1]! + Math.hypot(px[k]! - px[k - 1]!, py[k]! - py[k - 1]!)
    const last = h.count - 1
    const lengthM = along[last]! + (h.closed ? Math.hypot(px[0]! - px[last]!, py[0]! - py[last]!) : 0)
    return { ...h, x: px, y: py, foot: foot[i]!, top: top[i]!, run: run[i]!, alcove: alcove[i]!, style: Uint8Array.from(style[i]!), along, lengthM }
  })
  return { walls, arch, river: { count: bends, x: column(bends, 2), y: column(bends, 2), z: column(bends, 20, 1000), half: column(bends, 10) } }
}
