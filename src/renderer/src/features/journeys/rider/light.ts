import * as THREE from 'three'

// The 3D view's daylight: which way the sun is, the shadows it throws from the riders, trees and
// buildings, and the ground that takes them. The map draws its own terrain, which three.js can't put a
// shadow on, so the shadow goes on a copy of the near ground patch (ground.ts) that only ever darkens
// what the map drew. Shadows are drawn in a box around the rider and fade out before its edge.

/** Toward the sun: mid-morning high, so the shadows are long enough to see and short enough to read. */
export const SUN_AT: readonly [number, number, number] = [-0.62, 0.78, 0.42]

/** Half the shadow box, m, and how far ahead of the rider it's centred (most of what the camera sees is ahead). */
export const SHADOW_HALF_M = 60
const SHADOW_AHEAD_M = 42
/** How far up the sun's ray the shadow camera sits, and how deep it looks, m: over the tallest tower, down past a hairpin or two. */
const SHADOW_UP_M = 180
const SHADOW_DEEP_M = 360

/** How strong the shadows are under each look (rider-layer's lightUp): crisp in sun, hardly there under cloud, none in fog. */
const SHADOWS: Record<string, number> = { day: 1, golden: 1, moon: 1, meteors: 1, snow: 0.35, sandstorm: 0.3, rain: 0.15, fog: 0 }
export const shadowIn = (look: string): number => SHADOWS[look] ?? 1

/**
 * `v` moved to the nearest whole texel of the shadow map along the map's own two axes, so a shadow's edge doesn't
 * crawl as the rider carries the box along.
 */
export function snapToTexels(v: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, texelM: number): THREE.Vector3 {
  const r = v.dot(right)
  const u = v.dot(up)
  return v.addScaledVector(right, Math.round(r / texelM) * texelM - r).addScaledVector(up, Math.round(u / texelM) * texelM - u)
}

/** The shadow map's size at each step down, px; 0 is no shadows, the soft blob under each bike taking over. */
export const SHADOW_STEPS = [2048, 1024, 0] as const
/** A frame slower than this counts as slow (under about 40 a second), ms. */
const SLOW_MS = 24
/** How many frames are weighed at a time, how many of them slow is too many, and how long a new view settles first, ms. */
const WEIGH_FRAMES = 150
const TOO_MANY = 0.6
const SETTLE_MS = 8_000

/**
 * Steps the shadows down on a device that can't keep up with them, and never back up in the same view: going back and
 * forth would show. Only frames drawn at the full rate count (an unfocused window draws at half on purpose).
 */
export class ShadowPace {
  private step: number
  private seen = 0
  private slow = 0
  private from: number | null = null

  constructor(maxPx: number = SHADOW_STEPS[0]) {
    this.step = Math.max(
      0,
      SHADOW_STEPS.findIndex((px) => px <= maxPx),
    )
  }

  get px(): number {
    return SHADOW_STEPS[this.step]!
  }

  /** A frame drawn at `now` that took `ms` since the last one. */
  frame(now: number, ms: number, full: boolean): void {
    this.from ??= now
    // a gap that long is the page coming back, not a slow frame
    if (!full || ms > 1_000 || now - this.from < SETTLE_MS || this.px === 0) return
    this.seen++
    if (ms > SLOW_MS) this.slow++
    if (this.seen < WEIGH_FRAMES) return
    if (this.slow > WEIGH_FRAMES * TOO_MANY) {
      this.step++
      this.from = now
    }
    this.seen = this.slow = 0
  }
}

/** The sun's shadow, kept around the rider. */
export class SunShadow {
  private readonly right = new THREE.Vector3()
  private readonly up = new THREE.Vector3()
  private readonly to = new THREE.Vector3()
  private readonly m = new THREE.Matrix4()
  /** Sees nothing but the sun: drawing the scene through it draws the shadow map alone. */
  private readonly nothing = new THREE.Camera()

  constructor(private readonly sun: THREE.DirectionalLight) {
    const c = sun.shadow.camera
    // the shadow camera by its own layers (three goes by them only when one past the first is on), the sun on the empty one
    c.layers.enable(1)
    sun.layers.enable(NO_ONES_LAYER)
    this.nothing.layers.set(NO_ONES_LAYER)
    c.left = c.bottom = -SHADOW_HALF_M
    c.right = c.top = SHADOW_HALF_M
    c.near = 1
    c.far = SHADOW_DEEP_M
    c.updateProjectionMatrix()
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.05
    sun.shadow.radius = 1.4
  }

  /** Before a frame: `px` the map's size (0 for none), the box ahead of the rider at `at` (facing `heading`), the sun toward `dir`. */
  update(px: number, strength: number, at: THREE.Vector3, heading: number, dir: readonly [number, number, number]): void {
    const { sun } = this
    const on = px > 0 && strength > 0
    if (sun.castShadow !== on) sun.castShadow = on
    this.to.set(...dir).normalize()
    if (on) {
      if (sun.shadow.mapSize.x !== px) sun.shadow.mapSize.set(px, px)
      sun.shadow.intensity = strength
      const h = (heading * Math.PI) / 180
      sun.target.position.set(at.x + Math.sin(h) * SHADOW_AHEAD_M, at.y, at.z - Math.cos(h) * SHADOW_AHEAD_M)
      // the shadow camera's own axes, as three's lookAt makes them
      this.m.lookAt(this.to, ORIGIN, UP).extractBasis(this.right, this.up, AWAY)
      snapToTexels(sun.target.position, this.right, this.up, (2 * SHADOW_HALF_M) / px)
    } else sun.target.position.copy(at)
    sun.position.copy(sun.target.position).addScaledVector(this.to, SHADOW_UP_M)
    sun.target.updateMatrixWorld()
  }

  /**
   * Draws the shadow map, once a frame and before the scene. MapLibre squeezes the depth of what's drawn in its context
   * (`range`, which three.js never sets nor knows of): right for the scene, which shares the map's depth buffer, but in
   * the shadow map it put everything a metre nearer the sun than it is, and riders in the shade of themselves.
   */
  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, range: readonly [number, number]): void {
    if (!this.sun.castShadow) return
    const gl = renderer.getContext()
    gl.depthRange(0, 1)
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, this.nothing)
    gl.depthRange(range[0], range[1])
  }
}
/** A layer nothing is drawn on. */
const NO_ONES_LAYER = 31
const ORIGIN = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const AWAY = new THREE.Vector3()

/**
 * Has what's solid under `root` throw and take shadows. Glass, glows, flat pictures (a photo head, a sign) and shapes
 * drawn by shaders of their own don't: their shadow would be of the card, not of what's on it.
 */
export function shadows(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const mats = (Array.isArray(o.material) ? o.material : [o.material]) as THREE.Material[]
    const solid = mats.every((m) => m instanceof THREE.MeshStandardMaterial && !m.transparent && m.depthWrite)
    o.castShadow = o.receiveShadow = solid
  })
}

const catcherVertex = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute vec2 maskUv;
uniform vec3 eye;
uniform float depthBiasM;
varying vec2 vMask;
void main() {
  vMask = maskUv;
  vec3 transformedNormal = normal;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;
  #define HAS_NORMAL
  #include <shadowmap_vertex>
  // as the ground's detail: its depth pulled toward the camera so the terrain doesn't hide it, its place kept (ground.ts)
  vec4 clip = projectionMatrix * mvPosition;
  vec4 nearer = projectionMatrix * viewMatrix * vec4(worldPosition.xyz + normalize(eye - worldPosition.xyz) * depthBiasM, 1.0);
  gl_Position = vec4(clip.xy, nearer.z / nearer.w * clip.w, clip.w);
}
`
const catcherFragment = /* glsl */ `
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform sampler2D mask;
uniform vec3 shade;
varying vec2 vMask;
void main() {
  float dark = 0.0;
#if NUM_DIR_LIGHT_SHADOWS > 0
  vec2 c = vDirectionalShadowCoord[0].xy;
  float edge = min(min(c.x, c.y), min(1.0 - c.x, 1.0 - c.y));
  // none on the water, which has its own surface over it
  dark = (1.0 - getShadowMask()) * smoothstep(0.0, 0.14, edge) * texture2D(mask, vMask).a;
#endif
  gl_FragColor = vec4(mix(vec3(1.0), shade, dark), 1.0);
}
`

/** The ground's shadows: the near patch drawn again, darkening only, with the shade a little blue as sky-lit shade is. */
export class ShadowCatcher {
  readonly mesh: THREE.Mesh
  private readonly material: THREE.ShaderMaterial

  constructor(private readonly ground: { mesh: THREE.Mesh; mask: () => THREE.Texture | null; level: { depthBiasM: number } }) {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
        mask: { value: null },
        eye: { value: new THREE.Vector3() },
        depthBiasM: { value: ground.level.depthBiasM },
        shade: { value: new THREE.Color().setRGB(0.42, 0.47, 0.6) },
      },
      vertexShader: catcherVertex,
      fragmentShader: catcherFragment,
      lights: true,
      // not marked transparent, so it's drawn with the solid things, ahead of them all: under the riders, over the map
      transparent: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.ZeroFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    })
    this.mesh = new THREE.Mesh(ground.mesh.geometry, this.material)
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -2
    this.mesh.visible = false
  }

  /** Once a frame, after the ground patch has moved: `on` with the sun's shadows. */
  update(on: boolean, eye: THREE.Vector3): void {
    const mask = this.ground.mask()
    this.mesh.visible = on && !!mask && this.ground.mesh.visible
    if (!this.mesh.visible) return
    this.mesh.geometry = this.ground.mesh.geometry
    this.mesh.position.copy(this.ground.mesh.position)
    this.material.uniforms.mask!.value = mask
    ;(this.material.uniforms.eye!.value as THREE.Vector3).copy(eye)
  }

  /** Its geometry and mask are the ground's own, freed there. */
  dispose(): void {
    this.mesh.removeFromParent()
    this.material.dispose()
  }
}
