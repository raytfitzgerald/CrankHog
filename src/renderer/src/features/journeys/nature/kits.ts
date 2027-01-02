import type { Cover, CountryHour, CountryLook, Part, RoadPath } from '@core/nature'
import type * as THREE from 'three'
import { bristlefernKit } from './bristlefern/kit'
import { cindermawKit } from './cindermaw/kit'
import type { CountryUniforms } from './country-shaders'
import { everestKit } from './everest/kit'
import type { GroundUniforms } from './ground-material'
import { rustbackKit } from './rustback'
import type { SkyUniforms } from './sky-and-water'

// What a country draws its own way. One without a kit is drawn as the Tuskhorn
// Loop is: rock, snow and autumn meadows, spruces, and lakes. A new country
// that needs more has a folder of its own and a line in KITS.

/** What grows on a country's ground, asked for a square at a time (plants-scene.ts is the usual one). */
export interface Flora {
  readonly group: THREE.Group
  got: (kind: string, i: number, j: number, plants: Float32Array, hour: CountryHour) => void
  /** Returns how many squares are still on their way. */
  update: (x: number, y: number, amount: number, hour: CountryHour) => number
  /** Pictures of its own to take before the frame. */
  takePictures: (renderer: THREE.WebGLRenderer) => void
  dispose: () => void
}

/** Each frame: the camera and the time, how much a device can draw (0 to 1), and whether anything may move. */
export interface ExtrasFrame {
  /** The camera in the country: metres east and north, and its height. */
  x: number
  y: number
  z: number
  /** Stops under Reduce Motion. */
  seconds: number
  amount: number
  /** The light everything's asked for in. */
  hour: CountryHour
}

/** What else there is: the sea, smoke, animals. Placed in the country's metres (x east, y up, z south). */
export interface Extras {
  readonly group: THREE.Group
  /** Returns how much of it is still on its way, if it has to wait for any. */
  update: (f: ExtrasFrame) => number | void
  /** The file its pieces are built from has come (countries.ts `builds`); then each piece it asked for. */
  file?: (file: Uint8Array) => void
  got?: (id: string, part: Part, hour: CountryHour) => void
  /** Pictures of its own to take before the frame, seen from `camera`. */
  takePictures?: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void
  /** How much the ground lights the riders from below, on top of the country's own light: 0 to 1, and in what colour. */
  uplight?: () => { much: number; colour: THREE.Color }
  /** The light changed. `plain` is false under the shop's weather and its moon, when the sky's `look` isn't what's up. */
  lit: (look: CountryLook, plain: boolean) => void
  /** A climber has hold of a rope, or nobody has. */
  hold?: (at: RopeGrip | null) => void
  /** Where each of a rope team is tied in, the rider first, in the country's metres (x east, y up, z south); nobody else, and there's no rope. */
  team?: (ties: readonly THREE.Vector3[]) => void
  dispose: () => void
}

/** A hand on a fixed rope: how far along it, the stakes it's tied to either side, and how far it's moved there from where it hangs. */
export interface RopeGrip {
  m: number
  from: number
  to: number
  pull: THREE.Vector3
}

export interface KitContext {
  u: CountryUniforms
  sky: SkyUniforms
  /** The way through it, for what's put along it. */
  path: RoadPath
  /** The ground's height at a place from the finest square there is, or null before there's one. */
  groundAt: (x: number, y: number) => number | null
  /** What's seen in the lakes is on this layer too. */
  mirrored: number
  /** Asks for a piece of the country's own scenery by name. */
  ask: (id: string) => void
}

export interface CountryKit {
  /** `mirror` is the ground as it is in a lake's picture. */
  ground?: (u: CountryUniforms, ground: GroundUniforms, mirror: boolean) => THREE.Material
  /** The road's own look. */
  road?: (u: CountryUniforms, sky: SkyUniforms) => THREE.Material
  plants?: (c: KitContext, ask: (kind: string, i: number, j: number) => void) => Flora
  extras?: (c: KitContext) => Extras
  /** The picture of what covers the ground, once it's worked out (core/nature cover.ts). */
  covered?: (cover: Cover) => void
}

/** Made afresh for each scene, so nothing's shared between two. */
export const KITS: Readonly<Record<string, () => CountryKit>> = {
  'bristlefern-coast': bristlefernKit,
  everest: everestKit,
  'rustback-canyon': rustbackKit,
  'cindermaw-island': cindermawKit,
}
