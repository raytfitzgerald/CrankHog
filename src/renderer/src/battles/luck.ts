// A fight's luck seed (core/battles/luck.ts): made once as the fight starts and kept with it, so every replay of it,
// on any device, lands the same hits.
export const newLuck = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
