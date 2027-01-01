import * as THREE from 'three'
import type { CountryLook } from '@core/nature'
import type { CountryUniforms } from '../country-shaders'
import type { SkyUniforms } from '../sky-and-water'
import type { IslandUniforms } from './ground'

/** What the island's water, smoke and rock are drawn by: the scene's own, the sky's, and the light as numbers. */
export interface IslandLight {
  [name: string]: { value: unknown }
  /** The sun's and the sky's light, as the scene's lamps give it. */
  sunLight: { value: THREE.Color }
  skyLight: { value: THREE.Color }
}

export type AllUniforms = CountryUniforms & SkyUniforms & IslandUniforms & IslandLight

export const islandLight = (): IslandLight => ({ sunLight: { value: new THREE.Color() }, skyLight: { value: new THREE.Color() } })

export function setIslandLight(u: IslandLight, look: CountryLook): void {
  u.sunLight.value.set(look.sun).multiplyScalar(look.sunPower)
  u.skyLight.value.set(look.sky).multiplyScalar(look.skyPower)
}

/** A material that works its own light out, and wears the country's haze. The shader ends with `vec4 c`. */
export function islandShader(u: AllUniforms, vertex: string, fragment: string, more: THREE.ShaderMaterialParameters = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: { ...u }, vertexShader: vertex, fragmentShader: `${fragment}`, ...more })
}

export const SHOWN = /* glsl */ `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>`
