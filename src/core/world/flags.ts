// Story flags: a set of names. A condition is a list of names, each one either
// set (`name`) or not set (`!name`); all of them must hold.

export type Flags = ReadonlySet<string>

export function holds(flags: Flags, when: readonly string[] | undefined): boolean {
  if (!when) return true
  return when.every((w) => (w.startsWith('!') ? !flags.has(w.slice(1)) : flags.has(w)))
}

/** The first rule whose condition holds, or undefined. */
export function pick<T extends { readonly when?: readonly string[] }>(rules: readonly T[], flags: Flags): T | undefined {
  return rules.find((r) => holds(flags, r.when))
}
