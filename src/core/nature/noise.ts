// Smooth made-up variation, the same every time for the same place.

export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v)

export function smooth(a: number, b: number, v: number): number {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** 0 to 1 for a whole-number place. */
export function pick(i: number, j: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h = Math.imul(h ^ (h >>> 16), 2246822519)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

/** 0 to 1, smooth between the whole numbers. */
export function noise(x: number, y: number): number {
  const i = Math.floor(x)
  const j = Math.floor(y)
  let u = x - i
  let v = y - j
  u = u * u * u * (u * (u * 6 - 15) + 10)
  v = v * v * v * (v * (v * 6 - 15) + 10)
  const a = pick(i, j)
  const b = pick(i + 1, j)
  const c = pick(i, j + 1)
  const d = pick(i + 1, j + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** How many of the noise's cells the picture is across before it starts again. */
export const NOISE_CELLS = 32

/**
 * The same kind of variation as a picture for the shaders, which can then look it up at any size without a shimmer: red
 * and green are one size each, blue and alpha five sizes together. Seamless.
 */
export function noisePicture(px = 1024): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(px * px * 4)
  const sum = new Float32Array(px * px)
  const layer = (seed: number, cells: number, amount: number) => {
    const corner = new Float32Array(cells * cells)
    for (let k = 0; k < corner.length; k++) corner[k] = pick((k % cells) + seed * 131, Math.floor(k / cells) + seed * 57)
    const at = new Int32Array(px)
    const ease = new Float32Array(px)
    for (let x = 0; x < px; x++) {
      const f = ((x + 0.5) / px) * cells
      const i = Math.floor(f)
      const t = f - i
      at[x] = i
      ease[x] = t * t * (3 - 2 * t)
    }
    for (let y = 0; y < px; y++) {
      const j = at[y]! * cells
      const j1 = ((at[y]! + 1) % cells) * cells
      const v = ease[y]!
      for (let x = 0; x < px; x++) {
        const i = at[x]!
        const i1 = (i + 1) % cells
        const u = ease[x]!
        sum[y * px + x]! += amount * ((corner[j + i]! * (1 - u) + corner[j + i1]! * u) * (1 - v) + (corner[j1 + i]! * (1 - u) + corner[j1 + i1]! * u) * v)
      }
    }
  }
  for (let ch = 0; ch < 4; ch++) {
    sum.fill(0)
    if (ch < 2) layer(ch + 1, NOISE_CELLS, 1)
    else for (let o = 0; o < 5; o++) layer(ch * 10 + o, NOISE_CELLS * 2 ** o, 0.5 ** (o + 1))
    for (let k = 0; k < sum.length; k++) out[k * 4 + ch] = Math.round(sum[k]! * 255)
  }
  return out
}
