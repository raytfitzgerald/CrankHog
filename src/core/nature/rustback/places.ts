import type { River, Rock, Wall } from './walls'

// How far any place in Rustback Canyon is from its river and from its rock.

const CELL_M = 40
const key = (a: number, b: number) => a * 100_003 + b
export const FAR_M = 1e6

export interface WallNear {
  /** Metres out in front of the nearest wall's foot; under 0, back behind it. */
  out: number
  /** How far back that wall's top is, and how high it goes. */
  run: number
  high: number
}

export class Places {
  private readonly rivers = new Map<number, number[]>()
  private readonly rocks = new Map<number, number[]>()
  private readonly river: River
  private readonly walls: Wall[]

  constructor(rock: Rock) {
    this.river = rock.river
    this.walls = rock.walls
    const add = (to: Map<number, number[]>, x0: number, y0: number, x1: number, y1: number, reach: number, ...what: number[]) => {
      const c = (v: number) => Math.floor(v / CELL_M)
      for (let a = c(Math.min(x0, x1) - reach); a <= c(Math.max(x0, x1) + reach); a++) {
        for (let b = c(Math.min(y0, y1) - reach); b <= c(Math.max(y0, y1) + reach); b++) {
          const k = key(a, b)
          const list = to.get(k)
          if (list) list.push(...what)
          else to.set(k, what.slice())
        }
      }
    }
    const { river: r } = rock
    for (let i = 0; i + 1 < r.count; i++) add(this.rivers, r.x[i]!, r.y[i]!, r.x[i + 1]!, r.y[i + 1]!, 120, i)
    rock.walls.forEach((w, n) => {
      for (let i = 0; i < w.count - (w.closed ? 0 : 1); i++) {
        const j = (i + 1) % w.count
        add(this.rocks, w.x[i]!, w.y[i]!, w.x[j]!, w.y[j]!, 40, n, i)
      }
    })
  }

  /** Metres from the water's edge, under 0 in it; FAR_M past 120 m or so. `z` is the water's height there. */
  water(x: number, y: number): { d: number; z: number } {
    const list = this.rivers.get(key(Math.floor(x / CELL_M), Math.floor(y / CELL_M)))
    let d = FAR_M
    let z = 0
    const r = this.river
    for (const i of list ?? []) {
      const dx = r.x[i + 1]! - r.x[i]!
      const dy = r.y[i + 1]! - r.y[i]!
      const t = Math.max(0, Math.min(1, ((x - r.x[i]!) * dx + (y - r.y[i]!) * dy) / (dx * dx + dy * dy || 1)))
      const e = Math.hypot(r.x[i]! + dx * t - x, r.y[i]! + dy * t - y) - (r.half[i]! + (r.half[i + 1]! - r.half[i]!) * t)
      if (e < d) {
        d = e
        z = r.z[i]! + (r.z[i + 1]! - r.z[i]!) * t
      }
    }
    return { d, z }
  }

  /** The nearest wall within 40 m or so, or null. */
  wall(x: number, y: number): WallNear | null {
    const list = this.rocks.get(key(Math.floor(x / CELL_M), Math.floor(y / CELL_M)))
    if (!list) return null
    let best = Infinity
    let out: WallNear | null = null
    for (let k = 0; k < list.length; k += 2) {
      const w = this.walls[list[k]!]!
      const i = list[k + 1]!
      const j = (i + 1) % w.count
      const dx = w.x[j]! - w.x[i]!
      const dy = w.y[j]! - w.y[i]!
      const t = Math.max(0, Math.min(1, ((x - w.x[i]!) * dx + (y - w.y[i]!) * dy) / (dx * dx + dy * dy || 1)))
      const [ex, ey] = [x - w.x[i]! - dx * t, y - w.y[i]! - dy * t]
      const d = Math.hypot(ex, ey)
      if (d >= best) continue
      best = d
      // the rock is on its left
      out = { out: dx * ey - dy * ex > 0 ? -d : d, run: w.run[i]!, high: w.top[i]! - w.foot[i]! }
    }
    return out
  }

  /** Whether a place is inside a wall, or closer in front of it than `clearM`. */
  inRock(x: number, y: number, clearM: number): boolean {
    const w = this.wall(x, y)
    return !!w && w.out < clearM && w.out > -(w.run + 8)
  }
}
