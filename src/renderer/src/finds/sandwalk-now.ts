import type { SandwalkState } from '@core/nature/rustback/sandwalk'

/**
 * How the ride's crossing of the dunes is going (runtime/sandwalk.ts says), read each frame by what's out there. `drawn`
 * is the other way round: a view is up that shows them riding it, so what they found is said once they're off it.
 */
export const sandwalkNow: { state: SandwalkState; near: number; drawn: boolean } = { state: 'away', near: 0, drawn: false }
