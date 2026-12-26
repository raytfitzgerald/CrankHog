/** A deterministic 0..1 from a number, so the same stretch of road always has the same things beside it. */
export const hash = (n: number): number => {
  const s = Math.sin(n * 12.9898) * 43758.5453
  return s - Math.floor(s)
}
