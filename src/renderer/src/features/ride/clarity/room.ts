// The room the rider comes down in after a ride (couch-scene.ts): the couch, the side table, the lamp and the window.
// Made in code like the rest of the 3D, nothing downloaded. Metres, Y up, the couch facing +Z.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ClaritySky } from '@core/ride/clarity'

type At = readonly [number, number, number]

export interface Room {
  /** The hour outside and the lamp to go with it, and how many tissues are on the floor. */
  set(sky: ClaritySky, many: boolean): void
  /** The towel, which hangs on the bike's bars. */
  towel: THREE.Mesh
  /** Everything the scene itself doesn't hold. */
  dispose(): void
}

/** The same numbers every time, 0 to 1. */
function seeded(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function drawn(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, colour = true): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  if (!g) throw new Error('no 2D canvas to paint the room with')
  draw(g)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  if (colour) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Grain, for plaster, cloth and the rug's pile. */
const grain = (seed: number, spread: number, base: number, x: number, y: number) => {
  const t = drawn(256, 256, (g) => {
    const d = g.createImageData(256, 256)
    const r = seeded(seed)
    for (let i = 0; i < 65536; i++) {
      const k = base + (r() - 0.5) * spread
      d.data.set([k, k, k, 255], i * 4)
    }
    g.putImageData(d, 0, 0)
  }, false)
  t.repeat.set(x, y)
  return t
}

const boards = () =>
  drawn(1024, 1024, (g) => {
    const r = seeded(77)
    for (let i = 0; i < 8; i++) {
      let x = -r() * 500
      while (x < 1024) {
        const w = 380 + r() * 420
        g.fillStyle = `hsl(${22 + r() * 5} ${34 + r() * 8}% ${27 + r() * 9}%)`
        g.fillRect(x, i * 128, w, 128)
        for (let k = 0; k < 40; k++) {
          g.fillStyle = `rgba(${r() < 0.5 ? '20,8,2' : '255,210,160'},${r() * 0.07})`
          g.fillRect(x + r() * w * 0.5, i * 128 + r() * 126, w * (0.3 + r() * 0.5), 1 + r() * 2)
        }
        g.fillStyle = 'rgba(10,5,2,.75)'
        g.fillRect(x + w - 2, i * 128, 2, 128)
        x += w
      }
      g.fillRect(0, i * 128 + 125, 1024, 3)
    }
  })

const creamLabel = () => {
  const t = drawn(512, 96, (g) => {
    g.fillStyle = '#2f9e71'
    g.fillRect(0, 0, 512, 96)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'italic 700 50px "Saira Variable", sans-serif'
    g.fillText('CHAMOIS', 256, 34)
    g.font = '600 30px "Saira Variable", sans-serif'
    g.fillText('CREAM', 256, 74)
  })
  t.repeat.x = 2
  return t
}

const SKY: Record<ClaritySky, readonly [string, string]> = { day: ['#69b3ea', '#d9effb'], dusk: ['#4b4a86', '#f0a464'], night: ['#0a1330', '#22386a'] }

const outside = (k: ClaritySky) =>
  drawn(256, 256, (g) => {
    const fade = g.createLinearGradient(0, 0, 0, 256)
    fade.addColorStop(0, SKY[k][0])
    fade.addColorStop(1, SKY[k][1])
    g.fillStyle = fade
    g.fillRect(0, 0, 256, 256)
    if (k === 'night') {
      g.fillStyle = '#fff'
      for (const [x, y] of [[30, 40], [80, 90], [110, 30], [220, 120], [60, 150], [150, 170]] as const) g.fillRect(x, y, 2, 2)
      g.fillStyle = '#f3efdc'
      g.beginPath()
      g.arc(188, 66, 19, 0, 7)
      g.fill()
    }
    g.fillStyle = k === 'day' ? '#6f9a6a' : '#121b33'
    g.beginPath()
    g.moveTo(0, 256)
    for (let x = 0; x <= 256; x += 8) g.lineTo(x, 212 - Math.sin(x / 38) * 14 - Math.sin(x / 13) * 4)
    g.lineTo(256, 256)
    g.fill()
  })

/** Moves each of a shape's points with `f`, and lights it afresh. */
function bend<G extends THREE.BufferGeometry>(g: G, f: (p: THREE.Vector3) => void): G {
  const at = g.attributes.position as THREE.BufferAttribute
  const p = new THREE.Vector3()
  for (let i = 0; i < at.count; i++) {
    f(p.fromBufferAttribute(at, i))
    at.setXYZ(i, p.x, p.y, p.z)
  }
  g.computeVertexNormals()
  return g
}

/**
 * Builds the room in `scene`. `plain` leaves out what the joke rests on (the tissues and the chamois cream) and puts a
 * water bottle on the table: the iPhone app, for App Review.
 */
export function buildRoom(scene: THREE.Scene, plain: boolean): Room {
  const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o })
  const put = <M extends THREE.Material>(g: THREE.BufferGeometry, m: M, p: At, parent: THREE.Object3D = scene, casts = true) => {
    const o = new THREE.Mesh(g, m)
    o.position.set(...p)
    o.castShadow = casts
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  const box = (w: number, h: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, h, d, 5, r)
  const cyl = (a: number, b: number, h: number, n = 40, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open)

  // the walls, the floor and the rug
  put(new THREE.PlaneGeometry(14, 4), std('#33507e', { bumpMap: grain(5, 30, 200, 7, 3), bumpScale: 0.25, roughness: 0.95 }), [0, 2, -0.95], scene, false)
  const floor = boards()
  floor.repeat.set(5, 3)
  put(new THREE.PlaneGeometry(14, 8), std('#ffffff', { map: floor, roughness: 0.5 }), [0, 0, 3], scene, false).rotation.x = -Math.PI / 2
  put(box(14, 0.13, 0.03), std('#c9d3e0'), [0, 0.065, -0.93])
  const pile = grain(9, 190, 150, 9, 6)
  const woollen = (c: string) => std(c, { bumpMap: pile, bumpScale: 2, roughness: 1 })
  put(cyl(1, 1, 0.02, 90), woollen('#c4683f'), [0.05, 0.01, 0.75]).scale.set(1.55, 1, 0.78)
  for (const [r, y, c] of [[0.9, 0.0215, '#e8d9bd'], [0.84, 0.023, '#c4683f']] as const) {
    const ring = put(new THREE.CircleGeometry(r, 90), woollen(c), [0.05, y, 0.75], scene, false)
    ring.rotation.x = -Math.PI / 2
    ring.scale.set(1.55, 0.78, 1)
  }

  // the window
  const win = new THREE.Group()
  win.position.set(0.86, 1.66, -0.93)
  scene.add(win)
  const view = new THREE.MeshBasicMaterial({ toneMapped: false })
  put(new THREE.PlaneGeometry(0.86, 0.9), view, [0, 0, 0.005], win, false)
  const frame = std('#e6ebf2', { roughness: 0.5 })
  for (const x of [-0.45, 0, 0.45]) put(box(x ? 0.06 : 0.025, 0.98, 0.05), frame, [x, 0, 0.02], win)
  for (const y of [-0.47, 0, 0.47]) put(box(0.94, y ? 0.06 : 0.025, 0.05), frame, [0, y, 0.02], win)
  put(box(1.06, 0.04, 0.14), frame, [0, -0.52, 0.06], win)

  // the couch
  const weave = grain(3, 150, 170, 3, 3)
  const cloth = std('#a4532f', { bumpMap: weave, bumpScale: 1.3, roughness: 1 })
  const cushion = std('#b25e37', { bumpMap: weave, bumpScale: 1.3, roughness: 1 })
  const leg = std('#2d1a10', { roughness: 0.4 })
  put(box(2.14, 0.2, 0.86, 0.05), cloth, [0, 0.2, -0.13])
  put(box(2.1, 0.62, 0.22, 0.09), cloth, [0, 0.55, -0.48])
  for (const x of [-1, 1]) {
    put(box(0.2, 0.5, 0.88, 0.085), cloth, [x * 1.1, 0.37, -0.12])
    // sat in: the cushion gives
    put(bend(box(0.985, 0.17, 0.74, 0.06), (p) => void (p.y > 0 && (p.y += 0.012 * Math.cos((p.x / 0.5) * 1.5)))), cushion, [x * 0.498, 0.355, -0.04])
    put(box(0.97, 0.46, 0.2, 0.09), cushion, [x * 0.49, 0.66, -0.33]).rotation.x = -0.16
    for (const z of [-0.45, 0.2]) put(cyl(0.025, 0.018, 0.1, 16), leg, [x * 1.05, 0.05, z])
  }
  put(box(0.4, 0.38, 0.13, 0.062), std('#efc65a', { bumpMap: weave, bumpScale: 1, roughness: 1 }), [0.8, 0.62, -0.13]).rotation.set(-0.3, -0.35, 0.22)

  // the side table, and what's on it
  const table = new THREE.Group()
  table.position.set(-1.5, 0, 0.12)
  scene.add(table)
  const oak = std('#b98352', { roughness: 0.45 })
  put(cyl(0.27, 0.27, 0.03, 60), oak, [0, 0.52, 0], table)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4
    put(cyl(0.016, 0.011, 0.53, 14), oak, [Math.cos(a) * 0.18, 0.26, Math.sin(a) * 0.18], table).rotation.set(Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14)
  }
  const crumpled: THREE.Mesh[] = []
  if (plain) {
    const bottle = std('#77c3ff', { roughness: 0.35 })
    put(cyl(0.037, 0.037, 0.15), bottle, [-0.03, 0.61, 0.04], table)
    put(cyl(0.028, 0.037, 0.02), bottle, [-0.03, 0.695, 0.04], table)
    put(cyl(0.03, 0.03, 0.028), std('#1b2a45', { roughness: 0.4 }), [-0.03, 0.718, 0.04], table)
    put(cyl(0.011, 0.014, 0.026, 20), std('#eff4fa', { roughness: 0.4 }), [-0.03, 0.744, 0.04], table)
  } else {
    const tissues = new THREE.Group()
    tissues.position.set(-0.075, 0.535, 0.03)
    tissues.rotation.y = 0.3
    table.add(tissues)
    put(box(0.24, 0.1, 0.13, 0.008), std('#77c3ff', { roughness: 0.5 }), [0, 0.05, 0], tissues)
    put(box(0.243, 0.022, 0.133, 0.004), std('#eff4fa', { roughness: 0.5 }), [0, 0.035, 0], tissues)
    put(new THREE.CapsuleGeometry(0.02, 0.09, 4, 14), std('#1b3f86'), [0, 0.092, 0], tissues).rotation.z = Math.PI / 2
    const paper = std('#ffffff', { side: THREE.DoubleSide, roughness: 1 })
    const sheet = bend(new THREE.PlaneGeometry(0.13, 0.13, 18, 18), (p) => {
      const x = p.x / 0.065
      const h = (p.y / 0.065 + 1) / 2
      p.set(x * (0.022 + h * 0.05) + h * h * 0.02, 0.095 + h * 0.105 - x * x * h * 0.03, Math.sin(x * 5 + h) * 0.016 * (0.4 + h) + h * h * 0.02)
    })
    put(sheet, paper, [0, 0, 0], tissues)

    const tub = new THREE.Group()
    tub.position.set(0.12, 0.535, 0.1)
    table.add(tub)
    put(cyl(0.05, 0.047, 0.075), std('#f7f5ee', { roughness: 0.35 }), [0, 0.0375, 0], tub)
    put(cyl(0.0506, 0.0488, 0.045, 60, true), std('#ffffff', { map: creamLabel(), roughness: 0.4 }), [0, 0.036, 0], tub).rotation.y = 0.1
    put(cyl(0.043, 0.043, 0.004), std('#fffdf6', { roughness: 0.25 }), [0, 0.0745, 0], tub)
    put(new THREE.SphereGeometry(0.019, 16, 10), std('#ece6d6'), [0.008, 0.077, 0.008], tub).scale.y = 0.18
    put(cyl(0.053, 0.053, 0.016), std('#2f9e71', { roughness: 0.35 }), [0.17, 0.543, -0.03], table)

    for (const [x, z, s] of [[-1.2, 0.5, 1], [-1.42, 0.62, 2.2], [-1.02, 0.78, 4], [-1.6, 0.45, 5.1], [-0.86, 0.55, 6.6]] as const) {
      const ball = bend(new THREE.IcosahedronGeometry(0.034, 4), (p) => {
        const nx = p.x * 130
        const ny = p.y * 130
        const nz = p.z * 130
        p.multiplyScalar(1 + 0.22 * Math.sin(nx + s) * Math.sin(ny * 1.3 + s * 2) + 0.16 * Math.sin(nz * 1.9 + nx))
        p.y *= 0.8
      })
      crumpled.push(put(ball, paper, [x, 0.027, z]))
    }
  }

  // the lamp: its shade and stand throw no shadow of their own light
  const lamp = new THREE.Group()
  lamp.position.set(1.36, 0, -0.62)
  scene.add(lamp)
  const brass = std('#c59a4a', { metalness: 0.8, roughness: 0.3 })
  put(cyl(0.14, 0.15, 0.025), brass, [0, 0.0125, 0], lamp, false)
  put(cyl(0.011, 0.011, 1.4, 16), brass, [0, 0.7, 0], lamp, false)
  const shade = new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffb866', side: THREE.DoubleSide, roughness: 1 })
  put(cyl(0.13, 0.21, 0.27, 50, true), shade, [0, 1.42, 0], lamp, false)
  const bulb = new THREE.PointLight('#ffbf7a', 3.4, 0, 1.7)
  bulb.position.set(1.36, 1.44, -0.38)
  bulb.castShadow = true
  bulb.shadow.mapSize.set(1024, 1024)
  bulb.shadow.radius = 6
  bulb.shadow.bias = -0.002
  bulb.shadow.normalBias = 0.02
  // six pictures of the room a frame is too much for breathing: its shadows are taken again only when something changes
  bulb.shadow.autoUpdate = false
  // soft light from the front, so the face reads
  const key = new THREE.SpotLight('#ffe9cf', 38, 0, 0.5, 0.9, 1.8)
  key.position.set(1.7, 3, 3.6)
  key.target.position.set(0, 0.6, 0)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.radius = 7
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.015
  const cool = new THREE.DirectionalLight('#9cc4ff', 0.6)
  cool.position.set(-3, 2.2, 2.5)
  scene.add(bulb, key, key.target, cool)

  const towel = new THREE.Mesh(
    bend(new THREE.PlaneGeometry(0.2, 0.62, 12, 60), (p) => {
      const s = p.y / 0.31
      const over = Math.max(-1, Math.min(1, s * 5)) * 1.5
      const drop = Math.max(0, Math.abs(s) - 0.12) * (s > 0 ? 0.31 : 0.24)
      p.set(p.x, Math.cos(over) * 0.022 - drop, Math.sin(over) * 0.028 + Math.sin(p.x * 45) * 0.012 * Math.abs(s))
    }),
    std('#f2f5f8', { side: THREE.DoubleSide, bumpMap: pile, bumpScale: 1.5, roughness: 1 }),
  )
  towel.castShadow = towel.receiveShadow = true

  const views = new Map<ClaritySky, THREE.Texture>()
  return {
    towel,
    set(sky, many) {
      let v = views.get(sky)
      if (!v) views.set(sky, (v = outside(sky)))
      view.map = v
      view.needsUpdate = true
      const day = sky === 'day'
      scene.environmentIntensity = day ? 0.3 : sky === 'night' ? 0.13 : 0.18
      bulb.intensity = day ? 0.4 : 3.4
      shade.emissiveIntensity = day ? 0.05 : 0.95
      key.intensity = day ? 36 : sky === 'night' ? 34 : 38
      key.color.set(day ? '#fff6e8' : '#ffdcb8')
      cool.intensity = day ? 0.7 : 0.55
      crumpled.forEach((b, i) => (b.visible = i < (many ? 5 : 1)))
      bulb.shadow.needsUpdate = true
    },
    dispose() {
      for (const v of views.values()) v.dispose()
      for (const l of [bulb, key, cool]) l.dispose()
    },
  }
}
