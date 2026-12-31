import type { SandwalkState } from '@core/nature/rustback/sandwalk'

/** How the ride's crossing of the dunes is going (runtime/sandwalk.ts says), read each frame by what hunts there. */
export const sandwalkNow: { state: SandwalkState; near: number } = { state: 'away', near: 0 }
