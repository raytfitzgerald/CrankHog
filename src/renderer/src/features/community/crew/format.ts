// Words and numbers the crew race's parts share.

/** Play money: "$10", "$13.50". */
export const money = (x: number) => `$${Number.isInteger(x) ? x : x.toFixed(2)}`

/** "2:10 faster" / "1:05 slower" / "no change", from seconds (negative is faster). */
export function changeText(s: number): string {
  const m = Math.floor(Math.abs(s) / 60)
  const sec = Math.round(Math.abs(s) % 60)
  const t = `${m}:${String(sec).padStart(2, '0')}`
  return Math.abs(s) < 5 ? 'no change' : s < 0 ? `${t} faster` : `${t} slower`
}
