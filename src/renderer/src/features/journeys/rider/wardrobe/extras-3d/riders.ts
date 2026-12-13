// The Hogbucks shop's riders in 3D (core/wardrobe/riders.ts): the body is the
// rig's own, painted in the kit shader (kit-paint.ts: the skeleton's bones on
// a black suit, the hog's hide, the brainrot set's deep-fried kit), and these
// are the pieces each puts on the head frame: the skeleton's jaw, rattling on
// the bumps; the hog's snout, jowls and ears; and the secret rider's head, the
// approved photo cut-out (the Clav coach's own, as photo-head.ts wears it),
// over the modelled head with the helmet taken off. Keyed by the jersey's id.
import * as THREE from 'three'
import { BONE, HIDE, HIDE_DARK, SNOUT } from '@core/wardrobe'
import clavHeadUrl from '../../../../../coach/toon/heads/clav-nyfw-2026-head.webp'
import clavJawUrl from '../../../../../coach/toon/heads/clav-nyfw-2026-jaw.webp'
import type { Item3, Kx } from './frame'
import { box, head, mat, mesh, sphere, taper } from './kit'

/** How tall the photo head is, m: a caricature's, half again a real one (as photo-head.ts has it). */
const PHOTO_M = 0.44
/** Where its middle is in the head frame: up from the head's middle, a touch forward, so the chin sits at the collar. */
const PHOTO_AT = new THREE.Vector3(0, 0.08, 0.04)
/** How far toward the camera it stands off the head, m, so the modelled head is always behind it. */
const PHOTO_OUT = 0.13

/**
 * Whether the skeleton's jaw is dropped now: now and then while riding (every few seconds; on a loop off the bike) it
 * chatters open and shut for a moment, as if shaken loose by the bumps. Never under Reduce Motion.
 */
export function jawDropped(t: number, ride: { still: boolean; moving: boolean; preview?: boolean }): boolean {
  if (ride.still || !(ride.moving || ride.preview)) return false
  const c = t % (ride.preview ? 2.2 : 4.4)
  return c < 0.9 && Math.floor(c * 9) % 2 === 0
}

const _m = new THREE.Matrix4()
const _look = new THREE.Matrix4()
const _eye = new THREE.Vector4()
const _cam = new THREE.Vector3()
const _at = new THREE.Vector3()
const _to = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _s = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)

/**
 * Turns a cut-out to whatever camera draws it, `out` m toward it from where `anchor` is and `down` m down its own face:
 * worked out as it's drawn, from the camera's own matrices, so it faces the map's bare-matrix camera too.
 */
function faceCamera(o: THREE.Mesh, anchor: THREE.Object3D, out: number, down: () => number): void {
  o.frustumCulled = false
  o.onBeforeRender = (_r, _scene, camera) => {
    // where the camera is: the point every ray it draws comes from
    _m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert()
    _eye.set(0, 0, 1, 0).applyMatrix4(_m)
    if (Math.abs(_eye.w) < 1e-9) return
    _cam.set(_eye.x / _eye.w, _eye.y / _eye.w, _eye.z / _eye.w)
    anchor.getWorldPosition(_at)
    _to.subVectors(_cam, _at).normalize()
    _at.addScaledVector(_to, out)
    _look.lookAt(_cam, _at, UP)
    _q.setFromRotationMatrix(_look)
    _at.addScaledVector(_s.copy(UP).applyQuaternion(_q), -down())
    o.matrixWorld.compose(_at, _q, _s.setScalar(PHOTO_M))
  }
}

const pelvis = (k: Kx, ...o: THREE.Object3D[]) => {
  k.pelvis.add(...o)
  return o
}

/** The photos, loaded once and kept (the next ride wears the same), each with when it's in. */
const photos = new Map<string, { texture: THREE.Texture; loaded: Promise<void> }>()
function photo(url: string): { texture: THREE.Texture; loaded: Promise<void> } {
  let p = photos.get(url)
  if (!p) {
    let done: () => void = () => undefined
    const loaded = new Promise<void>((resolve) => (done = resolve))
    // a photo that won't load just leaves the head off; nothing waits on it for long
    const texture = new THREE.TextureLoader().load(url, done, undefined, done)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    texture.userData.shared = true
    p = { texture, loaded: Promise.race([loaded, new Promise<void>((r) => setTimeout(r, 3000))]) }
    photos.set(url, p)
  }
  return p
}
const photoTexture = (url: string) => photo(url).texture
const photoLoaded = (url: string) => photo(url).loaded

export const RIDERS: Record<string, Item3> = {
  'jersey.skeleton': { build(k) {
    // the jawbone round the chin, its lower teeth along the front, hinged under the ears; the skull itself is painted
    const e = k.eyes
    const bone = mat(BONE, { rough: 0.55 })
    const hinge = new THREE.Group()
    hinge.position.set(0, e.y - 0.06, e.z - 0.075)
    const jaw = new THREE.Group()
    const arc = mesh(new THREE.TorusGeometry(0.045, 0.009, 6, 20, Math.PI), bone, [0, -0.048, 0.03], [Math.PI / 2, 0, 0], [1.15, 1.45, 1])
    jaw.add(arc)
    for (let i = -2; i <= 2; i++) jaw.add(box(0.008, 0.01, 0.006, bone, [i * 0.011, -0.04, 0.094 - Math.abs(i) * 0.006]))
    hinge.add(jaw)
    return {
      objs: head(k, hinge),
      update(t) {
        jaw.rotation.x = jawDropped(t, k.ride) ? 0.16 : 0
      },
    }
  } },
  'jersey.hog-rider': { build(k) {
    // on the hide-painted head: a snout where the nose is, jowls either side of it, and the ears flopping out from under
    // the helmet's rim; shades and moustaches still sit where they always do
    const e = k.eyes
    const hide = mat(HIDE, { rough: 0.85 })
    const tan = mat(SNOUT, { rough: 0.7 })
    const dark = mat('#2a1a10', { rough: 0.6 })
    const g = new THREE.Group()
    g.add(mesh(new THREE.CylinderGeometry(0.034, 0.039, 0.075, 20), tan, [0, e.y - 0.046, e.z + 0.02], [Math.PI / 2, 0, 0]))
    for (const sx of [-1, 1]) {
      g.add(sphere(0.008, dark, [sx * 0.013, e.y - 0.046, e.z + 0.058], [1, 1.3, 0.5], 8))
      g.add(sphere(0.04, hide, [sx * 0.044, e.y - 0.062, e.z - 0.024], [1, 0.85, 1], 14))
      // pointed ears, up and forward from under the rim, their insides darker
      const ear = new THREE.Group()
      ear.add(mesh(new THREE.ConeGeometry(0.05, 0.12, 12), hide, [0, 0.06, 0], undefined, [1, 1, 0.32]))
      ear.add(mesh(new THREE.ConeGeometry(0.034, 0.085, 10), mat(HIDE_DARK, { rough: 0.9 }), [0, 0.05, 0.009], undefined, [1, 1, 0.2]))
      ear.position.set(sx * 0.09, e.y + 0.03, e.z - 0.075)
      ear.rotation.set(0.55, 0, -sx * 0.95)
      g.add(ear)
    }
    // and the curly tail, out of the back of the shorts
    const curl: THREE.Vector3[] = []
    for (let i = 0; i <= 24; i++) {
      const u = i / 24
      const a = u * Math.PI * 3.2
      const r = 0.026 * (1 - u * 0.45)
      curl.push(new THREE.Vector3(Math.cos(a) * r - 0.026, 0.02 + Math.sin(a) * r + u * 0.02, -0.13 - u * 0.07))
    }
    const tail = new THREE.Mesh(taper(curl, 0.009, 0.004, { radial: 8, segs: 48 }), hide)
    return { objs: [...head(k, g), ...pelvis(k, tail)] }
  } },
  'jersey.clav': { build(k) {
    // the approved cut-out, head and jaw, always turned to the camera and stood off the head toward it; the helmet off
    const plane = new THREE.PlaneGeometry(1, 1)
    const photo = (url: string) => new THREE.MeshBasicMaterial({ map: photoTexture(url), transparent: true, alphaTest: 0.05, side: THREE.DoubleSide })
    const face = new THREE.Mesh(plane, photo(clavHeadUrl))
    const jaw = new THREE.Mesh(plane, photo(clavJawUrl))
    // the jaw a hair nearer the camera, so the two never fight over the same depth
    jaw.renderOrder = 1
    const anchor = new THREE.Group()
    anchor.position.copy(PHOTO_AT)
    anchor.add(face, jaw)
    faceCamera(face, anchor, PHOTO_OUT, () => 0)
    faceCamera(jaw, anchor, PHOTO_OUT + 0.003, () => 0)
    const helmet = k.helmet
    return {
      objs: head(k, anchor),
      ready: Promise.all([clavHeadUrl, clavJawUrl].map(photoLoaded)).then(() => undefined),
      show() {
        if (helmet) helmet.visible = false
      },
      hide() {
        if (helmet) helmet.visible = true
      },
    }
  } },
}
