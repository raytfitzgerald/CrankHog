// pokeHog's overworld: maps, walking, scripts and saves. The chapters' content lives beside the rules.
export * from '../../world/types'
export * from '../../world/flags'
export * from '../../world/map'
export * from '../../world/move'
export * from './script'
export * from './save'
export * from './rides'
export * from './ride-road'
export * from '../../world/paint'
export * from './chapter1'
export * from './chapter2'
export * from './chapter3'
export * from './chapter4'
export * from './chapter5'
export * from './chapter6'
export * from './chapter7'
export * from './chapter8'
export * from './chapter9'
export * from './extend'
export * from './guide'
export * from './apart'
export * from './companion'
import { BARN, BRIDGE, CHAPTER1_SCRIPTS, FARMHOUSE, FARMYARD } from './chapter1'
import { CHAPTER2_ADDS, CHAPTER2_SCRIPTS, LANE } from './chapter2'
import { CHAPTER3_ADDS, CHAPTER3_SCRIPTS, GREEN } from './chapter3'
import { BARN_NIGHT, CHAPTER4_ADDS, CHAPTER4_SCRIPTS } from './chapter4'
import { CHAPTER5_ADDS, CHAPTER5_SCRIPTS, COUNTING, DITCH, INN, TOWN } from './chapter5'
import { CHAPTER6_ADDS, CHAPTER6_SCRIPTS, FARM, HAIRPIN, HOUSE, SAWTOOTH_ROAD } from './chapter6'
import { CHAPTER7_SCRIPTS, GLOAM_CLEARING, GLOAM_EDGE, GLOAM_GATE } from './chapter7'
import { CHAPTER8_SCRIPTS, HEATH_CAMP, HEATH_ROAD, PAN_FLATS } from './chapter8'
import { BW_BILLET, BW_EAST, BW_SQUARE, CHAPTER9_SCRIPTS } from './chapter9'
import { extendAll } from './extend'
import { type GameMap, type Script } from '../../world/types'

/** Every map, with each later chapter's additions to the earlier ones (extend.ts). */
export const MAPS: Readonly<Record<string, GameMap>> = extendAll(
  { [FARMHOUSE.id]: FARMHOUSE, [FARMYARD.id]: FARMYARD, [BARN.id]: BARN, [BRIDGE.id]: BRIDGE, [LANE.id]: LANE, [GREEN.id]: GREEN,
    [TOWN.id]: TOWN, [COUNTING.id]: COUNTING, [INN.id]: INN, [DITCH.id]: DITCH, [BARN_NIGHT.id]: BARN_NIGHT,
    [SAWTOOTH_ROAD.id]: SAWTOOTH_ROAD, [HAIRPIN.id]: HAIRPIN, [FARM.id]: FARM, [HOUSE.id]: HOUSE,
    [GLOAM_GATE.id]: GLOAM_GATE, [GLOAM_CLEARING.id]: GLOAM_CLEARING, [GLOAM_EDGE.id]: GLOAM_EDGE,
    [HEATH_ROAD.id]: HEATH_ROAD, [HEATH_CAMP.id]: HEATH_CAMP, [PAN_FLATS.id]: PAN_FLATS,
    [BW_SQUARE.id]: BW_SQUARE, [BW_EAST.id]: BW_EAST, [BW_BILLET.id]: BW_BILLET },
  [CHAPTER2_ADDS, CHAPTER3_ADDS, CHAPTER4_ADDS, CHAPTER5_ADDS, CHAPTER6_ADDS],
)
export const SCRIPTS: Readonly<Record<string, Script>> = { ...CHAPTER1_SCRIPTS, ...CHAPTER2_SCRIPTS, ...CHAPTER3_SCRIPTS, ...CHAPTER4_SCRIPTS, ...CHAPTER5_SCRIPTS, ...CHAPTER6_SCRIPTS, ...CHAPTER7_SCRIPTS, ...CHAPTER8_SCRIPTS, ...CHAPTER9_SCRIPTS }

/** Where a new game starts: Loin's bed, Chapter 1. */
export const NEW_GAME = { chapter: 1, map: FARMHOUSE.id, x: 3, y: 2, dir: 'left' as const }
