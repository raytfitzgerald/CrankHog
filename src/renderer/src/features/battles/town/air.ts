// What's in the air over each part of the town (core/battles/hub/feel.ts): petals, leaves, sea spray, heat shimmer,
// pollen, quarry dust or snow, drawn over the picture with its tint. Worked out from the clock and a seed per speck,
// so nothing is kept between frames; under Reduce Motion the specks hold still.
import type { Air, Feel } from '@core/battles/hub/feel'

const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

interface Kind {
  readonly n: number
  readonly colours: readonly string[]
  /** Pixels a second, across and down. */
  readonly vx: number
  readonly vy: number
  readonly sway: number
  readonly size: readonly [number, number]
  readonly alpha: number
  /** How much the camera moving shifts it: 1 moves with the ground, 0 stays on the screen. */
  readonly depth: number
}

const KINDS: Readonly<Record<Exclude<Air, 'none' | 'shimmer'>, Kind>> = {
  petals: { n: 14, colours: ['#ffc4d8', '#ffdbe7', '#ff9fbf'], vx: 14, vy: 18, sway: 10, size: [4, 3], alpha: 0.85, depth: 0.6 },
  leaves: { n: 22, colours: ['#e0782a', '#c9541c', '#f0a640', '#9a4a1a'], vx: 22, vy: 26, sway: 14, size: [5, 4], alpha: 0.9, depth: 0.7 },
  spray: { n: 26, colours: ['#ffffff', '#dff2ff'], vx: -30, vy: -4, sway: 4, size: [2, 2], alpha: 0.5, depth: 0.3 },
  pollen: { n: 26, colours: ['#f6e27a', '#fff4b0'], vx: 6, vy: -8, sway: 8, size: [2, 2], alpha: 0.7, depth: 0.4 },
  dust: { n: 34, colours: ['#e09a62', '#c97a44', '#f2c08e'], vx: 70, vy: 6, sway: 3, size: [3, 2], alpha: 0.6, depth: 0.5 },
  snow: { n: 60, colours: ['#ffffff', '#eef4ff'], vx: -8, vy: 34, sway: 9, size: [3, 3], alpha: 0.9, depth: 0.5 },
}

/** Draws the feel over a frame `w`×`h`, the camera at `camX`, `camY`, `t` seconds in. */
export function drawAir(g: CanvasRenderingContext2D, feel: Feel, w: number, h: number, camX: number, camY: number, t: number, still: boolean): void {
  if (feel.tint) {
    g.fillStyle = feel.tint
    g.fillRect(0, 0, w, h)
  }
  const time = still ? 0 : t
  if (feel.air === 'shimmer') {
    // heat off the salt: faint bright bands that waver near the ground
    for (let i = 0; i < 7; i++) {
      const y = Math.round(h * (0.35 + 0.09 * i) + Math.sin(time * 1.6 + i) * 3)
      g.fillStyle = `rgba(255,255,255,${0.05 + 0.03 * Math.sin(time * 2 + i * 1.7)})`
      g.fillRect(0, y, w, 2)
    }
    return
  }
  if (feel.air === 'none') return
  const k = KINDS[feel.air]
  g.globalAlpha = k.alpha
  for (let i = 0; i < k.n; i++) {
    const sx = hash(i),
      sy = hash(i + 50),
      sp = 0.6 + hash(i + 100) * 0.8
    const x = (((sx * w + k.vx * sp * time - camX * k.depth + Math.sin(time * 1.3 + i) * k.sway) % w) + w) % w
    const y = (((sy * h + k.vy * sp * time - camY * k.depth) % h) + h) % h
    g.fillStyle = k.colours[i % k.colours.length]!
    g.fillRect(Math.round(x), Math.round(y), k.size[0], k.size[1])
  }
  g.globalAlpha = 1
}
