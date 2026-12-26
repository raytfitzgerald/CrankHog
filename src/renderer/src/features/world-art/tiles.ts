// The walking world's tiles, drawn in code at 16 x 16 units (24 x 24 pixels on the game's grid), at the cast's richer level:
// textures, a light top-left, dithered shade, and edges that know their neighbours (a roof's eaves, a wall's top, a
// path's verge). Shapes are placed in units and land on whole pixels; textures and dither are drawn pixel by pixel,
// so they come out finer than the shapes. One canvas per map, drawn once.

import { TILE, tileAt, mapSize, type GameMap } from '@core/world'
import { bike, withGrid } from './cast'
import { S as GRID_S } from './grid'

/** A tile, in pixels. */
// art pixels to the unit, and to the tile, while a map is drawn: the game's own, or finer for a closer view (drawMap's `s`)
let S = GRID_S
let TP = TILE * S
/** A place in units, in pixels. */
const at = (v: number): number => Math.round(v * S)

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const hash = (x: number, y: number, s = 0): number => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453
  return n - Math.floor(n)
}

type G = CanvasRenderingContext2D

/** A box in units, on whole pixels (never thinner than one). */
function rect(g: G, x: number, y: number, w: number, h: number, c: string): void {
  g.fillStyle = c
  const X = at(x), Y = at(y)
  g.fillRect(X, Y, Math.max(1, at(x + w) - X), Math.max(1, at(y + h) - Y))
}
/** A unit's square: a small mark (a knob, a nail) that stays a whole pixel or two. */
function px(g: G, x: number, y: number, c: string): void {
  rect(g, x, y, 1, 1, c)
}
/** One pixel, by pixels: a speck of texture. */
function dot(g: G, X: number, Y: number, c: string): void {
  g.fillStyle = c
  g.fillRect(X, Y, 1, 1)
}
/** Ordered-dither a box in units with a colour at a level 0..1, pixel by pixel. */
function dith(g: G, x: number, y: number, w: number, h: number, c: string, lvl: number): void {
  g.fillStyle = c
  for (let j = at(y); j < at(y + h); j++) for (let i = at(x); i < at(x + w); i++) if ((BAYER[(j & 3) * 4 + (i & 3)] ?? 1) < lvl) g.fillRect(i, j, 1, 1)
}
/** An oval in units, pixel by pixel: a pixel is in when its middle is. */
function oval(g: G, cx: number, cy: number, rx: number, ry: number, c: string): void {
  g.fillStyle = c
  const X0 = cx * S, Y0 = cy * S, RX = rx * S, RY = ry * S
  for (let Y = Math.floor(Y0 - RY); Y <= Math.ceil(Y0 + RY); Y++) {
    const dy = (Y + 0.5 - Y0) / RY
    if (dy * dy > 1) continue
    const half = RX * Math.sqrt(1 - dy * dy)
    const a = Math.ceil(X0 - half - 0.5), b = Math.floor(X0 + half - 0.5)
    if (b >= a) g.fillRect(a, Y, b - a + 1, 1)
  }
}
/** A one-pixel line between two points in units. */
function line(g: G, x0: number, y0: number, x1: number, y1: number, c: string): void {
  g.fillStyle = c
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * S)
  for (let i = 0; i <= n; i++) g.fillRect(Math.round((x0 + ((x1 - x0) * i) / n) * S - 0.5), Math.round((y0 + ((y1 - y0) * i) / n) * S - 0.5), 1, 1)
}
/** A one-pixel ring in units. */
function ring(g: G, cx: number, cy: number, r: number, c: string): void {
  g.fillStyle = c
  const n = Math.ceil(r * S * 8)
  for (let i = 0; i < n; i++) g.fillRect(Math.round((cx + Math.cos((i / n) * Math.PI * 2) * r) * S - 0.5), Math.round((cy + Math.sin((i / n) * Math.PI * 2) * r) * S - 0.5), 1, 1)
}

/**
 * The square at Bramblecross: rounded setts in staggered rows, each its own grey, lit on top and shaded underneath,
 * in dark joints (drawn clipped to the tile, so a sett over the edge is finished by the tile next door).
 */
function cobble(g: G, x: number, y: number, tx: number, ty: number): void {
  rect(g, x, y, TILE, TILE, '#4e4a48')
  g.save()
  g.beginPath()
  g.rect(at(x), at(y), at(x + TILE) - at(x), at(y + TILE) - at(y))
  g.clip()
  for (let j = -1; j < 5; j++) for (let i = -1; i < 4; i++) {
    // each row half a sett along from the one above, counted across the whole square so the rows run on
    const gx = tx * 3 + i, gy = ty * 4 + j
    const cx = x + i * 5.4 + (gy % 2 ? 2.7 : 0) + (hash(gx, gy, 7) - 0.5) * 0.8 + 2.6, cy = y + j * 4 + 2 + (hash(gx, gy, 8) - 0.5) * 0.5
    const c = ['#8e8884', '#9a948e', '#85807c', '#7c7874'][Math.floor(hash(gx, gy) * 4)] ?? '#8e8884'
    oval(g, cx, cy + 0.4, 2.3, 1.55, '#3e3a38')
    oval(g, cx, cy, 2.2, 1.45, c)
    oval(g, cx - 0.5, cy - 0.5, 1.1, 0.6, '#aaa49c')
  }
  g.restore()
}

/** What a stall or a trough stands on: the square's setts if it's on the square, else the grass (the bridge's stalls). */
/**
 * The Pan's salt (Chapter 8): white, cracked into plates, with a crust that catches the moon. (Round 1: paler, the
 * lightest thing on the screen under the night's tint, and the cracks thin lines that wander from tile to tile in
 * irregular plates, never a brick grid: each crack runs from a point on one edge to a point on another, and where a
 * tile's edge is shared its point is set by the edge, so they join up.)
 */
function salt(g: G, x: number, y: number, tx: number, ty: number): void {
  // (round 2) one flat pale, no speckle of its own: the night's dither goes over it, so the crust stays quiet
  rect(g, x, y, TILE, TILE, '#dcdfe4')
  // a point on each edge, shared with the tile across it
  const top = 2 + Math.floor(hash(tx, ty, 61) * 12), bottom = 2 + Math.floor(hash(tx, ty + 1, 61) * 12)
  const left = 2 + Math.floor(hash(tx, ty, 62) * 12), right = 2 + Math.floor(hash(tx + 1, ty, 62) * 12)
  const mx = x + 4 + Math.floor(hash(tx, ty, 63) * 8), my = y + 4 + Math.floor(hash(tx, ty, 64) * 8)
  // (round 2) darker, so they still read under the night
  const crack = '#8a909c'
  // some edges have no crack meeting them, so plates are bigger than a tile and never a grid
  if (hash(tx, ty, 65) < 0.7) line(g, x + top, y, mx, my, crack)
  if (hash(tx, ty + 1, 65) < 0.7) line(g, mx, my, x + bottom, y + TILE - 1, crack)
  if (hash(tx, ty, 66) < 0.55) line(g, x, y + left, mx, my, crack)
  if (hash(tx + 1, ty, 66) < 0.55) line(g, mx, my, x + TILE - 1, y + right, crack)
  // the crust's brighter flecks, where the moon catches it
  for (let k = 0; k < 4; k++) px(g, x + Math.floor(hash(tx, ty, k + 64) * 15), y + Math.floor(hash(tx, ty, k + 68) * 15), '#f4f6f8')
}

/** (Chapter 8 round 1) The track in off the heath, worn into the salt: the same salt, a little greyer where feet have
 * trodden it, with prints in it, and no grass at its edges. */
function trodden(g: G, x: number, y: number, tx: number, ty: number): void {
  salt(g, x, y, tx, ty)
  dith(g, x, y + 2, TILE, 12, '#b8bcc4', 0.35)
  for (let k = 0; k < 4; k++) rect(g, x + Math.floor(hash(tx, ty, k + 80) * 13), y + 3 + Math.floor(hash(tx, ty, k + 84) * 10), 2, 1, '#a4a8b2')
}

/** Whether a tile beside this one is the Pan's salt: then what stands on it (a lamp, the start line) stands on salt. */
function onSalt(map: GameMap, tx: number, ty: number): boolean {
  return [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => tileAt(map, tx + (dx ?? 0), ty + (dy ?? 0))?.art === 'salt')
}

function sand(g: G, x: number, y: number, tx: number, ty: number): void {
  rect(g, x, y, TILE, TILE, '#e2cc94')
  dith(g, x, y, TILE, TILE, '#d0b878', 0.22)
  for (let k = 0; k < 3; k++) px(g, x + Math.floor(hash(tx, ty, k + 40) * 15), y + Math.floor(hash(tx, ty, k + 44) * 15), k ? '#f4e4b4' : '#b89a5a')
}

/**
 * The ground under something standing on it (a lamp, a sign, a rock): the salt, cobbles or sand beside it where there
 * are any, else grass, so nothing stands on a square of lawn in a square or on a beach. True on a hard surface.
 */
const SANDY = new WeakMap<GameMap, boolean>()
/** A map mostly of sand (Saltpan, the beaches): its leftover ground, verges and long grass go sandy, never lawn green. */
function sandy(map: GameMap): boolean {
  let v = SANDY.get(map)
  if (v === undefined) {
    let sandN = 0
    let grassN = 0
    for (const row of map.rows)
      for (const ch of row) {
        const a = map.legend[ch]?.art
        if (a === 'sand' || a === 'dunes') sandN++
        else if (a === 'grass') grassN++
      }
    v = sandN > grassN * 2
    SANDY.set(map, v)
  }
  return v
}

/** On a town map, a patch of snow or ice ends in a ragged edge rather than the tile's square one: where a side meets
 * something else, a wavy strip of the ground beside it (scree in the mountains, else grass) is drawn back over it, and
 * deeper where two open sides meet, so the corners round off. The same every time, from the tile's place. */
const STANDS_ON_GROUND = new Set(['rock', 'cliff', 'sign', 'waystone', 'pine', 'stonewall', 'slab', 'trough', 'woodpile', 'mark'])

function fray(
  g: G,
  x: number,
  y: number,
  tx: number,
  ty: number,
  map: GameMap,
  same: readonly string[],
  /** Only sides meeting these are cut (natural banks, for water), and the edge left gets a rim of this colour. */
  opts: { readonly only?: readonly string[]; readonly rim?: string; readonly under?: Ground } = {},
): void {
  if (!map.id.startsWith('hub.')) return
  const open = (dx: number, dy: number) => {
    const t = tileAt(map, tx + dx, ty + dy)
    // the map's edge and walls of rock carry on the patch rather than cutting it
    // (and so do the things standing on the ground: they stand on whatever's round them, so no edge is cut round them)
    return !!t && !same.includes(t.art) && !STANDS_ON_GROUND.has(t.art) && (!opts.only || opts.only.includes(t.art))
  }
  const n = open(0, -1), so = open(0, 1), w = open(-1, 0), e = open(1, 0)
  if (!n && !so && !w && !e) return
  // how deep the cut goes at a point along a side: 1 to 4 pixels, in a wave that lines up with the next tile's
  const depth = (along: number, line: number, k: number) =>
    1 + Math.round(1.5 + Math.sin((along + line * 7) / 2.3 + k) * 1.2 + Math.sin(along / 1.1 + line * 3) * 0.6)
  g.save()
  g.beginPath()
  for (let i = 0; i < TILE; i++)
    for (let j = 0; j < TILE; j++) {
      const ax = tx * TILE + i, ay = ty * TILE + j
      let cut = (n && j < depth(ax, ty, 0)) || (so && TILE - 1 - j < depth(ax, ty + 1, 0)) || (w && i < depth(ay, tx, 2)) || (e && TILE - 1 - i < depth(ay, tx + 1, 2))
      // round the corners where two open sides meet
      const cx = w && i < 6 ? 6 - i : e && i > TILE - 7 ? i - (TILE - 7) : 0
      const cy = n && j < 6 ? 6 - j : so && j > TILE - 7 ? j - (TILE - 7) : 0
      if (cx && cy && cx * cx + cy * cy > 26) cut = true
      if (cut) { const X = at(x + i), Y = at(y + j); g.rect(X, Y, Math.max(1, at(x + i + 1) - X), Math.max(1, at(y + j + 1) - Y)) }
    }
  if (opts.rim) {
    // the rim: the first pixel in from the cut, all round
    g.fillStyle = opts.rim
    for (let i = 0; i < TILE; i++)
      for (let j = 0; j < TILE; j++) {
        const ax = tx * TILE + i, ay = ty * TILE + j
        const rimmed =
          (n && j === depth(ax, ty, 0)) || (so && TILE - 1 - j === depth(ax, ty + 1, 0)) || (w && i === depth(ay, tx, 2)) || (e && TILE - 1 - i === depth(ay, tx + 1, 2))
        if (rimmed) { const X = at(x + i), Y = at(y + j); g.fillRect(X, Y, Math.max(1, at(x + i + 1) - X), Math.max(1, at(y + j + 1) - Y)) }
      }
  }
  g.clip()
  // what shows where the edge is cut: the ground round it, whichever there's most of (a pond on a gravel pit's floor
  // shows gravel, not a lawn), else the map's own
  const under = opts.under ?? groundAround(map, tx, ty, same)
  plainGround(g, x, y, tx, ty, map, under)
  g.restore()
}

type Ground = 'grass' | 'sand' | 'scree' | 'snow' | 'mud' | 'ice'
const GROUND_OF: Readonly<Record<string, Ground>> = {
  grass: 'grass', flowers: 'grass', sand: 'sand', dunes: 'sand', scree: 'scree', rubble: 'scree', cavestone: 'scree', drift: 'snow', ice: 'ice', veg: 'grass', mud: 'mud',
}
/** The plain ground most of the eight tiles round (tx, ty) are: grass, sand, scree or snow. */
function groundAround(map: GameMap, tx: number, ty: number, skip: readonly string[] = []): Ground {
  // the eight round it, then further out, so the middle of a patch of long grass or a stand of pines in the scree still
  // knows it's in the scree
  for (let r = 1; r <= 3; r++) {
    const n = { grass: 0, sand: 0, scree: 0, snow: 0, mud: 0, ice: 0 }
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
        const art = tileAt(map, tx + dx, ty + dy)?.art ?? ''
        // bracken is the forest floor's: grass in a green wood, nothing to go by in the snow or the scree
        const k = skip.includes(art) ? undefined : art === 'bracken' ? (greenMap(map) ? 'grass' : undefined) : GROUND_OF[art]
        if (k) n[k]++
      }
    const best = (Object.keys(n) as (keyof typeof n)[]).reduce((a, b) => (n[b] > n[a] ? b : a), 'grass')
    if (n[best]) return best
  }
  return stony(map) ? 'scree' : 'grass'
}

/** Plain ground of one kind under something standing on it: no edges of its own. */
function plainGround(g: G, x: number, y: number, tx: number, ty: number, map: GameMap, kind: Ground): void {
  if (kind === 'sand') sand(g, x, y, tx, ty)
  else if (kind === 'scree') scree(g, x, y, tx, ty, map)
  else if (kind === 'snow') snow(g, x, y, tx, ty)
  else if (kind === 'mud') mud(g, x, y, tx, ty)
  else if (kind === 'ice') ice(g, x, y, tx, ty)
  else grass(g, x, y, tx, ty)
}

function ice(g: G, x: number, y: number, tx: number, ty: number): void {
  rect(g, x, y, TILE, TILE, '#c4e0f2')
  dith(g, x, y, TILE, TILE, '#aed2ea', 0.25)
  for (let i = 0; i < TILE; i++) if ((i + tx * 3 + ty * 5) % 11 === 0) rect(g, x + i, y + 3, 3, 1, '#eef8ff')
  if (hash(tx, ty, 95) > 0.5) {
    let cx = x + 2 + Math.floor(hash(tx, ty, 96) * 8), cy = y + 2 + Math.floor(hash(tx, ty, 97) * 8)
    for (let k = 0; k < 6; k++) { px(g, cx, cy, '#8ab4d0'); cx += 1; cy += hash(tx, ty, k + 98) > 0.5 ? 1 : 0 }
  }
}

function mud(g: G, x: number, y: number, tx: number, ty: number): void {
  rect(g, x, y, TILE, TILE, '#5e4630')
  dith(g, x, y, TILE, TILE, '#4a3422', 0.35)
  dith(g, x, y, TILE, TILE, '#7a6044', 0.1)
  // a puddle and the odd bubble
  const px0 = x + 3 + Math.floor(hash(tx, ty, 60) * 6), py0 = y + 4 + Math.floor(hash(tx, ty, 61) * 6)
  rect(g, px0, py0, 6, 3, '#3a2a1c'); rect(g, px0 + 1, py0, 3, 1, '#8a7a64')
  for (let k = 0; k < 2; k++) px(g, x + Math.floor(hash(tx, ty, k + 62) * 15), y + Math.floor(hash(tx, ty, k + 64) * 15), '#9a8668')
}

function snow(g: G, x: number, y: number, tx: number, ty: number): void {
  rect(g, x, y, TILE, TILE, '#e8eef4')
  dith(g, x, y, TILE, TILE, '#c8d4e2', 0.25)
  for (let i = 0; i < TILE; i++) px(g, x + i, y + 6 + Math.round(Math.sin((tx * TILE + i) / 4) * 1.5), '#b0c0d4')
  for (let k = 0; k < 3; k++) px(g, x + Math.floor(hash(tx, ty, k + 100) * 15), y + Math.floor(hash(tx, ty, k + 103) * 15), '#ffffff')
}

function ground(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): boolean {
  if (onSalt(map, tx, ty)) { salt(g, x, y, tx, ty); return true }
  const beside = (art: string) => [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dx, dy]) => tileAt(map, tx + (dx ?? 0), ty + (dy ?? 0))?.art === art).length
  const setts = beside('cobble'), beach = beside('sand'), lawn = beside('grass')
  if (setts && setts >= beach) { cobble(g, x, y, tx, ty); return true }
  if (beach && beach >= lawn) { sand(g, x, y, tx, ty); return true }
  if (setts) { cobble(g, x, y, tx, ty); return true }
  if (sandy(map)) { sand(g, x, y, tx, ty); return true }
  // a lamp or a sign in a cave stands on the cave's floor
  if (map.id.startsWith('hub.') && beside('cavestone') > lawn) { paintTile(g, 'cavestone', x, y, tx, ty, map); return true }
  // on a town's map, anything standing on the ground stands on the ground round it: a sign in the scree on scree, a
  // boulder in the snow on snow, never a square of lawn
  if (map.id.startsWith('hub.')) {
    const kind = groundAround(map, tx, ty)
    plainGround(g, x, y, tx, ty, map, kind)
    return kind !== 'grass'
  }
  grass(g, x, y, tx, ty)
  return false
}

const GREEN = new WeakMap<GameMap, boolean>()
/** A town map with more grass than scree and snow together. */
function greenMap(map: GameMap): boolean {
  let v = GREEN.get(map)
  if (v === undefined) {
    let green = 0
    let bare = 0
    for (const row of map.rows)
      for (const ch of row) {
        const a = map.legend[ch]?.art
        if (a === 'grass' || a === 'flowers') green++
        else if (a === 'scree' || a === 'drift') bare++
      }
    v = green > bare
    GREEN.set(map, v)
  }
  return v
}

const STONY = new WeakMap<GameMap, boolean>()
/** A town map that's mostly scree (Crag End's quarry): its signs and odd tiles stand on scree, not a patch of lawn. The
 * campaign's maps keep their look. */
function stony(map: GameMap): boolean {
  let v = STONY.get(map)
  if (v === undefined) {
    let screeN = 0
    let grassN = 0
    for (const row of map.rows)
      for (const ch of row) {
        const a = map.legend[ch]?.art
        if (a === 'scree') screeN++
        else if (a === 'grass') grassN++
      }
    v = screeN > grassN * 2
    STONY.set(map, v)
  }
  return v
}

/**
 * (Chapter 8 round 3) Painting a heath map (`heath.*`): its grass is the rides' olive, not the lawn green, set by
 * rowPainter for the map it's painting.
 */
let HEATH = false
const GRASS = { base: '#5b8a3c', dark: '#4a7530', lit: '#78a854', tuft: '#3e6a28', tip: '#86b860' }
const HEATH_GRASS = { base: '#6f7a3a', dark: '#5a6430', lit: '#8c9650', tuft: '#4e5a2a', tip: '#a0a85a' }

function grass(g: G, x: number, y: number, tx: number, ty: number): void {
  const c = HEATH ? HEATH_GRASS : GRASS
  rect(g, x, y, TILE, TILE, c.base)
  const X = at(x), Y = at(y)
  for (let j = 0; j < TP; j++)
    for (let i = 0; i < TP; i++) {
      const v = hash(tx * TP + i, ty * TP + j, 1)
      if (v < 0.07) dot(g, X + i, Y + j, c.dark)
      else if (v > 0.95) dot(g, X + i, Y + j, c.lit)
    }
  // tufts: a blade two pixels tall with a lit tip beside it
  for (let k = 0; k < 5; k++) {
    const i = Math.floor(hash(tx, ty, k + 4) * (TP - 3)), j = Math.floor(hash(tx, ty, k + 9) * (TP - 4))
    g.fillStyle = c.tuft
    g.fillRect(X + i, Y + j, 1, 3)
    dot(g, X + i + 1, Y + j, c.tip)
  }
}

/** (Chapter 8 round 4) A low clump of heather: purple with a lit top and a dark fleck, and a line of shade under it. */
function heatherClump(g: G, x: number, y: number, k: number): void {
  rect(g, x, y + 2, 3, 1, HEATH_GRASS.tuft)
  rect(g, x, y, 3, 2, '#7a4a7e'); px(g, x + 1, y, '#a670a8'); px(g, x + (k % 2) * 2, y + 1, '#5e3660')
}

/** (Chapter 8 round 4) Grass beside heather: a few flecks of it spill over the shared edge, never a straight line. */
function heatherSpill(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  if (!HEATH) return
  const sides: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]]
  sides.forEach(([dx, dy], si) => {
    if (tileAt(map, tx + dx, ty + dy)?.art !== 'heather') return
    for (let k = 0; k < 3; k++) {
      const along = 1 + Math.floor(hash(tx, ty, si * 7 + k + 200) * 12), into = Math.floor(hash(tx, ty, si * 7 + k + 220) * 3)
      if (hash(tx, ty, si * 7 + k + 240) < 0.25) continue
      const fx = dx ? (dx < 0 ? into : 13 - into) : along, fy = dy ? (dy < 0 ? into : 13 - into) : along
      if (k === 0) heatherClump(g, x + fx, y + fy, k)
      else { px(g, x + fx, y + fy, '#7a4a7e'); px(g, x + fx + 1, y + fy, '#a670a8') }
    }
  })
}

/**
 * (Chapter 8 round 5) A bracken frond on the heath, rust or green: a stem with its leaflets either side, lit on the
 * right, and a line of shade under it. About 5 px wide and 6 tall.
 */
function brackenFrond(g: G, x: number, y: number, k: number): void {
  const rust = k % 3 !== 1
  const dark = rust ? '#6a3a1c' : '#3a5420', mid = rust ? '#9a5428' : '#5a7a2a', lit = rust ? '#c47a3a' : '#82a03a'
  rect(g, x, y + 5, 5, 1, HEATH_GRASS.tuft)
  rect(g, x + 2, y, 1, 5, dark)
  px(g, x + 1, y + 1, mid); px(g, x + 3, y + 1, lit)
  rect(g, x, y + 2, 2, 1, mid); rect(g, x + 3, y + 2, 2, 1, lit)
  rect(g, x, y + 4, 2, 1, dark); rect(g, x + 3, y + 4, 2, 1, mid)
}

/** (Chapter 8 round 5) Grass beside bracken on the heath: a frond or two leaning over the shared edge, never a straight line. */
function brackenSpill(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  if (!HEATH) return
  const sides: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]]
  sides.forEach(([dx, dy], si) => {
    if (tileAt(map, tx + dx, ty + dy)?.art !== 'bracken') return
    for (let k = 0; k < 2; k++) {
      if (hash(tx, ty, si * 5 + k + 300) < 0.3) continue
      const along = 1 + Math.floor(hash(tx, ty, si * 5 + k + 320) * 9), into = Math.floor(hash(tx, ty, si * 5 + k + 340) * 2)
      const fx = dx ? (dx < 0 ? into : 11 - into) : along, fy = dy ? (dy < 0 ? into : 10 - into) : along
      brackenFrond(g, x + fx, y + fy, k + si)
    }
  })
}

function path(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  rect(g, x, y, TILE, TILE, '#b89a6a')
  dith(g, x, y, TILE, TILE, '#a4865a', 0.3)
  // pebbles: a dark one with a lit edge, and loose grit
  for (let k = 0; k < 3; k++) {
    const X = at(x) + Math.floor(hash(tx, ty, k) * (TP - 2)), Y = at(y) + Math.floor(hash(tx, ty, k + 7) * (TP - 2))
    g.fillStyle = '#8a6e48'; g.fillRect(X, Y, 2, 1); dot(g, X, Y - 1, '#d8c094')
  }
  for (let k = 0; k < 5; k++) dot(g, at(x) + Math.floor(hash(tx, ty, k + 20) * TP), at(y) + Math.floor(hash(tx, ty, k + 27) * TP), k % 2 ? '#d8c094' : '#8a6e48')
  // a grassy verge where the path meets grass
  const isPath = (dx: number, dy: number) => ['path', 'gate', 'housedoor', 'bridge', 'startline', 'cobble'].includes(tileAt(map, tx + dx, ty + dy)?.art ?? 'path')
  // (up the Sawtooth the verge is stones, not grass: the scree's colour, and a cut edge against the cliff or the drop)
  const verge = (dx: number, dy: number) => {
    const a = tileAt(map, tx + dx, ty + dy)?.art
    if (a === 'sand' || a === 'dunes' || (sandy(map) && a !== 'grass' && a !== 'tallgrass')) return '#d0b878'
    if (map.id.startsWith('hub.') && stony(map) && a !== 'grass' && a !== 'flowers' && a !== 'cliff' && a !== 'drop') return '#8a8270'
    return a === 'scree' || a === 'rock' || a === 'slab' || a === 'rail' || a === 'pine' ? '#8a8270' : a === 'cliff' ? '#4e4a44' : a === 'drop' ? '#6a645a' : HEATH ? HEATH_GRASS.base : '#5b8a3c'
  }
  if (!isPath(-1, 0)) dith(g, x, y, 2, TILE, verge(-1, 0), 0.6)
  if (!isPath(1, 0)) dith(g, x + TILE - 2, y, 2, TILE, verge(1, 0), 0.6)
  if (!isPath(0, -1)) dith(g, x, y, TILE, 2, verge(0, -1), 0.6)
  if (!isPath(0, 1)) dith(g, x, y + TILE - 2, TILE, 2, verge(0, 1), 0.6)
}

function floor(g: G, x: number, y: number, tx: number, ty: number): void {
  rect(g, x, y, TILE, TILE, '#8a6040')
  for (let j = 0; j < TILE; j += 4) {
    rect(g, x, y + j, TILE, 1, '#6e4a30')
    const seam = Math.floor(hash(tx, ty + j, 3) * 16)
    rect(g, x + seam, y + j, 1, 4, '#6e4a30')
    rect(g, x, y + j + 1, TILE, 1, '#9a7050')
  }
  if (hash(tx, ty, 5) > 0.7) px(g, x + 5, y + 10, '#5a3a24')
}

function rug(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  floor(g, x, y, tx, ty)
  const is = (dx: number, dy: number) => tileAt(map, tx + dx, ty + dy)?.art === 'rug' || tileAt(map, tx + dx, ty + dy)?.art === 'table'
  const l = is(-1, 0) ? 0 : 2, r = is(1, 0) ? 0 : 2, t = is(0, -1) ? 0 : 2, b = is(0, 1) ? 0 : 2
  rect(g, x + l, y + t, TILE - l - r, TILE - t - b, '#8a2a32')
  dith(g, x + l, y + t, TILE - l - r, TILE - t - b, '#a03a40', 0.25)
  if (!t) return
  rect(g, x + l, y + t, TILE - l - r, 1, '#d8b84a')
}

function wall(g: G, x: number, y: number, tx: number, _ty: number, window: boolean): void {
  rect(g, x, y, TILE, TILE, '#d8c8a8')
  dith(g, x, y, TILE, TILE, '#c4b494', 0.3)
  rect(g, x, y + 12, TILE, 4, '#6a4a2a')
  rect(g, x, y + 12, TILE, 1, '#8a6a4a')
  if (tx % 3 === 0) rect(g, x + 7, y, 2, 12, '#7a5a3a')
  if (window) {
    rect(g, x + 3, y + 2, 10, 8, '#7a5a3a')
    rect(g, x + 4, y + 3, 8, 6, '#9ad0ff')
    rect(g, x + 4, y + 3, 8, 2, '#c8e8ff')
    rect(g, x + 7, y + 3, 1, 6, '#7a5a3a')
    dith(g, x + 2, y + 10, 12, 2, '#fff2c0', 0.3)
  }
}

function straw(g: G, x: number, y: number, tx: number, ty: number): void {
  rect(g, x, y, TILE, TILE, '#a88a52')
  dith(g, x, y, TILE, TILE, '#967846', 0.28)
  for (let k = 0; k < 7; k++) {
    const i = Math.floor(hash(tx, ty, k) * 14), j = Math.floor(hash(tx, ty, k + 11) * 15)
    rect(g, x + i, y + j, 3, 1, hash(tx, ty, k + 30) > 0.5 ? '#d8bc78' : '#7a5e34')
  }
}

function plank(g: G, x: number, y: number, map: GameMap, tx: number, ty: number): void {
  rect(g, x, y, TILE, TILE, '#6a4024')
  for (let i = 0; i < TILE; i += 4) { rect(g, x + i, y, 1, TILE, '#4a2a16'); dith(g, x + i + 1, y, 3, TILE, '#7a4c2c', 0.2) }
  if (tileAt(map, tx, ty + 1)?.walk) { rect(g, x, y + 13, TILE, 3, '#3a2010'); rect(g, x, y + 13, TILE, 1, '#8a5a34') }
}

function wood(g: G, x: number, y: number, w: number, h: number, base: string, dark: string, light: string): void {
  rect(g, x, y, w, h, base)
  rect(g, x, y, w, 1, light)
  rect(g, x, y + h - 1, w, 1, dark)
  rect(g, x + w - 1, y, 1, h, dark)
}

function water(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  rect(g, x, y, TILE, TILE, '#3a6a9a')
  dith(g, x, y, TILE, TILE, '#2e5a88', 0.35)
  for (let k = 0; k < 3; k++) {
    const i = Math.floor(hash(tx, ty, k + 90) * 12), j = Math.floor(hash(tx, ty, k + 95) * 15)
    rect(g, x + i, y + j, 4, 1, '#8ac0e8')
  }
  const wet = (dx: number) => ['water', 'bridge', 'bridgerail', 'ironbridge', 'ironrail', 'shallows'].includes(tileAt(map, tx + dx, ty)?.art ?? 'water')
  // in a town, a natural bank (grass, sand, ferns) wanders in a wave with a muddy rim, like the snow's and the mud's
  // edges; beside a path, a quay, a wall or a house the edge stays straight, and so do the salt pans
  const wanders = map.id.startsWith('hub.') && !STRAIGHT_WATER.has(map.id)
  const natural = (dx: number) => wanders && NATURAL_BANK.includes(tileAt(map, tx + dx, ty)?.art ?? '')
  if (!wet(-1) && !natural(-1)) { rect(g, x, y, 2, TILE, '#6a5034'); dith(g, x + 2, y, 1, TILE, '#6a5034', 0.5) }
  if (!wet(1) && !natural(1)) { rect(g, x + 14, y, 2, TILE, '#6a5034'); dith(g, x + 13, y, 1, TILE, '#6a5034', 0.5) }
  if (wanders) fray(g, x, y, tx, ty, map, ['water', 'bridge', 'bridgerail', 'ironbridge', 'ironrail', 'shallows'], { only: NATURAL_BANK, rim: '#6a5034' })
}
/** What a town's natural water meets on a bank that wanders. */
const NATURAL_BANK: readonly string[] = ['grass', 'tallgrass', 'flowers', 'sand', 'dunes', 'bracken', 'mud', 'scree', 'oak', 'pine', 'tree', 'ice', 'drift']
/** Town maps whose water is laid out by hand and stays straight: the salt pans. */
const STRAIGHT_WATER = new Set(['hub.saltpan'])

/** The Sawtooth's ground above the trees: loose grey-brown stones, and a tuft where something still grows. */
function scree(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  rect(g, x, y, TILE, TILE, '#8a8270')
  dith(g, x, y, TILE, TILE, '#7a7262', 0.3)
  const X = at(x), Y = at(y)
  for (let k = 0; k < 7; k++) {
    const i = Math.floor(hash(tx, ty, k + 40) * (TP - 3)), j = Math.floor(hash(tx, ty, k + 47) * (TP - 2))
    g.fillStyle = '#5e584c'; g.fillRect(X + i, Y + j + 1, 3, 1)
    g.fillStyle = '#aaa290'; g.fillRect(X + i, Y + j, 2, 1)
  }
  if (hash(tx, ty, 61) > 0.6) { const i = Math.floor(hash(tx, ty, 62) * (TP - 3)), j = Math.floor(hash(tx, ty, 63) * (TP - 4)); g.fillStyle = '#5a7a3a'; g.fillRect(X + i, Y + j, 1, 3); dot(g, X + i + 1, Y + j + 1, '#7a9a4a') }
  // where it meets grass, the grass creeps over it in a ragged edge, a different depth every pixel or two, so a patch of
  // scree in a field never reads as a laid square (Chapter 6 round 2)
  // (round 3) the waystone's grass too, so its tile never meets the scree in a straight line; a trough counts only where
  // it stands on grass, so the hairpin's spring on its scree isn't framed by a U of tufts
  const grassy = (dx: number, dy: number) => {
    const art = tileAt(map, tx + dx, ty + dy)?.art ?? ''
    // (a town in the mountains stands its signs on the scree, so they bring no grass with them)
    // (a town's signs and waystones stand on the ground round them, so they bring no grass with them)
    if ((art === 'sign' || art === 'waystone') && map.id.startsWith('hub.')) return false
    return ['grass', 'flowers', 'tree', 'cross', 'sign', 'waystone'].includes(art) || (art === 'trough' && !troughOnScree(map, tx + dx, ty + dy))
  }
  const edge = (side: number, along: (i: number, d: number) => [number, number]) => {
    for (let i = 0; i < TP; i++) {
      const d = 1 + Math.floor(hash(tx * TP + i, ty * TP + side, 77) * 5) + (hash(tx, ty, side + i) > 0.85 ? 2 : 0)
      for (let k = 0; k < d; k++) { const [a, b] = along(i, k); g.fillStyle = k === d - 1 && hash(i, k, side) > 0.5 ? '#4a7530' : '#5b8a3c'; g.fillRect(a, b, 1, 1) }
    }
  }
  // (Chapter 6 round 4) a corner of a plot let go to the scree (grass on two sides that meet, and on the diagonal
  // between them, and not on the other two): the grass comes round in a quarter circle a tile across, its rim ragged,
  // so the plot is one rounded shape rather than a plus sign with square notches
  for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    if (!(grassy(cx, 0) && grassy(0, cy) && grassy(cx, cy) && !grassy(-cx, 0) && !grassy(0, -cy))) continue
    const ox = cx > 0 ? TP : 0, oy = cy > 0 ? TP : 0
    for (let j = 0; j < TP; j++)
      for (let i = 0; i < TP; i++) {
        const dx = i + 0.5 - ox, dy = j + 0.5 - oy
        const ang = Math.floor((Math.atan2(Math.abs(dy), Math.abs(dx)) / (Math.PI / 2)) * TP)
        const r = TP - 1 - Math.floor(hash(tx * TP + ang, ty * TP + 9, 78) * 3) - (hash(tx, ty, ang + 80) > 0.85 ? 2 : 0)
        const d = Math.hypot(dx, dy)
        if (d > r) continue
        const v = hash(tx * TP + i, ty * TP + j, 1)
        g.fillStyle = (d > r - 1 && hash(i, j, 79) > 0.5) || v < 0.07 ? '#4a7530' : v > 0.95 ? '#78a854' : '#5b8a3c'
        g.fillRect(X + i, Y + j, 1, 1)
      }
    return
  }
  if (grassy(-1, 0)) edge(1, (i, k) => [X + k, Y + i])
  if (grassy(1, 0)) edge(2, (i, k) => [X + TP - 1 - k, Y + i])
  if (grassy(0, -1)) edge(3, (i, k) => [X + i, Y + k])
  if (grassy(0, 1)) edge(4, (i, k) => [X + i, Y + TP - 1 - k])
}

/** Whether a trough stands on the scree (the hairpin's spring) rather than grass or cobbles. */
function troughOnScree(map: GameMap, tx: number, ty: number): boolean {
  return map.rows.some((r0) => [...r0].some((ch) => map.legend[ch]?.art === 'scree')) && [[0, 1], [1, 0], [-1, 0]].some(([dx, dy]) => ['scree', 'path', 'cliff'].includes(tileAt(map, tx + (dx ?? 0), ty + (dy ?? 0))?.art ?? ''))
}

/** What a rock or a trough stands on: the scree where scree's round it, otherwise the grass it's out in. */
function rockGround(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  const stony = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dx, dy]) => ['scree', 'rock', 'slab', 'rail', 'path'].includes(tileAt(map, tx + (dx ?? 0), ty + (dy ?? 0))?.art ?? '')).length
  const scree0 = map.rows.some((row) => [...row].some((ch) => map.legend[ch]?.art === 'scree'))
  if (map.id.startsWith('hub.')) ground(g, x, y, tx, ty, map)
  else if (scree0 && stony >= 2) scree(g, x, y, tx, ty, map)
  else ground(g, x, y, tx, ty, map)
}

/** The mountain's face: layered grey rock in ledges, lit along each ledge's top, dark where it meets the ground. */
function cliff(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  rect(g, x, y, TILE, TILE, '#5e5a54')
  // (Chapter 6 round 2) rock, not a wall: strata of different thicknesses that dip and break across the face, each run of
  // a few units at its own height, a fault or two, and the bands darker toward the cliff's foot
  const X = at(x), Y = at(y)
  const bottom = map.rows.length
  let row = ty
  while (row + 1 < bottom && tileAt(map, tx, row + 1)?.art === 'cliff') row++
  const depth = Math.max(0, Math.min(1, (row - ty) / 3))
  for (let i = 0; i < TP; i += 3) {
    const gx = tx * TP + i
    const run = Math.min(3, TP - i)
    for (let band = -1; band < 6; band++) {
      const base = band * 6 + Math.floor(hash(Math.floor(gx / 7), band + ty * 9, 3) * 4) + Math.round(Math.sin(gx / 11 + band) * 1.5)
      const yy = base - ty * 0
      if (yy < -2 || yy >= TP) continue
      const lit = hash(band, ty, 5) > 0.3 ? '#7a766e' : '#8a8680'
      g.fillStyle = lit; g.fillRect(X + i, Y + yy, run, 1)
      g.fillStyle = '#66625a'; g.fillRect(X + i, Y + yy + 1, run, 2 + (band % 2))
      g.fillStyle = '#3e3a36'; if (hash(gx, band, 8) > 0.35) g.fillRect(X + i, Y + yy + 3 + (band % 2), run, 1)
    }
  }
  for (let k = 0; k < 3; k++) { const i = Math.floor(hash(tx, ty, k + 70) * 13); const j = Math.floor(hash(tx, ty, k + 72) * 9); rect(g, x + i, y + j, 1, 4 + (k % 3), '#3e3a36'); px(g, x + i + 1, y + j + 2, '#4a4640') }
  if (depth > 0) dith(g, x, y, TILE, TILE, '#4a4640', 0.12 * (1 - depth))
  else dith(g, x, y, TILE, TILE, '#3e3a36', 0.18)
  const art = (dx: number, dy: number) => tileAt(map, tx + dx, ty + dy)?.art
  // its top, against the sky or the slope above: a lit lip; its foot: shadow onto the ground
  if (ty === 0 || art(0, -1) !== 'cliff') { rect(g, x, y, TILE, 2, '#9a968c'); dith(g, x, y + 2, TILE, 1, '#7a766e', 0.5) }
  if (art(0, 1) && art(0, 1) !== 'cliff') { rect(g, x, y + 14, TILE, 2, '#34302c'); dith(g, x, y + 12, TILE, 2, '#34302c', 0.4) }
  if (art(-1, 0) && art(-1, 0) !== 'cliff' && art(-1, 0) !== 'drop') dith(g, x, y, 2, TILE, '#34302c', 0.5)
  if (art(1, 0) && art(1, 0) !== 'cliff' && art(1, 0) !== 'drop') dith(g, x + TILE - 2, y, 2, TILE, '#34302c', 0.5)
}

/**
 * Past the edge, where the mountain stops: the haze over the valley a long way down, paler toward the top, with the far
 * fields and woods in it as specks, and a rocky lip where the ground ends.
 */
function drop(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  const rows = map.rows.length
  const k = Math.max(0, Math.min(1, ty / Math.max(1, rows - 1)))
  rect(g, x, y, TILE, TILE, k < 0.5 ? '#b8c8d4' : '#a8bcc8')
  dith(g, x, y, TILE, TILE, '#c8d6e0', 0.35 - k * 0.2)
  // the valley below: faint fields and a wood, broken up, never a pattern
  const X = at(x), Y = at(y)
  for (let i = 0; i < TP; i += 2) for (let j = 0; j < TP; j += 2) {
    const v = hash(tx * TP + i, ty * TP + j, 9)
    if (v < 0.05) { g.fillStyle = '#8aa890'; g.fillRect(X + i, Y + j, 2, 1) } else if (v > 0.975) { g.fillStyle = '#7a9a84'; g.fillRect(X + i, Y + j, 1, 1) }
  }
  const art = (dx: number, dy: number) => tileAt(map, tx + dx, ty + dy)?.art
  const ground = (a: string | undefined) => !!a && a !== 'drop'
  // the lip, on every side the ground is: broken rock with a dark edge going down
  if (ground(art(1, 0))) { rect(g, x + 12, y, 4, TILE, '#6a645a'); rect(g, x + 12, y, 1, TILE, '#3e3a36'); dith(g, x + 10, y, 2, TILE, '#6a645a', 0.4) }
  if (ground(art(-1, 0))) { rect(g, x, y, 4, TILE, '#6a645a'); rect(g, x + 3, y, 1, TILE, '#3e3a36'); dith(g, x + 4, y, 2, TILE, '#6a645a', 0.4) }
  if (ground(art(0, 1))) { rect(g, x, y + 12, TILE, 4, '#6a645a'); rect(g, x, y + 12, TILE, 1, '#3e3a36'); dith(g, x, y + 10, TILE, 2, '#6a645a', 0.4) }
  if (ground(art(0, -1))) { rect(g, x, y, TILE, 3, '#7a7466'); rect(g, x, y + 3, TILE, 1, '#3e3a36') }
}

/**
 * The Family's iron rail round the bend: dark iron posts with two bars between them, one run with the next, and a
 * corner piece where it turns. On the scree.
 */
function rail(g: G, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  scree(g, x, y, tx, ty, map)
  const is = (dx: number, dy: number) => tileAt(map, tx + dx, ty + dy)?.art === 'rail'
  const IRON = '#30343c', LIT = '#6a707c', DARK = '#1c1e24'
  const l = is(-1, 0), r = is(1, 0), u = is(0, -1), d = is(0, 1)
  const across = l || r || (!u && !d)
  if (across) {
    // two bars, from the post in the middle out to whichever sides go on
    const from = l ? 0 : 7, to = r ? TILE : 9
    for (const by of [5, 9]) { rect(g, x + from, y + by, to - from, 1.5, IRON); rect(g, x + from, y + by, to - from, 0.5, LIT) }
    dith(g, x, y + 13, TILE, 2, '#1a1a14', 0.3)
  }
  if (u || d) {
    // running up the side: the bars seen end on as a pair of uprights, from the post up or down to the next
    const top = u ? 0 : 4, bot = d ? TILE : 12
    for (const bx of [6, 9]) { rect(g, x + bx, y + top, 1.5, bot - top, IRON); rect(g, x + bx, y + top, 0.5, bot - top, LIT) }
  }
  // the post: always, a corner's bigger
  const big = across && (u || d)
  rect(g, x + (big ? 6 : 7), y + 3, big ? 4 : 2, 11, IRON); rect(g, x + (big ? 6 : 7), y + 3, 1, 11, LIT); rect(g, x + (big ? 6 : 7), y + 13, big ? 4 : 2, 1, DARK)
  rect(g, x + (big ? 5.5 : 6.5), y + 2, big ? 5 : 3, 1.2, LIT)
}

/** Paints one tile. Things that stand on the floor paint the floor first. */
function paintTile(g: G, art: string, x: number, y: number, tx: number, ty: number, map: GameMap): void {
  const at = (dx: number, dy: number) => tileAt(map, tx + dx, ty + dy)?.art
  switch (art) {
    case 'grass': { grass(g, x, y, tx, ty); heatherSpill(g, x, y, tx, ty, map); brackenSpill(g, x, y, tx, ty, map); return }
    case 'flowers': {
      grass(g, x, y, tx, ty)
      heatherSpill(g, x, y, tx, ty, map)
      for (let k = 0; k < 5; k++) {
        const i = 2 + Math.floor(hash(tx, ty, k) * 12), j = 2 + Math.floor(hash(tx, ty, k + 3) * 12)
        px(g, x + i, y + j, ['#f4efe4', '#e8c95a', '#e86a7a', '#c88ae8'][k % 4] ?? '#f4efe4')
        px(g, x + i, y + j + 1, '#3e6a28')
      }
      return
    }
    case 'path': case 'gate': {
      path(g, x, y, tx, ty, map)
      if (art === 'gate') {
        // a gateway in the fence: a tall post at each end of it, and the gate itself swung open inward against the post,
        // its rails and the brace seen edge on going up into the yard (the gate's left leaf on the left tile, and so on)
        const left = at(-1, 0) !== 'gate', right = at(1, 0) !== 'gate'
        if (left || right) {
          const px0 = left ? x : x + 13
          rect(g, px0, y + 1, 3, 14, '#6a4a2a'); rect(g, px0, y + 1, 3, 1, '#a88a6a'); rect(g, px0 + (left ? 2 : 0), y + 1, 1, 14, '#4a321e')
          const lx = left ? x + 3 : x + 11
          rect(g, lx, y - 8, 2, 16, '#a88a6a'); rect(g, lx + (left ? 0 : 1), y - 8, 1, 16, '#c8aa8a')
          for (const by of [-7, -1, 5]) rect(g, lx - (left ? 0 : 0), y + by, 2, 1, '#6a4a2a')
          px(g, left ? x + 2 : x + 13, y + 6, '#3a3a40')
        }
      }
      return
    }
    case 'floor': return floor(g, x, y, tx, ty)
    case 'straw': return straw(g, x, y, tx, ty)
    case 'plank': return plank(g, x, y, map, tx, ty)
    case 'hooks': {
      plank(g, x, y, map, tx, ty)
      rect(g, x, y + 1, TILE, 2, '#3a2010')
      for (const i of [4, 11]) {
        rect(g, x + i, y + 3, 1, 5, '#8a8a92')
        rect(g, x + i - 1, y + 8, 1, 2, '#b8bcc8'); rect(g, x + i - 1, y + 10, 3, 1, '#b8bcc8'); px(g, x + i + 1, y + 9, '#b8bcc8')
      }
      return
    }
    case 'hay': {
      straw(g, x, y, tx, ty)
      rect(g, x, y + 1, TILE, 15, '#c8a24a')
      dith(g, x, y + 1, TILE, 15, '#a8842e', 0.35)
      for (let k = 0; k < 6; k++) rect(g, x + Math.floor(hash(tx, ty, k) * 14), y + 2 + Math.floor(hash(tx, ty, k + 5) * 12), 2, 1, '#ecd27a')
      rect(g, x, y + 8, TILE, 1, '#7a5a24')
      if (at(0, 1) !== 'hay') { rect(g, x, y + 14, TILE, 2, '#7a5a24'); dith(g, x, y + 15, TILE, 1, '#000000', 0.4) }
      if (at(0, -1) !== 'hay') rect(g, x, y + 1, TILE, 1, '#ecd27a')
      return
    }
    case 'ladder': {
      straw(g, x, y, tx, ty)
      rect(g, x + 3, y, 2, TILE, '#8a5a30'); rect(g, x + 11, y, 2, TILE, '#8a5a30')
      for (let j = 2; j < TILE; j += 4) rect(g, x + 3, y + j, 10, 1, '#a8743e')
      dith(g, x + 3, y, 10, 3, '#000000', 0.5)
      return
    }
    case 'block': {
      straw(g, x, y, tx, ty)
      const l = at(-1, 0) !== 'block', r = at(1, 0) !== 'block'
      rect(g, x + (l ? 2 : 0), y + 4, TILE - (l ? 2 : 0) - (r ? 2 : 0), 9, '#c8b48e')
      rect(g, x + (l ? 2 : 0), y + 4, TILE - (l ? 2 : 0) - (r ? 2 : 0), 1, '#e8dcbe')
      dith(g, x + (l ? 2 : 0), y + 5, TILE - (l ? 2 : 0) - (r ? 2 : 0), 3, '#b09c76', 0.25)
      rect(g, x + (l ? 2 : 0), y + 13, TILE - (l ? 2 : 0) - (r ? 2 : 0), 2, '#6a5034')
      if (l) rect(g, x + 3, y + 13, 2, 3, '#4a3420')
      if (r) rect(g, x + 11, y + 13, 2, 3, '#4a3420')
      return
    }
    case 'bench': {
      straw(g, x, y, tx, ty)
      wood(g, x, y + 3, TILE, 9, '#7a5030', '#4a2e1a', '#9a6a40')
      rect(g, x + 1, y + 12, 2, 4, '#4a2e1a'); rect(g, x + 13, y + 12, 2, 4, '#4a2e1a')
      if (at(-1, 0) !== 'bench') { rect(g, x + 4, y, 4, 5, '#9ad0ff'); rect(g, x + 4, y + 2, 4, 3, '#5a5a66') }
      else if (at(1, 0) !== 'bench') ring(g, x + 8, y + 5, 4, '#8a8a92')
      else { rect(g, x + 3, y + 4, 9, 3, '#efe9dc'); rect(g, x + 4, y + 5, 6, 1, '#5a5a66') }
      return
    }
    case 'crates': {
      straw(g, x, y, tx, ty)
      wood(g, x + 1, y + 2, 14, 13, '#9a7042', '#5a3a1e', '#c09a62')
      rect(g, x + 1, y + 8, 14, 1, '#5a3a1e')
      if (at(0, -1) !== 'crates') for (let i = 0; i < 5; i++) px(g, x + 3 + i * 2, y + 3, '#6a9a3c')
      return
    }
    case 'sacks': {
      straw(g, x, y, tx, ty)
      oval(g, x + 8, y + 10, 7, 4, '#b8a27a')
      dith(g, x + 2, y + 7, 12, 6, '#9a8460', 0.3)
      if (at(-1, 0) === 'sacks') { rect(g, x, y + 8, 6, 3, '#4a6a9a'); rect(g, x, y + 8, 6, 1, '#6a8aba') }
      return
    }
    case 'rack': {
      plank(g, x, y, map, tx, ty)
      rect(g, x, y + 2, TILE, 2, '#3a2010')
      for (let i = 2; i < TILE; i += 4) { rect(g, x + i, y + 4, 1, 7, '#c8ccd6'); px(g, x + i, y + 4, '#ffffff'); rect(g, x + i - 1, y + 2, 3, 2, '#5a3a20'); rect(g, x + i - 1, y + 8, 3, 3, '#d8d0b0') }
      return
    }
    case 'barndoorin': {
      straw(g, x, y, tx, ty)
      rect(g, x, y + 10, TILE, 6, '#3a2416')
      dith(g, x, y, TILE, 10, '#fff2c0', 0.22)
      return
    }
    case 'rug': return rug(g, x, y, tx, ty, map)
    case 'wall': return wall(g, x, y, tx, ty, false)
    case 'window': return wall(g, x, y, tx, ty, true)
    case 'door': {
      floor(g, x, y, tx, ty)
      rect(g, x, y + 10, TILE, 6, '#4a3020')
      dith(g, x, y, TILE, 10, '#fff2c0', 0.18)
      return
    }
    case 'bed': {
      floor(g, x, y, tx, ty)
      const top = at(0, -1) !== 'bed'
      wood(g, x + 1, y + (top ? 1 : 0), 14, top ? 15 : 14, '#7a4a2a', '#4a2a18', '#9a6a3a')
      if (top) { rect(g, x + 3, y + 3, 10, 5, '#efe9dc'); rect(g, x + 3, y + 7, 10, 1, '#cfc6b2') }
      else { rect(g, x + 2, y, 12, 12, '#4a6a9a'); dith(g, x + 2, y, 12, 12, '#3a5a8a', 0.4); rect(g, x + 2, y, 12, 1, '#6a8aba') }
      return
    }
    case 'dresser': {
      floor(g, x, y, tx, ty)
      wood(g, x + 1, y, 14, 15, '#7a5030', '#4a2e1a', '#9a6a40')
      rect(g, x + 2, y + 6, 12, 1, '#4a2e1a')
      px(g, x + 7, y + 3, '#d8b84a'); px(g, x + 7, y + 10, '#d8b84a')
      if (at(-1, 0) !== 'dresser') { rect(g, x + 3, y - 1, 3, 3, '#e8e2d2'); rect(g, x + 9, y - 2, 2, 4, '#5a8ac8') }
      return
    }
    case 'stove': {
      floor(g, x, y, tx, ty)
      // one range across both tiles: its ends rounded off, one firebox in the middle
      const sl = at(-1, 0) !== 'stove', sr = at(1, 0) !== 'stove'
      rect(g, x + (sl ? 1 : 0), y + 1, TILE - (sl ? 1 : 0) - (sr ? 1 : 0), 14, '#2a2a32')
      rect(g, x + (sl ? 1 : 0), y + 1, TILE - (sl ? 1 : 0) - (sr ? 1 : 0), 1, '#5a5a66')
      if (sl && !sr) { rect(g, x + 9, y + 8, 7, 5, '#1a1a20'); dith(g, x + 10, y + 9, 6, 3, '#ff9a2e', 0.5) }
      else if (sr && !sl) { rect(g, x, y + 8, 7, 5, '#1a1a20'); dith(g, x, y + 9, 6, 3, '#ff9a2e', 0.5) }
      else { rect(g, x + 3, y + 8, 10, 5, '#1a1a20'); dith(g, x + 4, y + 9, 8, 3, '#ff9a2e', 0.5) }
      if (at(-1, 0) !== 'stove') { rect(g, x + 5, y - 1, 7, 4, '#6a6e78'); rect(g, x + 5, y - 1, 7, 1, '#9aa0ac') }
      return
    }
    case 'table': {
      rug(g, x, y, tx, ty, map)
      const l = at(-1, 0) !== 'table', r = at(1, 0) !== 'table', t = at(0, -1) !== 'table', b = at(0, 1) !== 'table'
      rect(g, x + (l ? 1 : 0), y + (t ? 2 : 0), TILE - (l ? 1 : 0) - (r ? 1 : 0), TILE - (t ? 2 : 0) - (b ? 3 : 0), '#9a6a40')
      dith(g, x, y + 2, TILE, TILE - 5, '#8a5a34', 0.25)
      if (t) rect(g, x + (l ? 1 : 0), y + 2, TILE - (l ? 1 : 0) - (r ? 1 : 0), 1, '#b88a5a')
      if (b) rect(g, x + (l ? 1 : 0), y + 13, TILE - (l ? 1 : 0) - (r ? 1 : 0), 2, '#5a3a20')
      if ((tx + ty) % 2 === 0) { rect(g, x + 5, y + 6, 6, 4, '#e8e2d2'); rect(g, x + 6, y + 7, 4, 2, '#c8a86a') }
      return
    }
    case 'chair': {
      floor(g, x, y, tx, ty)
      wood(g, x + 3, y + 1, 10, 6, '#7a4a2a', '#4a2a18', '#9a6a3a')
      wood(g, x + 3, y + 7, 10, 6, '#8a5a34', '#4a2a18', '#aa7a4a')
      rect(g, x + 4, y + 13, 1, 3, '#4a2a18'); rect(g, x + 11, y + 13, 1, 3, '#4a2a18')
      return
    }
    case 'boots': {
      floor(g, x, y, tx, ty)
      rect(g, x + 1, y + 10, 14, 2, '#5a3a24')
      rect(g, x + 3, y + 5, 3, 5, '#3a2a22'); rect(g, x + 3, y + 9, 5, 2, '#3a2a22')
      rect(g, x + 9, y + 4, 3, 6, '#5a4a3a'); rect(g, x + 9, y + 9, 5, 2, '#5a4a3a')
      return
    }
    case 'tree': {
      grass(g, x, y, tx, ty)
      dith(g, x + 1, y + 10, 14, 6, '#1e3a1a', 0.55)
      oval(g, x + 8, y + 7, 8, 8, '#2e5a24')
      oval(g, x + 6, y + 5, 5, 5, '#3e7a30')
      dith(g, x + 2, y + 1, 7, 5, '#5a9a44', 0.4)
      rect(g, x + 7, y + 13, 2, 3, '#5a3a24')
      return
    }
    case 'barnroof': case 'roof': {
      const base = art === 'roof' ? '#8a3a2a' : '#5a2a1a', dark = art === 'roof' ? '#6a2a1e' : '#3e1c12', lite = art === 'roof' ? '#a84a36' : '#74382a'
      rect(g, x, y, TILE, TILE, base)
      for (let j = 0; j < TILE; j += 4) { rect(g, x, y + j + 3, TILE, 1, dark); for (let i = (j / 4) % 2 ? 0 : 4; i < TILE; i += 8) rect(g, x + i, y + j, 1, 3, dark) }
      if (at(0, -1) !== art) rect(g, x, y, TILE, 2, lite)
      if (at(0, 1) !== art) { rect(g, x, y + 13, TILE, 3, dark); dith(g, x, y + 15, TILE, 1, '#000000', 0.5) }
      return
    }
    case 'barnwall': case 'housewall': case 'housewindow': {
      const barn = art === 'barnwall'
      rect(g, x, y, TILE, TILE, barn ? '#7a4a2a' : '#d8c8a8')
      if (barn) for (let i = 0; i < TILE; i += 4) { rect(g, x + i, y, 1, TILE, '#5a3420'); dith(g, x + i + 1, y, 3, TILE, '#6a4024', 0.2) }
      else { dith(g, x, y, TILE, TILE, '#c4b494', 0.3); if (tx % 4 === 0) rect(g, x, y, 2, TILE, '#7a5a3a') }
      if (at(0, -1) !== art && at(0, -1) !== 'housewindow' && at(0, -1) !== 'housewall') dith(g, x, y, TILE, 3, '#000000', 0.45)
      if (art === 'housewindow') { rect(g, x + 3, y + 3, 10, 9, '#6a4a2a'); rect(g, x + 4, y + 4, 8, 7, '#9ad0ff'); rect(g, x + 4, y + 4, 8, 2, '#c8e8ff'); rect(g, x + 7, y + 4, 1, 7, '#6a4a2a'); rect(g, x + 2, y + 12, 12, 2, '#5a8a3c') }
      if (at(0, 1) === 'grass' || at(0, 1) === 'path' || at(0, 1) === 'flowers') rect(g, x, y + 15, TILE, 1, '#3a2a1a')
      return
    }
    case 'barndoor': {
      rect(g, x, y, TILE, TILE, '#3a2416')
      wood(g, x + 1, y + 1, 14, 15, '#5a3420', '#2a160c', '#7a4a2a')
      line(g, x + 2, y + 2, x + 14, y + 14, '#2a160c')
      if (at(-1, 0) === 'barndoor') rect(g, x, y + 7, 2, 2, '#8a8a92')
      return
    }
    case 'housedoor': {
      rect(g, x, y, TILE, TILE, '#d8c8a8')
      wood(g, x + 3, y + 2, 10, 14, '#5a3a24', '#3a2416', '#7a5a3a')
      px(g, x + 10, y + 9, '#d8b84a')
      rect(g, x + 2, y + 15, 12, 1, '#8a8a92')
      return
    }
    case 'fence': {
      grass(g, x, y, tx, ty)
      // (Chapter 7 round 1) a fence running up and down the map (Gloamwood's gate's): a tall palisade of pointed stakes
      // seen end on, one behind the next, rather than the field fence's rails across
      const fenceAt = (dx: number, dy: number) => at(dx, dy) === 'fence' || at(dx, dy) === 'gate'
      if ((fenceAt(0, -1) || fenceAt(0, 1)) && !fenceAt(-1, 0) && !fenceAt(1, 0)) {
        dith(g, x + 10, y, 4, TILE, '#0a140a', 0.45)
        // (round 2) split oak stakes, each its own: a pointed top with the grass showing either side of the point, a
        // gap of shadow under it before the next, and the top of the run a taller stake standing up over the tile
        const stake = (sy: number, tall: number) => {
          rect(g, x + 5, sy + 3, 6, tall, '#6a4a2a'); rect(g, x + 5, sy + 3, 1, tall, '#9a7a52'); rect(g, x + 9, sy + 3, 2, tall, '#4a321e')
          rect(g, x + 6, sy + 2, 4, 1, '#7a5a36'); rect(g, x + 7, sy + 1, 2, 1, '#a88a6a'); px(g, x + 7, sy, '#c8aa84')
          rect(g, x + 5, sy + 3 + tall, 6, 1, '#24160a')
        }
        if (!fenceAt(0, -1)) stake(y - 7, 6)
        for (let k = 0; k < 3; k++) stake(y - 2 + k * 5, 3)
        rect(g, x + 4, y + 9, 8, 1, '#3a2814')
        return
      }
      rect(g, x, y + 5, TILE, 2, '#a88a6a'); rect(g, x, y + 10, TILE, 2, '#a88a6a')
      rect(g, x + 2, y + 3, 2, 11, '#8a6a4a'); rect(g, x + 2, y + 3, 2, 1, '#c8aa8a')
      rect(g, x, y + 7, TILE, 1, '#6a4a2a')
      return
    }
    case 'beans': {
      grass(g, x, y, tx, ty)
      rect(g, x, y + 8, TILE, 7, '#6a4a2a')
      for (let i = 1; i < TILE; i += 5) {
        rect(g, x + i + 1, y, 1, 13, '#8a6a4a')
        rect(g, x + i, y + 2, 3, 3, '#4a8a3a'); rect(g, x + i - 1, y + 5, 4, 3, '#3e7a30'); px(g, x + i + 2, y + 6, '#9ad070')
      }
      return
    }
    case 'tub': {
      ground(g, x, y, tx, ty, map)
      oval(g, x + 8, y + 10, 8, 5, '#3a3d44')
      oval(g, x + 8, y + 8, 8, 5, '#5a5e68')
      rect(g, x + 1, y + 6, 14, 3, '#7a5434'); rect(g, x + 1, y + 6, 14, 1, '#9a7450')
      return
    }
    case 'woodpile': {
      ground(g, x, y, tx, ty, map)
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const cx = x + 3 + i * 5 + (j % 2) * 2, cy = y + 12 - j * 4
        oval(g, cx, cy, 2.4, 2.4, '#7a5434')
        oval(g, cx, cy, 1, 1, '#c89a6a')
      }
      return
    }
    case 'bike': {
      grass(g, x, y, tx, ty)
      return
    }
    case 'hedge': {
      grass(g, x, y, tx, ty)
      rect(g, x, y + 2, TILE, 13, '#2e5a24')
      for (let k = 0; k < 9; k++) {
        const i = Math.floor(hash(tx, ty, k + 30) * 14), j = 2 + Math.floor(hash(tx, ty, k + 40) * 11)
        rect(g, x + i, y + j, 2, 2, k % 3 ? '#3e7a30' : '#1e3a1a')
      }
      dith(g, x, y + 2, TILE, 3, '#5a9a44', 0.35)
      if (at(0, 1) !== 'hedge') dith(g, x, y + 14, TILE, 2, '#0a140a', 0.5)
      // the hole Loin made, at the bend
      if (tx === 9 && ty === 20) { rect(g, x + 5, y + 6, 6, 6, '#14260f'); px(g, x + 7, y + 8, '#5a3a24') }
      return
    }
    case 'waystone': {
      ground(g, x, y, tx, ty, map)
      dith(g, x + 2, y + 13, 12, 3, '#0a140a', 0.5)
      rect(g, x + 4, y + 1, 8, 14, '#8a8a92'); rect(g, x + 5, y, 6, 1, '#8a8a92')
      rect(g, x + 4, y + 1, 2, 14, '#a4a4ac'); rect(g, x + 10, y + 1, 2, 14, '#6a6a72')
      for (let j = 3; j < 12; j += 3) rect(g, x + 6, y + j, 4, 1, '#5a5a62')
      dith(g, x + 4, y + 1, 3, 6, '#5a8a3c', 0.4)
      return
    }
    case 'shutdoor': {
      rect(g, x, y, TILE, TILE, '#d8c8a8')
      wood(g, x + 3, y + 2, 10, 14, '#4a7a8a', '#2e5060', '#6a9aaa')
      px(g, x + 10, y + 9, '#d8b84a')
      return
    }
    case 'salt': return salt(g, x, y, tx, ty)
    case 'salt.path': return trodden(g, x, y, tx, ty)
    case 'salt.rock': {
      // (Chapter 8 round 1) a dark rock out on the salt: on the salt itself, never a square of grass
      salt(g, x, y, tx, ty)
      const h = Math.floor(hash(tx, ty) * 1000)
      const rx = 6 + (h % 2), ry = 4 + ((h >> 2) % 2), cx = x + 8 + ((h >> 4) % 2), cy = y + 10
      dith(g, x + 1, y + 12, 14, 4, '#6a6e78', 0.6)
      oval(g, cx, cy, rx, ry, '#3a3a44')
      oval(g, cx - 1, cy - 1, rx - 1, ry - 1, '#54545e')
      oval(g, cx - 2, cy - 2, rx - 3, ry - 3, '#6e6e78')
      px(g, cx + 2, cy + 1, '#2a2a32'); px(g, cx - 3, cy + 2, '#2a2a32')
      // salt crusted on its top
      dith(g, cx - 4, cy - 4, 6, 2, '#dcdfe4', 0.5)
      return
    }
    case 'bikerack': {
      // (Chapter 8 round 1) the company's bike rack: a rail on two posts along the grass, the bikes drawn over it below
      grass(g, x, y, tx, ty)
      rect(g, x, y + 7, TILE, 1, '#8a6a42'); rect(g, x, y + 6, TILE, 1, '#a8885a')
      if (tileAt(map, tx - 1, ty)?.art !== 'bikerack') rect(g, x + 1, y + 6, 2, 9, '#5a3a20')
      if (tileAt(map, tx + 1, ty)?.art !== 'bikerack') rect(g, x + TILE - 3, y + 6, 2, 9, '#5a3a20')
      return
    }
    case 'startline': {
      if (onSalt(map, tx, ty)) salt(g, x, y, tx, ty)
      else path(g, x, y, tx, ty, map)
      // (Chapter 8 round 2) a solid chalk strip, a little ragged at its edges, that the night leaves bright
      rect(g, x + 6, y, 4, TILE, '#f6f3ea')
      for (let j = 0; j < TILE; j += 3) rect(g, x + (hash(tx, ty + j, 71) < 0.5 ? 5 : 10), y + j, 1, 2, '#ece8dc')
      return
    }
    /* the bridge at Bramblecross */
    case 'water': return water(g, x, y, tx, ty, map)
    case 'bridge': case 'bridgerail': {
      water(g, x, y, tx, ty, map)
      if (art === 'bridgerail') {
        const below = at(0, 1) === 'bridge'
        dith(g, x, y + (below ? 12 : 0), TILE, 4, '#0a1a2a', 0.4)
        rect(g, x, y + (below ? 9 : 2), TILE, 3, '#7a5434'); rect(g, x, y + (below ? 9 : 2), TILE, 1, '#a47a50')
        if (tx % 2 === 0) rect(g, x + 2, y + (below ? 9 : 2), 2, below ? 7 : 6, '#5a3a20')
        return
      }
      for (let j = 0; j < TILE; j += 4) { rect(g, x, y + j, TILE, 3, '#9a7048'); rect(g, x, y + j, TILE, 1, '#b88a5a'); rect(g, x, y + j + 3, TILE, 1, '#5a3a20') }
      px(g, x + 3, y + 1, '#3a2416'); px(g, x + 12, y + 9, '#3a2416')
      return
    }
    // (Chapter 9) Bridgewater's bridges: wrought iron painted gold over the water, a dark iron deck with a rivet line
    // across it, and the gold rails either side, along the bridge whichever way it runs
    case 'ironbridge': case 'ironrail': {
      water(g, x, y, tx, ty, map)
      const across = at(-1, 0) === 'ironbridge' || at(1, 0) === 'ironbridge'
      if (art === 'ironrail') {
        if (across && at(0, -1) !== 'ironbridge' && at(0, 1) !== 'ironbridge') {
          // a rail along a bridge running up the map: on the bridge's side of the tile
          const side = at(1, 0) === 'ironbridge' ? TILE - 4 : 1
          dith(g, x + (side > 4 ? TILE - 4 : 0), y, 4, TILE, '#0a1a2a', 0.4)
          rect(g, x + side, y, 3, TILE, '#b8983a'); rect(g, x + side, y, 1, TILE, '#ecd27a')
          if (ty % 2 === 0) { rect(g, x + side - 1, y + 3, 5, 2, '#8a6a22'); px(g, x + side + 1, y + 3, '#f8e8a0') }
          return
        }
        const below = at(0, 1) === 'ironbridge'
        dith(g, x, y + (below ? 12 : 0), TILE, 4, '#0a1a2a', 0.4)
        rect(g, x, y + (below ? 9 : 2), TILE, 3, '#b8983a'); rect(g, x, y + (below ? 9 : 2), TILE, 1, '#ecd27a')
        if (tx % 2 === 0) { rect(g, x + 2, y + (below ? 9 : 2), 2, below ? 7 : 6, '#8a6a22'); px(g, x + 2, y + (below ? 9 : 2), '#f8e8a0') }
        return
      }
      rect(g, x, y, TILE, TILE, '#4a4a54')
      const vertical = at(0, -1) === 'ironbridge' || at(0, 1) === 'ironbridge' || at(-1, 0) === 'ironrail' || at(1, 0) === 'ironrail'
      for (let j = 0; j < TILE; j += 4) {
        if (vertical) { rect(g, x, y + j, TILE, 1, '#5a5a66'); rect(g, x, y + j + 3, TILE, 1, '#3a3a44') }
        else { rect(g, x + j, y, 1, TILE, '#5a5a66'); rect(g, x + j + 3, y, 1, TILE, '#3a3a44') }
      }
      // a rivet line in gold, and a little gold worn bright down the middle where the wheels go
      for (let k = 2; k < TILE; k += 5) px(g, vertical ? x + 1 : x + k, vertical ? y + k : y + 1, '#d8b84a')
      dith(g, vertical ? x + 6 : x, vertical ? y : y + 6, vertical ? 4 : TILE, vertical ? TILE : 4, '#6a6470', 0.3)
      return
    }
    case 'stall': {
      // its shadow under it: the grass's dark green, or on the setts a grey-brown, never a green checker on stone
      const setts = ground(g, x, y, tx, ty, map)
      const l = at(-1, 0) !== 'stall'
      dith(g, x, y + 13, TILE, 3, setts ? '#2a241e' : '#1a2a10', 0.5)
      wood(g, x, y + 7, TILE, 7, '#9a6a40', '#5a3a20', '#b88a5a')
      for (let i = 0; i < TILE; i += 4) rect(g, x + i, y + 1, 4, 5, (i / 4 + (l ? 0 : 1)) % 2 ? '#f4efe4' : '#be222a')
      rect(g, x, y + 5, TILE, 1, '#7e141a')
      for (let k = 0; k < 4; k++) { const i = 2 + Math.floor(hash(tx, ty, k + 80) * 11); rect(g, x + i, y + 8, 3, 2, ['#e8c95a', '#c88ae8', '#9ad070', '#e86a7a'][k] ?? '#e8c95a') }
      if (l) rect(g, x + 1, y + 1, 1, 13, '#5a3a20')
      else rect(g, x + 14, y + 1, 1, 13, '#5a3a20')
      return
    }
    case 'cheese': {
      grass(g, x, y, tx, ty)
      rect(g, x, y + 8, TILE, 7, '#8a6a4a'); rect(g, x, y + 8, TILE, 1, '#a88a6a')
      if (at(-1, 0) === 'cheese') {
        oval(g, x, y + 7, 9, 5, '#e8c95a')
        oval(g, x, y + 5, 9, 4, '#f2dc80')
      }
      return
    }
    case 'rock': {
      // the Sawtooth's bare rock: a rounded boulder on the scree, lit from the top left, each one its own shape (its
      // ground the scree's own, so a cluster never reads as a grid of squares)
      rockGround(g, x, y, tx, ty, map)
      const h = Math.floor(hash(tx, ty) * 1000)
      const rx = 6 + (h % 2), ry = 5 + ((h >> 2) % 2), cx = x + 8 + ((h >> 4) % 2), cy = y + 9
      dith(g, x + 1, y + 12, 14, 4, '#1a1a14', 0.45)
      oval(g, cx, cy, rx, ry, '#6a645a')
      oval(g, cx - 1, cy - 1, rx - 1, ry - 1, '#8a8478')
      oval(g, cx - 2, cy - 2, rx - 3, ry - 3, '#a8a296')
      dith(g, cx - 4, cy - 4, 4, 2, '#c4beb2', 0.6)
      px(g, cx + 2, cy + 1, '#5a564e'); px(g, cx + 3, cy, '#5a564e'); px(g, cx - 3, cy + 2, '#5a564e')
      if (h % 3 === 0) { oval(g, x + 3, y + 13, 2, 1, '#7a746a'); px(g, x + 2, y + 12, '#a8a296') }
      return
    }
    case 'scree': {
      scree(g, x, y, tx, ty, map)
      // where the scree meets the grass the edge wanders
      if (map.id.startsWith('hub.')) fray(g, x, y, tx, ty, map, ['scree', 'rubble', 'drift', 'cavestone'], { only: ['grass', 'flowers'], under: 'grass' })
      return
    }
    case 'slab': {
      // a flat-topped rock, low enough to stand on: the kidlet's (round 2: a real block of rock, its face dark and
      // cracked under a lit top, the shadow on the scree round its foot, so it reads as something it's up on)
      scree(g, x, y, tx, ty, map)
      dith(g, x, y + 12, TILE, 4, '#1a1a14', 0.55)
      rect(g, x + 1, y + 7, 14, 8, '#5a564e'); rect(g, x + 1, y + 13, 14, 2, '#3e3a36')
      rect(g, x + 1, y + 3, 14, 4, '#9a9488'); rect(g, x + 2, y + 3, 12, 1, '#c4beb2'); rect(g, x + 1, y + 6, 14, 1, '#6a645a')
      rect(g, x + 5, y + 8, 1, 4, '#3e3a36'); rect(g, x + 11, y + 9, 1, 3, '#3e3a36'); px(g, x + 12, y + 8, '#3e3a36')
      rect(g, x, y + 4, 1, 10, '#3e3a36'); rect(g, x + 15, y + 4, 1, 10, '#3e3a36')
      return
    }
    case 'cliff': return cliff(g, x, y, tx, ty, map)
    case 'pine': {
      // a mountain pine, dark and narrow, in tiers, on whatever it grows from
      if (map.id.startsWith('hub.')) plainGround(g, x, y, tx, ty, map, groundAround(map, tx, ty))
      else if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => ['scree', 'rock', 'cliff', 'drop'].includes(at(dx ?? 0, dy ?? 0) ?? ''))) scree(g, x, y, tx, ty, map)
      else grass(g, x, y, tx, ty)
      dith(g, x + 3, y + 13, 10, 3, '#0a140a', 0.55)
      rect(g, x + 7, y + 12, 2, 4, '#4a3020')
      const tier = (w: number, top: number, h: number, c: string) => { for (let j = 0; j < h; j++) { const half = Math.round((w * (j + 1)) / h / 2); rect(g, x + 8 - half, y + top + j, half * 2, 1, c) } }
      tier(14, 6, 7, '#1e3a2a'); tier(11, 2, 6, '#24452f'); tier(7, -1, 5, '#2e5438')
      dith(g, x + 4, y + 3, 4, 8, '#4a7a52', 0.3)
      return
    }
    case 'oak': {
      // (Chapter 7) Gloamwood's old oaks, packed close: a canopy that runs on into the next oak's, so the wood reads as
      // one dark roof of leaves; where it meets open ground its edge is lobed, and a trunk shows under the last row
      const oak = (dx: number, dy: number) => at(dx, dy) === 'oak'
      grass(g, x, y, tx, ty)
      const h = Math.floor(hash(tx, ty) * 1000)
      const below = oak(0, 1)
      if (!below) { dith(g, x + 1, y + 12, 14, 4, '#0a140a', 0.6); rect(g, x + 6 + (h % 3), y + 10, 3, 6, '#3e2a1a'); rect(g, x + 6 + (h % 3), y + 10, 1, 6, '#5a3e26') }
      const l = oak(-1, 0) ? -2 : 1, r = oak(1, 0) ? TILE + 2 : TILE - 1, t = oak(0, -1) ? -2 : 1, b = below ? TILE + 2 : 12
      rect(g, x + l, y + t, r - l, b - t, '#1c3418')
      // (round 2) three kinds of crown, picked by the tile's hash, so the inside of a stand of oaks isn't wallpaper: two
      // clumps of lit leaves, one big clump over a hollow, or a scatter of small ones
      const kind = (h >> 6) % 3
      if (kind === 0) {
        oval(g, x + 5 + (h % 4), y + 5 + ((h >> 2) % 3), 5, 4, '#26441e')
        oval(g, x + 11 - ((h >> 4) % 3), y + 9, 4, 3, '#26441e')
        dith(g, x + 2 + (h % 5), y + 2, 5, 3, '#3a6030', 0.4)
      } else if (kind === 1) {
        oval(g, x + 9 + (h % 3), y + 10, 4, 3, '#122610')
        oval(g, x + 6 - (h % 2), y + 5, 6, 4.4, '#26441e')
        dith(g, x + 3, y + 2 + (h % 2), 6, 3, '#3a6030', 0.45)
        px(g, x + 12, y + 4, '#2e4e26')
      } else {
        for (let i = 0; i < 4; i++) oval(g, x + 3 + ((h >> i) % 4) + (i % 2) * 7, y + 3 + Math.floor(i / 2) * 6 + ((h >> (i + 3)) % 2), 2.6, 2.2, '#26441e')
        dith(g, x + 7 + (h % 4), y + 6, 4, 3, '#122610', 0.4)
        px(g, x + 4 + (h % 6), y + 3, '#3a6030'); px(g, x + 10, y + 9 + (h % 3), '#3a6030')
      }
      if (!below) for (let i = 0; i < 4; i++) oval(g, x + 2 + i * 4, y + 12, 2.4, 1.6, '#1c3418')
      if (!oak(0, -1)) for (let i = 0; i < 4; i++) oval(g, x + 2 + i * 4, y + 1, 2.4, 1.8, '#1c3418')
      return
    }
    case 'branch': {
      // a branch down across the way, as thick as a man, the leaves still green on it
      paintTile(g, 'path', x, y, tx, ty, map)
      // (Chapter 7 round 1) down across a way that runs east and west, the branch lies north to south, one limb over
      // all its tiles; its leaves overhang the way to the east (rowPainter's last pass, over the next tile)
      if (at(0, -1) === 'branch' || at(0, 1) === 'branch') {
        const top = at(0, -1) === 'branch' ? y : y + 1, bot = at(0, 1) === 'branch' ? y + TILE : y + 14
        dith(g, x + 11, top + 1, 4, bot - top, '#1a1a14', 0.45)
        rect(g, x + 4, top, 7, bot - top, '#4a3220'); rect(g, x + 4, top, 2, bot - top, '#6a4a30'); rect(g, x + 10, top, 1, bot - top, '#2e1e12')
        px(g, x + 7, y + 4 + (ty % 2) * 5, '#2e1e12'); rect(g, x + 6, y + 10 - (ty % 2) * 6, 3, 1, '#3a2614')
        if (at(0, -1) !== 'branch') { oval(g, x + 7.5, top + 1, 3.6, 1.6, '#b8986a'); oval(g, x + 7.5, top + 1, 1.8, 0.8, '#8a6a44') }
        return
      }
      dith(g, x, y + 11, TILE, 4, '#1a1a14', 0.45)
      rect(g, x - 1, y + 6, TILE + 2, 5, '#4a3220'); rect(g, x - 1, y + 6, TILE + 2, 1, '#6a4a30'); rect(g, x - 1, y + 10, TILE + 2, 1, '#2e1e12')
      px(g, x + 4, y + 8, '#2e1e12'); px(g, x + 11, y + 7, '#2e1e12')
      oval(g, x + 3, y + 4, 3, 2.4, '#2e5a24'); oval(g, x + 12, y + 5, 3.4, 2.6, '#2e5a24'); oval(g, x + 8, y + 12, 3, 2, '#3e7a30')
      return
    }
    case 'firering': {
      // a ring of stones on the grass, ashes in it gone cold a long time ago
      grass(g, x, y, tx, ty)
      // (round 1) bigger, on a ring of scorched ground, so it reads from across the clearing
      oval(g, x + 8, y + 9, 8, 6, '#3a3a22'); dith(g, x, y + 2, TILE, 14, '#2a2418', 0.3)
      oval(g, x + 8, y + 9, 7, 5.2, '#2a2622'); oval(g, x + 8, y + 9, 5.2, 3.6, '#4a4440'); dith(g, x + 4, y + 7, 8, 5, '#6a6460', 0.35)
      for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; oval(g, x + 8 + Math.cos(a) * 7, y + 9 + Math.sin(a) * 5.2, 1.8, 1.4, '#8a8478'); px(g, x + 7.6 + Math.cos(a) * 7, y + 8.6 + Math.sin(a) * 5.2, '#a8a296') }
      rect(g, x + 5, y + 8, 4, 1, '#2a1a12'); rect(g, x + 8, y + 10, 3, 1, '#2a1a12'); px(g, x + 7, y + 9, '#c86a2a')
      return
    }
    case 'drop': return drop(g, x, y, tx, ty, map)
    case 'rail': return rail(g, x, y, tx, ty, map)
    case 'cross': {
      // a grave's wooden cross, its name cut in the bar
      grass(g, x, y, tx, ty)
      dith(g, x + 3, y + 13, 10, 3, '#0a140a', 0.5)
      rect(g, x + 7, y + 2, 2, 13, '#7a5a3a'); rect(g, x + 7, y + 2, 1, 13, '#9a7a52')
      rect(g, x + 3, y + 5, 10, 2, '#7a5a3a'); rect(g, x + 3, y + 5, 10, 1, '#9a7a52')
      rect(g, x + 5, y + 6, 6, 1, '#4a3420')
      px(g, x + 4, y + 14, '#d8b84a'); px(g, x + 11, y + 13, '#e8e2d2')
      return
    }
    case 'photos': {
      // a wall of photographs: two boys, the same two boys, older
      wall(g, x, y, tx, ty, false)
      for (const [fx, fy] of [[2, 2], [9, 4]] as const) {
        rect(g, x + fx, y + fy, 5, 6, '#4a3020')
        rect(g, x + fx + 1, y + fy + 1, 3, 4, '#c8bca0')
        rect(g, x + fx + 2, y + fy + 2, 1, 2, '#6a5a48')
      }
      return
    }
    case 'stonewall': {
      if (map.id.startsWith('hub.')) plainGround(g, x, y, tx, ty, map, groundAround(map, tx, ty, ['stonewall']))
      else grass(g, x, y, tx, ty)
      rect(g, x, y + 4, TILE, 10, '#8a8a92')
      for (let j = 0; j < 2; j++) for (let i = (j ? 4 : 0); i < TILE; i += 8) { rect(g, x + i, y + 4 + j * 5, 7, 4, '#a4a4ac'); rect(g, x + i, y + 8 + j * 5, 7, 1, '#6a6a72') }
      dith(g, x, y + 13, TILE, 2, '#0a140a', 0.5)
      return
    }
    // the town's own (pet battles' hub): long grass where pets hide, sand by the sea, a street lamp and a post box
    case 'tallgrass': {
      if (sandy(map) || (map.id.startsWith('hub.') && groundAround(map, tx, ty) === 'sand')) {
        // on the flats it's scrub: dry tufts on sand, in clumps with gaps, never a lawn
        sand(g, x, y, tx, ty)
        for (let k = 0; k < 4; k++) {
          if (hash(tx, ty, k + 60) < 0.3) continue
          const bx = x + 1 + (k % 2) * 8 + Math.floor(hash(tx, ty, k + 30) * 3), by = y + 3 + Math.floor(k / 2) * 6 + Math.floor(hash(tx, ty, k + 64) * 2)
          dith(g, bx, by + 5, 6, 2, '#8a7040', 0.45)
          for (let b = 0; b < 3; b++) { rect(g, bx + b * 2, by + 1 - (b % 2), 1.4, 6, b % 2 ? '#8a8a3a' : '#a89a4a'); rect(g, bx + b * 2, by + 1 - (b % 2), 1.4, 1.2, '#d8c878') }
        }
        return
      }
      if (map.id.startsWith('hub.') && (stony(map) || ['scree', 'snow'].includes(groundAround(map, tx, ty)))) {
        // in the mountains it's rough grass: tussocks on the scree, thinner towards the edge of a patch so it frays
        // out rather than stopping in a straight line
        scree(g, x, y, tx, ty, map)
        const edge = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dx, dy]) => tileAt(map, tx + (dx ?? 0), ty + (dy ?? 0))?.art !== 'tallgrass').length
        for (let k = 0; k < 6; k++) {
          if (hash(tx, ty, k + 70) < 0.12 + edge * 0.16) continue
          const bx = x + 1 + (k % 3) * 5 + Math.floor(hash(tx, ty, k + 30) * 2), by = y + 2 + Math.floor(k / 3) * 7 + Math.floor(hash(tx, ty, k + 64) * 2)
          dith(g, bx, by + 5, 5, 2, '#3a3020', 0.4)
          for (let b = 0; b < 3; b++) { rect(g, bx + b * 1.6, by + 1 - (b % 2), 1.3, 6, b % 2 ? '#5a6a34' : '#6e7a3e'); rect(g, bx + b * 1.6, by + 1 - (b % 2), 1.3, 1.2, '#a8a860') }
        }
        return
      }
      grass(g, x, y, tx, ty)
      // (Chapter 8 round 4) on the heath: olive blades scattered over the olive grass, no dark base under each clump,
      // so the patches never read as a quilt of squares
      if (HEATH) {
        heatherSpill(g, x, y, tx, ty, map)
        brackenSpill(g, x, y, tx, ty, map)
        for (let k = 0; k < 6; k++) {
          const bx = x + 1 + Math.floor(hash(tx, ty, k + 30) * 12), by = y + 2 + Math.floor(hash(tx, ty, k + 36) * 9)
          for (let b = 0; b < 3; b++) { rect(g, bx + b * 1.5, by + 1 - (b % 2), 1, 5, HEATH_GRASS.tuft); rect(g, bx + b * 1.5, by + 1 - (b % 2), 1, 1, HEATH_GRASS.tip) }
        }
        return
      }
      for (let k = 0; k < 4; k++) {
        const bx = x + 1 + (k % 2) * 8 + Math.floor(hash(tx, ty, k + 30) * 2), by = y + 3 + Math.floor(k / 2) * 6
        dith(g, bx, by + 5, 6, 2, '#1e3a14', 0.5)
        for (let b = 0; b < 3; b++) { rect(g, bx + b * 2, by + 1 - (b % 2), 1.4, 6, '#2e5a1e'); rect(g, bx + b * 2, by + 1 - (b % 2), 1.4, 1.2, '#7ab44e') }
      }
      return
    }
    // hiding places (core/battles/habitats.ts): ground a Hoggeymon can be found in, each looking like it hides something
    case 'shallows': {
      // water you can wade, with reeds standing in it
      water(g, x, y, tx, ty, map)
      dith(g, x, y, TILE, TILE, '#8ab8d8', 0.1)
      for (let k = 0; k < 3; k++) {
        const bx = x + 2 + Math.floor(hash(tx, ty, k + 50) * 11), by = y + 2 + Math.floor(hash(tx, ty, k + 53) * 6)
        for (let b = 0; b < 2; b++) { rect(g, bx + b * 2, by - b, 1, 8, '#3e6a2a'); rect(g, bx + b * 2, by - b, 1, 2, '#9ac46a') }
        rect(g, bx - 1, by + 8, 5, 1, '#5a8ab0')
      }
      fray(g, x, y, tx, ty, map, ['water', 'shallows', 'bridge'], { only: NATURAL_BANK })
      return
    }
    case 'mud': {
      mud(g, x, y, tx, ty)
      fray(g, x, y, tx, ty, map, ['mud', 'water', 'shallows', 'bridge', 'roof', 'housewall', 'housewindow', 'housedoor'])
      return
    }
    case 'cavefloor': {
      // the dark of a cave mouth: stone floor going back into black
      rect(g, x, y, TILE, TILE, '#2e2a28')
      dith(g, x, y, TILE, TILE, '#1a1716', 0.4)
      dith(g, x, y, TILE, TILE, '#4a4440', 0.1)
      for (let k = 0; k < 3; k++) {
        const bx = x + Math.floor(hash(tx, ty, k + 70) * 13), by = y + Math.floor(hash(tx, ty, k + 73) * 13)
        rect(g, bx, by, 3, 2, '#55504a'); px(g, bx, by, '#7a746c')
      }
      // out in the open (a hiding patch in the scree), the dark's edge wanders like the rest
      if (!map.indoors) fray(g, x, y, tx, ty, map, ['cavefloor', 'cavestone', 'cavemouth', 'drop'])
      return
    }
    case 'cloud': {
      // the sea of cloud round Skyhold's crags: pale and lilac, billows lit from the top left, the odd wisp
      rect(g, x, y, TILE, TILE, '#dcdcf2')
      dith(g, x, y, TILE, TILE, '#c4c4e4', 0.3)
      for (let k = 0; k < 3; k++) {
        const bx = x + Math.floor(hash(tx, ty, k + 120) * 12), by = y + Math.floor(hash(tx, ty, k + 123) * 12)
        rect(g, bx, by + 2, 6, 2, '#b4b4d8')
        rect(g, bx + 1, by, 4, 2, '#f4f4ff')
        rect(g, bx, by + 1, 6, 1, '#ececfa')
      }
      if ((tx + ty * 3) % 5 === 0) rect(g, x + 2, y + 9, 9, 1, '#f8f8ff')
      // a crag's edge: its rock goes down into the cloud under it, and the cloud is cut back round it in a wave
      fray(g, x, y, tx, ty, map, ['cloud', 'bridge'], { rim: '#6a6458' })
      if (tileAt(map, tx, ty - 1)?.art !== 'cloud' && tileAt(map, tx, ty - 1)?.art !== 'bridge' && ty > 0) {
        for (let i = 0; i < TILE; i++) {
          const d = 4 + Math.round(Math.sin((tx * TILE + i) / 2.1) * 1.5 + hash(tx * TILE + i, ty, 130) * 2)
          rect(g, x + i, y, 1, d, i % 4 === 0 ? '#5a554c' : '#7a7466')
          px(g, x + i, y + d, '#b4b4d8')
        }
        rect(g, x, y, TILE, 1, '#9a9484')
      }
      return
    }
    case 'ice': {
      // a frozen lake: pale blue, a sheen across it and a few hairline cracks
      ice(g, x, y, tx, ty)
      fray(g, x, y, tx, ty, map, ['ice', 'water', 'shallows', 'bridge'])
      return
    }
    case 'cavestone': {
      // the bare rock floor inside a cave: lighter than the dark patches where things hide, with the odd pebble
      rect(g, x, y, TILE, TILE, '#4a443e')
      dith(g, x, y, TILE, TILE, '#3c3732', 0.3)
      dith(g, x, y, TILE, TILE, '#5a544c', 0.08)
      if (hash(tx, ty, 91) > 0.55) {
        const bx = x + 2 + Math.floor(hash(tx, ty, 92) * 11), by = y + 2 + Math.floor(hash(tx, ty, 93) * 11)
        rect(g, bx, by, 2, 1, '#6a645a'); px(g, bx, by + 1, '#2e2a26')
      }
      return
    }
    case 'cavemouth': {
      // a way into the rock: the cliff round a dark arch, or from inside, the daylight coming in
      cliff(g, x, y, tx, ty, map)
      const inside = map.indoors === true
      const c = inside ? '#c8b890' : '#0e0c0b'
      rect(g, x + 3, y + 5, TILE - 6, TILE - 5, c)
      rect(g, x + 4, y + 3, TILE - 8, 2, c)
      rect(g, x + 6, y + 2, TILE - 12, 1, c)
      if (!inside) rect(g, x + 4, y + TILE - 3, TILE - 8, 3, '#1c1916')
      return
    }
    case 'dunes': {
      rect(g, x, y, TILE, TILE, '#e2cc94')
      dith(g, x, y, TILE, TILE, '#d0b878', 0.22)
      // a ripple and tufts of marram grass
      for (let i = 0; i < TILE; i++) px(g, x + i, y + 11 + Math.round(Math.sin((tx * TILE + i) / 3)), '#c4a868')
      for (let k = 0; k < 2; k++) {
        const bx = x + 2 + k * 7 + Math.floor(hash(tx, ty, k + 80) * 3), by = y + 3 + Math.floor(hash(tx, ty, k + 82) * 3)
        for (let b = 0; b < 3; b++) rect(g, bx + b * 2, by + (b % 2), 1, 6, b === 1 ? '#a8a058' : '#7e8a40')
      }
      return
    }
    case 'rubble': {
      scree(g, x, y, tx, ty, map)
      for (let k = 0; k < 2; k++) {
        const bx = x + 1 + k * 8 + Math.floor(hash(tx, ty, k + 90) * 3), by = y + 4 + Math.floor(hash(tx, ty, k + 92) * 6)
        dith(g, bx, by + 4, 6, 2, '#2a2620', 0.5)
        rect(g, bx, by, 6, 4, '#7a7468'); rect(g, bx, by, 6, 1, '#a49e90'); rect(g, bx + 5, by + 1, 1, 3, '#55504a')
      }
      return
    }
    case 'drift': {
      // deep snow, with the light catching it
      snow(g, x, y, tx, ty)
      fray(g, x, y, tx, ty, map, ['drift', 'ice', 'snow', 'water', 'shallows', 'mud', 'cavefloor', 'bracken'])
      return
    }
    // (Chapter 8 round 3) the heath's own, as its rides draw it: heather underfoot, purple in low clumps, and gorse in
    // a thicket, dark green and spiny with its yellow flowers
    // (round 4) on the grass's own olive, no darker base: flecks and low clumps, thinning toward a side that isn't
    // heather, and a few flecks spilling onto the grass past it (heatherSpill), so a patch has a ragged edge
    case 'heather': {
      grass(g, x, y, tx, ty)
      const heathy = (dx: number, dy: number) => at(dx, dy) === 'heather'
      for (let k = 0; k < 9; k++) {
        const bx = 1 + Math.floor(hash(tx, ty, k + 140) * 12), by = 1 + Math.floor(hash(tx, ty, k + 146) * 12)
        const rim = (!heathy(-1, 0) && bx < 4) || (!heathy(1, 0) && bx > 9) || (!heathy(0, -1) && by < 4) || (!heathy(0, 1) && by > 9)
        if (rim && hash(tx, ty, k + 152) < 0.55) continue
        heatherClump(g, x + bx, y + by, k)
      }
      return
    }
    case 'gorse': {
      grass(g, x, y, tx, ty)
      dith(g, x, y + 10, TILE, 6, '#1e2410', 0.45)
      oval(g, x + 8, y + 9, 7.5, 6, '#24381a')
      oval(g, x + 7, y + 7, 6.5, 5, '#2e4a20')
      oval(g, x + 5, y + 5, 3, 2.5, '#3c5e28'); oval(g, x + 11, y + 6, 2.6, 2.2, '#3c5e28')
      for (let k = 0; k < 9; k++) {
        const fx = x + 2 + Math.floor(hash(tx, ty, k + 160) * 12), fy = y + 3 + Math.floor(hash(tx, ty, k + 170) * 9)
        px(g, fx, fy, k % 3 ? '#e8c43a' : '#f0a030')
      }
      for (let k = 0; k < 4; k++) px(g, x + 3 + Math.floor(hash(tx, ty, k + 180) * 10), y + 4 + Math.floor(hash(tx, ty, k + 184) * 8), '#1a2a12')
      return
    }
    case 'bracken': {
      // (Chapter 8 round 5) on the heath, as the heather is: fronds in clumps on the grass's own olive, a little darker
      // under the middle of a patch, thinning toward a side that isn't bracken, a frond or two spilling onto the grass
      // past it (brackenSpill), so a patch has a ragged edge and never reads as a dark square
      if (HEATH) {
        grass(g, x, y, tx, ty)
        const ferny = (dx: number, dy: number) => at(dx, dy) === 'bracken' || at(dx, dy) === undefined
        const l = ferny(-1, 0) ? 0 : 4, r = ferny(1, 0) ? 0 : 4, t = ferny(0, -1) ? 0 : 4, b = ferny(0, 1) ? 0 : 4
        // the shade under the middle: loose dark flecks, never an ordered dither
        for (let k = 0; k < 14; k++) {
          const sx = l + Math.floor(hash(tx, ty, k + 90) * (TILE - l - r)), sy = t + Math.floor(hash(tx, ty, k + 100) * (TILE - t - b))
          rect(g, x + sx, y + sy, 2, 1, HEATH_GRASS.tuft)
        }
        for (let k = 0; k < 9; k++) {
          const bx = Math.floor(hash(tx, ty, k + 110) * 11), by = Math.floor(hash(tx, ty, k + 118) * 10)
          const rim = (!ferny(-1, 0) && bx < 3) || (!ferny(1, 0) && bx > 8) || (!ferny(0, -1) && by < 3) || (!ferny(0, 1) && by > 7)
          if (rim && hash(tx, ty, k + 126) < 0.6) continue
          brackenFrond(g, x + bx, y + by, k + tx + ty)
        }
        return
      }
      // undergrowth under the trees: ferns over dark grass (on a town map in the snow or the scree, dead bracken over
      // that instead, never a square of lawn)
      const floor = map.id.startsWith('hub.') ? groundAround(map, tx, ty, ['bracken', 'pine', 'oak', 'tree']) : 'grass'
      plainGround(g, x, y, tx, ty, map, floor)
      if (floor === 'grass') dith(g, x, y, TILE, TILE, '#1e3a14', 0.3)
      for (let k = 0; k < 3; k++) {
        const bx = x + 1 + Math.floor(hash(tx, ty, k + 110) * 11), by = y + 2 + Math.floor(hash(tx, ty, k + 113) * 8)
        rect(g, bx + 2, by, 1, 7, '#4a6a22')
        for (let b = 0; b < 3; b++) { rect(g, bx, by + 1 + b * 2, 2, 1, '#6a8a2e'); rect(g, bx + 3, by + 1 + b * 2, 2, 1, '#86a63a') }
      }
      // where the undergrowth gives out into open grass its edge wanders
      fray(g, x, y, tx, ty, map, ['bracken', 'oak', 'pine', 'tree'], { only: ['grass', 'flowers', 'tallgrass', 'drift', 'scree', 'sand'] })
      return
    }
    case 'veg': {
      // a vegetable patch: rows of soil with leaves up out of them
      rect(g, x, y, TILE, TILE, '#5a4028')
      for (let j = 0; j < TILE; j += 5) {
        rect(g, x, y + j + 3, TILE, 1, '#3e2c1a')
        for (let i = 1; i < TILE; i += 5) { rect(g, x + i, y + j, 3, 2, '#5e9a3a'); px(g, x + i + 1, y + j, '#9ad070') }
      }
      return
    }
    case 'sand': {
      sand(g, x, y, tx, ty)
      // in a town or on a route, where sand meets grass the edge wanders, as the mud's and the water's do
      if (!sandy(map)) fray(g, x, y, tx, ty, map, ['sand', 'dunes', 'tallgrass'], { only: ['grass', 'flowers'], under: 'grass' })
      return
    }
    case 'lamp': {
      const setts = ground(g, x, y, tx, ty, map)
      dith(g, x + 4, y + 13, 8, 3, setts ? '#2a241e' : '#1a2a10', 0.5)
      rect(g, x + 7, y + 3, 2, 12, '#2a2a34'); rect(g, x + 7, y + 3, 1, 12, '#4a4a58')
      rect(g, x + 5, y + 14, 6, 2, '#2a2a34')
      rect(g, x + 5, y, 6, 4, '#2a2a34'); rect(g, x + 6, y + 1, 4, 2, '#f4dc8a')
      dith(g, x + 3, y - 1, 10, 6, '#f4dc8a', 0.12)
      return
    }
    case 'mailbox': {
      const setts = ground(g, x, y, tx, ty, map)
      dith(g, x + 3, y + 13, 10, 3, setts ? '#2a241e' : '#1a2a10', 0.5)
      rect(g, x + 4, y + 3, 8, 12, '#be222a'); rect(g, x + 4, y + 3, 2, 12, '#e04040'); rect(g, x + 10, y + 3, 2, 12, '#7e141a')
      rect(g, x + 4, y + 2, 8, 2, '#7e141a'); rect(g, x + 5, y + 6, 6, 1, '#1a0a0a')
      rect(g, x + 6, y + 9, 4, 3, '#e8c95a')
      return
    }
    case 'sign': {
      ground(g, x, y, tx, ty, map)
      rect(g, x + 7, y + 8, 2, 8, '#5a3a20')
      wood(g, x + 1, y + 2, 14, 7, '#b88a5a', '#5a3a20', '#d8b07a')
      rect(g, x + 3, y + 4, 10, 1, '#3a2416'); rect(g, x + 3, y + 6, 6, 1, '#3a2416')
      return
    }
    case 'cobble': return cobble(g, x, y, tx, ty)
    case 'mark': {
      // under a town's landmark: the nearest ground round it, which the landmark is then drawn over; one set into a
      // cliff face (Crag End's dynamo) keeps the cliff behind it
      if (at(-1, 0) === 'cliff' || at(1, 0) === 'cliff') {
        const side = at(-1, 0) === 'cliff' ? -1 : 1
        if (at(side * 2, 0) === 'cliff' || at(-side, 0) === 'cliff' || at(-side, 0) === 'mark') return paintTile(g, 'cliff', x, y, tx, ty, map)
      }
      for (let r = 1; r < 6; r++)
        for (const [dx, dy] of [[0, r], [-r, 0], [r, 0], [0, -r]] as const) {
          const a = at(dx, dy)
          if (a === 'sand' || a === 'scree' || a === 'grass' || a === 'cobble') return paintTile(g, a, x, y, tx, ty, map)
          if (a === 'dunes') return paintTile(g, 'sand', x, y, tx, ty, map)
        }
      if (map.id.startsWith('hub.') && stony(map)) return scree(g, x, y, tx, ty, map)
      return grass(g, x, y, tx, ty)
    }
    case 'trough': {
      // (round 2) on the scree where the scree is (the hairpin's spring), on grass or cobbles elsewhere
      if (troughOnScree(map, tx, ty)) scree(g, x, y, tx, ty, map)
      else ground(g, x, y, tx, ty, map)
      dith(g, x + 1, y + 13, 14, 2, '#0a140a', 0.5)
      wood(g, x + 1, y + 5, 14, 9, '#7a7a82', '#4a4a52', '#a4a4ac')
      rect(g, x + 3, y + 7, 10, 4, '#3a6a9a'); rect(g, x + 3, y + 7, 10, 1, '#8ab8d8')
      return
    }
    case 'shelf': case 'shelf.bay': case 'shelf.plaque': {
      // ledgers, spine out, on dark shelves: each a different binding, the gilt lines catching the lamp
      rect(g, x, y, TILE, TILE, '#3a2416')
      const shelfy = (a: string | undefined) => !!a && a.startsWith('shelf')
      for (let j = 0; j < 3; j++) {
        const sy = y + 1 + j * 5
        let bx = x + 1
        for (let k = 0; bx < x + TILE - 1; k++) {
          const w = 2 + Math.floor(hash(tx, ty + j, k) * 2)
          const c = ['#6a2a22', '#2a3e5a', '#4a5a2a', '#6a4a22', '#3a2a3a'][Math.floor(hash(tx + k, j, 3) * 5)] ?? '#6a2a22'
          rect(g, bx, sy, Math.min(w, x + TILE - 1 - bx), 4, c); px(g, bx, sy + 1, '#c9a86a')
          bx += w
        }
        rect(g, x, sy + 4, TILE, 1, '#5a3a20')
      }
      // a bay starts at an upright (and the run ends at one): thick dark wood, lit down its edge
      if (art === 'shelf.bay' || !shelfy(at(-1, 0))) { rect(g, x, y, 2, TILE, '#2a180c'); rect(g, x + 1, y, 1, TILE, '#6a4628') }
      if (!shelfy(at(1, 0))) { rect(g, x + TILE - 2, y, 2, TILE, '#2a180c'); rect(g, x + TILE - 2, y, 1, TILE, '#6a4628') }
      // the bay's name on a brass plate along its middle shelf
      if (art === 'shelf.plaque') { rect(g, x + 3, y + 5, 10, 4, '#6a4a1a'); rect(g, x + 4, y + 6, 8, 2, '#d8b84a'); rect(g, x + 5, y + 7, 6, 0.6, '#6a4a1a') }
      return
    }
    case 'pigeonholes': {
      // Fell's cabinet of pigeonholes, one piece over two tiles: a dark frame, a grid of cubbies with papers in them
      floor(g, x, y, tx, ty)
      const top = at(0, -1) !== 'pigeonholes', foot = at(0, 1) !== 'pigeonholes'
      // (set back against the wall behind it, its left edge a few units in, so Gristle stood beside it, his ear tip
      // out to that side, never reaches its frame)
      rect(g, x + 3, y + (top ? 1 : 0), 12, TILE - (top ? 1 : 0) - (foot ? 1 : 0), '#4a2e1a')
      if (top) rect(g, x + 3, y + 1, 12, 1, '#7a5030')
      for (let j = top ? 3 : 1; j < TILE - (foot ? 3 : 1); j += 4) for (let i = 0; i < 3; i++) {
        rect(g, x + 3.8 + i * 3.7, y + j, 3.2, 3, '#22140a')
        if (hash(tx * 3 + i, ty * 4 + j, 2) > 0.3) rect(g, x + 4.1 + i * 3.7, y + j + 1, 2.6, 2, hash(tx + i, j, 4) > 0.5 ? '#e8e2d2' : '#d0c4a6')
      }
      if (foot) { rect(g, x + 3, y + 13, 12, 2, '#3a2416'); dith(g, x + 3, y + 15, 12, 1, '#0a0604', 0.5) }
      return
    }
    case 'strongbox': {
      floor(g, x, y, tx, ty)
      dith(g, x + 2, y + 13, 13, 2, '#0a0604', 0.5)
      rect(g, x + 2, y + 4, 12, 10, '#3a3a42'); rect(g, x + 2, y + 4, 12, 1, '#6a6a72')
      rect(g, x + 2, y + 7, 12, 1, '#1e1e24'); rect(g, x + 7, y + 8, 2, 3, '#c9a86a')
      return
    }
    case 'ditch': {
      // the bottom of the hill: wet stones, mud, a trickle running through to the river
      const top = tileAt(map, tx, ty - 1)?.art !== 'ditch', foot = tileAt(map, tx, ty + 1)?.art !== 'ditch'
      rect(g, x, y, TILE, TILE, '#4e3e2c')
      dith(g, x, y, TILE, TILE, '#3a2c1e', 0.4)
      dith(g, x, y, TILE, TILE, '#6a5840', 0.12)
      // the trickle along the bottom of it, wandering, with the light on it
      if (foot) for (let i = 0; i < TILE; i++) {
        const wy = y + 8 + Math.round(Math.sin((tx * TILE + i) / 5) * 1.5)
        rect(g, x + i, wy, 1, 3, '#2e4a66'); if ((tx * TILE + i) % 5 < 2) rect(g, x + i, wy, 1, 1, '#8ab8d8')
      }
      // stones, round, wet on top, sat in the mud
      for (let k = 0; k < 3; k++) {
        const sx = x + 2 + Math.floor(hash(tx, ty, k) * 11), sy = y + (foot ? 2 : 3) + Math.floor(hash(tx, ty, k + 4) * (foot ? 5 : 10))
        const r2 = 1.4 + hash(tx, ty, k + 9) * 1.2
        oval(g, sx, sy + 0.8, r2 + 0.3, r2 * 0.7, '#2a2016')
        oval(g, sx, sy, r2, r2 * 0.7, ['#7a7a76', '#8a8682', '#6a6864'][k] ?? '#7a7a76')
        oval(g, sx - 0.5, sy - 0.4, r2 * 0.45, r2 * 0.3, '#b4b4ae')
      }
      // the banks: the grass's edge falling into it, with a lip of dark earth
      if (top) { dith(g, x, y, TILE, 4, '#5b8a3c', 0.6); rect(g, x, y + 3, TILE, 1, '#2e2216') }
      if (foot) { rect(g, x, y + 13, TILE, 1, '#2e2216'); dith(g, x, y + 13, TILE, 3, '#5b8a3c', 0.6) }
      return
    }
    default:
      rect(g, x, y, TILE, TILE, '#ff00ff')
  }
}

/** Draws a whole map once onto its own canvas, `s` art pixels to the unit (the game's 1.5 unless asked); the bike and other wide things go on top. */
export function drawMap(map: GameMap, s = GRID_S): HTMLCanvasElement {
  const p = mapPainter(map, s)
  while (!p.step(Infinity));
  return p.canvas
}

/**
 * (Chapter 8 round 7) One tile's picture as `art` would paint it at (tx, ty) on `map`, a tile's worth of canvas: for
 * ground a prop lies over that the map's own picture doesn't know about (the salt under Ivo's bare trestle), drawn on the
 * ground under the night's light so its dither and crust match the tiles round it.
 */
export function tileOnly(map: GameMap, art: string, tx: number, ty: number, s = GRID_S): HTMLCanvasElement {
  return atScale(s, () => {
    const c = document.createElement('canvas')
    c.width = TP
    c.height = TP
    const g = c.getContext('2d')!
    g.imageSmoothingEnabled = false
    paintTile(g, art, 0, 0, tx, ty, map)
    return c
  })
}

/** Runs `f` with the grid at `s` art pixels to the unit, putting it back after. */
function atScale<T>(s: number, f: () => T): T {
  const was = S
  S = s
  TP = TILE * s
  try {
    return withGrid(s, f)
  } finally {
    S = was
    TP = TILE * was
  }
}

/**
 * A map's picture painted a few rows at a time (`step`, true once it's whole), in the same order as all at once, so the
 * picture is the same: for painting the next map over the frames before it's needed (film round 11: the yard's first
 * frame after the night's film took 70 ms painting it). Each step paints at the painter's own scale.
 */
export function mapPainter(map: GameMap, s = GRID_S): { canvas: HTMLCanvasElement; step: (rows: number) => boolean } {
  const inner = atScale(s, () => rowPainter(map))
  return { canvas: inner.canvas, step: (rows) => atScale(s, () => inner.step(rows)) }
}

function rowPainter(map: GameMap): { canvas: HTMLCanvasElement; step: (rows: number) => boolean } {
  const { w, h } = mapSize(map)
  const c = document.createElement('canvas')
  c.width = w * TP
  c.height = h * TP
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  let row = 0
  const heath = map.id.startsWith('heath.')
  const step = (rows: number): boolean => {
    HEATH = heath
    try { return paintRows(rows) } finally { HEATH = false }
  }
  const paintRows = (rows: number): boolean => {
    if (row > h) return true
    for (let n = 0; n < rows && row < h; n++, row++) for (let tx = 0; tx < w; tx++) {
      const t = tileAt(map, tx, row)
      paintTile(g, t?.art ?? 'grass', tx * TILE, row * TILE, tx, row, map)
    }
    if (row < h) return false
    // (Chapter 7 round 1) what spills over a tile's edge onto the next, painted over the lot: the oaks' round crowns
    // bulging out over open ground (with their shade on it), and a fallen branch's leaves over the way east of it
    const art = (tx: number, ty: number) => tileAt(map, tx, ty)?.art
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
      const x = tx * TILE, y = ty * TILE
      // (round 2) an oak on its own stands taller than a rider: a crown wider than its tile, up over the tile above
      const lone = art(tx, ty) === 'oak' && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => art(tx + (dx ?? 0), ty + (dy ?? 0)) === 'oak')
      if (lone) {
        const k = Math.floor(hash(tx, ty, 9) * 1000)
        dith(g, x - 2, y + 9, TILE + 6, 6, '#0a140a', 0.45)
        rect(g, x + 6 + (k % 3), y + 6, 4, 10, '#3e2a1a'); rect(g, x + 6 + (k % 3), y + 6, 1, 10, '#5a3e26')
        oval(g, x + 8, y + 1, 11, 9, '#142a12')
        oval(g, x + 8, y, 10, 8, '#1c3418')
        oval(g, x + 4, y - 3, 5, 4, '#26441e'); oval(g, x + 12, y + 2, 5, 4, '#26441e'); oval(g, x + 8, y - 6, 4, 3, '#26441e')
        dith(g, x + 1, y - 6, 8, 4, '#3a6030', 0.4)
        for (let i = 0; i < 5; i++) oval(g, x - 1 + i * 4.5, y + 7 + (i % 2), 2.4, 1.8, '#1c3418')
        continue
      }
      if (art(tx, ty) === 'oak') {
        const k = Math.floor(hash(tx, ty, 9) * 1000)
        if (art(tx + 1, ty) !== 'oak' && tx + 1 < w) {
          dith(g, x + TILE, y + 3, 3, 12, '#0a140a', 0.4)
          oval(g, x + TILE - 1, y + 4 + (k % 3), 3.2, 3.4, '#1c3418'); oval(g, x + TILE - 1, y + 11, 2.8, 3, '#1c3418')
          px(g, x + TILE - 1, y + 3 + (k % 3), '#3a6030')
        }
        if (art(tx - 1, ty) !== 'oak' && tx > 0) {
          oval(g, x + 1, y + 5 + (k % 2), 3, 3.4, '#1c3418'); oval(g, x + 1, y + 11, 2.6, 2.8, '#1c3418'); px(g, x, y + 4, '#2e4e26')
        }
        if (art(tx, ty - 1) !== 'oak' && ty > 0) {
          oval(g, x + 4 + (k % 3), y + 1, 3.4, 2.8, '#1c3418'); oval(g, x + 12, y + 1, 3, 2.4, '#1c3418'); px(g, x + 4 + (k % 3), y - 1, '#3a6030')
        }
      }
      if (art(tx, ty) === 'branch' && (art(tx, ty - 1) === 'branch' || art(tx, ty + 1) === 'branch')) {
        oval(g, x + 13, y + 4 + (ty % 2) * 6, 3.6, 3, '#2e5a24'); oval(g, x + 17, y + 7 + (ty % 2) * 3, 3, 2.4, '#3e7a30')
        px(g, x + 12, y + 3 + (ty % 2) * 6, '#5a9a44'); px(g, x + 18, y + 6 + (ty % 2) * 3, '#5a9a44')
      }
    }
    // (Chapter 8 round 1) the rack's bikes, all the same Warden blue, one standing in it per tile, side on, left to right
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++)
      if (tileAt(map, tx, ty)?.art === 'bikerack') {
        const x0 = tx * TILE - 10
        dith(g, x0 + 10, ty * TILE + 13, 18, 3, '#0a140a', 0.4)
        g.drawImage(bike({ frame: '#2a5080', dark: '#1e3a60', light: '#d8b84a', crate: false }), at(x0), at(ty * TILE - 8))
      }
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++)
      // the bike leans on two tiles, both in the way; it's drawn once, from the left one
      if (tileAt(map, tx, ty)?.art === 'bike' && tileAt(map, tx - 1, ty)?.art !== 'bike') {
        const wide = tileAt(map, tx + 1, ty)?.art === 'bike'
        const x0 = wide ? tx * TILE - 2 : tx * TILE - 10
        dith(g, x0 + 4, ty * TILE + 13, 28, 3, '#0a140a', 0.5)
        g.drawImage(bike(), at(x0), at(ty * TILE - 8))
      }
    row = h + 1
    return true
  }
  return { canvas: c, step }
}
