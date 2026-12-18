// pokeHog's game loop on the page: the world from @core/campaign, drawn with the approved cast on a 480 x 270 grid
// (art/grid.ts), the dialogue and portraits placed on the same grid with twice its pixels for words and faces (the
// hybrid Ray picked, option B). The page owns the canvas and keys;
// this owns everything that happens in the world.

import {
  actOneSummary, advance, ahead, answer, call, companionNow, holds, isWalking, MAPS, next, npcsShown, objective, pick, position, RIDES,
  rideShare, SCRIPTS, standing, start, TILE, tileAt, tryStep, linesBetween, mapSize, type Beat, type Companion, type Decor, type Dir,
  type GameMap, type Npc, type Place, type RideLine, type Run, type SaveGame, type StoryRide, type Walker,
} from '@core/campaign'
import { animal, animalPortrait, ANIMALS, bike as drawBike, C, portrait, sprite, withGrid, type CastDef, type SpriteDir } from './art/cast'
import { grid, H, S, UI, W } from './art/grid'
import { hills, oval, sky, tri } from './art/paint'
import { prop, PROPS } from './art/props'
import { drawMap } from './art/tiles'
import { FightScreen } from './fight'

export { H, UI, W }

/** A tile, in pixels on the game's grid. */
const TP = TILE * S
/** The closeup's portrait: four and a half grid pixels to a portrait unit, 180 across. */
const CLOSE_GRID = 2.25
/** The boxes' words, in grid pixels (drawn at the screen's, twice that), and the gap between lines. */
const TEXT = 14.25
const LEADING = 5.25

/** A canvas font: Atkinson for words, Saira (`display`) for names, numbers and headings. */
function font(size: number, weight = 400, display = false, italic = false): string {
  return `${italic ? 'italic ' : ''}${weight === 400 ? '' : `${weight} `}${size}px ${display ? '"Saira Condensed"' : '"Atkinson Hyperlegible"'}, system-ui, sans-serif`
}

export interface Input {
  dir: Dir | null
  /** The direction key was pressed this frame (a tap turns on the spot). */
  fresh: boolean
  act: boolean
  up: boolean
  down: boolean
  /** X, Escape or Backspace: says no to a choice whose last option is a no. */
  cancel?: boolean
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
  /** Lines due while another was still up, shown one after another. */
  queue: RideLine[]
}

/** A choice's last option that says no, picked by the cancel key. */
const NO = /^(Not |Leave it|Leave him|Let her go|Suit yourself)/
/** Seconds a line from the road stays up. */
const LINE_FOR = 2.6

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
  /** The end of the act: its card stays up. */
  ended: { act: number; minutes: number; lines: string[] } | null = null
  /** A ride or fight just finished: the page saves at once, with the scene after it to play on loading. */
  wantSave = false
  private resumeId: string | null = null
  /** The quiet line saying where to go next, shown for a few seconds after a scene or on a new map. */
  private hint: { text: string; for: number } | null = null
  private savedFor = 0
  /** When the beat on screen started, and when its words finished typing. */
  private beatAt = 0
  private typedAt = -1
  private warpedAt = -1
  /** Whoever walks at Loin's heel (Pip). */
  pal: { c: Companion; w: Walker } | null = null
  /** People leaving the map, fading out where they stood. */
  private leaving: { who: string; w: Walker; for: number }[] = []
  /** When the last scene ended, so the key that closed it doesn't open the next. */
  private sceneEndedAt = -1
  private cam: { x: number; y: number } | null = null
  /** Dev and demo controls for a story ride: power as a share of FTP, auto-ride, and how fast ride time runs. */
  power = 0.65
  auto = true
  speed = 60
  private time = 0
  private lastDt = 0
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
    this.ended = null
    this.resumeId = null
    this.wantSave = false
    this.hint = null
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
    // a save from before the first scene is a new game
    if (s.flags.length === 0) return this.newGame()
    this.reset()
    this.flags = new Set(s.flags)
    this.chapter = s.chapter
    this.enter({ map: s.map, x: s.x, y: s.y, dir: s.dir }, false)
    this.fade = 1
    this.fadeTo = 1
    if (this.flags.has('act1.done')) { this.ended = { act: 1, ...actOneSummary(this.flags) }; return }
    if (s.resume && SCRIPTS[s.resume]) { this.resumeId = s.resume; this.runScript(s.resume) }
  }

  save(): SaveGame {
    const s: SaveGame = { v: 1, chapter: this.chapter, map: this.map.id, x: this.player.x, y: this.player.y, dir: this.player.dir, flags: [...this.flags], at: Date.now() }
    return this.resumeId ? { ...s, resume: this.resumeId } : s
  }

  /** The page wrote a save: a small "Saved" shows for a moment. */
  markSaved(): void {
    this.wantSave = false
    this.savedFor = 1.6
  }

  /** Where to go next, for the dev panel. */
  get today(): string | null {
    return objective(this.flags)
  }

  /** Puts Loin somewhere. Triggers under him run unless `triggers` is false (a load). */
  enter(to: Place, triggers = true): void {
    const map = MAPS[to.map]
    if (!map) throw new Error(`No map ${to.map}`)
    this.map = map
    const moved = map !== this.map || !this.cam
    this.map = map
    this.player = standing(to.x, to.y, to.dir ?? this.player.dir)
    this.actors = npcsShown(map, this.flags).map((npc) => ({ npc, w: standing(npc.x, npc.y, npc.dir ?? 'down'), idleFor: 1 + Math.random() * 3 }))
    this.leaving = []
    this.sceneEndedAt = -1
    this.placePal()
    this.light = null
    this.cam = null
    this.warpedAt = this.time
    if (moved && !this.run) this.showHint()
    if (triggers) this.checkTriggers()
    this.onChange()
  }

  /** Pip (or whoever walks with Loin now) starts a step behind him, or on his tile until he moves. */
  private placePal(): void {
    const c = companionNow(this.flags)
    if (!c) { this.pal = null; return }
    const back: Record<Dir, Dir> = { down: 'up', up: 'down', left: 'right', right: 'left' }
    const [bx, by] = ahead(this.player.x, this.player.y, back[this.player.dir])
    const ok = !!tileAt(this.map, bx, by)?.walk && !this.actors.some((a) => a.w.x === bx && a.w.y === by)
    this.pal = { c, w: ok ? standing(bx, by, this.player.dir) : standing(this.player.x, this.player.y, this.player.dir) }
  }

  private showHint(): void {
    const text = objective(this.flags)
    this.hint = text ? { text, for: 4.5 } : null
  }

  private decorShown(): Decor[] {
    return (this.map.decor ?? []).filter((d) => holds(this.flags, d.when))
  }

  /** People shown or hidden as flags change, without moving those who stay. */
  private refreshActors(): void {
    const shown = npcsShown(this.map, this.flags)
    const keep = this.actors.filter((a) => shown.includes(a.npc))
    for (const a of this.actors) if (!keep.includes(a)) this.leaving.push({ who: a.npc.who, w: a.w, for: 0.5 })
    for (const npc of shown) if (!keep.some((a) => a.npc === npc)) keep.push({ npc, w: standing(npc.x, npc.y, npc.dir ?? 'down'), idleFor: 2 })
    this.actors = keep
    const c = companionNow(this.flags)
    if (c?.id !== this.pal?.c.id) this.placePal()
  }

  private taken = (x: number, y: number, except?: Actor): boolean =>
    (this.player.x === x && this.player.y === y) ||
    this.actors.some((a) => a !== except && ((a.w.x === x && a.w.y === y) || (a.w.fromX === x && a.w.fromY === y))) ||
    this.decorShown().some((d) => d.block && d.x === x && d.y === y) ||
    (!!except && !!this.pal && this.pal.w.x === x && this.pal.w.y === y)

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
      if (b.kind === 'leave') {
        const a = this.actors.find((x) => x.npc.id === b.who)
        if (a) { this.actors = this.actors.filter((x) => x !== a); this.leaving.push({ who: a.npc.who, w: a.w, for: 0.5 }) }
        continue
      }
      if (b.kind === 'closeup') { this.closeup = b.who ? { who: b.who, mood: b.mood } : null; continue }
      if (b.kind === 'done') {
        const back = this.resume.pop()
        if (back) { this.run = { ...back, flags: this.flags }; continue }
        this.run = null; this.beat = null; this.resumeId = null; this.sceneEndedAt = this.time; this.refreshActors(); this.showHint(); this.onChange(); return
      }
      if (b.kind === 'end') {
        this.run = null; this.beat = null; this.resume = []; this.resumeId = null
        this.ended = { act: b.act, ...actOneSummary(this.flags) }
        this.fade = 1; this.fadeTo = 1
        this.onChange()
        return
      }
      this.beat = b
      this.shown = 0
      this.choice = 0
      this.beatAt = this.time
      this.typedAt = -1
      if (b.kind === 'fade') this.fadeTo = b.to === 'out' ? 0 : 1
      if (b.kind === 'chapter') { this.chapter = b.chapter; this.card = { chapter: b.chapter, title: b.title, for: 3 }; this.fade = 0; this.fadeTo = 0 }
      if (b.kind === 'ride') this.startRide(b.ride)
      if (b.kind === 'fight') this.startFight(b.fight, b.phase)
      // the people on the map stay put until the scene is over, so nobody leaves before the scene about them is done
      this.onChange()
      return
    }
  }

  private startRide(id: string): void {
    const ride = RIDES[id]
    if (!ride) { this.step(); return }
    this.ride = { ride, done: 0, samples: [], line: null, lineFor: 0, queue: [] }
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
    this.saveAfter(`${r.ride.id}.done`)
    this.carryOn(`${r.ride.id}.done`)
  }

  /** A ride or fight is over and its flags are set: save now, so closing the page in the scene after loses nothing. */
  private saveAfter(script: string): void {
    this.resumeId = SCRIPTS[script] ? script : null
    this.wantSave = true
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
      this.saveAfter(FightScreen.afterScript(id, phase))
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
    this.saveAfter(out.after)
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
    if (this.pal && this.pal.w.x === ax && this.pal.w.y === ay && !(ax === this.player.x && ay === this.player.y)) {
      const rule = pick(this.pal.c.talk, this.flags)
      if (rule) this.runScript(rule.script)
      return
    }
    const thing = (this.map.things ?? []).find((t) => t.x === ax && t.y === ay)
    const rule = thing && pick(thing.talk, this.flags)
    if (rule) this.runScript(rule.script)
  }

  update(dt: number, input: Input): void {
    this.time += dt
    this.lastDt = dt
    this.fade += Math.sign(this.fadeTo - this.fade) * Math.min(Math.abs(this.fadeTo - this.fade), dt * 2.5)
    this.shakeFor = Math.max(0, this.shakeFor - dt)
    this.savedFor = Math.max(0, this.savedFor - dt)
    if (this.hint) { this.hint.for -= dt; if (this.hint.for <= 0 || this.beat) this.hint = null }
    for (const l of this.leaving) l.for -= dt
    this.leaving = this.leaving.filter((l) => l.for > 0)
    if (this.ended) return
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
        if (this.shown >= b.text.length && this.typedAt < 0) this.typedAt = this.time
        // the night is held: every line types out and stays a moment before it can be passed
        if (this.closeup) { if (input.act && this.typedAt >= 0 && this.time - this.typedAt >= 0.4) this.step(); return }
        if (input.act) { if (this.shown < b.text.length) this.shown = b.text.length; else this.step() }
        return
      }
      if (b.kind === 'choice') {
        if (input.up) this.choice = (this.choice + b.options.length - 1) % b.options.length
        if (input.down) this.choice = (this.choice + 1) % b.options.length
        // a press still held from the line before never picks an option
        const ready = this.time - this.beatAt >= 0.25
        const no = b.options.length - 1
        if (ready && input.cancel && this.run && NO.test(b.options[no] ?? '')) { this.run = answer(this.run, no); this.step(); return }
        if (ready && input.act && this.run) { this.run = answer(this.run, this.choice); this.step() }
        return
      }
      return
    }
    // walking
    const was = isWalking(this.player)
    this.player = advance(this.player, dt)
    if (this.pal) this.pal.w = advance(this.pal.w, dt)
    if (was && !isWalking(this.player)) { this.checkTriggers(); if (this.beat || this.run) return }
    if (!isWalking(this.player)) {
      // a Z mashed through the last line doesn't start the same talk again
      if (input.act && this.time - this.sceneEndedAt > 0.3) return this.interact()
      // a direction held through a door waits a moment, so holding Left into a map doesn't walk straight back out
      const held = !!input.dir && !input.fresh && this.time - this.warpedAt < 0.22
      if (input.dir && !held) {
        const before = this.player
        this.player = tryStep(this.player, input.dir, this.map, (x, y) => this.taken(x, y), input.fresh)
        if (isWalking(this.player)) this.palFollow(before.x, before.y)
      }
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

  /** Pip takes the tile Loin just left, or catches up at once when she's fallen behind. */
  private palFollow(x: number, y: number): void {
    const p = this.pal
    if (!p) return
    const near = Math.abs(p.w.x - x) + Math.abs(p.w.y - y) <= 1
    if (p.w.x === x && p.w.y === y) return
    const dir: Dir = x > p.w.x ? 'right' : x < p.w.x ? 'left' : y > p.w.y ? 'down' : 'up'
    p.w = near ? { x, y, fromX: p.w.x, fromY: p.w.y, t: 0, dir, steps: p.w.steps + 1 } : standing(x, y, this.player.dir)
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
      const v = this.auto ? (r.ride.open ? 0.7 : (r.ride.low + r.ride.high) / 2) + Math.sin((r.samples.length + i) / 40) * (r.ride.fury ? 0.5 : 0.05) : this.power
      r.samples.push(v)
    }
    r.queue.push(...linesBetween(r.ride, before / total, r.done / total))
    // each line stays up long enough to read, however fast ride time runs; the next waits its turn
    r.lineFor -= dt
    if (r.lineFor <= 0) {
      const nextLine = r.queue.shift()
      r.line = nextLine ?? null
      r.lineFor = nextLine ? LINE_FOR : 0
    }
    // an open ride is stopped when the rider says so (once it's long enough), or at its end
    if (r.ride.open && input.act && r.done >= r.ride.open.stopAfter * 60) return this.finishRide()
    if (r.done >= total && !r.line && !r.queue.length) this.finishRide()
  }

  /* ---------------- drawing ---------------- */

  /** A sprite by cast id, drawn on a grid of `u` pixels to the unit (the game's 1.5; the fight screen's are bigger). */
  private spriteFor(who: string, dir: Dir, frame: number, u = S): HTMLCanvasElement {
    const key = `${who}.${dir}.${frame}.${u}`
    let s = this.sprites.get(key)
    if (!s) {
      const d = DIR_INDEX[dir]
      const base = PROPS.has(who) ? prop(who, d, frame, u) : withGrid(u, () => (ANIMAL_IDS.has(who) ? animal(who, d, frame) : sprite((C[who] ?? C.loin) as CastDef, d, frame)))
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
    // with a box up, Loin sits in the middle of what the box leaves, and the map may slide up under the box
    const box = !!this.beat && (this.beat.kind === 'say' || this.beat.kind === 'narrate' || this.beat.kind === 'choice')
    const view = box ? H - 90 : H
    const tx = Math.max(0, Math.min(w * TP - W, p.x * TP + TP / 2 - W / 2))
    const ty = Math.max(0, Math.min(h * TP - view, p.y * TP + TP / 2 - view / 2))
    if (!this.cam) this.cam = { x: tx, y: ty }
    else {
      const k = Math.min(1, this.lastDt * 7)
      this.cam = { x: this.cam.x + (tx - this.cam.x) * k, y: this.cam.y + (ty - this.cam.y) * k }
    }
    const camX = Math.round(this.cam.x), camY = Math.round(this.cam.y)
    const sx = this.shakeFor > 0 ? Math.round(Math.sin(this.time * 60) * 3) : 0
    g.fillStyle = '#111d36'
    g.fillRect(0, 0, W, H)
    const offX = w * TP < W ? Math.floor((W - w * TP) / 2) : -camX
    const offY = h * TP < H ? Math.floor((H - h * TP) / 2) : -camY
    g.drawImage(art, offX + sx, offY)
    const people: { y: number; draw: () => void }[] = []
    // dx and dy in pixels
    const put = (who: string, wk: Walker, seed: number, alpha = 1, shadow = true, dx = 0, dy = 0) => {
      const pos = position(wk)
      const s = this.spriteFor(who, wk.dir, this.frameOf(wk, seed))
      const x = Math.round(offX + sx + pos.x * TP + TP / 2 - s.width / 2) + dx
      const y = Math.round(offY + pos.y * TP + TP - s.height + 1) + dy
      people.push({ y: pos.y + dy / TP, draw: () => {
        g.globalAlpha = alpha
        if (shadow) oval(g, x + s.width / 2, y + s.height - 2, 9, 2.7, 'rgba(10,20,10,.3)')
        g.drawImage(s, x, y)
        g.globalAlpha = 1
      } })
    }
    for (const d of this.decorShown()) put(d.who, standing(d.x, d.y, d.dir ?? 'down'), 0, 1, false, grid(d.dx ?? 0), grid(d.dy ?? 0))
    this.actors.forEach((a, i) => put(a.npc.who, a.w, i * 3.7))
    for (const l of this.leaving) put(l.who, l.w, 0, Math.max(0, l.for / 0.5))
    // Pip hops at Loin's heel; on his own tile she sits on his shoulder, out of sight
    const pal = this.pal
    if (pal && !(pal.w.x === this.player.x && pal.w.y === this.player.y)) put(pal.c.who, pal.w, 2.1, 1, true, 0, grid(-3 + Math.sin(this.time * 5) * 1.5))
    put('loin', this.player, 0)
    people.sort((a, b) => a.y - b.y).forEach((p2) => p2.draw())
    this.drawLight(g)
  }

  /** Indoors a warm room with dark corners; outdoors morning light through the trees. Dithered, never smooth. */
  private drawLight(g: CanvasRenderingContext2D): void {
    const dusk = this.flags.has('dusk') && !this.flags.has('night')
    const key = `${this.map.id}:${this.flags.has('night') ? 'n' : dusk ? 'e' : 'd'}`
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
        // the evening after the Fair: low gold light, dithered warm over everything outdoors
        else if (dusk && !indoors && b < 0.4 + dy * 0.2) { img.data[i] = 232; img.data[i + 1] = 140; img.data[i + 2] = 60; img.data[i + 3] = 46 }
      }
      lg.putImageData(img, 0, 0)
      this.light = c
    }
    g.drawImage(this.light, 0, 0)
  }

  private drawRide(g: CanvasRenderingContext2D): void {
    const r = this.ride!
    // sky, hills, the road: a stand-in until the real ride screen takes over in the app
    sky(g, '#8ac8e8', '#d8ecf4', 165, W, H)
    const scroll = r.done * 3
    for (let layer = 0; layer < 2; layer++) {
      const drift = scroll * (layer ? 1 : 0.4)
      hills(g, layer ? '#5b8a3c' : '#7aa860', W, H, (x) => S * (80 + layer * 18 + Math.sin((x / S + drift) / (40 + layer * 20)) * 10))
    }
    g.fillStyle = '#b89a6a'
    g.fillRect(0, 192, W, 30)
    g.fillStyle = '#d8c094'
    for (let x = -Math.round((scroll * S) % 36); x < W; x += 36) g.fillRect(x, 205, 15, 2)
    const total = r.ride.minutes * 60
    // somewhere to arrive: the bridge at Bramblecross comes into view over the last stretch of the haul
    if (r.ride.arrive === 'bridge') {
      const near = Math.max(0, (r.done / total - 0.82) / 0.18)
      if (near > 0) this.drawBridge(g, Math.round(W + 30 - near * 225), 177)
    }
    // Loin on his bike, the ghost where the ride puts them, all pedalling
    const crank = this.time * 7
    if (r.ride.ghost) {
      const at = r.ride.ghostAt ?? 'behind'
      const [gx, gy] = at === 'ahead' ? [294, 147] : at === 'beside' ? [213, 136] : [117, 150]
      g.globalAlpha = 0.9
      this.drawRider(g, r.ride.ghost, gx, gy, crank + 1.7)
      g.globalAlpha = 1
    }
    this.drawRider(g, 'loin', 180, 150, crank)
    // Pip flies alongside, a little ahead, as if she knows the way
    if (r.ride.pip) {
      const s = this.spriteFor('pip', 'right', Math.floor(this.time * 6) % 2 ? 1 : 3)
      g.drawImage(s, 252 + Math.round(Math.sin(this.time * 0.7) * 9), 108 + Math.round(Math.sin(this.time * 3) * 4))
    }
    if (r.ride.mirror) this.drawMirror(g, r.done / 60)
  }

  /** The road behind, in a mirror: the farm, smaller every minute until it's gone (twenty minutes out). */
  private drawMirror(g: CanvasRenderingContext2D, minutes: number): void {
    const x = 378, y = 15, w = 84, h = 45
    g.fillStyle = '#111d36'
    g.fillRect(x - 3, y - 3, w + 6, h + 6)
    g.fillStyle = '#c9d8e0'
    g.fillRect(x, y, w, h)
    g.fillStyle = '#7aa860'
    g.fillRect(x, y + 27, w, 18)
    const k = Math.max(0, 1 - minutes / 20)
    if (k > 0) {
      // the farmhouse: its roof and its wall, a door once it's near enough to have one
      const fw = Math.max(1, Math.round(33 * k)), fh = Math.max(1, Math.round(18 * k))
      const fx = Math.round(x + w / 2 - fw / 2), fy = y + 27 - fh
      g.fillStyle = '#8a4a3a'; g.fillRect(fx, fy, fw, Math.ceil(fh / 2))
      g.fillStyle = '#e8d8b8'; g.fillRect(fx, fy + Math.ceil(fh / 2), fw, Math.floor(fh / 2))
      if (fh >= 8) { g.fillStyle = '#5a3a24'; g.fillRect(fx + Math.round(fw / 2) - 1, fy + fh - Math.floor(fh / 3), 3, Math.floor(fh / 3)) }
    }
    g.fillStyle = 'rgba(255,255,255,.25)'
    g.fillRect(x + 6, y + 3, 15, 2)
  }

  /** The bridge at Bramblecross, side on: stone piers and the planks over them. */
  private drawBridge(g: CanvasRenderingContext2D, x: number, y: number): void {
    g.fillStyle = '#4a7a9a'
    g.fillRect(x - 15, y + 15, 180, 15)
    g.fillStyle = '#3a6a8a'
    for (let i = 0; i < 180; i += 12) g.fillRect(x - 15 + i + ((y + i) % 5), y + 21, 6, 1)
    g.fillStyle = '#8a8a92'
    for (let i = 0; i < 3; i++) g.fillRect(x + i * 60, y - 3, 15, 33)
    g.fillStyle = '#a4a4ac'
    for (let i = 0; i < 3; i++) g.fillRect(x + i * 60, y - 3, 3, 33)
    g.fillStyle = '#9a7048'
    g.fillRect(x - 9, y - 9, 168, 8)
    g.fillStyle = '#5a3a20'
    g.fillRect(x - 9, y - 2, 168, 2)
    for (let i = 0; i < 168; i += 12) g.fillRect(x - 9 + i, y - 18, 3, 9)
    g.fillRect(x - 9, y - 18, 168, 3)
  }

  private bikeArt = new Map<string, HTMLCanvasElement>()

  /** Each rider's own bike: Loin's brown with the crate, the others plain, in their own colours. */
  private bikeFor(who: string): HTMLCanvasElement {
    let b = this.bikeArt.get(who)
    if (!b) {
      const paint: Record<string, { frame: string; dark: string; light: string }> = {
        barnaby: { frame: '#2e5a8a', dark: '#1a3454', light: '#5a8ac0' },
        hester: { frame: '#c8508a', dark: '#7a2a54', light: '#e890b8' },
        coyle: { frame: '#2e6a3a', dark: '#1a4022', light: '#5a9a64' },
        collector: { frame: '#2a2a30', dark: '#141418', light: '#c9a86a' },
      }
      b = who === 'loin' ? drawBike() : drawBike({ ...(paint[who] ?? paint.collector), crate: false })
      this.bikeArt.set(who, b)
    }
    return b
  }

  /** Someone on a bike, side on, facing right: the bike, their top half on the saddle, legs on the pedals. In pixels. */
  private drawRider(g: CanvasRenderingContext2D, who: string, x: number, y: number, crank: number): void {
    const def = (C[who] ?? C.loin) as CastDef
    const pants = typeof def.pants === 'string' ? def.pants : '#3a3a4a'
    const top = this.spriteFor(who, 'right', 0)
    const bx = x + 3, by = y + 30 // the bike's corner
    const cx = bx + 25.5, cy = by + 26.25 // the crank
    const hip = { x: bx + 18, y: by + 4.5 }
    const leg = (a: number, col: string) => {
      const fx = cx + Math.cos(a) * 5.25, fy = cy + Math.sin(a) * 5.25
      const dx = fx - hip.x, dy = fy - hip.y, d = Math.min(26.25, Math.hypot(dx, dy)), L = 13.5
      const h = Math.sqrt(Math.max(0, L * L - (d / 2) * (d / 2))), ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1)
      const kx = hip.x + ux * d / 2 + uy * h, ky = hip.y + uy * d / 2 - ux * h // the knee bends forward
      const seg = (x0: number, y0: number, x1: number, y1: number, c: string) => {
        g.fillStyle = c
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)
        for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n) - 2, Math.round(y0 + (y1 - y0) * i / n) - 2, 4, 4)
      }
      seg(hip.x, hip.y, kx, ky, col)
      seg(kx, ky, fx, fy, col)
      g.fillStyle = '#2a2a3a'; g.fillRect(Math.round(fx) - 3, Math.round(fy) - 1, 7, 3)
    }
    leg(crank + Math.PI, '#1e1e2a')
    // Coyle's tricycle has a second back wheel, from a pram
    if (who === 'coyle') { oval(g, bx + 4.5, by + 27, 7.5, 7.5, '#24242e'); oval(g, bx + 4.5, by + 27, 4.5, 4.5, '#9aa0ac') }
    g.drawImage(this.bikeFor(who), bx, by)
    g.drawImage(top, 0, 0, top.width, 36, Math.round(hip.x - 19.5), Math.round(hip.y - 33), top.width, 36)
    leg(crank, pants)
  }

  /** The screen: the world on the game's grid, shown at twice its size, then the boxes and words over it on the same grid. */
  draw(g: CanvasRenderingContext2D, world: CanvasRenderingContext2D, worldCanvas: HTMLCanvasElement): void {
    world.imageSmoothingEnabled = false
    if (this.ride) this.drawRide(world)
    else if (this.fight) this.fight.drawWorld(world)
    else this.drawWorld(world)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.imageSmoothingEnabled = false
    g.drawImage(worldCanvas, 0, 0, W * UI, H * UI)
    // from here on, everything is placed on the game's grid; words and portraits get the screen's own pixels
    g.setTransform(UI, 0, 0, UI, 0, 0)
    if (this.fade < 1) { g.fillStyle = `rgba(5,7,12,${1 - this.fade})`; g.fillRect(0, 0, W, H) }
    if (this.closeup && !this.ride && !this.fight) this.drawCloseup(g)
    if (this.ride) this.drawRideUi(g)
    else if (this.fight) this.fight.drawUi(g)
    else if (this.beat) this.drawBeat(g)
    else if (this.hint) this.drawHint(g)
    if (this.card) this.drawCard(g)
    if (this.ended) this.drawEnd(g)
    if (this.savedFor > 0) {
      g.globalAlpha = Math.min(1, this.savedFor * 2)
      g.font = font(10.5, 600, true)
      g.textAlign = 'right'
      g.textBaseline = 'top'
      g.fillStyle = 'rgba(17,29,54,.75)'
      g.fillRect(420, 5, 54, 16)
      g.fillStyle = '#f4efe4'
      g.fillText('SAVED', 468, 7.5)
      g.textAlign = 'left'
      g.globalAlpha = 1
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
  }

  /** A portrait on the grid at (x, y): drawn at the screen's pixels, `size` grid pixels across. */
  private face(g: CanvasRenderingContext2D, face: HTMLCanvasElement, x: number, y: number): void {
    g.drawImage(face, x, y, face.width / UI, face.height / UI)
  }

  /** Where to go next, quietly, in the corner. */
  private drawHint(g: CanvasRenderingContext2D): void {
    const h = this.hint!
    g.globalAlpha = Math.min(1, h.for * 2, (4.5 - h.for) * 3)
    g.font = font(12)
    const w = Math.round(Math.min(390, g.measureText(h.text).width + 21))
    const n = this.lines(g, h.text, w - 18, 12, false).length
    const bh = Math.round(22 + (n - 1) * 17.25)
    g.fillStyle = 'rgba(17,29,54,.8)'
    g.fillRect(8, 8, w, bh)
    g.fillStyle = '#c9a86a'
    g.fillRect(8, 8, 2, bh)
    this.text(g, h.text, 17, 11.5, w - 18, 12, '#f4efe4')
    g.globalAlpha = 1
  }

  /** The end of the act: what was ridden and the roads taken. It stays up; the dev panel's New game or Load go on. */
  private drawEnd(g: CanvasRenderingContext2D): void {
    const e = this.ended!
    g.fillStyle = '#05070c'
    g.fillRect(0, 0, W, H)
    g.textAlign = 'center'
    g.textBaseline = 'top'
    g.fillStyle = '#c9a86a'
    g.font = font(12, 600, true)
    g.fillText('END OF ACT I', 240, 16.5)
    g.fillStyle = '#f4efe4'
    g.font = font(30, 700, true)
    g.fillText('Lowfield', 240, 30)
    g.font = font(13.5, 600, true)
    g.fillStyle = '#c9a86a'
    g.fillText(`${e.minutes} MINUTES RIDDEN`, 240, 66)
    g.textAlign = 'left'
    e.lines.forEach((l, i) => this.text(g, l, 90, 88.5 + i * 15.75, 315, 11.25, '#d8d0c0'))
    g.textAlign = 'center'
    g.fillStyle = '#8a8f9a'
    g.font = font(12, 600, true)
    g.fillText('ACT II: THE HUNTER. COMING SOON', 240, 247.5)
    g.textAlign = 'left'
  }

  /** The camera held on a face: the night in the barn, in the story's shorter version. */
  private drawCloseup(g: CanvasRenderingContext2D): void {
    const c = this.closeup!
    g.fillStyle = '#05070c'
    g.fillRect(0, 0, W, H)
    const talking = this.beat?.kind === 'say' && this.beat.who === c.who && this.shown < this.beat.text.length
    // drawn on the game's grid, 180 pixels across: a portrait unit is four and a half of them
    const face = withGrid(CLOSE_GRID, () => portrait(c.who, c.mood, this.time, !talking))
    const size = face.width
    const fx = Math.round(W / 2 - size / 2), fy = 6
    // a slow breath, so it isn't a still
    const dy = Math.round(Math.sin(this.time * 1.3) * 1.5)
    g.drawImage(face, fx, fy + dy)
    // the lantern on one side, the dark on the other
    const grad = g.createLinearGradient(fx, 0, fx + size, 0)
    grad.addColorStop(0, 'rgba(255,190,110,.12)')
    grad.addColorStop(1, 'rgba(5,7,12,.55)')
    g.fillStyle = grad
    g.fillRect(fx, fy + dy, size, size)
  }

  /** A box with the game's frame, for the fight screen too. */
  frame(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    this.panel(g, x, y, w, h)
  }

  /** Wrapped text, for the fight screen too. */
  write(g: CanvasRenderingContext2D, s: string, x: number, y: number, width: number, size = TEXT, color = '#111d36'): void {
    this.text(g, s, x, y, width, size, color)
  }

  /** A sprite by cast id, for the fight screen too, `u` pixels to the unit. */
  figure(who: string, dir: Dir, frame: number, u = S): HTMLCanvasElement {
    return this.spriteFor(who, dir, frame, u)
  }

  /** A portrait drawn on the screen's pixels, for the fight screen too. */
  portraitOn(g: CanvasRenderingContext2D, face: HTMLCanvasElement, x: number, y: number): void {
    this.face(g, face, x, y)
  }

  get clock(): number {
    return this.time
  }

  /** A paper box with a Night border and a gold line along the top, on whole grid pixels. */
  private panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
    g.fillStyle = '#111d36'
    g.fillRect(x - 3, y - 3, w + 6, h + 6)
    g.fillStyle = '#f4efe4'
    g.fillRect(x, y, w, h)
    g.fillStyle = '#c9a86a'
    g.fillRect(x, y, w, 1)
  }

  /** Words wrapped to a width, as lines. */
  private lines(g: CanvasRenderingContext2D, s: string, width: number, size: number, italic = false): string[] {
    g.font = font(size, 400, false, italic)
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
  private text(g: CanvasRenderingContext2D, s: string, x: number, y: number, width: number, size = TEXT, color = '#111d36', italic = false): number {
    const lines = this.lines(g, s, width, size, italic)
    g.fillStyle = color
    g.textBaseline = 'top'
    lines.forEach((l, i) => g.fillText(l, x, y + i * (size + LEADING)))
    return lines.length
  }

  /** The biggest type, TEXT down, that fits the whole line in the box's three lines, so it never changes as it types. */
  private fitSize(g: CanvasRenderingContext2D, s: string, width: number, italic: boolean): number {
    for (const size of [14.25, 13.5, 12.75, 12, 11.25]) {
      g.font = font(size, 400, false, italic)
      let line = '', lines = 1
      for (const word of s.split(' ')) {
        const tryLine = line ? `${line} ${word}` : word
        if (g.measureText(tryLine).width > width && line) { lines++; line = word } else line = tryLine
      }
      if (lines <= 3) return size
    }
    return 10.5
  }

  private drawBeat(g: CanvasRenderingContext2D): void {
    const b = this.beat!
    const bx = 18, by = H - 84, bw = W - 36, bh = 69
    if (b.kind === 'say' || b.kind === 'narrate') {
      this.panel(g, bx, by, bw, bh)
      const shown = b.text.slice(0, Math.floor(this.shown))
      if (b.kind === 'say') {
        const isAnimal = ANIMAL_IDS.has(b.who)
        const face = isAnimal ? animalPortrait(b.who, b.mood, this.time) : portrait(b.who, b.mood, this.time, this.shown >= b.text.length)
        g.fillStyle = '#111d36'
        g.fillRect(bx + 3, by - 30, 66, 66)
        this.face(g, face, bx + 6, by - 27)
        const name = (isAnimal ? ANIMALS[b.who]?.name : C[b.who]?.name) ?? b.who
        g.font = font(13.5, 600, true)
        const nw = Math.round(g.measureText(name).width + 15)
        g.fillStyle = '#5d7044'
        g.fillRect(bx + 75, by - 14, nw, 18)
        g.fillStyle = '#f4efe4'
        g.textBaseline = 'top'
        g.fillText(name, bx + 82.5, by - 11.5)
        this.text(g, shown, bx + 75, by + 12, bw - 87, this.fitSize(g, b.text, bw - 87, false))
      } else this.text(g, shown, bx + 15, by + 12, bw - 30, this.fitSize(g, b.text, bw - 30, true), '#3a3f4a', true)
      if (this.shown >= b.text.length && Math.floor(this.time * 3) % 2) tri(g, [[bx + bw - 17, by + bh - 14], [bx + bw - 8, by + bh - 14], [bx + bw - 12.5, by + bh - 8]], '#111d36')
    }
    if (b.kind === 'choice') {
      // as wide as the longest option needs (up to the dialogue box), so an option never runs into the next
      g.font = font(13.5)
      const widest = Math.max(...b.options.map((o) => g.measureText(o).width))
      const w = Math.min(bw, Math.max(150, Math.ceil(widest) + 36)), tw = w - 30
      const tall = b.options.map((o) => this.lines(g, o, tw, 13.5).length * 18.75 + 5.25)
      const h = Math.round(tall.reduce((a, t) => a + t, 0) + 7.5), x = Math.max(bx, W - w - 21), y = by - h - 12
      this.panel(g, x, y, w, h)
      let oy = y + 9
      b.options.forEach((o, i) => {
        if (i === this.choice) tri(g, [[x + 9, oy + 3], [x + 15, oy + 7.5], [x + 9, oy + 12]], '#111d36')
        this.text(g, o, x + 21, oy, tw, 13.5)
        oy += tall[i] ?? 24
      })
    }
  }

  private drawRideUi(g: CanvasRenderingContext2D): void {
    const r = this.ride!
    const total = r.ride.minutes * 60
    this.panel(g, 18, 15, 444, 63)
    if (r.line) {
      // a line from the road takes the brief's place, so it never covers the riders
      const isAnimal = ANIMAL_IDS.has(r.line.who)
      const face = isAnimal ? animalPortrait(r.line.who, 0, this.time) : portrait(r.line.who, 0, this.time)
      this.face(g, face, 22, 17)
      const name = (isAnimal ? ANIMALS[r.line.who]?.name : C[r.line.who]?.name) ?? r.line.who
      g.font = font(12, 600, true)
      g.fillStyle = '#5d7044'
      g.textBaseline = 'top'
      g.fillText(name.toUpperCase(), 93, 19.5)
      this.text(g, r.line.text, 93, 34.5, 360, 13.5)
    } else {
      g.font = font(16.5, 700, true)
      g.fillStyle = '#111d36'
      g.textBaseline = 'top'
      g.fillText(r.ride.title, 30, 19.5)
      this.text(g, r.ride.brief, 30, 40.5, 420, 10.5, '#3a3f4a')
    }
    // the clock (counting up on an open ride), the band, the power
    const shownS = r.ride.open ? r.done : total - r.done
    const mm = Math.floor(shownS / 60), ss = Math.floor(shownS % 60)
    const bandH = r.ride.fury ? 46 : 30
    g.fillStyle = 'rgba(17,29,54,.82)'
    g.fillRect(18, 86, 444, bandH)
    g.font = font(18, 700, true)
    g.fillStyle = '#f4efe4'
    g.textBaseline = 'top'
    g.textAlign = 'right'
    g.fillText(`${mm}:${String(ss).padStart(2, '0')}`, 453, 90)
    g.textAlign = 'left'
    const gx = 30, gy = 93, gw = 210
    const at = (v: number) => Math.round(gx + (Math.min(1.5, v) / 1.5) * gw)
    const now = r.samples[r.samples.length - 1] ?? this.power
    g.fillStyle = 'rgba(244,239,228,.18)'
    g.fillRect(gx, gy, gw, 16)
    if (!r.ride.open) {
      g.fillStyle = '#5b8a3c'
      g.fillRect(at(r.ride.low), gy, at(r.ride.high) - at(r.ride.low), 16)
    }
    g.fillStyle = '#f4efe4'
    g.fillRect(at(now) - 1, gy - 2, 3, 20)
    const where = r.ride.open ? '' : now < r.ride.low ? ' \u00b7 easy' : now > r.ride.high ? ' \u00b7 too hard' : ' \u00b7 in band'
    this.text(g, `${Math.round(now * 100)} % FTP${where}`, gx + gw + 9, gy + 1.5, 150, 12, !r.ride.open && now > r.ride.high ? '#f0a07a' : '#f4efe4')
    if (r.ride.fury) {
      const over = r.samples.filter((v) => v > (r.ride.fury ?? 2)).length
      const full = Math.min(1, over / 600)
      g.fillStyle = 'rgba(17,29,54,.75)'
      g.fillRect(gx - 3, gy + 24, gw + 6, 14)
      g.fillStyle = '#be222a'
      g.fillRect(gx, gy + 27, Math.round(gw * full), 8)
      this.text(g, 'FURY', gx + gw + 9, gy + 25, 75, 10.5, '#e8a0a0')
    }
    // the keys, under the band
    const canStop = !!r.ride.open && r.done >= r.ride.open.stopAfter * 60
    const keys = (this.auto ? 'Auto-ride' : '\u2191 \u2193 power') + (canStop ? ' \u00b7 Z to stop here' : '')
    g.font = font(9.75)
    const kw = Math.round(g.measureText(keys).width + 12)
    g.fillStyle = 'rgba(17,29,54,.7)'
    g.fillRect(462 - kw, 86 + bandH + 3, kw, 15)
    g.fillStyle = '#d8d0c0'
    g.fillText(keys, 462 - kw + 6, 86 + bandH + 5.25)
    // done bar
    g.fillStyle = 'rgba(17,29,54,.75)'
    g.fillRect(18, 255, 444, 6)
    g.fillStyle = '#e8c95a'
    g.fillRect(18, 255, Math.round(444 * (r.done / total)), 6)
  }

  private drawCard(g: CanvasRenderingContext2D): void {
    const c = this.card!
    const a = Math.min(1, c.for)
    g.fillStyle = `rgba(5,7,12,${a})`
    g.fillRect(0, 0, W, H)
    g.globalAlpha = a
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#c9a86a'
    g.font = font(13.5, 600, true)
    g.fillText(`ACT I · CHAPTER ${c.chapter}`, 240, 112.5)
    g.fillStyle = '#f4efe4'
    g.font = font(33, 700, true)
    g.fillText(c.title, 240, 142.5)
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
