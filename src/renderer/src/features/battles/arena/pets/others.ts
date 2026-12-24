// The rest of the arena's pets: the sausage dog, the crab, the ghost, the drone and the UFO.
import { eye, type Ink, limb, mix, oval, type Mood } from './ink'

interface DogLook {
  /** How much longer than the Sausage dog it is, all of it in the middle. */
  readonly more: number
  readonly coat: string
  readonly dark: string
  readonly tan: string
  readonly collar: string
  /** Worn over the back, drawn after the body. */
  readonly over?: (k: Ink, m: Mood, x0: number) => void
}

const dogOf =
  ({ more, coat, dark, tan, collar, over }: DogLook) =>
  (k: Ink, m: Mood): void => {
  const b = Math.sin(m.t * 3.4) * 0.6
  const wag = Math.sin(m.t * 11) * 0.32
  const leg = (x: number, near: boolean) => {
    const c = near ? coat : mix(coat, '#141a3c', 0.34)
    k.body(limb([[x, -14, 5.4], [x - 0.6, -6, 3.8], [x + 0.6, -3, 3.4]]), c, { depth: 1.6, edge: near })
    k.body(`M${x - 3.6},0Q${x - 4.4},-5 ${x + 1},-5Q${x + 7.4},-4.6 ${x + 7},0Z`, near ? tan : mix(tan, '#141a3c', 0.34), { depth: 1.3 })
    k.line(`M${x + 3},-0.4v-1.7M${x + 5.2},-0.4v-1.5`, '#5f2f16', 0.8)
  }
  k.at(-38 - more, -23, -0.75 + wag, () => k.body(limb([[2, 0, 3.4], [-7, -0.4, 2.5], [-16, -3.6, 0.9]]), coat, { depth: 1.3 }))
  leg(-22 - more, false)
  leg(20, false)
  // the long of it
  k.body(`M${-41 - more},-20C${-42 - more},-29 ${-33 - more},-31 ${-25 - more},${-30 - b * 0.4}C${-10 - more},${-27.6 - b} 6,${-28 - b} 18,-32C28,-34 31,-23 27,-15C22,-8.6 6,-9 -6,-9.6C${-18 - more},-9 ${-28 - more},-8.4 ${-34 - more},-11C${-39 - more},-13 ${-41 - more},-16 ${-41 - more},-20Z`, coat, { depth: 3.6 })
  k.mark('M27,-24C28,-17 24,-10 14,-9.4C18,-14 21,-19 21,-26Z', tan)
  if (more > 30) leg(-10 - more / 2, true)
  leg(-31 - more, true)
  leg(12, true)
  over?.(k, m, -30 - more)
  // neck, collar, head
  k.body(limb([[20, -23, 9.6], [28, -33, 7.6], [32, -40, 7]]), coat, { depth: 2.4 })
  k.body('M17.6,-31.6Q26,-24 34,-27.4L35.4,-31.4Q28,-29 20.4,-35.4Z', collar, { depth: 1.2 })
  k.body(oval(30, -25, 2.8), '#f2c230', { depth: 0.9 })
  k.at(33, -43, m.hurt ? 0.14 : Math.sin(m.t * 1.7) * 0.045, () => {
    if (!m.hurt) {
      const pant = Math.sin(m.t * 9) * 0.9
      k.body(`M9,5Q8,${12 + pant} 11.4,${13 + pant}Q15,${12.6 + pant} 14.6,4Z`, '#f0606c', { depth: 1, lo: '#b83248' })
      k.line(`M11.8,6v${4.6 + pant}`, '#b83248', 0.8)
    }
    k.body('M2,3Q12,8 20,4.6Q22,2 19,1L4,0Z', mix(tan, '#141a3c', 0.18), { depth: 1.1 })
    k.body('M-8,-1C-8,-10 -1,-14 6,-12C11,-10.6 13,-6.4 18,-5.4C24,-5 26.6,-2.8 26,0.6C25,3.6 20,4 14,3.6C8,4 2,7 -3,6C-7,5 -8,2 -8,-1Z', coat, { depth: 2.4 })
    k.mark('M8,3.8C13,3.2 21,4.2 25,1.6C26,-1 22,-2.6 17,-2.2C12,-1.6 8,0.6 8,3.8Z', tan)
    k.mark(oval(9.4, -10.2, 1.9, 1.2), tan)
    k.line('M22.6,1.2Q16,3 11,1.6', dark, 1)
    k.body(oval(25, -2.6, 3, 2.5), '#1b1d22', { depth: 0.9, hi: '#8a94a8' })
    eye(k, 8, -5.4, 2.9, m, { iris: '#4a2410', lid: mix(coat, '#141a3c', 0.14), brow: 0.35 })
    // the ear, swinging a little after the head
    k.at(-1, -8, 0.1 + Math.sin(m.t * 3.4 - 0.8) * 0.05, () => k.body('M-3,-3C-10,-1 -14,8 -12,18C-10,23 -3,23 0,18C3,11 5,1 2,-2.4Z', dark, { depth: 2.2, edge: true }))
  })
}

export const dog = dogOf({ more: 0, coat: '#a55a2a', dark: '#5f2f16', tan: '#e0a565', collar: '#e0383b' })

/** The Sausage dog grown longer, with a race number on. */
export const longfurter = dogOf({
  more: 26,
  coat: '#a55a2a',
  dark: '#5f2f16',
  tan: '#e0a565',
  collar: '#4c95d6',
  over: (k, m, x0) => {
    const b = Math.sin(m.t * 3.4) * 0.6
    k.body(`M${x0 + 14},${-30 - b}h26v15h-26Z`, '#f4f1e6', { depth: 1.2 })
    k.line(`M${x0 + 22},${-27 - b}v9M${x0 + 29},${-27 - b}h5v4.5h-5v4.5h5`, '#1b1d22', 1.8)
  },
})

/** Longer again, dark, and burning along the back. */
export const dashHound = dogOf({
  more: 40,
  coat: '#4a2a24',
  dark: '#26140f',
  tan: '#f0953a',
  collar: '#f2c23a',
  over: (k, m, x0) => {
    for (let i = 0; i < 8; i++) {
      const x = x0 + 2 + i * 7.4
      const h = 9 + 4 * Math.sin(m.t * 7 + i * 1.7)
      k.body(`M${x - 4},-28Q${x - 6},${-33 - h * 0.4} ${x - 3},${-31 - h}Q${x + 5},${-33 - h * 0.3} ${x + 4},-28Z`, i % 2 ? '#f0752e' : '#f2c23a', { depth: 1 })
    }
    for (let i = 0; i < 3; i++) k.line(`M${x0 - 24 - ((m.t * 40 + i * 9) % 12)},${-26 + i * 8}h12`, '#eff4fa', 1.6, 0.7)
  },
})

export function crab(k: Ink, m: Mood): void {
  const b = Math.sin(m.t * 3) * 0.8
  const red = '#e2453a'
  const deep = '#b52a2c'
  for (const s of [-1, 1])
    k.at(0, 0, 0, () => {
      for (let i = 0; i < 3; i++) {
        const lift = Math.max(0, Math.sin(m.t * 5 + i * 2 + s)) * 1.6
        k.body(limb([[14 + i * 1.5, -13 + i * 2, 3], [25 + i * 1.6, -17 + i * 5 - lift, 2.5], [30 - i * 2.4, -1 - lift * 0.6, 0.7]]), i % 2 ? red : deep, { depth: 1.1 })
      }
    }, s, 1)
  // eyes on stalks
  for (const s of [-1, 1]) k.body(limb([[s * 6, -26 - b, 2.1], [s * 7.4, -36 - b, 1.8]]), red, { depth: 0.9 })
  // claws, the near one bigger
  for (const s of [-1, 1]) {
    const snap = m.hurt ? 0.05 : 0.22 + Math.max(0, Math.sin(m.t * 2.4 + s)) ** 3 * 0.3
    const size = s > 0 ? 1.12 : 0.94
    k.at(0, 0, 0, () => {
      k.body(limb([[17, -19, 3.8], [27, -23, 3.4], [29, -31 - b, 3]]), deep, { depth: 1.4 })
      k.at(29, -33 - b, -0.18 + Math.sin(m.t * 2 + s) * 0.07, () => {
        k.at(-1, -3, -snap, () => k.body('M-5,3C-9,-6 -7,-16 1,-20C1,-13 3,-8 5,-3Z', red, { depth: 1.8 }))
        k.body('M-6,2C-6,-4 1,-5 4,-7C6,-11 7,-14 6,-18C14,-12 14,1 6,5C1,7 -5,6 -6,2Z', red, { depth: 2.4 })
        k.mark('M6.2,-15l-1.6,3l2.2,-0.4ZM5,-9.6l-2,2.2l2.6,0.4Z', '#ffd9c8')
      }, size)
    }, s, 1)
  }
  k.body(`M-23,-15C-23,-25 -12,${-30 - b} 0,${-30 - b}C12,${-30 - b} 23,-25 23,-15C22,-7 11,-4 0,-4C-11,-4 -22,-7 -23,-15Z`, red, { depth: 4 })
  k.mark('M-19,-11C-12,-5 12,-5 19,-11C14,-3.6 -14,-3.6 -19,-11Z', '#f6b08e', 0.9)
  k.mark(`${oval(-12, -23, 2.4, 1.5)}${oval(-6, -26, 1.6, 1)}${oval(12, -22.6, 2, 1.3)}${oval(16, -18.6, 1.2, 0.9)}`, '#ff9a80')
  k.line(m.hurt ? 'M-4,-11Q0,-14.6 4,-11' : 'M-5,-13.4Q0,-9.6 5,-13.4', '#5a1218', 1.5)
  if (!m.hurt) k.mark('M-3.4,-12.4l1.2,2.2l1.3,-1.6ZM3.4,-12.4l-1.2,2.2l-1.3,-1.6Z', '#ffffff')
  for (const s of [-1, 1]) {
    k.body(oval(s * 7.4, -38 - b, 4.6), '#ffffff', { depth: 1, lo: '#b9c3d6' })
    k.at(0, 0, 0, () => eye(k, 7.4, -38 - b, 3.6, m, { iris: '#1b2a4a', lid: red, brow: s > 0 ? -0.42 : 0.42 }))
    if (s < 0) k.at(-14.8, 0, 0, () => eye(k, 7.4, -38 - b, 3.6, m, { iris: '#1b2a4a', lid: red, brow: 0.42 }))
  }
}

export function ghost(k: Ink, m: Mood): void {
  const y = -26 + Math.sin(m.t * 2) * 2
  const wave = (i: number) => Math.sin(m.t * 4 + i * 1.3) * 1.8
  const pale = '#eef4ff'
  const o = { lo: '#a9bce6', hi: '#ffffff', alpha: 0.95 }
  k.at(-19, y - 2, 0.5 + wave(0) * 0.05, () => k.body('M4,-4C-3,-5 -9,-1 -9,3C-8,7 0,6 5,3Z', pale, { ...o, depth: 1.6 }))
  let hem = ''
  for (let i = 0; i < 5; i++) {
    const x0 = 20 - i * 8.6
    hem += `Q${x0 - 1},${y + 25 + wave(i)} ${x0 - 4.3 - wave(i) * 0.3},${y + 24 + wave(i)}Q${x0 - 6.4},${y + 16} ${x0 - 8.6},${y + 17}`
  }
  k.body(`M-22,${y - 4}C-22,${y - 34} 20,${y - 34} 20,${y - 4}L20,${y + 17}${hem}L-22,${y - 4}Z`, pale, { ...o, depth: 4.6 })
  k.mark(oval(-9, y - 18, 4.4, 6), '#ffffff', 0.9)
  // cheeks, eyes, an open mouth
  k.mark(`${oval(-2, y + 0.6, 3.2, 1.9)}${oval(17, y + 0.6, 2.4, 1.8)}`, '#f7b9c4', 0.85)
  if (m.hurt) k.line(`M0,${y - 9}l5,3l-5,3M17,${y - 9}l-4.6,3l4.6,3`, '#1b2340', 1.6)
  else {
    const blink = m.t > 0 && m.t % 4.1 < 0.12 ? 0.12 : 1
    for (const x of [3, 14]) {
      k.mark(oval(x, y - 6, 2.9, 4.3 * blink), '#1b2340')
      if (blink === 1) k.mark(`${oval(x - 0.7, y - 7.8, 1.1)}${oval(x + 0.9, y - 4.2, 0.6)}`, '#ffffff')
    }
  }
  k.mark(oval(8.6, y + 3.6, 2.7, m.hurt ? 1.4 : 2.8 + Math.sin(m.t * 3) * 0.5), '#1b2340')
  k.mark(oval(8.8, y + 5, 1.7, 1), '#f0606c')
  k.at(21, y + 1, -0.35 + wave(2) * 0.05, () => k.body('M-5,-4C2,-6 9,-3 9,1C8,6 0,6 -5,4Z', pale, { ...o, depth: 1.6 }))
}

export function drone(k: Ink, m: Mood): void {
  const y = -26 + Math.sin(m.t * 3) * 1.6
  const shell = '#475064'
  const rotor = (x: number, ry: number, far: boolean) => {
    const c = far ? '#333b4c' : '#5c667c'
    k.body(`M${x - 2.4},${ry + 1}h4.8v6h-4.8Z`, c, { depth: 1 })
    // a blur with the blades just showing in it
    const a = m.t ? Math.cos(m.t * 47 + x) : 0.95
    k.mark(oval(x, ry - 0.6, 16.5, 2.8), '#c9d6ea', 0.34)
    k.body(oval(x, ry - 0.6, 15.5 * Math.max(0.2, Math.abs(a)), 1.1), '#dfe7f2', { depth: 0.4, outline: false, alpha: 0.85 })
    k.body(oval(x, ry - 0.6, 2.4, 1.7), '#e0383b', { depth: 0.7 })
  }
  for (const s of [-1, 1]) {
    k.body(limb([[s * 8, y - 4, 2.4], [s * 24, y - 11, 1.8]]), '#333b4c', { depth: 0.9 })
    rotor(s * 24, y - 18, true)
  }
  k.body(limb([[-9, y + 7, 1.4], [-14, y + 17, 1.3], [-19, y + 17.6, 1.3]]), shell, { depth: 0.8 })
  k.body(limb([[9, y + 7, 1.4], [14, y + 17, 1.3], [19, y + 17.6, 1.3]]), shell, { depth: 0.8 })
  k.body(`M-20,${y}C-19,${y - 9} -9,${y - 12} 0,${y - 12}C9,${y - 12} 19,${y - 9} 20,${y}C19,${y + 7} 9,${y + 9} 0,${y + 9}C-9,${y + 9} -19,${y + 7} -20,${y}Z`, shell, { depth: 3.4, hi: '#aab6cc' })
  k.mark(`M-13,${y - 8.4}Q0,${y - 12} 13,${y - 8.4}Q0,${y - 6.4} -13,${y - 8.4}Z`, '#77c3ff')
  k.mark(oval(-15, y + 0.4, 1.4), m.t % 1.2 < 0.6 ? '#ff5a4e' : '#6a1a1e')
  k.mark(oval(15.4, y + 0.4, 1.4), '#6add88')
  for (const s of [-1, 1]) {
    k.body(limb([[s * 13, y - 2, 2.8], [s * 32, y - 4, 2.1]]), '#5c667c', { depth: 1, edge: true })
    rotor(s * 32, y - 11, false)
  }
  // the camera, which looks about
  const look = Math.sin(m.t * 1.3) * 1.6
  k.body(oval(2, y + 5, 10, 9.4), '#2b3242', { depth: 2.2, hi: '#8a97b0', edge: true })
  k.body(oval(3, y + 5, 7, 6.8), '#11151f', { depth: 0.8, outline: false })
  k.body(oval(3.4 + look * 0.6, y + 5, 4.8), '#2f7fe0', { depth: 1.4, outline: false, hi: '#bfe4ff', lo: '#12336e' })
  k.mark(oval(3.8 + look, y + 5, 2.3), '#05070f')
  k.mark(`${oval(1.6 + look, y + 2.6, 1.5)}${oval(5.6 + look, y + 7, 0.7)}`, '#ffffff')
  if (m.hurt) k.line(`M-2,${y + 0.4}l9.4,9.4M7.4,${y + 0.4}l-9.4,9.4`, '#ff8a88', 1.4)
}

export function ufo(k: Ink, m: Mood): void {
  const y = -25 + Math.sin(m.t * 2.2) * 2
  const tilt = Math.sin(m.t * 1.6) * 0.06
  k.at(0, y, tilt, () => {
    k.mark('M-11,9L-20,27H20L11,9Z', '#9ff0ff', 0.16 + Math.sin(m.t * 5) * 0.04)
    // whoever's flying it, under the glass
    k.body('M-7,-8C-9,-19 9,-19 7,-8C6,-4 -6,-4 -7,-8Z', '#7fd66a', { depth: 1.6, outline: false })
    if (m.hurt) k.line('M-3.6,-12l3,2l-3,2M4.6,-12l-3,2l3,2', '#0b1428', 1.1)
    else {
      k.at(-2.2, -10.6, 0.35, () => k.mark(oval(0, 0, 1.7, 2.8), '#0b1428'))
      k.at(4, -10.6, -0.35, () => k.mark(oval(0, 0, 1.7, 2.8), '#0b1428'))
      k.mark(`${oval(-2.6, -11.8, 0.6)}${oval(3.6, -11.8, 0.6)}`, '#ffffff')
    }
    k.body('M-15,-3C-15,-26 15,-26 15,-3Z', '#77c3ff', { depth: 1.8, alpha: 0.42, hi: '#ffffff', lo: '#2f7fe0' })
    k.line('M-10.4,-8C-10,-14 -7,-17.4 -3,-18.6', '#ffffff', 1.8, 0.9)
    // the saucer: a lower hull, the rim, the lights
    k.body('M-19,3C-14,13 14,13 19,3Z', '#6d7890', { depth: 2.4 })
    k.body('M-34,2C-30,-5 -16,-8 0,-8C16,-8 30,-5 34,2C28,8 14,9.4 0,9.4C-14,9.4 -28,8 -34,2Z', '#c5cedd', { depth: 3.4, hi: '#ffffff', lo: '#77839c' })
    k.line('M-29,0.6C-20,-4.6 20,-4.6 29,0.6', '#8d99b1', 1)
    for (let i = 0; i < 5; i++) {
      const on = m.t === 0 || Math.floor(m.t * 5) % 5 === i || i % 2 === 0
      k.body(oval(-22 + i * 11, 3.4 + (2 - Math.abs(i - 2)) * 0.9, 2.5, 2), on ? '#ffe27a' : '#b8862b', { depth: 0.8, outline: false, edge: true })
    }
    k.line('M0,-20v-5', '#c5cedd', 1.4)
    k.body(oval(0, -26, 1.9), m.t % 1 < 0.5 ? '#ff5a4e' : '#a8212b', { depth: 0.6 })
  })
}
