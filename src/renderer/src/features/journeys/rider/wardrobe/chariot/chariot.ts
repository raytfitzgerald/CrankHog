import * as THREE from 'three'
import { kit, type ShopRig } from '../shop-bikes'
import { BRONZE, engraving, leather, metal, scroll, TRIM } from '../spartan/materials'
import { Sewing } from '../spartan/sewing'
import { spartanShield } from '../spartan/shield'
import { mix } from '../spartan/shape'
import { ramHead, warhorse } from './horse'
import { beam, blade, collar, DULL, gathered, IRON, mesh, sweep, TAU, turned, v, warWheel, wood, type Mats, type V3 } from './parts'

// The Spartan war chariot (Jackson's pick of three mockups, January 2027): a two-wheeled car behind a pair of armoured
// black horses, the rider standing in it with the reins. Pedalling gallops the horses, a stride a turn of the cranks,
// one of the pair a little behind the other; at a stop they stand. Under Reduce Motion only their legs move.

const { hoodOn, pedalPair, UP } = kit

/** The car's floor, its wheels and its axle; where each horse stands from the middle and from the rider, m. */
const FLOOR = 0.44
const WHEEL = 0.46
const AXLE = v(0, WHEEL, -0.16)
const TRACK = 0.52
const HORSE = v(0.43, 0, 2.02)
const YOKE = HORSE.z + 0.2
/** How far through its stride the second horse is when the first begins one. */
const BEHIND = 0.3

// ---------------- the car ----------------

/** Meanders along the top and the foot, a laurel of scrolls either side of the middle. */
const frieze = () =>
  engraving('chariot', (g) => {
    const line = (...pts: [number, number][]) => {
      g.beginPath()
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.stroke()
    }
    for (const y of [70, 900]) {
      g.lineWidth = 7
      for (const o of [-14, 76]) line([0, y + o], [1024, y + o])
      g.lineWidth = 4.5
      for (let x = 0; x < 1024; x += 32) {
        line([x, y + 60], [x, y + 2], [x + 25, y + 2], [x + 25, y + 42], [x + 11, y + 42], [x + 11, y + 22])
        line([x, y + 60], [x + 32, y + 60])
      }
    }
    for (const s of [-1, 1]) {
      const X = (x: number) => 512 + s * x
      for (const [x, y, r, t, d] of [
        [215, 400, 92, 1.5, 1],
        [215, 640, 92, 4.7, -1],
        [330, 300, 62, 3, -1],
        [330, 740, 62, 3, 1],
        [425, 420, 70, 1, 1],
        [425, 620, 70, 5, -1],
      ] as const) {
        g.save()
        g.translate(X(x), y)
        g.scale(0.62, 1)
        scroll(g, 0, 0, r, t, d * s, 9)
        g.restore()
      }
      g.lineWidth = 9
      g.beginPath()
      g.moveTo(X(150), 520)
      g.bezierCurveTo(X(260), 480, X(330), 560, X(470), 520)
      g.stroke()
    }
  })

/** A place on the breastwork: `s` round it (-1 to 1, 0 in front), `b` up it (0 to 1), `out` of it, m. */
function wall(s: number, b: number, out = 0): V3 {
  const [half, front, back, foot] = [0.4, 0.42, -0.34, FLOOR - 0.01]
  const turn = front - (front - back) * 0.52
  // the front a deep curve, the sides running straight back
  const plan = (q: number) => {
    const a = Math.abs(q)
    if (a <= 0.62) {
      const t = ((a / 0.62) * Math.PI) / 2
      return { x: (Math.sign(q) || 1) * half * Math.sin(t) ** 0.86, z: mix(front, turn, 1 - Math.cos(t)) }
    }
    return { x: Math.sign(q) * half, z: mix(turn, back, (a - 0.62) / 0.38) }
  }
  const p = plan(s)
  const [q, r] = [plan(Math.max(-1, s - 1e-3)), plan(Math.min(1, s + 1e-3))]
  const l = Math.hypot(r.x - q.x, r.z - q.z) || 1
  const k = out + 0.035 * b ** 1.7 + 0.018 * Math.sin(b * Math.PI)
  return v(p.x - ((r.z - q.z) / l) * k, mix(foot, mix(1.2, 0.84, s * s), b), p.z + ((r.x - q.x) / l) * k + 0.06 * b)
}

/** The breastwork: engraved bronze over leather, its edges rolled and studded, the lambda's shield on its front. */
function breastwork(m: Mats): THREE.Object3D[] {
  const [N, M] = [56, 12]
  const sheet = (out: number) => {
    const s = new Sewing()
    s.weave(Array.from({ length: M + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => s.corner(wall((i / N) * 2 - 1, j / M, out), 0, undefined, [(i / N) * 6, (j / M) * 2], [i / N, 1 - j / M]))))
    return s.done()
  }
  const edge = (b: number) => Array.from({ length: 41 }, (_, i) => wall(i / 20 - 1, b, -0.004))
  const studs = new Sewing()
  for (const b of [0.05, 0.945])
    for (let i = 0; i <= 26; i++) {
      const s = (i / 13 - 1) * 0.975
      const p = wall(s, b, 0.002)
      studs.stud(p, wall(s, b, 0.05).sub(p).normalize(), 0.0085)
    }
  const shield = spartanShield()
  shield.scale.setScalar(0.23 / 0.36)
  shield.quaternion.setFromUnitVectors(v(0, 0, 1), v(0, 0.1, 1).normalize())
  shield.position.copy(wall(0, 0.52, 0.005))
  return [
    mesh(sheet(0), metal({ ...BRONZE, age: 0.85 }, { engrave: frieze() })),
    mesh(sheet(-0.011), m.leather),
    beam(edge(1), 0.0155, m.trim, { seg: 72, radial: 8 }),
    beam(edge(0), 0.013, m.trim, { seg: 72, radial: 8 }),
    ...[-1, 1].map((s) => beam([wall(s, 0, -0.004), wall(s, 0.5, -0.004), wall(s, 1, -0.004)], 0.013, m.trim, { seg: 12, radial: 8 })),
    mesh(studs.done(), m.trim),
    shield,
  ]
}

/** A scythe off an axle's end: a socket, then a steel blade swept hard back, clear of whoever rides beside. */
function scythe(p: V3, s: number, m: Mats): THREE.Object3D[] {
  const q = (x: number, y: number, z: number) => p.clone().add(v(s * x, y, z).multiplyScalar(0.46))
  return [
    beam([q(-0.04, 0, 0), q(0.05, 0, 0), q(0.13, 0, -0.01)], (u) => 0.0285 - 0.0074 * u, m.trim, { seg: 6 }),
    blade(
      [q(0.08, 0, 0), q(0.27, 0.015, -0.03), q(0.44, 0, -0.2), q(0.5, -0.06, -0.52)],
      (u) => 0.039 * Math.min(1, 0.55 + u * 2.2) * Math.pow(Math.max(0, 1 - u ** 2.6), 0.8) + 0.0005,
      0.0074,
      v(0, 0.25, 1),
      m.iron,
    ),
  ]
}

function car(m: Mats): THREE.Group {
  const g = new THREE.Group()
  g.add(...breastwork(m))
  for (let i = 0; i < 8; i++) {
    const x = -0.35 + i * 0.1
    g.add(beam([v(x, FLOOR, 0.3 - Math.abs(x) * 0.5), v(x, FLOOR, -0.4)], 0.047, m.pale, { sy: 0.28, power: 6, radial: 12, seg: 1 }))
  }
  g.add(
    beam([v(-0.41, FLOOR - 0.005, -0.38), v(0, FLOOR - 0.005, -0.41), v(0.41, FLOOR - 0.005, -0.38)], 0.024, m.bronze, { power: 4, radial: 12 }),
    beam([AXLE.clone().setX(-TRACK), AXLE, AXLE.clone().setX(TRACK)], 0.034, m.wood, { power: 4, radial: 12, seg: 4 }),
  )
  for (const s of [-1, 1]) {
    // a rail loops back from the breastwork to the floor
    const a = wall(s, 1, -0.004)
    g.add(beam([a, v(a.x, 0.9, -0.46), v(a.x, 0.72, -0.53), v(s * 0.41, FLOOR, -0.39)], 0.016, m.trim, { seg: 26 }), ...scythe(AXLE.clone().setX(s * (TRACK + 0.13)), s, m))
  }
  return gathered(g)
}

/** The pole between the horses, its ram's head, and the yoke over their withers, hinged at the axle. */
function pole(m: Mats): THREE.Group {
  const g = new THREE.Group()
  g.add(
    beam([v(0, FLOOR - 0.05, -0.16), v(0, FLOOR - 0.05, 0.3), v(0, 0.62, 0.95), v(0, 1.02, 1.6), v(0, 1.36, 2.2), v(0, 1.5, 2.5)], (u) => 0.038 - 0.014 * u, m.wood, { seg: 40 }),
    collar(v(0, 1.34, 2.16), v(0, 1.4, 2.28), 0.032, m.trim),
    beam(
      [v(-0.72, 1.47, YOKE - 0.03), v(-0.43, 1.475, YOKE), v(-0.18, 1.43, YOKE), v(0, 1.4, YOKE), v(0.18, 1.43, YOKE), v(0.43, 1.475, YOKE), v(0.72, 1.47, YOKE - 0.03)],
      (u) => 0.018 + 0.01 * Math.sin(u * Math.PI),
      m.wood,
      { seg: 44 },
    ),
  )
  const ram = ramHead(m, (pts) => sweep(pts, (u) => 0.021 * (1 - 0.8 * u) * (1 + 0.14 * Math.abs(Math.sin(u * 50))), { seg: 60, radial: 9 }))
  ram.scale.setScalar(0.8)
  ram.position.set(0, 1.49, 2.49)
  g.add(ram)
  for (const s of [-1, 1]) {
    g.add(collar(v(s * 0.69, 1.47, YOKE - 0.03), v(s * 0.75, 1.47, YOKE - 0.03), 0.024, m.trim))
    // the rings the reins run through
    for (const b of [-1, 1]) {
      const ring = turned(
        [
          [-0.004, 0.022],
          [0.004, 0.022],
          [0.004, 0.015],
          [-0.004, 0.015],
          [-0.004, 0.022],
        ],
        m.trim,
        14,
      )
      ring.rotation.y = Math.PI / 2
      ring.position.copy(terret(s, b))
      g.add(ring)
    }
  }
  const out = gathered(g)
  for (const c of out.children as THREE.Mesh[]) c.geometry.translate(0, -AXLE.y, -AXLE.z)
  out.position.copy(AXLE)
  return out
}
const terret = (s: number, b: number) => v(s * HORSE.x + b * 0.12, 1.515, YOKE)

/** A rein laid each frame, hanging `slack` m in its middle: a mesh turned and stretched along the way, never a bone. */
function rein(m: THREE.Material, slack: number): { obj: THREE.Mesh; lay: (a: V3, b: V3) => void } {
  const geo = new THREE.CylinderGeometry(0.0055, 0.0055, 1, 5, slack ? 10 : 1, true)
  geo.rotateX(Math.PI / 2)
  geo.translate(0, 0, 0.5)
  const at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) - slack * 4 * at.getZ(i) * (1 - at.getZ(i)))
  const obj = new THREE.Mesh(geo, m)
  const way = new THREE.Matrix4()
  return {
    obj,
    lay: (a, b) => {
      obj.position.copy(a)
      obj.quaternion.setFromRotationMatrix(way.lookAt(b, a, UP))
      obj.scale.set(1, 1, Math.max(1e-4, a.distanceTo(b)))
    },
  }
}

export const chariot: ShopRig = {
  fit: ({ leg }) => {
    const stand = { pelvis: 12, spine: [5, 4, 3] as const, neck: -12, head: -10 }
    return {
      hip: v(0, FLOOR + 0.1 + 0.93 * leg, -0.06),
      standHips: null,
      seated: stand,
      standing: stand,
      bb: v(0, FLOOR, 0),
      crank: 0.01,
      q: 0.14,
      knee: v(0.25, 0, 1),
      footPitch: 0,
      hands: 'bars',
      grip: (sh, sx) => v(sx * 0.13, sh.y - 0.27, sh.z + 0.42),
      foot: (_angle, sx, out) => {
        out.set(sx * 0.15, FLOOR + 0.022, sx > 0 ? 0.19 : -0.06)
        return 0
      },
    }
  },
  build: ({ fit, hoods }) => {
    const m: Mats = { wood: wood('#4a2413'), pale: wood('#7a4a26'), bronze: metal({ ...BRONZE, age: 0.75 }), trim: metal(TRIM), iron: metal(IRON), dull: metal(DULL), leather: leather('#3a2417') }
    const g = new THREE.Group()
    const beamed = pole(m)
    const wheels = [-1, 1].map((s) => {
      const w = gathered(warWheel({ r: WHEEL, w: 0.05, spokes: 8, nave: 0.22, naveR: 0.066, mats: m }))
      w.position.copy(AXLE).setX(s * TRACK)
      return w
    })
    const horses = [-1, 1].map((s) => {
      const h = warhorse(m)
      h.root.position.copy(HORSE).setX(s * HORSE.x)
      return h
    })
    // both of a horse's reins go to one hand, through the rings on the yoke
    const reins = horses.flatMap((h, i) => {
      const s = i ? 1 : -1
      return h.bits.map((bit, j) => ({ hand: hoodOn(hoods, s).clone(), rail: wall(s * 0.18, 1), ring: terret(s, j ? -1 : 1), bit, near: rein(m.leather, 0.09), far: rein(m.leather, 0) }))
    })
    // the floor is where the feet are: nothing turns under them
    const pedals = pedalPair(m.leather)
    for (const p of pedals) p.visible = false
    g.add(car(m), beamed, ...wheels, ...horses.map((h) => h.root), ...reins.flatMap((r) => [r.near.obj, r.far.obj]), ...pedals)

    const [at, ring] = [v(), v()]
    let going = 0
    let clock = 0
    return {
      group: g,
      wheels: wheels.map((obj) => ({ obj, r: WHEEL, direct: false })),
      cranks: [],
      pedals,
      contacts: [AXLE.z, HORSE.z],
      saddle: fit.hip.clone(),
      bar: hoodOn(hoods, 1).clone().setX(0),
      handRest: wall(0.5, 1),
      petSeat: null,
      shadow: { z: 1.3, length: 3.8, width: 1.5 },
      update: (dt, s) => {
        going += ((s.moving || s.preview ? 1 : 0) - going) * Math.min(1, dt * 4)
        if (!s.still) clock += dt
        const wind = s.preview ? 0.8 : Math.min(1, s.speedMps / 9)
        const u = s.crank / TAU
        let up = 0
        for (let i = 0; i < horses.length; i++) up += horses[i]!.pose(u + i * BEHIND, going, wind, clock + i * 0.7, s.still) / horses.length
        // the pole rides on their withers
        beamed.rotation.x = -up / (YOKE - AXLE.z)
        g.updateMatrixWorld(true)
        for (const r of reins) {
          ring.copy(r.ring).setY(r.ring.y + up)
          // dropped over the front rail while the rider stands beside it
          r.near.lay(s.parked ? r.rail : r.hand, ring)
          r.far.lay(ring, g.worldToLocal(r.bit.getWorldPosition(at)))
        }
        return 0
      },
    }
  },
}
