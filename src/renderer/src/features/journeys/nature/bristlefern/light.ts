import type { CountryLook } from '@core/nature'
import * as THREE from 'three'
import type { CountryUniforms } from '../country-shaders'
import type { SkyUniforms } from '../sky-and-water'

/** The coast's own: what covers the ground, and the time, which stops under Reduce Motion. */
export interface CoastOwn {
  [name: string]: { value: unknown }
  cover: { value: THREE.Texture | null }
  seconds: { value: number }
  /** How bright a flame or a lit window looks in this light. */
  fire: { value: number }
}

interface CoastLight {
  [name: string]: { value: unknown }
  /** The sun's and the sky's light, as the scene's lamps give it. */
  sunLight: { value: THREE.Color }
  skyLight: { value: THREE.Color }
}

export type CoastUniforms = CountryUniforms & SkyUniforms & CoastOwn & CoastLight

export const coastLight = (): CoastLight => ({ sunLight: { value: new THREE.Color() }, skyLight: { value: new THREE.Color() } })

export function setCoastLight(u: CoastLight, look: CountryLook): void {
  u.sunLight.value.set(look.sun).multiplyScalar(look.sunPower)
  u.skyLight.value.set(look.sky).multiplyScalar(look.skyPower)
}

/** A material that works its own light out, and wears the country's haze. */
export function coastShader(u: CoastUniforms, vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: { ...u }, vertexShader, fragmentShader, ...more })
}

export const SHOWN = /* glsl */ `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>`
