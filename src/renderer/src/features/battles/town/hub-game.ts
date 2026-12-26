// The town, walked: the rider on the grid, the trainers wandering, doors into the gyms, the Pen and the hall. Drawn at
// pokeHog's tiles and its cast's drawing, closer up and finer than the story's 480 x 270 (TOWN_S), but its own little
// loop: no story, no scripts. Talking
// to someone, or looking at something, hands the page what to do (`onAction`); the page puts the bout or the panel up
// and holds the town still meanwhile.
import { DIRS, STEP, TILE, type Dir } from '@core/world/types'
import { mapSize } from '@core/world/map'
import { advance, free, isWalking, position, standing, tryStep, type Walker } from '@core/world/move'
import { ROAM_JUMP_TILES, stepToward } from '@core/battles/hub/roam'
import { feelOf } from '@core/battles/hub/feel'
import type { Habitat } from '@core/battles/habitats'
import { mayWander } from '@core/battles/hub/keep-clear'
import { doorAt, facing, HUB, hideAt, safeStart, inGrass, keepClearOf, type HubAction, type HubPerson, type HubPlace } from '@core/battles/hub/town'
import { drawMap } from '../../world-art/tiles'
import { sprite, withGrid, type SpriteDir } from '../../world-art/cast'
import type { Look } from '@core/wardrobe/look'
import { avatarSprite } from './avatar-sprite'
import { LOOKS } from './looks'
import { drawAir } from './air'
import { drawLandmark } from './landmarks'
import { NO_LANDMARK_STATE, type LandmarkState } from '@core/battles/hub/quests'
import { drawBuildings } from './buildings'
import { drawDressing } from './dressing'
import { drawInside } from './inside'
import { drawProp, propFoot } from './props'
import { petCanvas } from './pet-picture'
import { propsOf } from '@core/battles/hub/props'
import { shutBy, type After } from '@core/battles/hub/kit'
import { landmarksOf } from '@core/battles/hub/landmarks'
import { appDialogOpen } from './game-keys'

/**
 * Art pixels to the world's unit in the town: finer than the story's 1.5, so the riders get the avatar's own pixels
 * (a rider stands about as tall as the town's people, drawn at this size), and closer, 16 tiles across rather than 20.
 */
export const TOWN_S = 2.5
const S = TOWN_S
const TP = TILE * S
/** A Hoggeymon out in the paddock is a guest whose look is `pet:<kind>`, drawn from its fight drawing. */
const PET_WHO = 'pet:'
/** Guests come and go with setGuests: friends out in the town, and the Hoggeymon in the paddock. */
const isGuest = (id: string): boolean => id.startsWith('friend:') || id.startsWith(PET_WHO)
/** Another rider out in the town. */
const isRider = (id: string): boolean => id.startsWith('friend:')
/**
 * Whether someone standing on a tile stops a walker getting onto it. Riders walk through each other everywhere (the
 * rider and friends alike), so another rider standing in a doorway can never shut anyone in; everyone else is solid.
 */
export const stopsWalker = (walkerIsRider: boolean, standerId: string): boolean => !(walkerIsRider && isRider(standerId))

const ASLEEP = ':asleep'
/** How long a direction is held before it walks through a rider standing in the way, seconds. */
const HOLD_THROUGH_S = 0.35
/**
 * A Hoggeymon's sprite: its drawing a tile and a quarter across, facing the way it walks, hopping as it steps. One
 * asleep (`<kind>:asleep`) lies down instead: eyes shut, flattened onto the ground, a little wider, never hopping.
 */
function petSprite(who: string, dir: Dir, frame: number): HTMLCanvasElement {
  const asleep = who.endsWith(ASLEEP)
  const kind = asleep ? who.slice(0, -ASLEEP.length) : who
  const px = Math.round(TP * 1.25)
  const c = document.createElement('canvas')
  c.width = px
  c.height = px + 4
  const art = petCanvas(kind, 96, asleep)
  const g = c.getContext('2d')
  if (!art || !g) return c
  g.imageSmoothingEnabled = false
  if (dir === 'left') {
    g.translate(px, 0)
    g.scale(-1, 1)
  }
  if (asleep) {
    const w = Math.round(px * 1.0)
    const h = Math.round(px * 0.62)
    g.drawImage(art, (px - w) / 2, px + 4 - h - 1, w, h)
    return c
  }
  const hop = frame === 1 || frame === 3 ? 0 : 4
  g.drawImage(art, 0, hop, px, px)
  return c
}

/** Z's drifting up from a sleeper's head, one after another; still, two of them, under Reduce Motion. */
function drawSnore(g: CanvasRenderingContext2D, x: number, y: number, t: number, still: boolean): void {
  g.save()
  g.font = '700 11px Saira, sans-serif'
  g.textAlign = 'center'
  g.lineWidth = 3
  g.strokeStyle = '#0b0d14'
  g.fillStyle = '#f4f1e6'
  const zs = still ? [0.35, 0.75] : [0, 1, 2].map((i) => (t / 2.4 + i / 3) % 1)
  for (const u of zs) {
    const size = 8 + u * 6
    g.font = `700 ${Math.round(size)}px Saira, sans-serif`
    g.globalAlpha = still ? 1 : Math.min(1, (1 - u) * 2.5, u * 6)
    const zx = x + u * 12 + Math.sin(u * 6) * 2
    const zy = y - u * 22
    g.strokeText('z', zx, zy)
    g.fillText('z', zx, zy)
  }
  g.restore()
}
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
  /** What they say instead once a quest has put the town right. */
  readonly after?: After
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
  /** People who come and go, by map: friends out in the town and in the live hall. */
  private guests = new Map<string, readonly HubPerson[]>()
  private readonly held = new Set<Dir>()
  private order: Dir[] = []
  /** When the newest direction went down (game time): a tap toward a rider faces them, a hold walks on through. */
  private pressedAt = 0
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
    private readonly opts: {
      start?: HubSpot
      onStep?: (mapId: string, x: number, y: number, hide: Habitat | null) => void
      /** Whether a road guard's door is open to the rider yet. */
      gateOpen?: (trainerId: string) => boolean
      /** Reduce Motion: what's in the air holds still. */
      still?: boolean
    } = {},
  ) {
    canvas.width = W
    canvas.height = H
    this.ctx = canvas.getContext('2d')!
    this.ctx.imageSmoothingEnabled = false
    const from = safeStart(opts.start)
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
   * Sets who else is out on each map: friends wherever they are in the town, and in the live hall. Those already on
   * this map walk to where they are now (or jump there from far off); anyone new appears where they stand, unless the
   * rider is standing there, when they come at the next change.
   */
  setGuests(byMap: ReadonlyMap<string, readonly HubPerson[]>): void {
    this.guests = new Map(byMap)
    const people = byMap.get(this.place.map.id) ?? []
    const fixed = this.actors.filter((a) => !isGuest(a.p.id))
    const kept = people.flatMap((p) => {
      const had = this.actors.find((a) => a.p.id === p.id)
      if (had) {
        const far = Math.abs(had.w.x - p.x) + Math.abs(had.w.y - p.y) > ROAM_JUMP_TILES
        // a Hoggeymon in the paddock given a new spot (the team came in after the pen, or changed) goes straight to it:
        // its old place may be the new spot of another, and it couldn't wander that far home
        const moved = p.id.startsWith(PET_WHO) && (had.p.x !== p.x || had.p.y !== p.y)
        return [{ ...had, p, w: (far || moved) && (isRider(p.id) || !this.mine(p.x, p.y)) ? standing(p.x, p.y, p.dir) : had.w }]
      }
      // a rider may stand where the rider is (they walk through each other); anyone else comes at the next change
      return this.mine(p.x, p.y) && !isRider(p.id) ? [] : [{ p, w: standing(p.x, p.y, p.dir), next: 3 }]
    })
    this.actors = [...fixed, ...kept]
  }

  private mine(x: number, y: number): boolean {
    return (this.me.x === x && this.me.y === y) || (isWalking(this.me) && this.me.fromX === x && this.me.fromY === y)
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

  /** What side quests have changed about the landmarks (hub/quests.ts): the Quay's lamp, Millbrook's wheel, Saltpan's yacht. */
  private marks: LandmarkState = NO_LANDMARK_STATE
  setLandmarks(marks: LandmarkState): void {
    this.marks = marks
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
      // a key's repeats keep its first press's time, so a held key reads as held
      if (!this.held.has(k)) this.pressedAt = this.time
      this.held.add(k)
      this.order = [k, ...this.order.filter((d) => d !== k)]
    } else {
      this.held.delete(k)
      this.order = this.order.filter((d) => d !== k)
    }
  }

  private readonly down = (e: KeyboardEvent) => {
    const k = KEYS[e.key]
    if (!k || this.paused || isTyping(e) || appDialogOpen()) return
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
    this.actors.some((a) => stopsWalker(true, a.p.id) && ((a.w.x === x && a.w.y === y) || (isWalking(a.w) && a.w.fromX === x && a.w.fromY === y)))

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
        after: got.person.after,
      })
    } else if (got.thing) this.onTalk({ name: '', says: got.thing.says, action: got.thing.action, after: got.thing.after })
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
      const shut = door ? shutBy(door, (id) => this.opts.gateOpen?.(id) ?? true) : undefined
      if (door && shut) {
        // the guard steps in: back a step, and they say their piece
        const [bx, by] = STEP[opposite(this.me.dir)]
        this.me = standing(this.me.x + bx, this.me.y + by, this.me.dir)
        this.order = []
        const a = this.actors.find((q) => q.p.action?.k === 'trainer' && q.p.action.trainerId === shut)
        if (a) {
          const dx = this.me.x - a.w.x
          const dy = this.me.y - a.w.y
          a.w = { ...a.w, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up' }
          this.onTalk({ name: a.p.name, says: a.p.says, action: a.p.action, after: a.p.after })
        }
        return
      }
      if (door) {
        this.enter(door.to.map, door.to.x, door.to.y, door.to.dir)
        return
      }
      this.opts.onStep?.(this.place.map.id, this.me.x, this.me.y, hideAt(this.place, this.me.x, this.me.y))
      // a step can open something (a pet out of the grass): stop here if it did
      if (this.paused) return
    }
    const dir = this.order[0]
    // standing on a door (a guard just beaten in front of it): pressing on through it goes through
    const on = !isWalking(this.me) && dir ? doorAt(this.place, this.me.x, this.me.y) : undefined
    if (on && dir === on.to.dir && !shutBy(on, (id) => this.opts.gateOpen?.(id) ?? true)) {
      this.enter(on.to.map, on.to.x, on.to.y, on.to.dir)
      return
    }
    // another rider just ahead: a tap faces them (to talk), only holding the way walks on through them (the players'
    // test: tapping toward a rider stepped onto them)
    const [ax, ay] = dir ? STEP[dir] : [0, 0]
    const riderAhead = !!dir && !wasWalking && this.actors.some((a) => isRider(a.p.id) && a.w.x === this.me.x + ax && a.w.y === this.me.y + ay)
    if (dir && !isWalking(this.me) && riderAhead && this.time - this.pressedAt < HOLD_THROUGH_S) this.me = { ...this.me, dir }
    else if (dir && !isWalking(this.me)) this.me = tryStep(this.me, dir, this.place.map, this.taken, !wasWalking)
    // the people wander a little round home; friends walk to where they really are
    for (const a of this.actors) {
      a.w = advance(a.w, dt, 2)
      if (a.p.id.startsWith('friend:')) {
        if (isWalking(a.w)) continue
        const d = stepToward(a.w, a.p)
        // riders pass through the rider and each other: only the town's own people stand in their way
        const others = (x: number, y: number) => this.actors.some((o) => o !== a && stopsWalker(true, o.p.id) && o.w.x === x && o.w.y === y)
        if (d) a.w = tryStep(a.w, d, this.place.map, others, false)
        else if (a.w.dir !== a.p.dir) a.w = { ...a.w, dir: a.p.dir }
        continue
      }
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
      // never onto a door, where the rider comes in, or the only way through (keep-clear.ts)
      if (home && free(this.place.map, nx, ny, others) && mayWander(keepClearOf(this.place), nx, ny)) a.w = tryStep(a.w, d, this.place.map, others, false)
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
    if (!s && who.startsWith(PET_WHO)) {
      s = petSprite(who.slice(PET_WHO.length), dir, frame)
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
      // the small things that make it lived in, under the buildings' own roofs and signs
      drawDressing(art.getContext('2d')!, this.place, S)
      // inside, each kind of building as what it is: its floor, walls, furniture and what's on the walls
      drawInside(art.getContext('2d')!, this.place, S)
      // what each building is, plain from outside
      drawBuildings(art.getContext('2d')!, this.place.buildings ?? [], S)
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
    // names already up this frame: one that would sit on another (two riders on a door's tile) goes over it instead
    const names: Box[] = []
    // the paddock is crowded, so only the Hoggeymon nearest you wears its name (within three tiles)
    let nearestPet: string | null = null
    let nearestD = 3
    for (const a of this.actors) {
      if (!a.p.id.startsWith(PET_WHO)) continue
      const q = position(a.w)
      const d = Math.hypot(q.x - p.x, q.y - p.y)
      if (d > nearestD) continue
      nearestD = d
      nearestPet = a.p.id
    }
    const put = (look: string, wk: Walker, seed: number, name?: string, id = look, player?: 'friend' | 'rider') => {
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
          if (look.startsWith(PET_WHO) && look.endsWith(ASLEEP)) drawSnore(g, x + s.width * 0.72, y + s.height * 0.42, this.time + seed, !!this.opts.still)
          // in long grass, the blades come up over their feet
          const tx = Math.round(pos.x)
          const ty = Math.round(pos.y)
          if (inGrass(this.place, tx, ty)) {
            const cut = Math.round(TP * 0.45)
            g.drawImage(art!, tx * TP, ty * TP + cut, TP, TP - cut, ox + tx * TP, oy + ty * TP + cut, TP, TP - cut)
          }
          // other players always wear their names, friends in green; the town's people only when you're near, as a
          // game would; and only inside the picture
          const near = !!player || (id.startsWith(PET_WHO) ? id === nearestPet : Math.abs(pos.x - p.x) <= 4 && Math.abs(pos.y - p.y) <= 3)
          // a name that would go off the top (someone on the top row) goes under their feet instead
          if (name && near && y + s.height <= H + 4) label(g, name, x + s.width / 2, y >= 18 ? y - 3 : y + s.height + 15, player, names, H)
        },
      })
    }
    this.actors.forEach((a, i) =>
      put(a.p.who, a.w, i * 3.1, a.p.name, a.p.id, a.p.id.startsWith('friend:') ? (a.p.friend === false ? 'rider' : 'friend') : undefined),
    )
    put('you', this.me, 0)
    const lt = this.opts.still ? 0 : this.time
    for (const l of landmarksOf(this.place.map.id)) who.push({ y: l.y + l.h - 1, draw: () => drawLandmark(g, l, ox + l.x * TP, oy + l.y * TP, S, lt, this.marks) })
    for (const pr of propsOf(this.place.map.id)) who.push({ y: propFoot(pr), draw: () => drawProp(g, pr, ox + pr.x * TP, oy + pr.y * TP, S, lt) })
    who.sort((a, b) => a.y - b.y).forEach((q) => q.draw())
    // a place a quest has lit (Crag End's caves) takes its lit wash, and its lamps glow over it
    const base = feelOf(this.place.map.id)
    const lit = base.lit !== undefined && this.marks.caves
    const feel = lit ? { ...base, tint: base.lit! } : base
    if (!this.place.map.indoors || feel.tint) drawAir(g, feel, W, H, camX, camY, this.time, !!this.opts.still)
    // and a lit stove glows in the warm bothy (quests.ts STOVE)
    const glowAt = lit ? 'L' : this.place.map.id === 'hub.house.p1' && this.marks.warm ? 'v' : null
    if (glowAt)
      this.place.map.rows.forEach((row, ty) =>
        [...row].forEach((ch, tx) => {
          if (ch !== glowAt) return
          const cx = ox + (tx + 0.5) * TP,
            cy = oy + (ty + 0.3) * TP
          const glow = g.createRadialGradient(cx, cy, 0, cx, cy, TP * 2.6)
          glow.addColorStop(0, 'rgba(255,226,150,0.42)')
          glow.addColorStop(1, 'rgba(255,226,150,0)')
          g.fillStyle = glow
          g.fillRect(cx - TP * 2.6, cy - TP * 2.6, TP * 5.2, TP * 5.2)
        }),
      )
    if (this.fade > 0) {
      g.fillStyle = `rgba(0,0,0,${this.fade})`
      g.fillRect(0, 0, W, H)
    }
  }
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Where a name's box goes: at `bottom`, or moved up (or down, near the top) clear of the names already placed. */
export function clearOf(box: Box, placed: readonly Box[], height: number): Box {
  const hits = (b: Box) => placed.some((p) => b.x < p.x + p.w && p.x < b.x + b.w && b.y < p.y + p.h && p.y < b.y + b.h)
  let b = box
  for (let i = 0; i < 6 && hits(b); i++) b = { ...b, y: b.y - (box.h + 1) }
  if (b.y < 0) {
    b = box
    for (let i = 0; i < 6 && hits(b); i++) b = { ...b, y: b.y + box.h + 1 }
  }
  return b.y + b.h > height ? box : b
}

/** A name over someone's head: a friend's in green with a dot before it, anyone else's plain. */
function label(g: CanvasRenderingContext2D, text: string, cx: number, top: number, player: 'friend' | 'rider' | undefined, placed: Box[], height: number): void {
  g.font = '700 13px Saira, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'bottom'
  const dot = player === 'friend' ? 9 : 0
  const w = g.measureText(text).width + 8 + dot
  const box = clearOf({ x: Math.round(cx - w / 2), y: top - 15, w: Math.round(w), h: 15 }, placed, height)
  placed.push(box)
  const y = box.y + 15
  const left = box.x
  g.fillStyle = player === 'friend' ? 'rgba(10,48,24,.78)' : 'rgba(5,7,15,.6)'
  g.fillRect(left, y - 15, Math.round(w), 15)
  if (dot) {
    g.fillStyle = '#5fe08a'
    g.beginPath()
    g.arc(left + 7, y - 7.5, 3, 0, 7)
    g.fill()
  }
  g.fillStyle = player === 'friend' ? '#9ff0b8' : '#eff4fa'
  g.fillText(text, cx + dot / 2, y - 1)
  g.textAlign = 'left'
}

const opposite = (d: Dir): Dir => (d === 'up' ? 'down' : d === 'down' ? 'up' : d === 'left' ? 'right' : 'left')
const isTyping = (e: KeyboardEvent): boolean => {
  const t = e.target as HTMLElement | null
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
}
