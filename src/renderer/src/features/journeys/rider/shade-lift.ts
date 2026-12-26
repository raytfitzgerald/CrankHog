import * as THREE from 'three'
import type { GroundDetail } from './ground'

// Aerial photos carry their own shade, and in woods and on slopes facing away from the sun it's nearly black, with a
// blue cast: beside the sunlit trees and grass drawn here, the ground looked like a hole. So on land (never the road or
// water) the photo's darks are lifted to a mossy brown-green before anything else goes over it.
// It works round a middle tone (`STAYS`), so ground that's already lit keeps the photo's own colour.

type RGB = readonly [number, number, number]

/** What the darkest ground is lifted by, at full strength, of 1. */
export const LIFT: RGB = [0.2, 0.22, 0.1]
/** How much of the photo's own colour is kept, at full strength. */
export const KEEP = 0.9
/** The tone each channel is left at: anything darker comes up toward it, anything brighter hardly moves. */
export const STAYS: RGB = [LIFT[0] / (LIFT[0] + 1 - KEEP), LIFT[1] / (LIFT[1] + 1 - KEEP), LIFT[2] / (LIFT[2] + 1 - KEEP)]
/** How strongly each land cover is lifted. A lot of dark ground has no cover on the map at all, so anything else is lifted too. */
export const STRENGTH = { wood: 1, grass: 0.8, rock: 0.5, other: 0.8 } as const

/** What the blending below does to one channel of the photo (0-1), at a strength (0-1): the shader's sum, for the tests. */
export const lifted = (photo: number, lift: number, strength: number): number => lift * strength * (1 - photo) + photo * (1 - (1 - KEEP) * strength)

const f = (n: number) => n.toFixed(4)

const vertexShader = /* glsl */ `
attribute vec2 maskUv;
uniform vec3 eye;
uniform float depthBiasM;
varying vec2 vMask;
varying vec3 vWorld;
void main() {
  vMask = maskUv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  // as the ground's detail: its depth pulled toward the camera so the terrain doesn't hide it, its place kept (ground.ts)
  vec4 clip = projectionMatrix * viewMatrix * w;
  vec4 nearer = projectionMatrix * viewMatrix * vec4(w.xyz + normalize(eye - w.xyz) * depthBiasM, 1.0);
  gl_Position = vec4(clip.xy, nearer.z / nearer.w * clip.w, clip.w);
}
`

const fragmentShader = /* glsl */ `
uniform sampler2D mask;
uniform vec3 rider;
varying vec2 vMask;
varying vec3 vWorld;
void main() {
  // the land cover as ground.ts paints it: red grass, green rock, blue woods, white road, black anything else
  vec4 m = texture2D(mask, vMask);
  float road = min(m.r, min(m.g, m.b));
  float other = 1.0 - max(m.r, max(m.g, m.b));
  float k = (m.b - road) * ${f(STRENGTH.wood)} + (m.r - road) * ${f(STRENGTH.grass)} + (m.g - road) * ${f(STRENGTH.rock)} + other * ${f(STRENGTH.other)};
  float dist = distance(vWorld.xz, rider.xz);
  // the far patch takes over just as the near one lets go, so there's no seam between them
#ifdef FAR
  k *= smoothstep(110.0, 180.0, dist) * (1.0 - smoothstep(600.0, 950.0, dist));
#else
  k *= 1.0 - smoothstep(110.0, 180.0, dist);
#endif
  k *= smoothstep(0.0, 0.1, min(min(vMask.x, vMask.y), min(1.0 - vMask.x, 1.0 - vMask.y))) * m.a;
  gl_FragColor = vec4(vec3(${LIFT.map(f).join(', ')}) * k, 1.0 - ${f(1 - KEEP)} * k);
}
`

/** One ground patch drawn again to lift its darks: under its own detail, the sun's shadows, the riders and the scenery. */
export class ShadeLift {
  readonly mesh: THREE.Mesh
  private readonly material: THREE.ShaderMaterial

  constructor(private readonly ground: Pick<GroundDetail, 'mesh' | 'mask' | 'level'>) {
    this.material = new THREE.ShaderMaterial({
      defines: ground.level.far ? { FAR: '' } : {},
      uniforms: {
        mask: { value: null },
        eye: { value: new THREE.Vector3() },
        rider: { value: new THREE.Vector3() },
        depthBiasM: { value: ground.level.depthBiasM },
      },
      vertexShader,
      fragmentShader,
      // not marked transparent, so it's drawn before the ground's detail, which then shows on what this brought up
      transparent: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      // colour × (1 - photo) + photo × alpha: `lifted` above
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneMinusDstColorFactor,
      blendDst: THREE.SrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    })
    this.mesh = new THREE.Mesh(ground.mesh.geometry, this.material)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
  }

  /** Once a frame, after the ground patch has moved: `on` unless the ground isn't the photo's (snow, the moon). */
  update(on: boolean, eye: THREE.Vector3, rider: THREE.Vector3): void {
    const mask = this.ground.mask()
    this.mesh.visible = on && !!mask && this.ground.mesh.visible
    if (!this.mesh.visible) return
    this.mesh.geometry = this.ground.mesh.geometry
    this.mesh.position.copy(this.ground.mesh.position)
    this.material.uniforms.mask!.value = mask
    ;(this.material.uniforms.eye!.value as THREE.Vector3).copy(eye)
    ;(this.material.uniforms.rider!.value as THREE.Vector3).copy(rider)
  }

  /** Its geometry and mask are the ground's own, freed there. */
  dispose(): void {
    this.mesh.removeFromParent()
    this.material.dispose()
  }
}
