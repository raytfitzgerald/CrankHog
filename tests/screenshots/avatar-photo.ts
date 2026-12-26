import { deflateSync } from 'node:zlib'
import type { Pose } from '../../src/core/avatar/animate'
import { cardLook, readAvatar } from '../../src/core/avatar/card'
import { AVATAR_W, drawFigure } from '../../src/core/avatar/figure'
import { BRAND_COLORS } from '../../src/shared/brand'

// A made-up rider's head and shoulders in their avatar's pixels, as a PNG data URL for their profile photo, so a seeded
// friend's round face (RiderFace) is a face rather than a pair of initials, as a real rider's photo would be.

const SIZE = 40
const SCALE = 3
const STILL: Pose = { lift: 0, breath: 0, sway: 0, look: 0, lookDown: false, eyes: 'open', mouth: 'smile', armL: 'down', armR: 'down', turn: 1, slump: false, swing: 0, spin: 0 }
// where figure.ts stands the figure (its GROUND and CX), and the crop drawCoachPortrait takes
const GROUND = 113
const CX = 80

export function avatarPhoto(raw: unknown, background = '#dbe6fb'): string {
  const look = cardLook(readAvatar(raw), BRAND_COLORS.stayer)
  const figure = drawFigure(look, STILL, GROUND)
  const x0 = CX - SIZE / 2
  const y0 = GROUND - 80
  const bg = [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16)) as [number, number, number]
  const side = SIZE * SCALE
  const rows: Buffer[] = []
  for (let y = 0; y < side; y++) {
    const row = Buffer.alloc(1 + side * 3)
    for (let x = 0; x < side; x++) {
      const p = figure.px[(y0 + Math.floor(y / SCALE)) * AVATAR_W + x0 + Math.floor(x / SCALE)] ?? 0
      // little-endian RGBA, laid over the background
      const a = (p >>> 24) / 255
      for (let c = 0; c < 3; c++) row[1 + x * 3 + c] = Math.round((((p >>> (8 * c)) & 255) * a) + bg[c]! * (1 - a))
    }
    rows.push(row)
  }
  return `data:image/png;base64,${png(side, side, Buffer.concat(rows)).toString('base64')}`
}

function png(w: number, h: number, raw: Buffer): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0)
  return Buffer.concat([head, data, crc])
}

const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buf: Buffer): number {
  let c = 0xffffffff
  for (const b of buf) c = TABLE[(c ^ b) & 255]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
