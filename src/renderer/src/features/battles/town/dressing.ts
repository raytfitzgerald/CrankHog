// The small things that make a place look lived in (Ray, 25 December 2026: "make the map look better please. more
// world building like"): grass that isn't one flat green, worn verges and puddles on the paths, shadows under the
// buildings, homes with their own roofs, chimneys, door mats and pots by the door, lily pads and reeds on the water, a
// fountain in a square, and wildflowers along the roads. Only ever drawn flat on ground the rider can walk (or over
// what already stops them), so nothing here looks like it's in the way when it isn't. Drawn once per map, after the
// tiles and the buildings, at the art's own pixels and scaled up without smoothing, so it stays crisp. Every choice is
// a hash of the map and the tile, so a place looks the same every visit.
import type { HubBuilding, HubPlace } from '@core/battles/hub/kit'

type G = CanvasRenderingContext2D
const TILE = 16

const seedOf = (id: string): number => {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return (h >>> 0) % 10007
}
const hash = (x: number, y: number, k: number, s: number): number => {
  const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7 + s * 0.123) * 43758.5453
  return v - Math.floor(v)
}

/** Smooth noise in 0..1, one bump every `cell` pixels. */
function noise(px: number, py: number, cell: number, s: number): number {
  const fx = px / cell,
    fy = py / cell
  const x0 = Math.floor(fx),
    y0 = Math.floor(fy)
  const tx = fx - x0,
    ty = fy - y0
  const ease = (t: number) => t * t * (3 - 2 * t)
  const a = hash(x0, y0, 1, s),
    b = hash(x0 + 1, y0, 1, s),
    c = hash(x0, y0 + 1, 1, s),
    d = hash(x0 + 1, y0 + 1, 1, s)
  const u = ease(tx),
    v = ease(ty)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

const ROOFS = [
  { roof: '#4a5f8a', edge: '#6f86b4' },
  { roof: '#4f7a3a', edge: '#73a35a' },
  { roof: '#7a5032', edge: '#a2724e' },
  { roof: '#5e5e6a', edge: '#868696' },
  { roof: '#7a3f5a', edge: '#a6627f' },
  { roof: '#a8432f', edge: '#cf6a4f' },
]
const FLOWERS = ['#f2f2f2', '#f6d34a', '#e85a6a', '#b07ae0', '#f39ac0', '#6ab0f0']

class Art {
  readonly rows: readonly string[]
  constructor(private readonly place: HubPlace) {
    this.rows = place.map.rows
  }
  get w(): number {
    return this.rows[0]?.length ?? 0
  }
  get h(): number {
    return this.rows.length
  }
  at(x: number, y: number): string | undefined {
    const ch = this.rows[y]?.[x]
    return ch === undefined ? undefined : this.place.map.legend[ch]?.art
  }
  is(x: number, y: number, ...arts: string[]): boolean {
    const a = this.at(x, y)
    return a !== undefined && arts.includes(a)
  }
}

const box = (g: G, x: number, y: number, w: number, h: number, c: string): void => {
  g.fillStyle = c
  g.fillRect(x, y, w, h)
}

/** Grass that rolls: lighter and darker patches, then a few pebbles, clover and daisies. */
function grassLife(g: G, a: Art, s: number): void {
  for (let ty = 0; ty < a.h; ty++)
    for (let tx = 0; tx < a.w; tx++) {
      if (!a.is(tx, ty, 'grass')) continue
      const X = tx * TILE,
        Y = ty * TILE
      for (let j = 0; j < TILE; j += 1)
        for (let i = 0; i < TILE; i += 1) {
          const n = noise(X + i, Y + j, 40, s)
          const d = hash(X + i, Y + j, 3, s)
          if (n > 0.66 && d < (n - 0.66) * 1.5) box(g, X + i, Y + j, 1, 1, '#6c9c48')
          else if (n < 0.3 && d < (0.3 - n) * 1.5) box(g, X + i, Y + j, 1, 1, '#4c7a32')
        }
      const r = hash(tx, ty, 5, s)
      const i = 3 + Math.floor(hash(tx, ty, 6, s) * 9),
        j = 3 + Math.floor(hash(tx, ty, 7, s) * 9)
      if (r < 0.05) {
        // pebbles
        box(g, X + i, Y + j, 2, 1, '#9a9a8e')
        box(g, X + i + 3, Y + j + 1, 1, 1, '#8a8a7e')
        box(g, X + i, Y + j + 1, 2, 1, '#6e6e64')
      } else if (r < 0.1) {
        // clover
        for (const [dx, dy] of [
          [0, 0],
          [2, 0],
          [1, 1],
          [1, -1],
        ] as const)
          box(g, X + i + dx, Y + j + dy, 1, 1, '#3e7a2e')
        box(g, X + i + 1, Y + j, 1, 1, '#7ec05a')
      } else if (r < 0.14) {
        // a daisy or two
        box(g, X + i, Y + j, 1, 1, '#f4f4ec')
        box(g, X + i + 1, Y + j, 1, 1, '#f4f4ec')
        box(g, X + i, Y + j + 1, 1, 1, '#f4f4ec')
        box(g, X + i + 1, Y + j + 1, 1, 1, '#f2c640')
        if (hash(tx, ty, 8, s) < 0.5) box(g, X + i + 5, Y + j + 3, 1, 1, '#f4f4ec')
      } else if (r < 0.16 && treeNear(a, tx, ty)) {
        // a toadstool in a tree's shade
        box(g, X + i, Y + j, 3, 1, '#c8402e')
        box(g, X + i + 1, Y + j, 1, 1, '#f4f0e0')
        box(g, X + i + 1, Y + j + 1, 1, 2, '#ece2c8')
      }
    }
}

function treeNear(a: Art, x: number, y: number): boolean {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (a.is(x + dx, y + dy, 'tree', 'oak', 'pine')) return true
  return false
}

/** Paths that have been walked: grass creeping in at the verges, stones, a worn middle, the odd puddle. */
function pathLife(g: G, a: Art, s: number): void {
  for (let ty = 0; ty < a.h; ty++)
    for (let tx = 0; tx < a.w; tx++) {
      if (!a.is(tx, ty, 'path')) continue
      const X = tx * TILE,
        Y = ty * TILE
      const edge = (dx: number, dy: number) => a.is(tx + dx, ty + dy, 'grass', 'flowers', 'tallgrass')
      // grass blades over each edge that meets grass
      for (let k = 0; k < TILE; k++) {
        const hgt = Math.floor(hash(X + k, Y, 11, s) * 3.2)
        if (edge(0, -1) && hgt) box(g, X + k, Y, 1, hgt, k % 3 ? '#4f7c34' : '#6a9c48')
        const hb = Math.floor(hash(X + k, Y + 15, 12, s) * 3.2)
        if (edge(0, 1) && hb) box(g, X + k, Y + TILE - hb, 1, hb, k % 3 ? '#4f7c34' : '#6a9c48')
        const hl = Math.floor(hash(X, Y + k, 13, s) * 3.2)
        if (edge(-1, 0) && hl) box(g, X, Y + k, hl, 1, k % 3 ? '#4f7c34' : '#6a9c48')
        const hr = Math.floor(hash(X + 15, Y + k, 14, s) * 3.2)
        if (edge(1, 0) && hr) box(g, X + TILE - hr, Y + k, hr, 1, k % 3 ? '#4f7c34' : '#6a9c48')
      }
      const r = hash(tx, ty, 15, s)
      const inner = !edge(0, -1) && !edge(0, 1) && !edge(-1, 0) && !edge(1, 0)
      if (r < 0.035 && inner) {
        // a puddle with the sky in it
        box(g, X + 4, Y + 6, 8, 4, '#5c7fa0')
        box(g, X + 3, Y + 7, 10, 2, '#5c7fa0')
        box(g, X + 5, Y + 6, 3, 1, '#a8c8e4')
        box(g, X + 4, Y + 10, 8, 1, '#8a6a46')
      } else if (r < 0.25) {
        const i = 3 + Math.floor(hash(tx, ty, 16, s) * 10),
          j = 3 + Math.floor(hash(tx, ty, 17, s) * 10)
        box(g, X + i, Y + j, 2, 1, '#a08664')
        box(g, X + i, Y + j + 1, 2, 1, '#7a6244')
      }
    }
}

/** A shadow under every building, so they stand on the ground rather than sit on it. */
function shadows(g: G, a: Art, buildings: readonly HubBuilding[]): void {
  g.fillStyle = 'rgba(20,30,10,0.22)'
  for (const b of buildings) {
    const x = b.x * TILE,
      y = (b.y + 4) * TILE,
      w = b.w * TILE
    for (let i = 0; i < w + 3; i++) {
      const tx = Math.floor((x + i) / TILE)
      if (a.is(tx, b.y + 4, 'housedoor', 'barndoor')) continue
      g.fillRect(x + i, y, 1, i < 2 ? 2 : 3)
    }
    if (!a.is(b.x + b.w, b.y + 2, 'housewall', 'housewindow', 'roof')) g.fillRect(x + w, b.y * TILE + 4, 3, 4 * TILE - 4)
  }
  // hedges, rocks and posts too
  for (let ty = 0; ty < a.h; ty++)
    for (let tx = 0; tx < a.w; tx++) {
      if (!a.is(tx, ty, 'hedge', 'stonewall', 'stall', 'woodpile', 'trough')) continue
      if (!a.is(tx, ty + 1, 'grass', 'path', 'cobble', 'flowers', 'sand')) continue
      g.fillRect(tx * TILE, (ty + 1) * TILE, TILE, 3)
    }
}

/** Homes that differ: their own roof colour, a chimney, a mat and a step at the door, a pot each side of it. */
function homes(g: G, a: Art, buildings: readonly HubBuilding[], s: number): void {
  for (const b of buildings) {
    if (b.kind !== 'home') continue
    const pick = ROOFS[Math.floor(hash(b.x, b.y, 21, s) * ROOFS.length)]!
    const x = b.x * TILE,
      y = b.y * TILE,
      w = b.w * TILE
    box(g, x, y, w, 32, '#1a1420')
    box(g, x + 1, y + 1, w - 2, 30, pick.roof)
    box(g, x + 1, y + 1, w - 2, 3, pick.edge)
    g.fillStyle = 'rgba(0,0,0,.18)'
    for (let yy = 8; yy < 32; yy += 6) {
      g.fillRect(x + 1, y + yy, w - 2, 1)
      for (let xx = ((yy / 6) % 2) * 4 + 4; xx < w - 2; xx += 8) g.fillRect(x + xx, y + yy - 5, 1, 5)
    }
    // the chimney, at the back of the roof
    const cx = x + 6 + Math.floor(hash(b.x, b.y, 22, s) * (w - 20))
    box(g, cx - 1, y - 5, 10, 11, '#1a1420')
    box(g, cx, y - 4, 8, 10, '#9a4a36')
    box(g, cx, y - 4, 8, 2, '#5a5a62')
    g.fillStyle = 'rgba(0,0,0,.25)'
    for (let yy = y - 1; yy < y + 6; yy += 3) g.fillRect(cx, yy, 8, 1)
    // a mat and a step at the door, a pot each side
    for (let i = 0; i < b.doorW; i++) {
      const dx = (b.x + b.doorDx + i) * TILE,
        dy = (b.y + 4) * TILE
      if (a.is(b.x + b.doorDx + i, b.y + 4, 'path', 'grass', 'cobble')) {
        box(g, dx + 2, dy, 12, 3, '#8c8c84')
        box(g, dx + 2, dy + 3, 12, 1, '#5e5e58')
        box(g, dx + 4, dy + 4, 8, 3, hash(b.x, b.y, 23, s) < 0.5 ? '#8a3a3a' : '#3a5a8a')
      }
    }
    const pot = (tx: number) => {
      if (!a.is(tx, b.y + 3, 'housewall')) return
      const px = tx * TILE + (tx < b.x + b.doorDx ? 9 : 2),
        py = (b.y + 3) * TILE + 9
      box(g, px, py + 3, 5, 4, '#b8643a')
      box(g, px, py + 3, 5, 1, '#d8845a')
      box(g, px - 1, py, 7, 4, '#3f7a34')
      box(g, px + 1, py - 1, 3, 1, '#3f7a34')
      box(g, px + 1, py + 1, 1, 1, FLOWERS[Math.floor(hash(tx, b.y, 24, s) * FLOWERS.length)]!)
      box(g, px + 4, py, 1, 1, FLOWERS[Math.floor(hash(tx, b.y, 25, s) * FLOWERS.length)]!)
    }
    pot(b.x + b.doorDx - 1)
    pot(b.x + b.doorDx + b.doorW)
  }
}

/** Water that's alive: lily pads, a glint here and there, reeds where it meets the land. */
/** A small boat tied up beside a jetty, in one of a few paints. */
function boat(g: G, X: number, Y: number, k: number): void {
  const hull = ['#b8462e', '#2e5a8a', '#3f7a46', '#e8d8b0'][Math.floor(k * 4)]!
  box(g, X + 1, Y + 11, 14, 2, '#1e3a5a')
  box(g, X + 2, Y + 6, 12, 5, hull)
  box(g, X + 1, Y + 6, 14, 1, '#f4ece0')
  box(g, X + 3, Y + 7, 10, 3, '#6a4a2a')
  box(g, X + 5, Y + 8, 6, 1, '#8a6a42')
  if (k > 0.5) {
    box(g, X + 7, Y + 1, 1, 6, '#4a3a2a')
    box(g, X + 8, Y + 2, 4, 3, '#f4ece0')
  }
}

/** Maps whose water is the sea (a harbour), not a pond or a river. */
const SEA = new Set(['hub.quay'])
/** Salt pans: brine, crusting white at the edges, with nothing growing in it. */
const BRINE = new Set(['hub.saltpan'])
/** Rain pools in the bottom of a quarry: deep, clear and cold, nothing growing in them. */
const QUARRY = new Set(['hub.crag'])

function waterLife(g: G, a: Art, s: number, sea = false, brine = false, quarry = false): void {
  for (let ty = 0; ty < a.h; ty++)
    for (let tx = 0; tx < a.w; tx++) {
      if (!a.is(tx, ty, 'water')) continue
      const X = tx * TILE,
        Y = ty * TILE
      const r = hash(tx, ty, 31, s)
      if (brine) {
        // salt pans: crust forming in white rafts on pinkish brine, and the odd raked line; never lilies or reeds
        if (r < 0.22) {
          const i = 1 + Math.floor(hash(tx, ty, 35, s) * 8),
            j = 2 + Math.floor(hash(tx, ty, 36, s) * 9)
          box(g, X + i, Y + j, 6, 3, '#f4f2ea')
          box(g, X + i + 1, Y + j + 3, 4, 1, '#d8d0c4')
        } else if (r < 0.34) box(g, X + 2, Y + 4 + Math.floor(hash(tx, ty, 37, s) * 8), 12, 1, '#e8c8d0')
        continue
      }
      if (quarry) {
        // a quarry's rain pool: the cut rock showing pale under the water along its edges, and the odd ripple
        if (!a.is(tx, ty - 1, 'water')) box(g, X, Y, TILE, 3, '#4a7a9a')
        if (!a.is(tx - 1, ty, 'water')) box(g, X, Y, 2, TILE, '#4a7a9a')
        if (r < 0.18) {
          const i = 2 + Math.floor(hash(tx, ty, 35, s) * 10),
            j = 3 + Math.floor(hash(tx, ty, 36, s) * 10)
          box(g, X + i, Y + j, 4, 1, '#c8e0f0')
        }
        continue
      }
      if (sea) {
        // the sea: boats tied up along the jetties, a buoy or a gull now and then, whitecaps, never lilies or reeds
        const jetty = a.is(tx - 1, ty, 'bridge') || a.is(tx + 1, ty, 'bridge')
        // and along the quay walls, boats tied up nose to the stones
        const wall = a.is(tx, ty - 1, 'cobble') && a.is(tx - 1, ty, 'water') && a.is(tx + 1, ty, 'water')
        if ((jetty && hash(tx, ty, 38, s) < 0.45) || (wall && hash(tx, ty, 38, s) < 0.18)) boat(g, X, Y, hash(tx, ty, 39, s))
        else if (r < 0.025) {
          box(g, X + 6, Y + 7, 4, 5, '#d8402e')
          box(g, X + 6, Y + 9, 4, 1, '#f4ece0')
          box(g, X + 7, Y + 5, 2, 2, '#f4ece0')
          box(g, X + 5, Y + 12, 6, 1, '#2a4a70')
        } else if (r < 0.05) {
          box(g, X + 5, Y + 8, 6, 3, '#f4f4f0')
          box(g, X + 9, Y + 7, 3, 2, '#f4f4f0')
          box(g, X + 12, Y + 8, 1, 1, '#e8a030')
          box(g, X + 5, Y + 9, 2, 1, '#9a9aa2')
          box(g, X + 4, Y + 11, 8, 1, '#2a5a8a')
        } else if (r < 0.2) {
          const i = 2 + Math.floor(hash(tx, ty, 35, s) * 10),
            j = 2 + Math.floor(hash(tx, ty, 36, s) * 11)
          box(g, X + i, Y + j, 4, 1, '#e8f4ff')
        }
        continue
      }
      if (r < 0.1) {
        const i = 3 + Math.floor(hash(tx, ty, 32, s) * 8),
          j = 3 + Math.floor(hash(tx, ty, 33, s) * 8)
        box(g, X + i, Y + j, 5, 3, '#3f8a3a')
        box(g, X + i + 1, Y + j - 1, 3, 5, '#3f8a3a')
        box(g, X + i + 2, Y + j, 1, 2, '#2a5a8a')
        box(g, X + i + 1, Y + j - 1, 1, 1, '#6ab85a')
        if (hash(tx, ty, 34, s) < 0.4) box(g, X + i + 3, Y + j + 1, 2, 2, '#f39ac0')
      } else if (r < 0.22) {
        const i = 2 + Math.floor(hash(tx, ty, 35, s) * 11),
          j = 2 + Math.floor(hash(tx, ty, 36, s) * 11)
        box(g, X + i, Y + j, 3, 1, '#d8ecff')
      }
      // reeds along a shore
      const shore = !a.is(tx, ty + 1, 'water', 'bridge') && a.at(tx, ty + 1) !== undefined
      if (shore && hash(tx, ty, 37, s) < 0.55) {
        for (let k = 0; k < 4; k++) {
          const i = 2 + Math.floor(hash(tx, ty, 40 + k, s) * 12),
            hgt = 4 + Math.floor(hash(tx, ty, 50 + k, s) * 5)
          box(g, X + i, Y + TILE - hgt, 1, hgt, '#4a7a2e')
          if (k % 2) box(g, X + i, Y + TILE - hgt, 1, 2, '#7a5a32')
        }
      }
    }
}

/** A pond with paving all round it is a fountain: a stone rim, a column, and water thrown up from the top. */
function fountains(g: G, a: Art): void {
  const seen = new Set<string>()
  for (let ty = 0; ty < a.h; ty++)
    for (let tx = 0; tx < a.w; tx++) {
      if (!a.is(tx, ty, 'water') || seen.has(`${tx},${ty}`)) continue
      const cells: [number, number][] = []
      const todo: [number, number][] = [[tx, ty]]
      seen.add(`${tx},${ty}`)
      let paved = true
      while (todo.length) {
        const [x, y] = todo.pop()!
        cells.push([x, y])
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const nx = x + dx,
            ny = y + dy
          if (a.is(nx, ny, 'water')) {
            if (!seen.has(`${nx},${ny}`)) {
              seen.add(`${nx},${ny}`)
              todo.push([nx, ny])
            }
          } else if (!a.is(nx, ny, 'cobble')) paved = false
        }
      }
      if (!paved || cells.length > 24) continue
      const xs = cells.map((c) => c[0]),
        ys = cells.map((c) => c[1])
      const x0 = Math.min(...xs) * TILE,
        y0 = Math.min(...ys) * TILE
      const x1 = (Math.max(...xs) + 1) * TILE,
        y1 = (Math.max(...ys) + 1) * TILE
      // the rim
      box(g, x0 - 2, y0 - 2, x1 - x0 + 4, 4, '#b8b4a8')
      box(g, x0 - 2, y1 - 2, x1 - x0 + 4, 4, '#8a867c')
      box(g, x0 - 2, y0 - 2, 4, y1 - y0 + 4, '#a8a498')
      box(g, x1 - 2, y0 - 2, 4, y1 - y0 + 4, '#a8a498')
      box(g, x0 - 2, y0 - 2, x1 - x0 + 4, 1, '#dcd8cc')
      // the column and its spray
      const cx = Math.round((x0 + x1) / 2),
        cy = Math.round((y0 + y1) / 2)
      box(g, cx - 5, cy + 1, 10, 4, '#7a766c')
      box(g, cx - 3, cy - 8, 6, 10, '#c8c4b8')
      box(g, cx - 3, cy - 8, 2, 10, '#e4e0d4')
      box(g, cx - 5, cy - 10, 10, 3, '#b8b4a8')
      for (const [dx, dy] of [
        [-7, -12],
        [-5, -15],
        [-2, -17],
        [2, -17],
        [5, -15],
        [7, -12],
        [-9, -7],
        [9, -7],
        [-10, -2],
        [10, -2],
      ] as const)
        box(g, cx + dx, cy + dy, 2, 2, '#d8f0ff')
      box(g, cx - 1, cy - 16, 2, 6, '#eaf8ff')
      // rings where it falls
      g.fillStyle = 'rgba(255,255,255,.45)'
      g.fillRect(cx - 12, cy + 4, 4, 1)
      g.fillRect(cx + 9, cy + 4, 4, 1)
    }
}

/** Out on the roads, wildflowers along the verges. */
function verges(g: G, a: Art, s: number): void {
  for (let ty = 0; ty < a.h; ty++)
    for (let tx = 0; tx < a.w; tx++) {
      if (!a.is(tx, ty, 'grass')) continue
      const byPath = a.is(tx + 1, ty, 'path') || a.is(tx - 1, ty, 'path') || a.is(tx, ty + 1, 'path') || a.is(tx, ty - 1, 'path')
      if (!byPath || hash(tx, ty, 61, s) > 0.4) continue
      const c = FLOWERS[Math.floor(hash(tx, ty, 62, s) * FLOWERS.length)]!
      for (let k = 0; k < 5; k++) {
        const i = 1 + Math.floor(hash(tx, ty, 63 + k, s) * 13),
          j = 1 + Math.floor(hash(tx, ty, 70 + k, s) * 13)
        box(g, tx * TILE + i, ty * TILE + j + 1, 1, 2, '#3e6a28')
        box(g, tx * TILE + i, ty * TILE + j, 1, 1, c)
      }
    }
}

/** Dresses a place's picture: `g` is its map canvas, drawn at `s` screen pixels to an art pixel. */
export function drawDressing(g: G, place: HubPlace, s: number): void {
  if (place.map.indoors) return
  const a = new Art(place)
  if (!a.w || !a.h) return
  const doc = g.canvas.ownerDocument ?? document
  const c = doc.createElement('canvas')
  c.width = a.w * TILE
  c.height = a.h * TILE
  const d = c.getContext('2d')
  if (!d) return
  const seed = seedOf(place.map.id)
  const town = (place.buildings ?? []).length > 0
  grassLife(d, a, seed)
  pathLife(d, a, seed)
  if (!town) verges(d, a, seed)
  waterLife(d, a, seed, SEA.has(place.map.id), BRINE.has(place.map.id), QUARRY.has(place.map.id))
  fountains(d, a)
  shadows(d, a, place.buildings ?? [])
  homes(d, a, place.buildings ?? [], seed)
  g.save()
  g.imageSmoothingEnabled = false
  g.drawImage(c, 0, 0, c.width * s, c.height * s)
  g.restore()
}
