// A colour darkened by a factor, channel by channel: the muscle suit's lines and shading, from the rider's own skin.
export function darken(hex: string, k: number): string {
  const n = parseInt(hex.slice(1, 7), 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k))))
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
}
