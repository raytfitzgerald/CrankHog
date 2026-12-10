// Words and numbers the crew race's parts share.

/** Play money: "$10", "$13.50". */
export const money = (x: number) => `$${Number.isInteger(x) ? x : x.toFixed(2)}`

/** A change in time as h:mm:ss with its sign: "−0:02:30" faster, "+0:01:00" slower (the real minus sign). */
export function signedTime(s: number): string {
  const a = Math.round(Math.abs(s))
  const t = `${Math.floor(a / 3600)}:${String(Math.floor((a % 3600) / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`
  return a === 0 ? `±${t}` : `${s < 0 ? '−' : '+'}${t}`
}

/** The colour of a change: faster is good, slower is bad, a few seconds is nothing. */
export const changeTone = (s: number) => (s < -4 ? 'text-good' : s > 4 ? 'text-bad' : 'text-ink-faint')
