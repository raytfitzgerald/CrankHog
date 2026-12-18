// pokeHog's overworld: maps, walking, scripts and saves. The chapters' content lives beside the rules.
export * from './types'
export * from './flags'
export * from './map'
export * from './move'
export * from './script'
export * from './save'
export * from './rides'
export * from './paint'
export * from './chapter1'
import { BARN, BRIDGE, CHAPTER1_SCRIPTS, FARMHOUSE, FARMYARD } from './chapter1'
import { type GameMap, type Script } from './types'

export const MAPS: Readonly<Record<string, GameMap>> = { [FARMHOUSE.id]: FARMHOUSE, [FARMYARD.id]: FARMYARD, [BARN.id]: BARN, [BRIDGE.id]: BRIDGE }
export const SCRIPTS: Readonly<Record<string, Script>> = { ...CHAPTER1_SCRIPTS }

/** Where a new game starts: Loin's bed, Chapter 1. */
export const NEW_GAME = { chapter: 1, map: FARMHOUSE.id, x: 3, y: 2, dir: 'left' as const }
