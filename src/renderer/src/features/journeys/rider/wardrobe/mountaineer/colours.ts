import * as THREE from 'three'
import { MOUNTAINEER } from '@core/wardrobe'
import { plain } from './stuff'

/** A colour of the outfit's as GLSL. */
export const glsl = (hex: string): string => {
  const c = new THREE.Color(hex)
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`
}
export const EMBER = MOUNTAINEER.ember
export const WEB = plain(MOUNTAINEER.web, 0.85)
export const BUCKLE = plain('#0c0d0f', 0.4)
export const ALLOY = plain('#c4cad1', 0.3, 0.45)
export const ember = (rough: number, metal = 0) => plain(EMBER, rough, metal)
