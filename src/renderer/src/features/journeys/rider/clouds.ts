import * as THREE from 'three'

// The clouds over the 3D view: a ring of heaped summer cumulus, painted once on the GPU into a picture of the
// sky all the way round (how lit each spot is, and how thick), then laid behind everything each frame in the
// look's own colours, drifting slowly. The map's own sky (road-packs-map.ts) shows between them.

/** How far up the picture reaches, degrees: the chase camera never looks higher. */
const TOP_DEG = 60
const WIDTH = 4096
const HEIGHT = 768
/** How long the clouds take to come round once, s: slow enough to notice only over a long climb. */
const ROUND_S = 9_000

export interface CloudLook {
  /** Their sunlit tops, their undersides, and the sun's glow round it, sRGB. */
  lit: string
  shade: string
  glow: string
  /** How strong the glow is. */
  glows: number
}
/** The looks with a sky clouds show in; the rest (rain, snow, fog, a sandstorm, the moon) have none. */
const CLOUDS: Record<string, CloudLook> = {
  day: { lit: '#ffffff', shade: '#a9bfda', glow: '#fff3d6', glows: 0.5 },
  meteors: { lit: '#ffffff', shade: '#a9bfda', glow: '#fff3d6', glows: 0.5 },
  golden: { lit: '#ffe6bd', shade: '#b77f78', glow: '#ffd08a', glows: 0.8 },
}
export const cloudsIn = (look: string): CloudLook | null => CLOUDS[look] ?? null

const quad = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`
// Each cloud is a heap of balls on a flat base, big in the middle and small at the ends, roughened with noise. The
// nearest ball at each spot gives the way the surface faces, and so how much sun it gets.
const paint = /* glsl */ `
varying vec2 vUv;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}
void main() {
  // degrees round and up
  vec2 at = vec2(vUv.x * 360.0, vUv.y * ${TOP_DEG.toFixed(1)});
  // the noise goes round with the sky's two ends meeting: each end fades into the other's
  float seam = smoothstep(330.0, 360.0, at.x);
  vec2 q = at * 0.55;
  vec2 q0 = vec2(at.x - 360.0, at.y) * 0.55;
  float rough = mix(fbm(q), fbm(q0), seam);
  float fine = mix(fbm(q * 3.1), fbm(q0 * 3.1), seam);
  float nz = -1.0;
  vec3 n = vec3(0.0);
  float cover = 0.0;
  float low = 0.0;
  // far ones low and small, nearer ones higher and bigger
  for (int row = 0; row < 3; row++) {
    float r = float(row);
    float cells = row == 0 ? 20.0 : row == 1 ? 12.0 : 7.0;
    float w = 360.0 / cells;
    float cell = floor(at.x / w);
    for (int d = -1; d <= 1; d++) {
      float id = mod(cell + float(d) + cells, cells);
      float k = id * 7.0 + r * 131.0 + 3.0;
      // not everywhere: gaps of open sky
      if (h1(k) > 0.62) continue;
      float size = w * (0.2 + 0.17 * h1(k + 1.0));
      float cx = (cell + float(d) + 0.5 + (h1(k + 2.0) - 0.5) * 0.35) * w;
      float base = (row == 0 ? 5.0 : row == 1 ? 13.0 : 27.0) + h1(k + 3.0) * (3.0 + r * 4.0);
      for (int i = 0; i < 13; i++) {
        float j = float(i);
        float s = (h1(k * 3.1 + j) - 0.5) * 2.0;
        // heaped in the middle
        float heap = 1.0 - s * s;
        float rad = size * (0.16 + 0.24 * heap * (0.6 + 0.6 * h1(k + j * 1.7)));
        vec2 c = vec2(cx + s * size, base + rad * 0.45 + heap * size * 0.42 * h1(k + j * 2.3));
        vec2 o = (at - c) / rad;
        float dd = length(o) + (rough - 0.5) * 0.75 + (fine - 0.5) * 0.4;
        // the flat base
        float under = smoothstep(base - 0.05 * size, base + 0.12 * size, at.y + (fine - 0.5) * 0.12 * size);
        float a = (1.0 - smoothstep(0.78, 1.0, dd)) * under;
        cover = max(cover, a);
        float z = sqrt(max(0.0, 1.0 - dd * dd));
        if (a > 0.02 && z * rad > nz) {
          nz = z * rad;
          n = vec3(o, z);
          low = clamp((at.y - base) / (size * 0.75), 0.0, 1.0);
        }
      }
    }
  }
  n = normalize(n + vec3((rough - 0.5) * 0.9, (fine - 0.5) * 0.9, 0.25));
  // the sun over the viewer's shoulder and high: tops bright, bases and hollows in shade
  float light = clamp(dot(n, normalize(vec3(-0.45, 0.8, 0.5))) * 0.62 + 0.3, 0.0, 1.0);
  light = mix(light * 0.55, light, low) + 0.12 * low;
  // thin wisps high up
  float wisp = smoothstep(0.52, 0.85, mix(fbm(at * vec2(0.05, 0.22)), fbm(vec2(at.x - 360.0, at.y) * vec2(0.05, 0.22)), seam)) * smoothstep(18.0, 34.0, at.y) * 0.4;
  float a = max(cover, wisp * (1.0 - cover));
  gl_FragColor = vec4(clamp(mix(0.95, light, step(wisp, cover)), 0.0, 1.0), 0.0, 0.0, a);
}
`

const skyVertex = /* glsl */ `
attribute vec3 ray;
varying vec3 vRay;
void main() {
  vRay = ray;
  // at the far plane: behind the ground and everything on it
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
`
const skyFragment = /* glsl */ `
uniform sampler2D clouds;
uniform float turn;
uniform vec3 sun;
uniform vec3 lit;
uniform vec3 shade;
uniform vec3 glow;
uniform float glows;
uniform float bright;
varying vec3 vRay;
void main() {
  vec3 d = normalize(vRay);
  float up = degrees(asin(clamp(d.y, -1.0, 1.0)));
  vec4 c = texture2D(clouds, vec2(fract(atan(d.x, -d.z) / 6.2831853 + turn), clamp(up / ${TOP_DEG.toFixed(1)}, 0.0, 1.0)));
  // gone into the haze at the horizon, and softly out at the picture's top
  float a = c.a * smoothstep(0.5, 7.0, up) * (1.0 - smoothstep(${(TOP_DEG - 12).toFixed(1)}, ${TOP_DEG.toFixed(1)}, up));
  vec3 col = mix(shade, lit, smoothstep(0.1, 0.8, c.r));
  float s = max(dot(d, sun), 0.0);
  float g = (pow(s, 8.0) * 0.35 + pow(s, 60.0) * 0.4 + smoothstep(0.9993, 0.9997, s)) * glows;
  gl_FragColor = vec4((col * a + glow * g * (1.0 - a * 0.7)) * bright, a);
}
`

/** The corners of a triangle that covers the whole picture, in clip space. */
const CORNERS: readonly [number, number][] = [
  [-1, -1],
  [3, -1],
  [-1, 3],
]

export class Clouds {
  readonly mesh: THREE.Mesh
  private readonly material: THREE.ShaderMaterial
  private readonly rays = new THREE.BufferAttribute(new Float32Array(9), 3)
  private target: THREE.WebGLRenderTarget | null = null
  private look: CloudLook | null = null
  private readonly inverse = new THREE.Matrix4()
  private readonly v = new THREE.Vector4()

  constructor() {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        clouds: { value: null },
        turn: { value: 0 },
        sun: { value: new THREE.Vector3(0, 1, 0) },
        lit: { value: new THREE.Color() },
        shade: { value: new THREE.Color() },
        glow: { value: new THREE.Color() },
        glows: { value: 0 },
        bright: { value: 1 },
      },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CORNERS.flatMap(([x, y]) => [x, y, 0])), 3))
    g.setAttribute('ray', this.rays)
    this.mesh = new THREE.Mesh(g, this.material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -5
    this.mesh.visible = false
  }

  /** Once a frame, before it's drawn: the look's clouds seen through `projection` from `eye`, painted the first time there are any. */
  update(renderer: THREE.WebGLRenderer, look: CloudLook | null, f: { projection: THREE.Matrix4; eye: THREE.Vector3; sun: readonly [number, number, number]; dim: number; seconds: number; still: boolean }): void {
    this.mesh.visible = !!look
    if (!look) return
    this.target ??= this.painted(renderer)
    const u = this.material.uniforms
    if (look !== this.look) {
      this.look = look
      // written straight to the screen, so in the screen's own colours
      ;(u.lit!.value as THREE.Color).set(look.lit).convertLinearToSRGB()
      ;(u.shade!.value as THREE.Color).set(look.shade).convertLinearToSRGB()
      ;(u.glow!.value as THREE.Color).set(look.glow).convertLinearToSRGB()
      u.glows!.value = look.glows
    }
    u.clouds!.value = this.target.texture
    u.turn!.value = f.still ? 0 : (f.seconds / ROUND_S) % 1
    ;(u.sun!.value as THREE.Vector3).set(...f.sun).normalize()
    u.bright!.value = 1 - 0.45 * f.dim
    // which way each corner of the picture looks: straight lines from the eye, so the ones between follow
    this.inverse.copy(f.projection).invert()
    CORNERS.forEach(([x, y], i) => {
      const p = this.v.set(x, y, 0.5, 1).applyMatrix4(this.inverse)
      this.rays.setXYZ(i, p.x / p.w - f.eye.x, p.y / p.w - f.eye.y, p.z / p.w - f.eye.z)
    })
    this.rays.needsUpdate = true
  }

  private painted(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
    const k = Math.min(1, renderer.capabilities.maxTextureSize / WIDTH)
    const target = new THREE.WebGLRenderTarget(WIDTH * k, HEIGHT * k, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false })
    target.texture.wrapS = THREE.RepeatWrapping
    const material = new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader: paint, blending: THREE.NoBlending, depthTest: false, depthWrite: false })
    const mesh = new THREE.Mesh(this.mesh.geometry, material)
    mesh.frustumCulled = false
    const scene = new THREE.Scene()
    scene.add(mesh)
    renderer.setRenderTarget(target)
    renderer.render(scene, new THREE.Camera())
    renderer.setRenderTarget(null)
    material.dispose()
    return target
  }

  dispose(): void {
    this.target?.dispose()
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}
