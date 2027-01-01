import * as THREE from 'three'
import { RGB, add, clamp, lerp, mix3, noise, rng, ss, type P3 } from '../../../rider/wardrobe/extras-3d/pets/math'
import { Part } from '../../../rider/wardrobe/extras-3d/pets/part'
import { Sculpt } from '../../../rider/wardrobe/extras-3d/pets/sculpt'

// The island's animals, each sculpted from rounded shapes as the riders' pets
// are, but far lighter: a whole herd costs about what one pet does. Each is one
// mesh in metres, painted by its points, facing +z with its feet at y 0 (birds
// and dolphins about their middle). What moves on them is bent in the shader
// (motion.ts), so they're made standing still, wings flat.

const ROOT: [string, number][] = [['root', 1]]
type Paint = (p: P3, n: P3, c: P3) => P3

/** One shape out of several. */
function joined(parts: readonly Part[], scale = 1): THREE.BufferGeometry {
  const all = new Part()
  all.join(...parts)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(all.pos.map((v) => v * scale), 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(all.nor, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(all.col.map((v, i) => v * all.ao[Math.floor(i / 3)]!), 3))
  g.setIndex(all.idx)
  return g
}

const eyes = (x: number, y: number, z: number, r: number, col = '#0d0a08'): Part => {
  const S = new Sculpt(0.004, col)
  for (const s of [1, -1]) S.ell([s * x, y, z], r)
  return S.mesh(r * 0.62)
}

function mirror(F: Part): Part {
  const G = new Part()
  G.join(F)
  for (let i = 0; i < G.pos.length; i += 3) {
    G.pos[i]! *= -1
    G.nor[i]! *= -1
  }
  for (let i = 0; i < G.idx.length; i += 3) [G.idx[i + 1], G.idx[i + 2]] = [G.idx[i + 2]!, G.idx[i + 1]!]
  return G
}

/** A green sea turtle, its shell a metre long. */
function turtle(): THREE.BufferGeometry {
  const C = new Sculpt(0.03, '#ffffff')
  C.loft(-0.53, 0.5, [[-0.53, 0.13], [0, 0.15], [0.5, 0.17]], [[-0.53, 0.02], [-0.45, 0.15], [-0.25, 0.33], [0.05, 0.42], [0.3, 0.37], [0.45, 0.2], [0.5, 0.05]], [[-0.53, 0.01], [-0.4, 0.1], [-0.1, 0.215], [0.15, 0.22], [0.38, 0.13], [0.5, 0.02]], [[-0.53, 0.01], [-0.3, 0.05], [0.2, 0.055], [0.5, 0.015]])
  // the plates of its shell: down the middle, either side, and round the rim
  const plates: [number, number, number][] = [-0.37, -0.19, 0, 0.19, 0.36].map((z) => [0, z, 0])
  for (const s of [1, -1]) for (const z of [-0.29, -0.095, 0.1, 0.27]) plates.push([s * (0.245 - 0.1 * Math.abs(z)), z, 1])
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.5) / 26) * Math.PI * 2
    plates.push([Math.sin(a) * 0.405, Math.cos(a) * 0.49 - 0.015, 2])
  }
  const [A, B, D, G, W] = ['#4a3818', '#93682a', '#2a2412', '#6d6a35', '#cdbb86'].map(RGB) as [P3, P3, P3, P3, P3]
  const shell = C.mesh(0.019, {
    ao: 0.08,
    paint: (p, n) => {
      if (n[1] < -0.25) return W
      let near = 9
      let next = 9
      let k = 0
      plates.forEach((q, i) => {
        const d = Math.hypot(p[0] - q[0], p[2] - q[1]) * (q[2] === 2 ? 1.35 : 1)
        if (d < near) [next, near, k] = [near, d, i]
        else if (d < next) next = d
      })
      const q = plates[k]!
      const ray = noise(Math.atan2(p[0] - q[0], p[2] - q[1] + 0.05) * 4.5 + k * 7, k * 3, near * 4)
      let c = mix3(A, B, ss(0.38, 0.68, ray) * 0.85)
      c = mix3(c, G, ss(0.45, 0.8, noise(p[0] * 5, p[1] * 5, p[2] * 5 + 3)) * 0.45)
      return mix3(D, c, ss(0.004, 0.034, next - near))
    },
  })
  const S = new Sculpt(0.03, '#4a4a30')
  S.cone([0, 0.15, 0.42], [0, 0.185, 0.58], 0.075, 0.062)
  S.ell([0, 0.2, 0.655], [0.067, 0.066, 0.098])
  S.ell([0, 0.178, 0.735], [0.036, 0.036, 0.04])
  for (const s of [1, -1]) {
    S.ell([s * 0.3, 0.11, 0.32], [0.1, 0.05, 0.09])
    S.ell([s * 0.22, 0.09, -0.38], [0.07, 0.04, 0.08])
  }
  S.cone([0, 0.1, -0.5], [0, 0.07, -0.64], 0.03, 0.008)
  const head = S.mesh(0.017, {
    ao: 0.05,
    paint: (p, n) => mix3(mix3(RGB('#3b3c26'), RGB('#8a8658'), ss(0.45, 0.7, noise(p[0] * 26, p[1] * 26, p[2] * 26)) * 0.5), RGB('#cfc391'), ss(0.1, -0.6, n[1]) * 0.75),
  })
  const F = new Part()
  for (const s of [1, -1]) {
    const k = (x: number, y: number, z: number): P3 => [s * x, y, z]
    F.fin([{ le: k(0.3, 0.12, 0.41), te: k(0.3, 0.1, 0.24), t: 0.032 }, { le: k(0.46, 0.1, 0.47), te: k(0.44, 0.08, 0.28), t: 0.024 }, { le: k(0.62, 0.055, 0.44), te: k(0.575, 0.045, 0.26), t: 0.017 }, { le: k(0.75, 0.03, 0.3), te: k(0.69, 0.025, 0.17), t: 0.011 }, { le: k(0.83, 0.018, 0.11), te: k(0.81, 0.016, 0.08), t: 0.006 }], [0, s, 0], (u, c) => mix3(mix3(RGB('#31331f'), RGB('#6a6a42'), ss(0.4, 0.6, noise(u * 16 + 3, c * 9, s))), RGB('#cabd88'), ss(0.92, 1, c) * 0.8), 'root', 12, 10)
    F.fin([{ le: k(0.2, 0.08, -0.3), te: k(0.17, 0.07, -0.42), t: 0.026 }, { le: k(0.32, 0.05, -0.4), te: k(0.27, 0.04, -0.53), t: 0.018 }, { le: k(0.39, 0.022, -0.53), te: k(0.34, 0.02, -0.61), t: 0.009 }, { le: k(0.4, 0.016, -0.61), te: k(0.38, 0.015, -0.64), t: 0.005 }], [0, s, 0], (u, c) => mix3(RGB('#3a3b25'), RGB('#7a774c'), noise(u * 12, c * 8, 2)), 'root', 8, 10)
  }
  return joined([shell, head, F, eyes(0.058, 0.216, 0.694, 0.016)])
}

/** A marine iguana, 1.1 m from nose to tail. */
function iguana(): THREE.BufferGeometry {
  const R = rng(5)
  const S = new Sculpt(0.028, '#ffffff')
  S.loft(-0.24, 0.27, [[-0.24, 0.075], [0, 0.085], [0.16, 0.125], [0.27, 0.165]], [[-0.24, 0.04], [-0.1, 0.078], [0.06, 0.09], [0.18, 0.072], [0.27, 0.05]], [[-0.24, 0.035], [-0.05, 0.062], [0.12, 0.062], [0.27, 0.045]], [[-0.24, 0.035], [-0.05, 0.06], [0.1, 0.075], [0.2, 0.06], [0.27, 0.045]])
  S.cone([0, 0.165, 0.22], [0, 0.215, 0.32], 0.055, 0.047)
  S.ell([0, 0.222, 0.355], [0.045, 0.045, 0.055])
  S.ell([0, 0.208, 0.395], [0.036, 0.031, 0.034])
  S.ell([0, 0.178, 0.33], [0.036, 0.026, 0.05])
  const tail: P3[] = [[0, 0.075, -0.2], [0, 0.06, -0.36], [0, 0.045, -0.55], [0, 0.03, -0.73], [0, 0.02, -0.92]]
  S.chain(tail, [0.048, 0.036, 0.025, 0.016, 0.009], { k: 0.02 })
  for (const s of [1, -1]) {
    S.chain([[s * 0.055, 0.13, 0.17], [s * 0.135, 0.115, 0.125], [s * 0.155, 0.022, 0.18]], [0.036, 0.027, 0.018], { k: 0.016 })
    S.chain([[s * 0.055, 0.075, -0.15], [s * 0.155, 0.1, -0.075], [s * 0.175, 0.022, -0.155]], [0.046, 0.034, 0.02], { k: 0.016 })
    for (const z of [0.2, -0.13]) S.ell([s * 0.17, 0.014, z], [0.034, 0.011, 0.045])
  }
  // the spines down its back, tallest at the neck
  const F = new Part()
  for (let i = 0; i < 46; i++) {
    const z = 0.33 - i * 0.022
    const y = z > -0.2 ? S.top(0, z, 0.4)[1] : lerp(0.11, 0.03, (-0.2 - z) / 0.5)
    const h = z > 0.14 ? 0.055 : 0.034 * (1 - i / 60)
    F.feather([0, y - 0.006, z], [(R() - 0.5) * 0.2, 1, -0.5], [1, 0, 0], h, 0.009, RGB('#8f8c7c'), RGB('#d3cfba'), ROOT, { lift: 0, segs: 2, tip: 0.3 })
  }
  const [grey, light, red, teal] = ['#33322f', '#5a5750', '#8e2f17', '#35685a'].map(RGB) as [P3, P3, P3, P3]
  const paint: Paint = (p, n) => {
    const f = noise(p[0] * 60, p[1] * 60, p[2] * 60)
    let c = mix3(grey, light, f * 0.7)
    c = mix3(c, red, ss(0.42, 0.6, noise(p[0] * 14, p[1] * 14, p[2] * 11)) * 0.85 * ss(0.3, 0.1, p[2]) * ss(-0.6, -0.1, p[2]))
    c = mix3(c, teal, ss(0.5, 0.66, noise(p[0] * 12 + 9, p[1] * 12, p[2] * 9)) * 0.45 * ss(0.2, 0.7, n[1]))
    return mix3(c, RGB('#c9c4b2'), 0.5 * ss(0.3, 0.36, p[2]) * ss(0.4, 0.9, n[1]))
  }
  return joined([S.mesh(0.0105, { ao: 0.035, paint }), F, eyes(0.041, 0.237, 0.374, 0.009)])
}

/** A red land crab, 34 cm across its legs. */
function crab(): THREE.BufferGeometry {
  const S = new Sculpt(0.014, '#c92a1f')
  S.ell([0, 0.095, 0], [0.085, 0.045, 0.066])
  S.ell([0, 0.075, 0.02], [0.06, 0.035, 0.055])
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      const z = 0.03 - i * 0.03
      S.chain([[s * 0.07, 0.085, z], [s * (0.13 + 0.01 * (i % 3)), 0.125, z * 1.9], [s * 0.17, 0.05, z * 2.5], [s * 0.185, 0.003, z * 2.7]], [0.014, 0.012, 0.009, 0.004], { k: 0.008, col: '#d8431f' })
    }
    S.chain([[s * 0.065, 0.085, 0.055], [s * 0.115, 0.095, 0.095], [s * 0.085, 0.095, 0.14]], [0.017, 0.019, 0.022], { k: 0.01 })
    S.ell([s * 0.068, 0.1, 0.162], [0.026, 0.024, 0.036], { k: 0.01, col: '#e2603a' })
    S.cone([s * 0.06, 0.118, 0.18], [s * 0.035, 0.112, 0.222], 0.011, 0.004, { k: 0.005, col: '#f0c9a0' })
    S.cone([s * 0.07, 0.088, 0.185], [s * 0.045, 0.09, 0.222], 0.009, 0.003, { k: 0.005, col: '#f0c9a0' })
    S.cone([s * 0.028, 0.12, 0.055], [s * 0.032, 0.15, 0.066], 0.006, 0.005, { k: 0.004 })
  }
  const paint: Paint = (p, n, c) => mix3(mix3(c, RGB('#7d120d'), noise(p[0] * 30, p[1] * 30, p[2] * 30) * 0.5), RGB('#f0a070'), ss(-0.2, -0.8, n[1]) * 0.6)
  return joined([S.mesh(0.0085, { ao: 0.03, paint, colK: 0.003 }), eyes(0.033, 0.155, 0.068, 0.009)])
}

/** One wing laid flat, x out and z forward: where the shoulder, elbow, wrist and hand are, and its feathers. */
interface WingShape {
  sh: P3
  el: P3
  wr: P3
  ha: P3
  /** The long feathers' lengths from the wrist out, and the angles the first and last point at. */
  pl: number[]
  ps: [number, number]
  /** The inner feathers: how long, how many, how wide. */
  sec: number
  ns: number
  sw: number
  pw: number
  arm: number
  /** Root and tip colour, by row (0 the long ones, 1 the inner, 2 on the coverts) and how far along. */
  col: (row: number, t: number) => [P3, P3]
  cov: number
}

function wing(o: WingShape): Part {
  const F = new Part()
  const n = o.pl.length
  const put = (p: P3, d: P3, l: number, w: number, row: number, t: number, y: number, more: { lift?: number; tip?: number } = {}) => {
    const [c0, c1] = o.col(row, t)
    F.feather(add(p, [0, y, 0]), d, [0, 1, 0], l, w, c0, c1, ROOT, { lift: 0.015, curl: -0.05, segs: 3, tip: 0.8, ...more })
  }
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const a = lerp(o.ps[0], o.ps[1], Math.pow(t, 1.1))
    put(mix3(o.wr, o.ha, Math.min(1, 0.15 + t * 0.95)), [Math.sin(a), 0, -Math.cos(a)], o.pl[i]!, o.pw * (1 - 0.25 * t), 0, t, -0.0012 * i, { tip: 0.72 })
  }
  for (let i = 0; i < o.ns; i++) {
    const t = i / (o.ns - 1)
    const p = t < 0.45 ? mix3(add(o.sh, [0.01, 0, -0.01]), o.el, t / 0.45) : mix3(o.el, o.wr, (t - 0.45) / 0.55)
    put(p, [lerp(-0.05, 0.25, t), 0, -1], o.sec * (1 - 0.12 * (1 - t)), o.sw, 1, t, 0.001 + 0.0008 * i, { tip: 0.86 })
  }
  for (let r = 0; r < o.cov; r++) {
    const k = r / Math.max(1, o.cov - 1)
    const N = Math.round((o.ns + n) * (0.8 + 0.15 * r))
    for (let i = 0; i < N; i++) {
      const u = (i / (N - 1)) * 3
      const p = u < 0.9 ? mix3(o.sh, o.el, u / 0.9) : u < 2 ? mix3(o.el, o.wr, (u - 0.9) / 1.1) : mix3(o.wr, o.ha, u - 2)
      const a = u > 2 ? lerp(o.ps[0], o.ps[1], u - 2) * 0.85 : lerp(-0.05, 0.3, u / 2)
      const at = add(p, [0, 0, lerp(0, 0.95, k) * o.arm * (u > 2 ? 0.6 : 1) - 0.35 * o.arm])
      for (const y of [1, -1])
        put(at, [Math.sin(a), 0, -Math.cos(a)], o.sec * lerp(0.52, 0.2, k), o.sw * lerp(1.15, 0.75, k), 2 + r, i / (N - 1), y * (0.004 + 0.0022 * r) + (y > 0 ? 0.006 : -0.004), { lift: y > 0 ? 0.02 : -0.02 })
    }
  }
  return F
}

/** A scarlet macaw, a metre across its wings. */
function macaw(): THREE.BufferGeometry {
  const [red, dark, yellow, blue, navy, green] = ['#d11a10', '#8e0d08', '#f2b705', '#0f58c4', '#0b2f86', '#2c9a3a'].map(RGB) as [P3, P3, P3, P3, P3, P3]
  const S = new Sculpt(0.03, '#ffffff')
  S.loft(-0.21, 0.17, [[-0.21, 0], [0, -0.005], [0.17, 0.02]], [[-0.21, 0.018], [-0.1, 0.047], [0.05, 0.066], [0.14, 0.05], [0.17, 0.03]], [[-0.21, 0.015], [-0.08, 0.04], [0.06, 0.056], [0.17, 0.04]], [[-0.21, 0.015], [-0.08, 0.05], [0.05, 0.068], [0.17, 0.035]])
  S.cone([0, 0.015, 0.12], [0, 0.04, 0.2], 0.05, 0.043)
  S.ell([0, 0.047, 0.225], [0.042, 0.046, 0.052])
  const body = S.mesh(0.0145, { ao: 0.05, paint: (p) => mix3(red, p[2] < -0.12 ? blue : dark, p[2] < -0.12 ? ss(-0.12, -0.17, p[2]) : noise(p[0] * 30, p[1] * 30, p[2] * 30) * 0.35) })
  const F = new Part()
  for (let i = -4; i <= 4; i++) F.feather([i * 0.008, 0.012 - Math.abs(i) * 0.003, -0.17], [i * 0.03, -0.02, -1], [i * 0.1, 1, 0], 0.56 - 0.075 * Math.abs(i), 0.02, mix3(red, dark, 0.2), Math.abs(i) > 2 ? blue : red, ROOT, { segs: 4, tip: 0.8, lift: 0.01 })
  const w = wing({
    sh: [0.045, 0.03, 0.1], el: [0.15, 0.03, 0.055], wr: [0.255, 0.03, 0.125], ha: [0.36, 0.03, 0.1],
    pl: [0.19, 0.205, 0.22, 0.235, 0.25, 0.262, 0.268, 0.262, 0.245, 0.215], ps: [0.25, 1.22], sec: 0.185, ns: 11, sw: 0.025, pw: 0.021, arm: 0.075, cov: 4,
    col: (row, t) =>
      row < 2 ? [mix3(blue, navy, 0.25), mix3(navy, blue, 0.35 + 0.3 * (1 - t))]
      : row === 2 ? [mix3(yellow, green, ss(0.35, 0.9, t) * 0.35), t > 0.72 ? blue : mix3(yellow, green, 0.55)]
      : row === 3 ? [mix3(red, yellow, 0.75), yellow]
      : [dark, red],
  })
  const K = new Sculpt(0.008, '#efe6d2')
  K.ell([0, 0.052, 0.272], [0.021, 0.027, 0.022])
  K.cone([0, 0.056, 0.28], [0, 0.04, 0.312], 0.022, 0.014)
  K.cone([0, 0.04, 0.312], [0, 0.004, 0.318], 0.013, 0.003)
  for (const s of [1, -1]) K.ell([s * 0.0325, 0.044, 0.247], [0.011, 0.022, 0.025])
  const K2 = new Sculpt(0.008, '#17161a')
  K2.ell([0, 0.022, 0.272], [0.016, 0.017, 0.02])
  return joined([body, F, w, mirror(w), K.mesh(0.0085), K2.mesh(0.009), eyes(0.042, 0.056, 0.246, 0.006)])
}

/** A frigatebird, 2.3 m across. */
function frigate(): THREE.BufferGeometry {
  const [black, sheen, brown] = ['#0c0d10', '#1d2b33', '#4a3a2c'].map(RGB) as [P3, P3, P3]
  const S = new Sculpt(0.04, '#ffffff')
  S.loft(-0.36, 0.24, [[-0.36, 0], [0, 0], [0.24, 0.02]], [[-0.36, 0.015], [-0.15, 0.055], [0.06, 0.075], [0.2, 0.05], [0.24, 0.03]], [[-0.36, 0.012], [-0.1, 0.05], [0.08, 0.06], [0.24, 0.035]], [[-0.36, 0.012], [-0.1, 0.055], [0.08, 0.07], [0.24, 0.03]])
  S.cone([0, 0.015, 0.2], [0, 0.035, 0.3], 0.045, 0.036)
  S.ell([0, 0.04, 0.325], [0.036, 0.038, 0.05])
  const body = S.mesh(0.02, { ao: 0.05, paint: (_, n) => mix3(black, sheen, ss(0.2, 0.9, n[1]) * 0.8) })
  const F = new Part()
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) F.feather([s * (0.008 + i * 0.006), 0, -0.32], [s * (0.1 + i * 0.055), 0, -1], [0, 1, 0], 0.24 + 0.07 * i, 0.021, black, black, ROOT, { segs: 3, tip: 0.75, lift: 0 })
  const w = wing({
    sh: [0.05, 0.03, 0.12], el: [0.3, 0.03, 0.27], wr: [0.62, 0.03, 0.2], ha: [0.8, 0.03, 0.12],
    pl: [0.19, 0.22, 0.25, 0.29, 0.33, 0.37, 0.41, 0.44, 0.46, 0.46], ps: [0.35, 1.12], sec: 0.2, ns: 16, sw: 0.03, pw: 0.024, arm: 0.1, cov: 3,
    col: (row) => (row < 3 ? [black, mix3(black, sheen, 0.4)] : row === 4 ? [brown, mix3(brown, black, 0.4)] : [black, mix3(black, sheen, 0.7)]),
  })
  const K = new Sculpt(0.008, '#8f959c')
  K.cone([0, 0.038, 0.35], [0, 0.028, 0.47], 0.014, 0.008)
  K.cone([0, 0.028, 0.47], [0, 0.008, 0.487], 0.009, 0.004)
  const G = new Sculpt(0.02, '#c4150c')
  G.ell([0, -0.028, 0.285], [0.045, 0.052, 0.068])
  return joined([body, F, w, mirror(w), K.mesh(0.009), G.mesh(0.014, { ao: 0.03 })])
}

/** A wild boar 80 cm high, or one of its striped piglets. */
function boar(pig: boolean): THREE.BufferGeometry {
  const S = new Sculpt(0.05, '#ffffff')
  const H = pig ? 0.42 : 0.47
  // a wedge: high shoulders, narrow hips, a long head carried low
  S.loft(-0.52, 0.36, [[-0.52, H + 0.03], [-0.2, H + 0.04], [0.1, H + 0.05], [0.36, H + 0.03]], [[-0.52, 0.06], [-0.4, 0.135], [-0.1, 0.165], [0.14, 0.17], [0.3, 0.13], [0.36, 0.09]], pig ? [[-0.52, 0.06], [-0.35, 0.16], [0, 0.17], [0.2, 0.16], [0.36, 0.1]] : [[-0.52, 0.07], [-0.36, 0.17], [-0.05, 0.21], [0.14, 0.26], [0.28, 0.2], [0.36, 0.13]], [[-0.52, 0.07], [-0.36, 0.16], [-0.05, 0.2], [0.14, 0.22], [0.3, 0.16], [0.36, 0.1]])
  const hy = H - 0.03
  const hz = 0.52
  const snout: P3 = pig ? [0, hy - 0.11, hz + 0.18] : [0, hy - 0.16, hz + 0.23]
  S.cone([0, H + 0.05, 0.26], [0, hy + 0.02, hz], pig ? 0.135 : 0.17, pig ? 0.105 : 0.115)
  S.ell([0, hy + 0.015, hz], [pig ? 0.1 : 0.105, pig ? 0.105 : 0.115, 0.13])
  S.cone([0, hy - 0.02, hz + 0.05], snout, pig ? 0.075 : 0.09, pig ? 0.042 : 0.05)
  S.cone([0, hy - 0.065, hz + 0.02], add(snout, [0, -0.02, -0.05]), 0.06, 0.03)
  S.ell(snout, [0.046, 0.046, 0.022], { k: 0.012 })
  for (const s of [1, -1])
    for (const [z, back] of [[0.2, false], [-0.36, true]] as const) {
      const knee: P3 = [s * 0.1, back ? 0.27 : 0.24, z + (back ? 0.03 : 0)]
      const ankle: P3 = [s * 0.1, 0.1, z + (back ? -0.045 : -0.005)]
      S.cone([s * 0.095, H - 0.05, z], knee, back ? 0.1 : 0.085, 0.046, { k: 0.05 })
      S.cone(knee, ankle, 0.046, 0.031, { k: 0.015 })
      S.cone(ankle, [s * 0.1, 0.02, z + (back ? -0.02 : 0.02)], 0.031, 0.034, { k: 0.01 })
    }
  S.chain([[0, H + 0.1, -0.51], [0.015, H - 0.02, -0.57], [0.03, H - 0.14, -0.565]], [0.018, 0.013, 0.011], { k: 0.02 })
  const dark = RGB(pig ? '#6b4323' : '#1d1712')
  const light = RGB(pig ? '#e0b878' : '#5d4a37')
  const leg = RGB(pig ? '#3a2415' : '#0e0b09')
  const coat = (p: P3): P3 => {
    if (!pig) return mix3(dark, light, clamp(noise(p[0] * 9, p[1] * 9, p[2] * 9) * 0.75 - 0.12 + (p[2] > 0.5 ? 0.22 : 0) - (p[1] < 0.3 ? 0.35 : 0)))
    const stripe = Math.sin((p[1] - H + 0.02 * noise(p[2] * 6, p[1] * 3, 1)) * 52 + Math.abs(p[0]) * 6)
    return mix3(dark, light, ss(-0.05, 0.45, stripe) * ss(-0.5, -0.42, p[2]) * ss(0.44, 0.34, p[2]) * ss(H - 0.17, H - 0.08, p[1]) * 0.95)
  }
  const nose = RGB('#6a4a40')
  const body = S.mesh(pig ? 0.026 : 0.021, { ao: 0.1, paint: (p) => mix3(mix3(coat(p), leg, ss(0.22, 0.08, p[1]) * 0.9), nose, ss(snout[2] - 0.012, snout[2], p[2])) })
  const F = new Part()
  const R = rng(3)
  body.scatter(pig ? 700 : 1500, 7, (p, n, c, b, r, ao) => {
    if (p[2] > hz + 0.06 || p[1] < 0.16) return
    const g: P3 = p[2] > 0.3 ? [0, -0.25, -1] : [0, -0.55, -1]
    const k = g[0] * n[0] + g[1] * n[1] + g[2] * n[2]
    const l = (pig ? 0.05 : 0.1) * (0.7 + 0.6 * r())
    const j = 0.6 + 0.8 * r()
    const own: P3 = [c[0] * j, c[1] * j, c[2] * j]
    F.feather(p, [g[0] - n[0] * k + (r() - 0.5) * 0.4, g[1] - n[1] * k, g[2] - n[2] * k], n, l, 0.012, mix3(own, [0, 0, 0], 0.3), mix3(own, light, 0.28 * r()), b, { lift: 0.2, curl: -0.12, segs: 1, tip: 0.5, ao })
  })
  if (!pig)
    // the crest down its shoulders
    for (let i = 0; i < 170; i++) {
      const z = 0.46 - R() * 0.72
      F.feather(S.top((R() - 0.5) * 0.045, z, 1), [(R() - 0.5) * 0.5, 0.75, -0.75], [1, 0, 0], (0.07 + 0.09 * ss(-0.26, 0.2, z)) * (0.7 + 0.5 * R()), 0.01, dark, mix3(dark, light, R() * 0.8), ROOT, { lift: 0, segs: 1, tip: 0.5 })
    }
  for (const s of [1, -1]) F.feather([s * 0.07, hy + 0.1, hz - 0.02], [s * 0.45, 1, -0.1], [s * 0.35, 0, 1], pig ? 0.13 : 0.145, pig ? 0.045 : 0.05, mix3(dark, light, 0.2), mix3(dark, light, 0.35), ROOT, { lift: 0, curl: 0.12, segs: 4, tip: 0.55 })
  const parts = [body, F, eyes(0.08, hy + 0.045, hz + 0.085, 0.014)]
  if (!pig) {
    const T = new Sculpt(0.004, '#e9dfc4')
    for (const s of [1, -1]) {
      const b = add(snout, [s * 0.04, -0.028, -0.075])
      T.chain([b, add(b, [s * 0.028, 0.018, 0.012]), add(b, [s * 0.036, 0.055, 0.004]), add(b, [s * 0.026, 0.085, -0.016])], [0.0125, 0.0115, 0.009, 0.004], { k: 0.004 })
    }
    parts.push(T.mesh(0.008))
  }
  return joined(parts, pig ? 0.4 : 1.18)
}

/** A bottlenose dolphin, 2.4 m. */
function dolphin(): THREE.BufferGeometry {
  const S = new Sculpt(0.05, '#ffffff')
  S.loft(-1.15, 1, [[-1.15, 0], [0, 0], [0.75, 0], [1, -0.03]], [[-1.15, 0.018], [-0.9, 0.045], [-0.45, 0.13], [0.1, 0.215], [0.45, 0.2], [0.75, 0.135], [0.92, 0.085], [1, 0.03]], [[-1.15, 0.028], [-0.85, 0.085], [-0.4, 0.17], [0.1, 0.235], [0.45, 0.215], [0.7, 0.16], [0.88, 0.11], [1, 0.03]], [[-1.15, 0.028], [-0.85, 0.08], [-0.4, 0.16], [0.1, 0.225], [0.5, 0.18], [0.8, 0.1], [1, 0.03]])
  S.cone([0, -0.045, 0.9], [0, -0.06, 1.2], 0.058, 0.034, { k: 0.03 })
  S.cone([0, -0.075, 0.88], [0, -0.085, 1.17], 0.04, 0.026, { k: 0.02 })
  const [top, mid, belly] = ['#2c3a48', '#7d8f9c', '#eceeeb'].map(RGB) as [P3, P3, P3]
  const body = S.mesh(0.036, {
    ao: 0.05,
    paint: (p) => {
      const y = p[1] + 0.03 * Math.sin(p[2] * 4) - 0.04 * ss(0.5, 1, p[2])
      return mix3(mix3(mid, top, ss(0.02, 0.11, y)), belly, ss(-0.04, -0.12, y))
    },
  })
  const F = new Part()
  const fin = (u: number) => mix3(top, RGB('#1d2832'), u)
  F.fin([{ le: [0, 0.19, 0.14], te: [0, 0.19, -0.24], t: 0.022 }, { le: [0, 0.32, -0.02], te: [0, 0.31, -0.22], t: 0.014 }, { le: [0, 0.43, -0.17], te: [0, 0.41, -0.25], t: 0.008 }, { le: [0, 0.47, -0.28], te: [0, 0.465, -0.3], t: 0.003 }], [1, 0, 0], fin, 'root', 8, 10)
  for (const s of [1, -1]) {
    F.fin([{ le: [s * 0.14, -0.12, 0.5], te: [s * 0.14, -0.13, 0.31], t: 0.02 }, { le: [s * 0.27, -0.23, 0.4], te: [s * 0.25, -0.23, 0.24], t: 0.014 }, { le: [s * 0.37, -0.32, 0.24], te: [s * 0.36, -0.32, 0.16], t: 0.005 }], [0, 1, 0], fin, 'root', 6, 8)
    F.fin([{ le: [0, 0, -1], te: [0, 0, -1.17], t: 0.02 }, { le: [s * 0.13, 0, -1.08], te: [s * 0.12, 0, -1.24], t: 0.014 }, { le: [s * 0.27, 0, -1.22], te: [s * 0.25, 0, -1.3], t: 0.007 }, { le: [s * 0.32, 0, -1.33], te: [s * 0.31, 0, -1.345], t: 0.003 }], [0, 1, 0], fin, 'root', 6, 8)
  }
  return joined([body, F, eyes(0.118, -0.03, 0.8, 0.018)])
}

export const SHAPES = {
  crab,
  dolphin,
  macaw,
  boar: () => boar(false),
  piglet: () => boar(true),
  frigate,
  iguana,
  turtle,
} satisfies Record<string, () => THREE.BufferGeometry>
export type Beast = keyof typeof SHAPES
