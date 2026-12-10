import * as THREE from 'three'
import type { Look } from '@core/wardrobe'

// What's more than paint: bronze greaves down the shins, the cape that goes
// with the breastplate, the loose hem and side pockets of trail shorts and
// the rolled cuff of jeans. Each piece is built where its bone is in the rest pose and handed to
// that bone, so it moves with the body.

export interface ArmourPiece {
  bone: string
  mesh: THREE.Object3D
}

/** Rest-pose joint positions, m: knee, ankle and shoulder (left side; the right mirrors x). */
export interface Joints {
  knee: THREE.Vector3
  ankle: THREE.Vector3
  shoulder: THREE.Vector3
}

/** The male body's (rider.glb): what the pieces were made on. */
export const MALE_JOINTS: Joints = {
  knee: new THREE.Vector3(0.114, 0.542, -0.036),
  ankle: new THREE.Vector3(0.114, 0.1, -0.0875),
  shoulder: new THREE.Vector3(0.212, 1.455, -0.065),
}
/**
 * The cape, m: wide at the shoulders, wider at the hem. Down the back it stands `clear` off the body to miss the
 * hips; `past` that share of its length (beyond the hips) it falls away by `drop`·(share − past)² toward the
 * front of the rest pose, which on a rider leaning onto the bars is down, over the back of the bike.
 */
const CAPE = { top: 0.42, flare: 1.5, length: 0.95, swing: 0, clear: 0.06, past: 0.62, drop: 1.6 }

/** The middle of the shin at height `y`, between knee and ankle (left side), a little forward of the bones. */
function shinAt(j: Joints, y: number, sx: number): THREE.Vector3 {
  const t = (j.knee.y - y) / (j.knee.y - j.ankle.y)
  const p = j.knee.clone().lerp(j.ankle, t)
  return new THREE.Vector3(sx * p.x, y, p.z + 0.012)
}

/**
 * A loose ring round each shin, `y0` to `y1` up the leg, `r0` and `r1` across at its bottom and top: a hem standing off
 * the leg, or a rolled cuff with a lip round its top.
 */
function rings(j: Joints, y0: number, y1: number, r0: number, r1: number, colour: string, lip: boolean): ArmourPiece[] {
  const cloth = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9, side: THREE.DoubleSide })
  return (['l', 'r'] as const).map((s) => {
    const sx = s === 'l' ? 1 : -1
    const g = new THREE.Group()
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 22, 1, true), cloth)
    g.add(ring)
    if (lip) {
      const roll = new THREE.Mesh(new THREE.TorusGeometry(r1, 0.006, 6, 22), cloth)
      roll.rotation.x = Math.PI / 2
      roll.position.y = (y1 - y0) / 2
      g.add(roll)
    }
    g.position.copy(shinAt(j, (y0 + y1) / 2, sx))
    return { bone: `calf_${s}`, mesh: g }
  })
}

export function buildArmour(look: Look, j: Joints = MALE_JOINTS): ArmourPiece[] {
  const out: ArmourPiece[] = []
  const KNEE = j.knee
  const ANKLE_Y = j.ankle.y
  const SHOULDER = j.shoulder
  /** A height up the male's shin, on this body's: the same share of the way from ankle to knee. */
  const shin = (y: number) => ANKLE_Y + ((y - MALE_JOINTS.ankle.y) * (KNEE.y - ANKLE_Y)) / (MALE_JOINTS.knee.y - MALE_JOINTS.ankle.y)
  // the baggies stand off the leg at their hem, just below the knee (kit-paint's CALF_PANTS); the jeans' cuff is rolled thick over the sock
  if (look.pants.pattern === 'baggies') {
    out.push(...rings(j, shin(0.442), shin(0.502), 0.07, 0.068, look.pants.base, false))
    // a pocket sewn on the outside of each thigh, its flap a little darker
    const cloth = new THREE.MeshStandardMaterial({ color: look.pants.trim, roughness: 0.9 })
    const flapMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(look.pants.trim).multiplyScalar(0.7), roughness: 0.9 })
    for (const s of ['l', 'r'] as const) {
      const sx = s === 'l' ? 1 : -1
      const g = new THREE.Group()
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.1, 0.1), cloth)
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.026, 0.104), flapMat)
      flap.position.y = 0.045
      g.add(pocket, flap)
      g.position.set(sx * (KNEE.x + 0.072), KNEE.y + 0.15, KNEE.z + 0.005)
      out.push({ bone: `thigh_${s}`, mesh: g })
    }
  }
  if (look.pants.pattern === 'jeans') out.push(...rings(j, shin(0.13), shin(0.172), 0.05, 0.052, look.pants.trim, true))
  if (look.pants.pattern === 'greaves') {
    const metal = new THREE.MeshStandardMaterial({ color: look.pants.trim, roughness: 0.38, metalness: 0.4, side: THREE.DoubleSide })
    for (const s of ['l', 'r'] as const) {
      const sx = s === 'l' ? 1 : -1
      const h = KNEE.y - ANKLE_Y - 0.04
      // round the front of the shin, wider at the calf
      const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.047, h, 18, 1, true, -Math.PI * 0.62, Math.PI * 1.24), metal)
      greave.position.set(sx * KNEE.x, ANKLE_Y + 0.02 + h / 2, KNEE.z + 0.012)
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 8, -Math.PI * 0.5, Math.PI, 0, Math.PI * 0.6), metal)
      knee.rotation.x = Math.PI / 2
      knee.position.set(sx * KNEE.x, KNEE.y + 0.01, KNEE.z + 0.03)
      const g = new THREE.Group()
      g.add(greave, knee)
      out.push({ bone: `calf_${s}`, mesh: g })
    }
  }
  if (look.jersey.cape) {
    // pinned at the shoulders, lying along the back, then falling away behind the saddle
    // a narrower body's cape is narrower across the shoulders
    const geo = new THREE.PlaneGeometry(CAPE.top * (SHOULDER.x / MALE_JOINTS.shoulder.x), CAPE.length, 8, 14)
    const p = geo.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const down = 0.5 - p.getY(i) / CAPE.length // 0 at the shoulders, 1 at the hem
      const x = p.getX(i) * (1 + (CAPE.flare - 1) * down)
      // folds that deepen toward the hem
      const fall = down > CAPE.past ? CAPE.drop * (down - CAPE.past) ** 2 : 0
      const z = Math.sin(x * 22 + down * 3) * 0.03 * down - CAPE.clear * Math.min(1, down / CAPE.past) + fall
      p.setXYZ(i, x, -down * CAPE.length, z)
    }
    geo.computeVertexNormals()
    const cape = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: look.jersey.cape, roughness: 0.9, side: THREE.DoubleSide }))
    cape.position.set(0, SHOULDER.y + 0.02, SHOULDER.z - 0.075)
    cape.rotation.x = CAPE.swing
    const g = new THREE.Group()
    g.add(cape)
    // the brass discs that pin it, on the front of each shoulder
    const brass = new THREE.MeshStandardMaterial({ color: look.jersey.trim[1] ?? '#e8c374', roughness: 0.3, metalness: 0.5 })
    for (const sx of [-1, 1]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 16), brass)
      pin.rotation.x = Math.PI / 2
      pin.position.set(sx * 0.14 * (SHOULDER.x / MALE_JOINTS.shoulder.x), SHOULDER.y + 0.005, 0.085)
      g.add(pin)
    }
    out.push({ bone: 'spine_03', mesh: g })
  }
  return out
}
