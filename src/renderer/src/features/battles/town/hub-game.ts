// The town, walked: the rider on the grid, the trainers wandering, doors into the gyms, the Pen and the hall. Drawn at
// pokeHog's tiles and its cast's drawing, closer up and finer than the story's 480 x 270 (TOWN_S), but its own little
// loop: no story, no scripts. Talking
// to someone, or looking at something, hands the page what to do (`onAction`); the page puts the bout or the panel up
// and holds the town still meanwhile.
import { DIRS, TILE, type Dir } from '@core/world/types'
import { mapSize } from '@core/world/map'
import { advance, free, isWalking, position, standing, tryStep, type Walker } from '@core/world/move'
import { doorAt, facing, HUB, HUB_START, inGrass, type HubAction, type HubPerson, type HubPlace } from '@core/battles/hub/town'
import { drawMap } from '../../world-art/tiles'
import { sprite, withGrid, type SpriteDir } from '../../world-art/cast'
import type { Look } from '@core/wardrobe/look'
import { avatarSprite } from './avatar-sprite'
import { LOOKS } from './looks'

/**
 * Art pixels to the world's unit in the town: finer than the story's 1.5, so the riders get the avatar's own pixels
 * (a rider stands about as tall as the town's people, drawn at this size), and closer, 16 tiles across rather than 20.
 */
export const TOWN_S = 2.5
const S = TOWN_S
const TP = TILE * S
/** The town's picture, art px: 16 by 9 tiles. */
const W = 640
const H = 360
const DIR_INDEX: Record<Dir, SpriteDir> = { down: 0, left: 1, up: 2, right: 1 }
const KEYS: Record<string, Dir | 'act'> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
  W: 'up',
  S: 'down',
  A: 'left',
  D: 'right',
  Enter: 'act',
  ' ': 'act',
  z: 'act',
  Z: 'act',
}

export interface HubTalk {
  readonly name: string
  readonly says: string
  readonly action?: HubAction
}

/** Where the rider is: kept between visits, so the town opens where they left it. */
export interface HubSpot {
  readonly map: string
  readonly x: number
  readonly y: number
  readonly dir: Dir
}

interface Actor {
  readonly p: HubPerson
  w: Walker
  next: number
}

export class HubGame {
  private readonly ctx: CanvasRenderingContext2D
  private place: HubPlace
  private me: Walker
  private actors: Actor[] = []
  /** People who come and go, by map: friends in the live hall. */
  private guests = new Map<string, readonly HubPerson[]>()
  private readonly held = new Set<Dir>()
  private order: Dir[] = []
  private readonly maps = new Map<string, HTMLCanvasElement>()
  private readonly sprites = new Map<string, HTMLCanvasElement>()
  /** Riders drawn as their own avatars: 'you', and friends by their person id (friend:<user id>). */
  private readonly looks = new Map<string, Look>()
  private paused = false
  private stopped = false
  private last = 0
  private time = 0
  private fade = 0
  private raf = 0

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onTalk: (t: HubTalk) => void,
    private readonly onPlace?: (mapId: string, name: string) => void,
    private readonly opts: { start?: HubSpot; onStep?: (mapId: string, x: number, y: number, grass: boolean) => void } = {},
  ) {
    canvas.width = W
    canvas.height = H
    this.ctx = canvas.getContext('2d')!
    this.ctx.imageSmoothingEnabled = false
    const from = opts.start && HUB[opts.start.map] ? opts.start : HUB_START
    this.place = HUB[from.map]!
    this.me = standing(from.x, from.y, from.dir)
    this.enter(from.map, from.x, from.y, from.dir)
    window.addEventListener('keydown', this.down)
    window.addEventListener('keyup', this.up)
    this.raf = requestAnimationFrame(this.frame)
  }

  destroy(): void {
    this.stopped = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('keydown', this.down)
    window.removeEventListener('keyup', this.up)
  }

  /**
   * Sets who else is standing on a map (friends in the live hall). Those already there stay where they are; anyone
   * new appears on their spot, unless the rider is standing on it, when they come at the next change.
   */
  setGuests(mapId: string, people: readonly HubPerson[]): void {
    this.guests.set(mapId, people)
    if (this.place.map.id !== mapId) return
    const fixed = this.actors.filter((a) => !a.p.id.startsWith('friend:'))
    const kept = people.flatMap((p) => {
      const had = this.actors.find((a) => a.p.id === p.id)
      if (had) return [{ ...had, p }]
      const mine = (this.me.x === p.x && this.me.y === p.y) || (isWalking(this.me) && this.me.fromX === p.x && this.me.fromY === p.y)
      return mine ? [] : [{ p, w: standing(p.x, p.y, p.dir), next: 3 }]
    })
    this.actors = [...fixed, ...kept]
  }

  /** Draws `key` ('you', or a friend's person id) as their own avatar in `look`; null goes back to the town's look. */
  setLook(key: string, look: Look | null): void {
    if (look) this.looks.set(key, look)
    else this.looks.delete(key)
    for (const k of [...this.sprites.keys()]) if (k.startsWith(`${key}|`)) this.sprites.delete(k)
  }

  /** Where the rider stands now. */
  where(): HubSpot {
    return { map: this.place.map.id, x: this.me.x, y: this.me.y, dir: this.me.dir }
  }

  /** Puts the rider somewhere else in the world (the map's Ride there), through black. */
  warp(to: HubSpot): void {
    if (HUB[to.map]) this.enter(to.map, to.x, to.y, to.dir)
  }

  /** Holds the town still (a bout or a panel up), or lets it go. */
  pause(on: boolean): void {
    this.paused = on
    this.held.clear()
    this.order = []
  }

  /** The on-screen pad: a direction held or let go, or the action button. */
  press(k: Dir | 'act', down: boolean): void {
    if (this.paused) return
    if (k === 'act') {
      if (down) this.act()
      return
    }
    if (down) {
      this.held.add(k)
      this.order = [k, ...this.order.filter((d) => d !== k)]
    } else {
      this.held.delete(k)
      this.order = this.order.filter((d) => d !== k)
    }
  }

  private readonly down = (e: KeyboardEvent) => {
    const k = KEYS[e.key]
    if (!k || this.paused || isTyping(e)) return
    e.preventDefault()
    if (e.repeat && k === 'act') return
    this.press(k, true)
  }
  private readonly up = (e: KeyboardEvent) => {
    const k = KEYS[e.key]
    if (!k || k === 'act') return
    this.held.delete(k)
    this.order = this.order.filter((d) => d !== k)
  }

  private enter(mapId: string, x: number, y: number, dir: Dir): void {
    const place = HUB[mapId]
    if (!place) return
    this.place = place
    this.me = standing(x, y, dir)
    // the map's own people, and whoever is a guest there now (friends in the hall)
    this.actors = [...place.people, ...(this.guests.get(mapId) ?? [])]
      .filter((p) => p.x !== x || p.y !== y)
      .map((p, i) => ({
        p,
        w: standing(p.x, p.y, p.dir),
        next: 2 + i * 0.7,
      }))
    this.fade = 1
    this.onPlace?.(place.map.id, place.map.name)
  }

  private taken = (x: number, y: number): boolean =>
    this.actors.some((a) => (a.w.x === x && a.w.y === y) || (isWalking(a.w) && a.w.fromX === x && a.w.fromY === y))

  private act(): void {
    if (isWalking(this.me)) return
    // guests aren't in the place's own list: talk to whoever is standing there
    const got = facing(
      { ...this.place, people: this.actors.map((q) => q.p) },
      this.me.x,
      this.me.y,
      this.me.dir,
      this.actors.map((a) => ({ id: a.p.id, x: a.w.x, y: a.w.y })),
    )
    if (got.person) {
      const a = this.actors.find((q) => q.p.id === got.person!.id)
      if (a) a.w = { ...a.w, dir: opposite(this.me.dir) }
      this.onTalk({
        name: got.person.name,
        says: got.person.says,
        action: got.person.action,
      })
    } else if (got.thing) this.onTalk({ name: '', says: got.thing.says, action: got.thing.action })
  }

  private readonly frame = (now: number) => {
    if (this.stopped) return
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0
    this.last = now
    this.time += dt
    if (!this.paused) this.step(dt)
    this.draw()
    this.raf = requestAnimationFrame(this.frame)
  }

  private step(dt: number): void {
    this.fade = Math.max(0, this.fade - dt * 3)
    const wasWalking = isWalking(this.me)
    this.me = advance(this.me, dt)
    if (wasWalking && !isWalking(this.me)) {
      const door = doorAt(this.place, this.me.x, this.me.y)
      if (door) {
        this.enter(door.to.map, door.to.x, door.to.y, door.to.dir)
        return
      }
      this.opts.onStep?.(this.place.map.id, this.me.x, this.me.y, inGrass(this.place, this.me.x, this.me.y))
      // a step can open something (a pet out of the grass): stop here if it did
      if (this.paused) return
    }
    const dir = this.order[0]
    if (dir && !isWalking(this.me)) this.me = tryStep(this.me, dir, this.place.map, this.taken, !wasWalking)
    // the people wander a little round home
    for (const a of this.actors) {
      a.w = advance(a.w, dt, 2)
      a.next -= dt
      if (a.next > 0 || isWalking(a.w) || !a.p.wander) continue
      // nobody wanders off while you're walking up to them
      if (Math.abs(a.w.x - this.me.x) + Math.abs(a.w.y - this.me.y) <= 3) continue
      a.next = 1.5 + Math.random() * 3
      const d = DIRS[Math.floor(Math.random() * 4)]!
      const [nx, ny] = [a.w.x + (d === 'right' ? 1 : d === 'left' ? -1 : 0), a.w.y + (d === 'down' ? 1 : d === 'up' ? -1 : 0)]
      const home = Math.abs(nx - a.p.x) <= a.p.wander && Math.abs(ny - a.p.y) <= a.p.wander
      const meThere = (x: number, y: number) => (this.me.x === x && this.me.y === y) || (isWalking(this.me) && this.me.fromX === x && this.me.fromY === y)
      const others = (x: number, y: number) => meThere(x, y) || this.actors.some((o) => o !== a && o.w.x === x && o.w.y === y)
      if (home && free(this.place.map, nx, ny, others) && !doorAt(this.place, nx, ny)) a.w = tryStep(a.w, d, this.place.map, others, false)
      else a.w = { ...a.w, dir: d }
    }
  }

  private spriteFor(who: string, dir: Dir, frame: number, id = who): HTMLCanvasElement {
    const look = this.looks.get(id)
    const key = look ? `${id}|${dir}.${frame}` : `${who}.${dir}.${frame}`
    let s = this.sprites.get(key)
    if (!s && look) {
      s = avatarSprite(look, dir, frame)
      this.sprites.set(key, s)
    }
    if (!s) {
      const base = withGrid(S, () => sprite(LOOKS[who] ?? LOOKS.you!, DIR_INDEX[dir], frame))
      if (dir === 'right') {
        s = document.createElement('canvas')
        s.width = base.width
        s.height = base.height
        const g = s.getContext('2d')!
        g.translate(base.width, 0)
        g.scale(-1, 1)
        g.drawImage(base, 0, 0)
      } else s = base
      this.sprites.set(key, s)
    }
    return s
  }

  private frameOf(w: Walker, seed: number): number {
    if (isWalking(w)) return w.t < 0.5 ? (w.steps % 2 ? 1 : 3) : 0
    return Math.floor(this.time * 2 + seed) % 11 === 0 ? 5 : 0
  }

  private draw(): void {
    const g = this.ctx
    let art = this.maps.get(this.place.map.id)
    if (!art) {
      art = drawMap(this.place.map, S)
      this.maps.set(this.place.map.id, art)
    }
    const { w, h } = mapSize(this.place.map)
    const p = position(this.me)
    const camX = w * TP <= W ? (w * TP - W) / 2 : Math.max(0, Math.min(w * TP - W, p.x * TP + TP / 2 - W / 2))
    const camY = h * TP <= H ? (h * TP - H) / 2 : Math.max(0, Math.min(h * TP - H, p.y * TP + TP / 2 - H / 2))
    const ox = Math.round(-camX)
    const oy = Math.round(-camY)
    g.fillStyle = this.place.map.indoors ? '#0b0d14' : '#1e3a1e'
    g.fillRect(0, 0, W, H)
    g.drawImage(art, ox, oy)
    const who: { y: number; draw: () => void }[] = []
    const put = (look: string, wk: Walker, seed: number, name?: string, id = look) => {
      const pos = position(wk)
      const s = this.spriteFor(look, wk.dir, this.frameOf(wk, seed), id)
      const x = Math.round(ox + pos.x * TP + TP / 2 - s.width / 2)
      const y = Math.round(oy + pos.y * TP + TP - s.height + 1)
      who.push({
        y: pos.y,
        draw: () => {
          g.fillStyle = 'rgba(10,20,10,.3)'
          g.beginPath()
          g.ellipse(x + s.width / 2, y + s.height - 3, 14, 4, 0, 0, 7)
          g.fill()
          g.drawImage(s, x, y)
          // in long grass, the blades come up over their feet
          const tx = Math.round(pos.x)
          const ty = Math.round(pos.y)
          if (inGrass(this.place, tx, ty)) {
            const cut = Math.round(TP * 0.45)
            g.drawImage(art!, tx * TP, ty * TP + cut, TP, TP - cut, ox + tx * TP, oy + ty * TP + cut, TP, TP - cut)
          }
          // names only for whoever's near and in the picture, as a game would
          const near = Math.abs(pos.x - p.x) <= 4 && Math.abs(pos.y - p.y) <= 3
          if (name && near && y >= 18 && y + s.height <= H + 4) label(g, name, x + s.width / 2, y - 3)
        },
      })
    }
    this.actors.forEach((a, i) => put(a.p.who, a.w, i * 3.1, a.p.name, a.p.id))
    put('you', this.me, 0)
    who.sort((a, b) => a.y - b.y).forEach((q) => q.draw())
    if (this.fade > 0) {
      g.fillStyle = `rgba(0,0,0,${this.fade})`
      g.fillRect(0, 0, W, H)
    }
  }
}

function label(g: CanvasRenderingContext2D, text: string, cx: number, top: number): void {
  const y = top
  g.font = '700 13px Saira, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'bottom'
  const w = g.measureText(text).width + 8
  g.fillStyle = 'rgba(5,7,15,.6)'
  g.fillRect(Math.round(cx - w / 2), y - 15, Math.round(w), 15)
  g.fillStyle = '#eff4fa'
  g.fillText(text, cx, y - 1)
  g.textAlign = 'left'
}

const opposite = (d: Dir): Dir => (d === 'up' ? 'down' : d === 'down' ? 'up' : d === 'left' ? 'right' : 'left')
const isTyping = (e: KeyboardEvent): boolean => {
  const t = e.target as HTMLElement | null
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
}
