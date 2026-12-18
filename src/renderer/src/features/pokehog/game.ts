// pokeHog's game loop on the page: the world from @core/campaign, drawn with the approved cast at 320 x 180, the
// dialogue and portraits over it at twice that (the hybrid Ray picked, option B). The page owns the canvas and keys;
// this owns everything that happens in the world.

import {
  advance, ahead, answer, call, holds, isWalking, MAPS, next, npcsShown, pick, position, RIDES, rideShare, SCRIPTS, standing, start,
  TILE, tileAt, tryStep, linesBetween, mapSize, type Beat, type Dir, type GameMap, type Npc, type Place, type RideLine, type Run,
  type SaveGame, type StoryRide, type Walker,
} from '@core/campaign'
import { animal, animalPortrait, ANIMALS, bike as drawBike, C, portrait, sprite, type CastDef, type SpriteDir } from './art/cast'
import { prop, PROPS } from './art/props'
import { drawMap } from './art/tiles'
import { FightScreen } from './fight'

export const W = 320
export const H = 180
/** The screen is drawn at twice the world, so text and portraits get the double resolution. */
export const UI = 2

export interface Input {
  dir: Dir | null
  /** The direction key was pressed this frame (a tap turns on the spot). */
  fresh: boolean
  act: boolean
  up: boolean
  down: boolean
}

interface Actor {
  npc: Npc
  w: Walker
  idleFor: number
}

interface RideState {
  ride: StoryRide
  /** Ride seconds done. */
  done: number
  samples: number[]
  line: RideLine | null
  lineFor: number
}

export const ANIMAL_IDS = new Set(['pip', 'mouse', 'gristle', 'bracken', ...Object.keys(ANIMALS)])
const DIR_INDEX: Record<Dir, SpriteDir> = { down: 0, left: 1, up: 2, right: 1 }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

export class Game {
  map: GameMap = MAPS['lowfield.house'] as GameMap
  chapter = 1
  flags = new Set<string>()
  player: Walker = standing(3, 2, 'left')
  actors: Actor[] = []
  run: Run | null = null
  beat: Beat | null = null
  shown = 0
  choice = 0
  fade = 1
  fadeTo = 1
  shakeFor = 0
  card: { chapter: number; title: string; for: number } | null = null
  ride: RideState | null = null
  fight: FightScreen | null = null
  /** The face the camera is held on, through the night in Chapter 4. */
  closeup: { who: string; mood: number } | null = null
  /** Dev and demo controls for a story ride: power as a share of FTP, auto-ride, and how fast ride time runs. */
  power = 0.65
  auto = true
  speed = 60
  private time = 0
  private art = new Map<string, HTMLCanvasElement>()
  private sprites = new Map<string, HTMLCanvasElement>()
  private light: HTMLCanvasElement | null = null
  private lightKey = ''
  onChange: () => void = () => {}

  /** The dev panel's story-ride controls. */
  setRideControls(c: { auto?: boolean; power?: number; speed?: number }): void {
    if (c.auto !== undefined) this.auto = c.auto
    if (c.power !== undefined) this.power = c.power
    if (c.speed !== undefined) this.speed = c.speed
    this.onChange()
  }

  /** Drops whatever was under way: a script, a ride, a chapter card. */
  private reset(): void {
    this.run = null
    this.beat = null
    this.ride = null
    this.fight = null
    this.closeup = null
    this.resume = []
    this.card = null
    this.shakeFor = 0
  }

  newGame(): void {
    this.reset()
    this.flags = new Set()
    this.chapter = 1
    this.enter({ map: 'lowfield.house', x: 3, y: 2, dir: 'left' })
    this.fade = 0
    this.fadeTo = 0
  }

  load(s: SaveGame): void {
    this.reset()
    this.flags = new Set(s.flags)
    this.chapter = s.chapter
    this.enter({ map: s.map, x: s.x, y: s.y, dir: s.dir }, false)
    this.fade = 1
    this.fadeTo = 1
  }

  save(): SaveGame {
    return { v: 1, chapter: this.chapter, map: this.map.id, x: this.player.x, y: this.player.y, dir: this.player.dir, flags: [...this.flags], at: Date.now() }
  }

  /** Puts Loin somewhere. Triggers under him run unless `triggers` is false (a load). */
  enter(to: Place, triggers = true): void {
    const map = MAPS[to.map]
    if (!map) throw new Error(`No map ${to.map}`)
    this.map = map
    this.player = standing(to.x, to.y, to.dir ?? this.player.dir)
    this.actors = npcsShown(map, this.flags).map((npc) => ({ npc, w: standing(npc.x, npc.y, npc.dir ?? 'down'), idleFor: 1 + Math.random() * 3 }))
    this.light = null
    if (triggers) this.checkTriggers()
    this.onChange()
  }

  /** People shown or hidden as flags change, without moving those who stay. */
  private refreshActors(): void {
    const shown = npcsShown(this.map, this.flags)
    const keep = this.actors.filter((a) => shown.includes(a.npc))
    for (const npc of shown) if (!keep.some((a) => a.npc === npc)) keep.push({ npc, w: standing(npc.x, npc.y, npc.dir ?? 'down'), idleFor: 2 })
    this.actors = keep
  }

  private taken = (x: number, y: number, except?: Actor): boolean =>
    (this.player.x === x && this.player.y === y) || this.actors.some((a) => a !== except && ((a.w.x === x && a.w.y === y) || (a.w.fromX === x && a.w.fromY === y)))

  runScript(id: string): void {
    const script = SCRIPTS[id]
    if (!script) return
    this.run = start(script, this.flags)
    this.step()
  }

  /** Moves the script on to its next beat, doing the beats that need no answer on the way. */
  private step(): void {
    if (!this.run) {
      const back = this.resume.pop()
      if (!back) return
      this.run = { ...back, flags: this.flags }
    }
    for (;;) {
      const out = next(this.run)
      this.run = out.run
      this.flags = new Set(out.run.flags)
      const b = out.beat
      if (b.kind === 'warp') { this.enter(b.to, false); continue }
      if (b.kind === 'run') { const sc = SCRIPTS[b.script]; if (sc) this.run = call(this.run, sc); continue }
      if (b.kind === 'face') { const a = this.actors.find((x) => x.npc.id === b.who); if (a) a.w = { ...a.w, dir: b.dir }; continue }
      if (b.kind === 'shake') { this.shakeFor = b.seconds; continue }
      if (b.kind === 'closeup') { this.closeup = b.who ? { who: b.who, mood: b.mood } : null; continue }
      if (b.kind === 'done') {
        const back = this.resume.pop()
        if (back) { this.run = { ...back, flags: this.flags }; continue }
        this.run = null; this.beat = null; this.refreshActors(); this.onChange(); return
      }
      this.beat = b
      this.shown = 0
      this.choice = 0
      if (b.kind === 'fade') this.fadeTo = b.to === 'out' ? 0 : 1
      if (b.kind === 'chapter') { this.chapter = b.chapter; this.card = { chapter: b.chapter, title: b.title, for: 3 }; this.fade = 0; this.fadeTo = 0 }
      if (b.kind === 'ride') this.startRide(b.ride)
      if (b.kind === 'fight') this.startFight(b.fight, b.phase)
      this.refreshActors()
      this.onChange()
      return
    }
  }

  private startRide(id: string): void {
    const ride = RIDES[id]
    if (!ride) { this.step(); return }
    this.ride = { ride, done: 0, samples: [], line: null, lineFor: 0 }
  }

  /** Ends the story ride now: `well` true counts it as ridden well (the dev panel's skip). */
  finishRide(well?: boolean): void {
    const r = this.ride
    if (!r) return
    const share = well === undefined ? rideShare(r.samples, r.ride) : well ? 1 : 0
    this.flags.add(r.ride.flag)
    if (share >= r.ride.goodShare) this.flags.add(r.ride.goodFlag)
    else this.flags.delete(r.ride.goodFlag)
    this.ride = null
    this.carryOn(`${r.ride.id}.done`)
  }

  /** After a ride or a fight: its own script first, then the rest of the script that started it. */
  private carryOn(after: string): void {
    const rest = this.run
    this.run = null
    this.beat = null
    if (rest) this.resume.push(rest)
    if (SCRIPTS[after]) this.runScript(after)
    else this.step()
    this.onChange()
  }

  /** Scripts waiting for the one running now to finish (a ride's or a fight's own script runs first). */
  private resume: Run[] = []

  private startFight(id: string, phase: 1 | 2): void {
    const screen = FightScreen.open(id, phase, this.flags, this.chapter, this)
    if (typeof screen === 'string') {
      // nobody to fight with (no pets yet): the story goes on as if it was lost
      this.flags.add(phase === 1 ? `${id}.p1.lost` : `${id}.lost`)
      this.carryOn(FightScreen.afterScript(id, phase))
      return
    }
    this.fight = screen
  }

  /** Ends the fight now: the dev panel's skip, or the fight's own end. */
  finishFight(win?: boolean): void {
    const f = this.fight
    if (!f) return
    const out = f.result(win)
    for (const x of out.unset) this.flags.delete(x)
    for (const x of out.set) this.flags.add(x)
    this.fight = null
    this.carryOn(out.after)
  }

  private checkTriggers(): void {
    const { x, y } = this.player
    const wp = this.map.warps.find((w) => w.x === x && w.y === y)
    const trig = (this.map.triggers ?? []).find((t) => t.x === x && t.y === y && holds(this.flags, t.when) && !(t.once && this.flags.has(`seen:${this.map.id}:${x},${y}`)))
    if (trig) {
      if (trig.once) this.flags.add(`seen:${this.map.id}:${x},${y}`)
      this.runScript(trig.script)
      return
    }
    if (wp) {
      this.fade = 0.2
      this.enter(wp.to)
    }
  }

  private interact(): void {
    const [ax, ay] = ahead(this.player.x, this.player.y, this.player.dir)
    const actor = this.actors.find((a) => a.w.x === ax && a.w.y === ay)
    if (actor) {
      const rule = pick(actor.npc.talk, this.flags)
      if (!rule) return
      const back: Record<Dir, Dir> = { down: 'up', up: 'down', left: 'right', right: 'left' }
      actor.w = { ...actor.w, dir: back[this.player.dir] }
      actor.idleFor = 4
      this.runScript(rule.script)
      return
    }
    const thing = (this.map.things ?? []).find((t) => t.x === ax && t.y === ay)
    const rule = thing && pick(thing.talk, this.flags)
    if (rule) this.runScript(rule.script)
  }

  update(dt: number, input: Input): void {
    this.time += dt
    this.fade += Math.sign(this.fadeTo - this.fade) * Math.min(Math.abs(this.fadeTo - this.fade), dt * 2.5)
    this.shakeFor = Math.max(0, this.shakeFor - dt)
    if (this.card) {
      this.card.for -= dt
      if (this.card.for <= 0 || (input.act && this.card.for < 2.5)) { this.card = null; this.step() }
      return
    }
    if (this.ride) return this.updateRide(dt, input)
    if (this.fight) {
      this.fight.update(dt, input)
      if (this.fight.done) this.finishFight()
      return
    }
    if (this.beat) {
      const b = this.beat
      if (b.kind === 'fade') { if (Math.abs(this.fade - this.fadeTo) < 0.01) this.step(); return }
      if (b.kind === 'say' || b.kind === 'narrate') {
        this.shown += dt * 45
        if (input.act) { if (this.shown < b.text.length) this.shown = b.text.length; else this.step() }
        return
      }
      if (b.kind === 'choice') {
        if (input.up) this.choice = (this.choice + b.options.length - 1) % b.options.length
        if (input.down) this.choice = (this.choice + 1) % b.options.length
        if (input.act && this.run) { this.run = answer(this.run, this.choice); this.step() }
        return
      }
      return
    }
    // walking
    const was = isWalking(this.player)
    this.player = advance(this.player, dt)
    if (was && !isWalking(this.player)) { this.checkTriggers(); if (this.beat || this.run) return }
    if (!isWalking(this.player)) {
      if (input.act) return this.interact()
      if (input.dir) this.player = tryStep(this.player, input.dir, this.map, (x, y) => this.taken(x, y), input.fresh)
    }
    // the people on the map wander about at home
    for (const a of this.actors) {
      a.w = advance(a.w, dt, 2.5)
      if (isWalking(a.w) || !a.npc.wander) continue
      a.idleFor -= dt
      if (a.idleFor > 0) continue
      a.idleFor = 1.5 + Math.random() * 3
      const dirs: Dir[] = ['down', 'left', 'up', 'right']
      const d = dirs[Math.floor(Math.random() * 4)] ?? 'down'
      const [nx, ny] = ahead(a.w.x, a.w.y, d)
      if (Math.abs(nx - a.npc.x) > a.npc.wander || Math.abs(ny - a.npc.y) > a.npc.wander || this.nearDoor(nx, ny)) { a.w = { ...a.w, dir: d }; continue }
      a.w = tryStep(a.w, d, this.map, (x, y) => this.taken(x, y, a), false)
    }
  }

  /** Seconds over the Fury line on this ride (the road out). */
  fury = 0

  private updateRide(dt: number, input: Input): void {
    const r = this.ride!
    if (input.up) this.power = Math.min(1.5, this.power + 0.05)
    if (input.down) this.power = Math.max(0.2, this.power - 0.05)
    const total = r.ride.minutes * 60
    const before = r.done
    r.done = Math.min(total, r.done + dt * this.speed)
    const secs = Math.floor(r.done) - Math.floor(before)
    for (let i = 0; i < secs; i++) {
      const v = this.auto ? (r.ride.low + r.ride.high) / 2 + Math.sin((r.samples.length + i) / 40) * (r.ride.fury ? 0.5 : 0.05) : this.power
      r.samples.push(v)
    }
    const due = linesBetween(r.ride, before / total, r.done / total)
    const newest = due.at(-1)
    if (newest) { r.line = newest; r.lineFor = 4 }
    r.lineFor -= dt
    if (r.lineFor <= 0) r.line = null
    if (r.done >= total) this.finishRide()
  }

  /* ---------------- drawing ---------------- */

  private spriteFor(who: string, dir: Dir, frame: number): HTMLCanvasElement {
    const key = `${who}.${dir}.${frame}`
    let s = this.sprites.get(key)
    if (!s) {
      const d = DIR_INDEX[dir]
      const base = PROPS.has(who) ? prop(who, d, frame) : ANIMAL_IDS.has(who) ? animal(who, d, frame) : sprite((C[who] ?? C.loin) as CastDef, d, frame)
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

  private drawWorld(g: CanvasRenderingContext2D): void {
    let art = this.art.get(this.map.id)
    if (!art) { art = drawMap(this.map); this.art.set(this.map.id, art) }
    const { w, h } = mapSize(this.map)
    const p = position(this.player)
    const camX = Math.round(Math.max(0, Math.min(w * TILE - W, p.x * TILE + 8 - W / 2)))
    const camY = Math.round(Math.max(-8, Math.min(h * TILE - H, p.y * TILE + 8 - H / 2)))
    const sx = this.shakeFor > 0 ? Math.round(Math.sin(this.time * 60) * 2) : 0
    g.fillStyle = '#111d36'
    g.fillRect(0, 0, W, H)
    const offX = w * TILE < W ? Math.floor((W - w * TILE) / 2) : -camX
    const offY = h * TILE < H ? Math.floor((H - h * TILE) / 2) : -camY
    g.drawImage(art, offX + sx, offY)
    const people: { y: number; draw: () => void }[] = []
    const put = (who: string, wk: Walker, seed: number) => {
      const pos = position(wk)
      const s = this.spriteFor(who, wk.dir, this.frameOf(wk, seed))
      const x = Math.round(offX + sx + pos.x * TILE + 8 - s.width / 2)
      const y = Math.round(offY + pos.y * TILE + 16 - s.height + 1)
      people.push({ y: pos.y, draw: () => {
        g.fillStyle = 'rgba(10,20,10,.3)'
        g.beginPath(); g.ellipse(x + s.width / 2, y + s.height - 1, 6, 1.8, 0, 0, Math.PI * 2); g.fill()
        g.drawImage(s, x, y)
      } })
    }
    this.actors.forEach((a, i) => put(a.npc.who, a.w, i * 3.7))
    put('loin', this.player, 0)
    people.sort((a, b) => a.y - b.y).forEach((p2) => p2.draw())
    this.drawLight(g)
  }

  /** Indoors a warm room with dark corners; outdoors morning light through the trees. Dithered, never smooth. */
  private drawLight(g: CanvasRenderingContext2D): void {
    const key = `${this.map.id}:${this.flags.has('night') ? 'n' : 'd'}`
    if (!this.light || this.lightKey !== key) {
      this.lightKey = key
      const night = this.flags.has('night')
      const c = document.createElement('canvas')
      c.width = W
      c.height = H
      const lg = c.getContext('2d')!
      const indoors = !!this.map.indoors
      const img = lg.createImageData(W, H)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2)
        const d = Math.sqrt(dx * dx + dy * dy)
        const dark = night ? 0.45 + Math.max(0, d - 0.3) * 0.6 : indoors ? Math.max(0, d - 0.8) * 0.8 : Math.max(0, d - 0.95) * 0.5
        const b = BAYER[(y & 3) * 4 + (x & 3)] ?? 1
        if (night && d < 0.25 && b < (0.25 - d) * 0.4) { img.data[i] = 255; img.data[i + 1] = 190; img.data[i + 2] = 110; img.data[i + 3] = 50 }
        else if (b < dark) { img.data[i] = 17; img.data[i + 1] = 29; img.data[i + 2] = 54; img.data[i + 3] = 150 }
        else if (indoors && d < 0.35 && b < (0.35 - d) * 0.15) { img.data[i] = 255; img.data[i + 1] = 226; img.data[i + 2] = 170; img.data[i + 3] = 40 }
      }
      lg.putImageData(img, 0, 0)
      this.light = c
    }
    g.drawImage(this.light, 0, 0)
  }

  private drawRide(g: CanvasRenderingContext2D): void {
    const r = this.ride!
    // sky, hills, the road: a stand-in until the real ride screen takes over in the app
    const sky = g.createLinearGradient(0, 0, 0, 110)
    sky.addColorStop(0, '#8ac8e8')
    sky.addColorStop(1, '#d8ecf4')
    g.fillStyle = sky
    g.fillRect(0, 0, W, H)
    const scroll = r.done * 3
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = layer ? '#5b8a3c' : '#7aa860'
      g.beginPath()
      g.moveTo(0, H)
      for (let x = 0; x <= W; x += 4) g.lineTo(x, 80 + layer * 18 + Math.sin((x + scroll * (layer ? 1 : 0.4)) / (40 + layer * 20)) * 10)
      g.lineTo(W, H)
      g.fill()
    }
    g.fillStyle = '#b89a6a'
    g.fillRect(0, 128, W, 20)
    g.fillStyle = '#d8c094'
    for (let x = -(scroll % 24); x < W; x += 24) g.fillRect(x, 137, 10, 1)
    // Loin on his bike, Barnaby on his wheel behind, both pedalling
    const crank = this.time * 7
    if (r.ride.ghost) { g.globalAlpha = 0.85; this.drawRider(g, r.ride.ghost, 78, 100, crank + 1.7); g.globalAlpha = 1 }
    this.drawRider(g, 'loin', 120, 100, crank)
  }

  private bikeArt: HTMLCanvasElement | null = null

  /** Someone on a bike, side on, facing right: the bike, their top half on the saddle, legs on the pedals. */
  private drawRider(g: CanvasRenderingContext2D, who: string, x: number, y: number, crank: number): void {
    const def = (C[who] ?? C.loin) as CastDef
    const pants = typeof def.pants === 'string' ? def.pants : '#3a3a4a'
    const top = this.spriteFor(who, 'right', 0)
    const bx = x + 2, by = y + 20 // the bike's corner
    const cx = bx + 17, cy = by + 17.5 // the crank
    const hip = { x: bx + 12, y: by + 3 }
    const leg = (a: number, col: string) => {
      const fx = cx + Math.cos(a) * 3.5, fy = cy + Math.sin(a) * 3.5
      const dx = fx - hip.x, dy = fy - hip.y, d = Math.min(17.5, Math.hypot(dx, dy)), L = 9
      const h = Math.sqrt(Math.max(0, L * L - (d / 2) * (d / 2))), ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1)
      const kx = hip.x + ux * d / 2 + uy * h, ky = hip.y + uy * d / 2 - ux * h // the knee bends forward
      const seg = (x0: number, y0: number, x1: number, y1: number, c: string) => {
        g.fillStyle = c
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)
        for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n) - 1, Math.round(y0 + (y1 - y0) * i / n) - 1, 3, 3)
      }
      seg(hip.x, hip.y, kx, ky, col)
      seg(kx, ky, fx, fy, col)
      g.fillStyle = '#2a2a3a'; g.fillRect(Math.round(fx) - 2, Math.round(fy) - 1, 5, 2)
    }
    leg(crank + Math.PI, '#1e1e2a')
    g.drawImage((this.bikeArt ??= drawBike()), bx, by)
    g.drawImage(top, 0, 0, top.width, 24, hip.x - 13, hip.y - 22, top.width, 24)
    leg(crank, pants)
  }

  draw(g: CanvasRenderingContext2D, world: CanvasRenderingContext2D, worldCanvas: HTMLCanvasElement): void {
    world.imageSmoothingEnabled = false
    if (this.ride) this.drawRide(world)
    else if (this.fight) this.fight.drawWorld(world)
    else this.drawWorld(world)
    g.imageSmoothingEnabled = false
    g.drawImage(worldCanvas, 0, 0, W * UI, H * UI)
    if (this.fade < 1) { g.fillStyle = `rgba(5,7,12,${1 - this.fade})`; g.fillRect(0, 0, W * UI, H * UI) }
    if (this.closeup && !this.ride && !this.fight) this.drawCloseup(g)
    if (this.ride) this.drawRideUi(g)
    else if (this.fight) this.fight.drawUi(g)
    else if (this.beat) this.drawBeat(g)
    if (this.card) this.drawCard(g)
  }

  /** The camera held on a face: the night in the barn, in the story's shorter version. */
  private drawCloseup(g: CanvasRenderingContext2D): void {
    const c = this.closeup!
    g.fillStyle = '#05070c'
    g.fillRect(0, 0, W * UI, H * UI)
    const face = portrait(c.who, c.mood, this.beat?.kind === 'say' && this.beat.who === c.who ? this.time : 0)
    const s = 3
    const fx = Math.round(W - (face.width * s) / 2), fy = 8
    g.imageSmoothingEnabled = false
    // a slow breath, so it isn't a still
    const dy = Math.round(Math.sin(this.time * 1.3) * 2)
    g.drawImage(face, fx, fy + dy, face.width * s, face.height * s)
    // the lantern on one side, the dark on the other
    const grad = g.createLinearGradient(fx, 0, fx + face.width * s, 0)
    grad.addColorStop(0, 'rgba(255,190,110,.12)')
    grad.addColorStop(1, 'rgba(5,7,12,.55)')
    g.fillStyle = grad
    g.fillRect(fx, fy + dy, face.width * s, face.height * s)
  }

  /** A box with the game's frame, for the fight screen too. */
  frame(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    this.panel(g, x, y, w, h)
  }

  /** Wrapped text, for the fight screen too. */
  write(g: CanvasRenderingContext2D, s: string, x: number, y: number, width: number, size = 19, color = '#111d36'): void {
    this.text(g, s, x, y, width, size, color)
  }

  /** A sprite by cast id, for the fight screen too. */
  figure(who: string, dir: Dir, frame: number): HTMLCanvasElement {
    return this.spriteFor(who, dir, frame)
  }

  get clock(): number {
    return this.time
  }

  private panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    g.fillStyle = '#111d36'
    g.fillRect(x - 4, y - 4, w + 8, h + 8)
    g.fillStyle = '#f4efe4'
    g.fillRect(x, y, w, h)
    g.fillStyle = '#c9a86a'
    g.fillRect(x, y, w, 2)
  }

  /** Words wrapped to a width, as lines. */
  private lines(g: CanvasRenderingContext2D, s: string, width: number, size: number, italic = false): string[] {
    g.font = `${italic ? 'italic ' : ''}${size}px "Atkinson Hyperlegible", system-ui, sans-serif`
    const out: string[] = []
    let line = ''
    for (const word of s.split(' ')) {
      const tryLine = line ? `${line} ${word}` : word
      if (g.measureText(tryLine).width > width && line) { out.push(line); line = word }
      else line = tryLine
    }
    if (line) out.push(line)
    return out
  }

  /** Draws wrapped text and returns the lines it took. */
  private text(g: CanvasRenderingContext2D, s: string, x: number, y: number, width: number, size = 19, color = '#111d36', italic = false): number {
    const lines = this.lines(g, s, width, size, italic)
    g.fillStyle = color
    g.textBaseline = 'top'
    lines.forEach((l, i) => g.fillText(l, x, y + i * (size + 7)))
    return lines.length
  }

  /** The biggest type, 19 px down, that fits the whole line in the box's three lines, so it never changes as it types. */
  private fitSize(g: CanvasRenderingContext2D, s: string, width: number, italic: boolean): number {
    for (const size of [19, 18, 17, 16, 15]) {
      g.font = `${italic ? 'italic ' : ''}${size}px "Atkinson Hyperlegible", system-ui, sans-serif`
      let line = '', lines = 1
      for (const word of s.split(' ')) {
        const tryLine = line ? `${line} ${word}` : word
        if (g.measureText(tryLine).width > width && line) { lines++; line = word } else line = tryLine
      }
      if (lines <= 3) return size
    }
    return 14
  }

  private drawBeat(g: CanvasRenderingContext2D): void {
    const b = this.beat!
    const bx = 24, by = 360 - 112, bw = 640 - 48, bh = 92
    if (b.kind === 'say' || b.kind === 'narrate') {
      this.panel(g, bx, by, bw, bh)
      const shown = b.text.slice(0, Math.floor(this.shown))
      if (b.kind === 'say') {
        const isAnimal = ANIMAL_IDS.has(b.who)
        const face = isAnimal ? animalPortrait(b.who, b.mood, this.time) : portrait(b.who, b.mood, this.shown < b.text.length ? this.time : 0)
        g.fillStyle = '#111d36'
        g.fillRect(bx + 4, by - 40, 88, 88)
        g.drawImage(face, bx + 8, by - 36)
        const name = (isAnimal ? ANIMALS[b.who]?.name : C[b.who]?.name) ?? b.who
        g.font = '600 18px "Saira Condensed", system-ui, sans-serif'
        const nw = g.measureText(name).width + 20
        g.fillStyle = '#5d7044'
        g.fillRect(bx + 100, by - 18, nw, 24)
        g.fillStyle = '#f4efe4'
        g.textBaseline = 'top'
        g.fillText(name, bx + 110, by - 15)
        this.text(g, shown, bx + 100, by + 16, bw - 116, this.fitSize(g, b.text, bw - 116, false))
      } else this.text(g, shown, bx + 20, by + 16, bw - 40, this.fitSize(g, b.text, bw - 40, true), '#3a3f4a', true)
      if (this.shown >= b.text.length && Math.floor(this.time * 3) % 2) { g.fillStyle = '#111d36'; g.beginPath(); g.moveTo(bx + bw - 22, by + bh - 18); g.lineTo(bx + bw - 10, by + bh - 18); g.lineTo(bx + bw - 16, by + bh - 10); g.fill() }
    }
    if (b.kind === 'choice') {
      // as wide as the longest option needs (up to the dialogue box), so an option never runs into the next
      g.font = '18px "Atkinson Hyperlegible", system-ui, sans-serif'
      const widest = Math.max(...b.options.map((o) => g.measureText(o).width))
      const w = Math.min(bw, Math.max(200, Math.ceil(widest) + 48)), tw = w - 40
      const tall = b.options.map((o) => this.lines(g, o, tw, 18).length * 25 + 7)
      const h = tall.reduce((a, t) => a + t, 0) + 10, x = Math.max(bx, 640 - w - 28), y = by - h - 16
      this.panel(g, x, y, w, h)
      let oy = y + 12
      b.options.forEach((o, i) => {
        if (i === this.choice) { g.fillStyle = '#111d36'; g.beginPath(); g.moveTo(x + 12, oy + 4); g.lineTo(x + 20, oy + 10); g.lineTo(x + 12, oy + 16); g.fill() }
        this.text(g, o, x + 28, oy, tw, 18)
        oy += tall[i] ?? 32
      })
    }
  }

  private drawRideUi(g: CanvasRenderingContext2D): void {
    const r = this.ride!
    const total = r.ride.minutes * 60
    this.panel(g, 24, 20, 592, 84)
    if (r.line) {
      // a line from the road takes the brief's place, so it never covers the riders
      const face = portrait(r.line.who, 0, this.time)
      g.drawImage(face, 30, 22)
      this.text(g, r.line.text, 124, 36, 480)
    } else {
      g.font = '700 22px "Saira Condensed", system-ui, sans-serif'
      g.fillStyle = '#111d36'
      g.textBaseline = 'top'
      g.fillText(r.ride.title, 40, 26)
      this.text(g, r.ride.brief, 40, 54, 560, 14, '#3a3f4a')
    }
    // time left and the band
    const left = total - r.done
    const mm = Math.floor(left / 60), ss = Math.floor(left % 60)
    g.fillStyle = 'rgba(17,29,54,.82)'
    g.fillRect(24, 114, 592, r.ride.fury ? 62 : 40)
    g.font = '700 26px "Saira Condensed", system-ui, sans-serif'
    g.fillStyle = '#f4efe4'
    g.textBaseline = 'top'
    g.fillText(`${mm}:${String(ss).padStart(2, '0')}`, 540, 120)
    const gx = 40, gy = 124, gw = 300
    const at = (v: number) => gx + (Math.min(1.5, v) / 1.5) * gw
    const now = r.samples[r.samples.length - 1] ?? this.power
    g.fillStyle = 'rgba(244,239,228,.18)'
    g.fillRect(gx, gy, gw, 22)
    g.fillStyle = '#5b8a3c'
    g.fillRect(at(r.ride.low), gy, at(r.ride.high) - at(r.ride.low), 22)
    g.fillStyle = '#f4efe4'
    g.fillRect(at(now) - 2, gy - 3, 4, 28)
    const where = now < r.ride.low ? 'easy' : now > r.ride.high ? 'too hard' : 'in the band'
    this.text(g, `${Math.round(now * 100)} % FTP · ${where}`, gx + gw + 14, gy + 2, 180, 16, now > r.ride.high ? '#f0a07a' : '#f4efe4')
    if (r.ride.fury) {
      const over = r.samples.filter((v) => v > (r.ride.fury ?? 2)).length
      const full = Math.min(1, over / 600)
      g.fillStyle = 'rgba(17,29,54,.75)'
      g.fillRect(gx - 4, gy + 32, gw + 8, 18)
      g.fillStyle = '#be222a'
      g.fillRect(gx, gy + 36, gw * full, 10)
      this.text(g, 'FURY', gx + gw + 14, gy + 33, 100, 14, '#e8a0a0')
    }
    // done bar
    g.fillStyle = 'rgba(17,29,54,.75)'
    g.fillRect(24, 340, 592, 8)
    g.fillStyle = '#e8c95a'
    g.fillRect(24, 340, 592 * (r.done / total), 8)
  }

  private drawCard(g: CanvasRenderingContext2D): void {
    const c = this.card!
    const a = Math.min(1, c.for)
    g.fillStyle = `rgba(5,7,12,${a})`
    g.fillRect(0, 0, 640, 360)
    g.globalAlpha = a
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#c9a86a'
    g.font = '600 18px "Saira Condensed", system-ui, sans-serif'
    g.fillText(`ACT I · CHAPTER ${c.chapter}`, 320, 150)
    g.fillStyle = '#f4efe4'
    g.font = '700 44px "Saira Condensed", system-ui, sans-serif'
    g.fillText(c.title, 320, 190)
    g.textAlign = 'left'
    g.globalAlpha = 1
  }

  /** Doors, gates and the tiles in front of them: wanderers keep off them, so nobody stands in the way out. */
  private nearDoor(x: number, y: number): boolean {
    const spots = [...this.map.warps, ...(this.map.triggers ?? [])]
    return spots.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) <= 1)
  }

  /** A script, a ride or the chapter card is under way: not a moment to save (it would skip the rest of it). */
  get busy(): boolean {
    return !!(this.run || this.ride || this.fight || this.card)
  }

  /** Whether a tile is walkable (for the dev panel's teleport). */
  walkable(x: number, y: number): boolean {
    return !!tileAt(this.map, x, y)?.walk
  }
}
