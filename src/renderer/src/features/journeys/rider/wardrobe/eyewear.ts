import * as THREE from 'three'
import type { EyewearLook } from '@core/wardrobe'
import { buildSnowGoggles } from './hoarfrost/goggles'
import { buildGoggles } from './mountaineer'

// Eyewear in each shape, built round the middle of the eyes at the front of
// the face (+Z forward, Y up, metres); the rig puts it on the head bone there.
// Sports shades wrap round the face, round specs sit on the nose, a shield is
// one wide lens, and old racing goggles go round the head on a strap. Bare
// eyes (none) add nothing.

/** From the eyes to the ears, m: where the arms reach back to. */
const EAR = new THREE.Vector3(0.085, 0.004, -0.1)
/** Half the distance between the eyes, m. */
const EYE_X = 0.034

const matte = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.15 })

/** A lens: coloured and glossy, a touch see-through when it's pale. */
function lensMaterial(color: string): THREE.MeshStandardMaterial {
  const c = new THREE.Color(color)
  const light = c.r * 0.3 + c.g * 0.59 + c.b * 0.11
  return new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.55, transparent: light > 0.45, opacity: light > 0.45 ? 0.55 : 1, side: THREE.DoubleSide })
}

/** A thin tube along points. */
function wire(points: THREE.Vector3[], r: number, mat: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), Math.max(8, points.length * 6), r, 6), mat)
}

/**
 * A lens curved round the face: part of an upright cylinder of radius `r` whose front is `ahead` in front of the eyes,
 * `half` radians either side of the nose, `h` tall, with a notch for the nose at the bottom.
 */
function wrapLens(r: number, ahead: number, half: number, h: number, notch: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(r, r, h, 40, 2, true, -half, half * 2)
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const t = Math.atan2(p.getX(i), p.getZ(i))
    const y = p.getY(i)
    // the bottom edge comes up over the nose, and the corners round off at the temples
    const lift = notch * Math.exp(-((t / 0.2) ** 2)) * (0.5 - y / h)
    const end = Math.max(0, Math.abs(t) / half - 0.75) * 0.25 * h * Math.sign(y)
    p.setY(i, y + lift - end)
  }
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, mat)
  m.position.z = ahead - r
  return m
}

/** Where a point on that cylinder is, `t` radians round from the front, at height `y`. */
const onWrap = (r: number, ahead: number, t: number, y: number) => new THREE.Vector3(r * Math.sin(t), y, ahead - r + r * Math.cos(t))

/** The arms back from each end of the front to the ears. */
function arms(from: (sx: number) => THREE.Vector3, mat: THREE.Material, r = 0.0026): THREE.Mesh[] {
  return [-1, 1].map((sx) => {
    const a = from(sx)
    const ear = EAR.clone().setX(sx * EAR.x)
    return wire([a, a.clone().lerp(ear, 0.5).add(new THREE.Vector3(sx * 0.004, 0.002, 0)), ear], r, mat)
  })
}

export function buildEyewear(e: EyewearLook): THREE.Group {
  const g = new THREE.Group()
  const frame = matte(e.frame)
  switch (e.shape) {
    case 'none':
      break
    case 'wrap': {
      const [r, ahead, half, h] = [0.095, 0.019, 0.95, 0.034]
      g.add(wrapLens(r, ahead, half, h, 0.012, lensMaterial(e.lens)))
      const top: THREE.Vector3[] = []
      for (let i = 0; i <= 12; i++) top.push(onWrap(r + 0.001, ahead, -half + (2 * half * i) / 12, h / 2))
      g.add(wire(top, 0.0028, frame), ...arms((sx) => onWrap(r, ahead, sx * half, h * 0.3), frame))
      break
    }
    case 'alpine':
      return buildGoggles(false, e.climb)
    case 'oxygen':
      return buildGoggles(true)
    // the desert visor is cut to the head it's on (desert/)
    case 'desert':
      return g
    case 'snow':
      return buildSnowGoggles()
    case 'shield': {
      // one tall lens from temple to temple, a thin bar along its top
      const [r, ahead, half, h] = [0.102, 0.024, 1.1, 0.05]
      g.add(wrapLens(r, ahead, half, h, 0.018, lensMaterial(e.lens)))
      const top: THREE.Vector3[] = []
      for (let i = 0; i <= 14; i++) top.push(onWrap(r + 0.001, ahead, -half + (2 * half * i) / 14, h / 2 + 0.002))
      g.add(wire(top, 0.0032, frame), ...arms((sx) => onWrap(r, ahead, sx * half, h * 0.3), frame))
      break
    }
    case 'round': {
      // small round lenses on a bridge over the nose, wire arms
      const R = 0.017
      const z = 0.015
      const lens = lensMaterial(e.lens)
      for (const sx of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0018, 6, 28), frame)
        rim.position.set(sx * EYE_X, 0, z)
        const glass = new THREE.Mesh(new THREE.CircleGeometry(R, 24), lens)
        glass.position.copy(rim.position)
        g.add(rim, glass)
      }
      g.add(wire([new THREE.Vector3(-EYE_X + R, 0.003, z), new THREE.Vector3(0, 0.008, z + 0.006), new THREE.Vector3(EYE_X - R, 0.003, z)], 0.0016, frame))
      g.add(...arms((sx) => new THREE.Vector3(sx * (EYE_X + R), 0.002, z - 0.002), frame, 0.0016))
      break
    }
    case 'goggles': {
      // leather cups with bright rims and round lenses, joined over the nose, on a strap round the head
      const rimMat = new THREE.MeshStandardMaterial({ color: '#c9ccd1', roughness: 0.25, metalness: 0.8 })
      const lens = lensMaterial(e.lens)
      const R = 0.021
      for (const sx of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.004, 0.018, 22, 1, true), new THREE.MeshStandardMaterial({ color: e.frame, roughness: 0.85, side: THREE.DoubleSide }))
        cup.rotation.x = Math.PI / 2
        cup.position.set(sx * (EYE_X + 0.002), 0, 0.012)
        const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0035, 8, 28), rimMat)
        rim.position.set(sx * (EYE_X + 0.002), 0, 0.021)
        const glass = new THREE.Mesh(new THREE.CircleGeometry(R, 24), lens)
        glass.position.set(sx * (EYE_X + 0.002), 0, 0.02)
        g.add(cup, rim, glass)
      }
      g.add(wire([new THREE.Vector3(-0.014, 0.002, 0.02), new THREE.Vector3(0, 0.006, 0.024), new THREE.Vector3(0.014, 0.002, 0.02)], 0.003, rimMat))
      // the strap: round the back of the head from cup to cup, rising a little behind so it clears the ears
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.016, 48, 1, true, 0.62, Math.PI * 2 - 1.24), new THREE.MeshStandardMaterial({ color: e.frame, roughness: 0.9, side: THREE.DoubleSide }))
      strap.scale.set(0.09, 1, 0.1)
      strap.position.set(0, 0.006, -0.088)
      strap.rotation.x = 0.14
      g.add(strap)
      break
    }
  }
  return g
}
