import * as THREE from 'three'
import { ANIMALS, type Animal } from './animal-shapes'
import { fernhallowCourt, fernhallowWard, gate } from './fernhallow'
import { figure } from './folk'
import { harbor } from './longships'
import { Mason, type Flag } from './masonry'
import { beaconTower, oldGate } from './ruins'
import { seaArch, stackAt } from './stacks'
import { cityWall, fronts, rowsBehind, streetLife } from './street'
import { wrackspire, wrackspireBridge } from './wrackspire'
import { courtLife, wardLife } from './yards'

// The coast's big shapes by name, so they can be made on a thread of their own
// (shapes-worker.ts): a castle or a herd of elk takes longer than a frame.

export interface Shape {
  pieces: THREE.BufferGeometry[]
  flags: Flag[]
}

const built = (m: Mason, cellM?: number): Shape => ({ pieces: m.pieces(cellM), flags: m.flags })
const plain = (g: THREE.BufferGeometry): Shape => ({ pieces: [g], flags: [] })
const animals = Object.fromEntries((Object.keys(ANIMALS) as Animal[]).map((k) => [k, (i: number) => plain(ANIMALS[k](i))])) as Record<Animal, (i: number) => Shape>

export const SHAPES = {
  ...animals,
  stack: (i: number) => plain(stackAt(i)),
  arch: (span: number, h: number, r: number) => plain(seaArch(span, h, r, 4)),
  wrackspire: () => built(wrackspire()),
  wrackspireBridge: () => built(wrackspireBridge()),
  oldGate: () => built(oldGate()),
  beacon: () => built(beaconTower()),
  harbor: () => built(harbor()),
  fernhallowWard: () => built(wardLife(fernhallowWard(new Mason()))),
  fernhallowCourt: () => built(courtLife(fernhallowCourt(new Mason()))),
  cityWall: () => built(cityWall(new Mason()), 220),
  cityGate: (h: number, foot: number, seed: number) => {
    const m = new Mason()
    gate(m, 0, seed, { h, foot, lit: 0.7 })
    return built(m)
  },
  /** A length of the old city's street: its houses in full or from a way off, what's over it, and the rows behind. */
  fronts: (length: number, full: number) => built(fronts(new Mason(), length, full), 120),
  streetLife: (length: number) => built(streetLife(new Mason(), length), 200),
  rowsBehind: (length: number) => built(rowsBehind(new Mason(), length), 150),
  figure: (which: number) => built(figure(which)),
} satisfies Record<string, (...n: number[]) => Shape>
export type ShapeName = keyof typeof SHAPES

export interface ShapeAsk {
  id: number
  name: ShapeName
  args: readonly number[]
}

type Numbers = Float32Array | Int8Array | Uint8Array | Uint16Array | Uint32Array
interface PackedPiece {
  parts: { name: string; array: Numbers; size: number; share: boolean }[]
  index: Numbers | null
  round: [number, number, number, number]
}
export interface PackedShape {
  id: number
  pieces: PackedPiece[]
  flags: Flag[]
}

export const make = (name: ShapeName, args: readonly number[]): Shape => (SHAPES[name] as (...n: number[]) => Shape)(...args)

export function pack({ id, name, args }: ShapeAsk): { packed: PackedShape; handOver: Transferable[] } {
  const made = make(name, args)
  const handOver: Transferable[] = []
  const pieces = made.pieces.map((g): PackedPiece => {
    if (!g.boundingSphere) g.computeBoundingSphere()
    const { center: c, radius } = g.boundingSphere!
    const parts = Object.entries(g.attributes).map(([n, a]) => {
      const array = a.array as Numbers
      handOver.push(array.buffer)
      return { name: n, array, size: a.itemSize, share: a.normalized }
    })
    const index = (g.index?.array as Numbers | undefined) ?? null
    if (index) handOver.push(index.buffer)
    return { parts, index, round: [c.x, c.y, c.z, radius] }
  })
  return { packed: { id, pieces, flags: made.flags }, handOver }
}

export function unpack(p: PackedShape): Shape {
  return {
    flags: p.flags,
    pieces: p.pieces.map(({ parts, index, round }) => {
      const g = new THREE.BufferGeometry()
      for (const a of parts) g.setAttribute(a.name, new THREE.BufferAttribute(a.array, a.size, a.share))
      if (index) g.setIndex(new THREE.BufferAttribute(index, 1))
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(round[0], round[1], round[2]), round[3])
      return g
    }),
  }
}
