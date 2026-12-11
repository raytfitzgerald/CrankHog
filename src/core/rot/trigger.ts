// What a typed field says to the secret mode: "mog" anywhere turns it on, "asu frat lord" (or the meme's own
// "asu frat leader") turns it off. Read from a field's whole value as the rider types (`renderer/src/rot/start.ts`).

export type RotWord = 'on' | 'off'

/** "mog" as a word of its own: not "mogul", "smog" or "mogging". */
const MOG_WORD = /(^|[^a-z0-9])mog([^a-z0-9]|$)/i
/** "mog" still at the end of what's typed: it may yet become "mogul", so it waits for a pause or Enter. */
const MOG_AT_END = /(^|[^a-z0-9])mog$/i
const FRAT_LORD = /asu[\s\-_.]*frat[\s\-_.]*(lord|leader)/i

/**
 * What a field's value asks for. `settled` is true after a pause or on Enter: only then does a value ending in
 * "mog" count. The way out counts at once (it wins over a "mog" in the same field).
 */
export function rotWord(value: string, settled: boolean): RotWord | null {
  // untrimmed: a space after "mog" is what says the word is finished
  const v = value
  if (!v.trim()) return null
  if (FRAT_LORD.test(v)) return 'off'
  if (MOG_AT_END.test(v)) return settled ? 'on' : null
  if (MOG_WORD.test(v)) return 'on'
  return null
}

/** The value is nothing but the word or the phrase, so the field can be emptied once it has done its job. */
export function onlyTheWord(value: string): boolean {
  const v = value.trim().toLowerCase().replace(/[\s\-_.]+/g, ' ')
  return v === 'mog' || v === 'asu frat lord' || v === 'asu frat leader'
}

/** How long a value ending in "mog" waits for more typing before it counts. */
export const SETTLE_MS = 800
