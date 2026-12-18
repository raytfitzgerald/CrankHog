// The fight screen: a story fight from @core/campaign played round by round on the battle engine. Pets fight beasts
// off the bike on banked charges (in the demo every charge is banked), so a move plays at once at Clean 1.00. Loin
// fights men on the bike: each move is an ask ridden first (here a stand-in with auto-ride or the power slider, sped
// up like story rides), and how cleanly it was ridden is its Clean.

import { activePet, canUse, costOf, moveById, swapIn, type BoutEvent, type BoutPet } from '@core/battles'
import {
  CLOSE_AT, cleanAt, fightById, fightFlags, joinsOn, manArt, playStoryRound, setUpFight, type Dir, type LoinMove, type SetupProblem,
  type StoryFight,
} from '@core/campaign'
import { animalPortrait, portrait } from './art/cast'
import { propPortrait, PROPS } from './art/props'
import type { Game, Input } from './game'

const NIGHT = '#111d36'
const PAPER = '#f4efe4'

interface Option {
  readonly label: string
  readonly detail: string
  readonly cost: number | null
  readonly ok: boolean
  readonly act: () => void
}

interface Riding {
  readonly move: LoinMove
  done: number
  samples: number[]
}

/** The art for a fighter, by its bout id and name. */
/** Moves shown at once in the menu; it scrolls past that, so it never covers the status boxes. */
const ROWS = 4

function artOf(p: BoutPet, side: 'a' | 'b', f: StoryFight): string {
  if (f.phase === 2) return side === 'a' ? 'loin' : manArt(f.fight.man?.name ?? '')
  if (side === 'a') return p.id
  const name = p.name.toLowerCase()
  return PROPS.has(name) ? name : ['bracken', 'gristle', 'pip', 'mouse'].includes(name) ? name : 'badger'
}

export class FightScreen {
  private f: StoryFight
  private readonly lines: string[] = []
  private shown = 0
  private choice = 0
  private top = 0
  private riding: Riding | null = null
  private over: 'won' | 'lost' | 'ended' | null = null
  private hit: { side: 'a' | 'b'; for: number } | null = null
  /** Set once the last line of a finished fight has been read. */
  done = false

  private constructor(f: StoryFight, private readonly game: Game) {
    this.f = f
    const foe = activePet(f.bout.b)
    if (f.phase === 1) this.say(`${foe.name} wants a fight. ${activePet(f.bout.a).name} goes in.`)
    else this.say(f.fight.man?.legs === null ? `${foe.name}. You can\u2019t drop him. See how close you get.` : `${foe.name}. Loin against ${foe.name}, on the bike.`)
    if (f.joined.length) this.say(`${f.joined.map((p) => p.name).join(' and ')} ${f.joined.length > 1 ? 'are' : 'is'} with them, and will strike every third round.`)
  }

  static open(id: string, phase: 1 | 2, flags: ReadonlySet<string>, chapter: number, game: Game): FightScreen | SetupProblem {
    const f = setUpFight(id, phase, flags, chapter)
    return typeof f === 'string' ? f : new FightScreen(f, game)
  }

  /** The script that follows a fight: a boss's pet phase leads into its race (`<id>.p1`), the rest to `<id>.after`. */
  static afterScript(id: string, phase: 1 | 2): string {
    return phase === 1 && fightById(id)?.kind === 'boss' ? `${id}.p1` : `${id}.after`
  }

  /** The flags the fight leaves and the script after it; `win` forces the outcome (the dev panel's skip). */
  result(win?: boolean): { set: string[]; unset: string[]; after: string } {
    const unwinnable = this.f.phase === 2 && this.f.fight.man?.legs === null
    const over = win === undefined ? this.over ?? 'lost' : win ? (unwinnable ? 'ended' : 'won') : 'lost'
    const f = win && unwinnable ? { ...this.f, dealt: Math.max(this.f.dealt, CLOSE_AT) } : this.f
    const flags = fightFlags(f, over)
    return { set: [...flags.set, ...joinsOn(f, over)], unset: flags.unset, after: FightScreen.afterScript(f.fight.id, f.phase) }
  }

  private say(s: string): void {
    this.lines.push(s)
  }

  private nameOf(side: 'a' | 'b', id: string): string {
    return this.f.bout[side].pets.find((p) => p.id === id)?.name ?? id
  }

  private moveName(side: 'a' | 'b', moveId: string): string {
    if (side === 'a' && this.f.phase === 2) return this.f.moves.find((m) => m.moveId === moveId)?.name ?? moveById(moveId)?.name ?? moveId
    return moveById(moveId)?.name ?? moveId
  }

  private tell(log: readonly BoutEvent[]): void {
    for (const e of log) {
      if (e.k === 'move') this.say(`${this.nameOf(e.side, e.pet)}: ${this.moveName(e.side, e.move)}.${e.clean < 0.95 ? ' Ridden ragged.' : ''}`)
      else if (e.k === 'rest') this.say(`${this.nameOf(e.side, e.pet)} ${e.why === 'grit' ? 'has no Grit left, and rests.' : 'rests.'}`)
      else if (e.k === 'hit') {
        const how = e.damage === 0 ? 'It doesn\u2019t land.' : e.eff > 1 ? `It lands hard: ${e.damage}.` : e.eff < 1 ? `It glances off: ${e.damage}.` : `It hits for ${e.damage}.`
        this.say(e.blocked && e.damage > 0 ? `${how} Half of it blocked.` : how)
        this.hit = { side: e.side === 'a' ? 'b' : 'a', for: 0.4 }
      } else if (e.k === 'reflect') this.say(`${e.damage} of it comes back.`)
      else if (e.k === 'heal') this.say(`Legs back: ${e.amount}.`)
      else if (e.k === 'extra') this.say(`${e.name} goes for you: ${e.damage}.`)
      else if (e.k === 'bonk') this.say(`${this.nameOf(e.side, e.pet)} is spent.`)
      else if (e.k === 'in') this.say(`${this.nameOf(e.side, e.pet)} comes in.`)
    }
  }

  private play(moveId: string | null, clean = 1, deflected = 0): void {
    const out = playStoryRound(this.f, moveId ? { moveId, clean } : null, deflected)
    this.f = out.fight
    this.tell(out.log)
    if (out.over) {
      this.over = out.over
      const foe = activePet(this.f.bout.b).name
      if (out.over === 'won') this.say(this.f.phase === 1 ? `${foe} gives up.` : `${foe} is done.`)
      else if (out.over === 'lost') this.say(this.f.phase === 1 ? 'Your pets are spent.' : 'Loin can\u2019t go on.')
      else this.say(this.f.dealt >= CLOSE_AT ? 'The line. You were right there.' : 'The line. Not close enough.')
    }
  }

  private options(): Option[] {
    const side = this.f.bout.a
    if (this.f.phase === 1) {
      const pet = activePet(side)
      const out: Option[] = pet.moves.map((id) => {
        const m = moveById(id)
        return { label: m?.name ?? id, detail: `${m?.type ?? ''}. ${m?.does ?? ''}${m?.free ? '' : ' Banked.'}`, cost: m ? costOf(side, m) : null, ok: canUse(side, id), act: () => this.play(id) }
      })
      side.pets.forEach((p, i) => {
        if (i !== side.active && p.legs > 0) out.push({ label: `Swap to ${p.name}`, detail: `${p.type}, level ${p.level}. Costs the round.`, cost: null, ok: true, act: () => { this.f = { ...this.f, bout: swapIn(this.f.bout, 'a', i) }; this.say(`${p.name} goes in.`); this.play(null) } })
      })
      return out
    }
    return this.f.moves.map((m) => {
      const mv = moveById(m.moveId)
      return {
        label: m.name,
        detail: `${m.ask}. ${mv?.does ?? ''}`,
        cost: mv ? costOf(side, mv) : null,
        ok: canUse(side, m.moveId),
        act: () => { this.riding = { move: m, done: 0, samples: [] } },
      }
    })
  }

  update(dt: number, input: Input): void {
    if (this.hit) { this.hit.for -= dt; if (this.hit.for <= 0) this.hit = null }
    const line = this.lines[0]
    if (line !== undefined) {
      this.shown += dt * 60
      if (input.act) {
        if (this.shown < line.length) this.shown = line.length
        else { this.lines.shift(); this.shown = 0 }
      }
      return
    }
    if (this.over) { this.done = true; return }
    if (this.riding) return this.ride(dt, input)
    const opts = this.options()
    if (input.up) this.choice = (this.choice + opts.length - 1) % opts.length
    if (input.down) this.choice = (this.choice + 1) % opts.length
    this.choice = Math.min(this.choice, opts.length - 1)
    if (this.choice < this.top) this.top = this.choice
    if (this.choice > this.top + ROWS - 1) this.top = this.choice - ROWS + 1
    const o = opts[this.choice]
    if (input.act && o?.ok) o.act()
  }

  /** The ask, ridden: auto-ride rides it in the band; otherwise the power slider (↑ ↓) is what you rode. */
  private ride(dt: number, input: Input): void {
    const r = this.riding!
    const g = this.game
    if (input.up) g.power = Math.min(3, g.power + 0.05)
    if (input.down) g.power = Math.max(0.2, g.power - 0.05)
    const before = r.done
    r.done = Math.min(r.move.seconds, r.done + dt * g.speed)
    const band = r.move.hi === null ? r.move.lo + 0.2 : (r.move.lo + r.move.hi) / 2
    for (let i = Math.floor(before); i < Math.floor(r.done); i++) r.samples.push(g.auto ? band : g.power)
    if (r.done < r.move.seconds) return
    const avg = r.samples.length ? r.samples.reduce((a, b) => a + b, 0) / r.samples.length : band
    this.riding = null
    this.play(r.move.moveId, cleanAt(r.move, avg), g.auto ? 0.5 : 0)
  }

  /* ---------------- drawing ---------------- */

  drawWorld(g: CanvasRenderingContext2D): void {
    const t = this.game.clock
    const night = this.f.fight.chapter >= 4
    const sky = g.createLinearGradient(0, 0, 0, 100)
    sky.addColorStop(0, night ? '#0c1428' : '#8ac8e8')
    sky.addColorStop(1, night ? '#1e2a48' : '#d8ecf4')
    g.fillStyle = sky
    g.fillRect(0, 0, 320, 180)
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = layer ? '#5b8a3c' : '#7aa860'
      g.beginPath()
      g.moveTo(0, 180)
      for (let x = 0; x <= 320; x += 4) g.lineTo(x, 70 + layer * 16 + Math.sin(x / (40 + layer * 20) + layer) * 8)
      g.lineTo(320, 180)
      g.fill()
    }
    // the two patches of ground they stand on
    g.fillStyle = '#4a7530'
    g.beginPath(); g.ellipse(232, 92, 40, 9, 0, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(88, 126, 48, 10, 0, 0, Math.PI * 2); g.fill()
    const a = activePet(this.f.bout.a), b = activePet(this.f.bout.b)
    const frame = Math.floor(t * 3) % 2 ? 0 : 5
    const shake = (side: 'a' | 'b') => (this.hit?.side === side ? Math.round(Math.sin(t * 80) * 3) : 0)
    const draw = (who: string, dir: Dir, x: number, y: number, side: 'a' | 'b', alive: boolean) => {
      const s = this.game.figure(who, dir, frame)
      g.globalAlpha = alive ? (this.hit?.side === side && Math.floor(t * 20) % 2 ? 0.4 : 1) : 0.3
      g.drawImage(s, Math.round(x - s.width) + shake(side), Math.round(y - s.height * 2), s.width * 2, s.height * 2)
      g.globalAlpha = 1
    }
    draw(artOf(b, 'b', this.f), 'left', 232, 94, 'b', b.legs > 0)
    draw(artOf(a, 'a', this.f), 'right', 88, 128, 'a', a.legs > 0)
    // beasts that joined the man phase, watching from the side
    this.f.joined.forEach((p, i) => {
      const s = this.game.figure(p.name.toLowerCase() === 'bracken' ? 'bracken' : 'badger', 'left', frame)
      g.drawImage(s, 272 + i * 14, 70)
    })
  }

  drawUi(g: CanvasRenderingContext2D): void {
    const a = activePet(this.f.bout.a), b = activePet(this.f.bout.b)
    this.status(g, b, 24, 20, this.f.bout.b.grit, this.f.phase === 2 && this.f.fight.man?.legs === null)
    this.status(g, a, 376, 186, this.f.bout.a.grit, false)
    g.textBaseline = 'top'
    g.font = '600 15px "Saira Condensed", system-ui, sans-serif'
    g.fillStyle = PAPER
    g.textAlign = 'right'
    g.fillText(`${this.f.fight.name.toUpperCase()}  \u00b7  ROUND ${this.f.bout.round}`, 616, 20)
    g.textAlign = 'left'
    const line = this.lines[0]
    if (line !== undefined) {
      this.game.frame(g, 24, 264, 592, 76)
      this.game.write(g, line.slice(0, Math.floor(this.shown)), 40, 276, 560)
      return
    }
    if (this.riding) return this.drawRiding(g)
    if (this.over) return
    const opts = this.options()
    this.game.frame(g, 24, 252, 592, 92)
    const sel = opts[this.choice]
    if (sel) this.game.write(g, sel.detail, 40, 262, 300, 15, '#3a3f4a')
    const rows = Math.min(ROWS, opts.length)
    this.game.frame(g, 360, 248 - rows * 22 + 92, 256, rows * 22 + 4)
    const y0 = 248 - rows * 22 + 94
    g.fillStyle = '#9a9a9a'
    if (this.top > 0) { g.beginPath(); g.moveTo(600, y0 + 4); g.lineTo(606, y0 - 2); g.lineTo(612, y0 + 4); g.fill() }
    if (this.top + rows < opts.length) { const yb = y0 + rows * 22; g.beginPath(); g.moveTo(600, yb - 2); g.lineTo(606, yb + 4); g.lineTo(612, yb - 2); g.fill() }
    opts.slice(this.top, this.top + rows).forEach((o, k) => {
      const i = k + this.top
      const y = y0 + k * 22
      if (i === this.choice) { g.fillStyle = NIGHT; g.beginPath(); g.moveTo(368, y + 5); g.lineTo(375, y + 10); g.lineTo(368, y + 15); g.fill() }
      g.font = '17px "Atkinson Hyperlegible", system-ui, sans-serif'
      g.fillStyle = o.ok ? NIGHT : '#9a9a9a'
      g.fillText(o.label, 382, y + 2)
      if (o.cost !== null) { g.textAlign = 'right'; g.fillText(o.cost ? `${o.cost} Grit` : 'free', 606, y + 2); g.textAlign = 'left' }
    })
    if (this.f.phase === 2) this.game.write(g, this.game.auto ? 'Auto-ride rides each ask in its band.' : 'You ride each ask: \u2191 \u2193 set your power.', 40, 318, 300, 13, '#6a6f7a')
    else this.game.write(g, 'Off the bike, on banked charges.', 40, 318, 300, 13, '#6a6f7a')
  }

  private status(g: CanvasRenderingContext2D, p: BoutPet, x: number, y: number, grit: number, endless: boolean): void {
    this.game.frame(g, x, y, 240, 56)
    const face = p.id === 'loin' || p.id.startsWith('man-') ? portrait(p.id === 'loin' ? 'loin' : manArt(p.name), 0, 0) : PROPS.has(p.name.toLowerCase()) ? propPortrait(p.name.toLowerCase()) : animalPortrait(p.id.startsWith('beast-') ? p.name.toLowerCase() : p.id, 0, 0)
    g.drawImage(face, x + 4, y + 4, 48, 48)
    g.font = '700 18px "Saira Condensed", system-ui, sans-serif'
    g.fillStyle = NIGHT
    g.textBaseline = 'top'
    g.fillText(p.id === 'loin' || p.id.startsWith('man-') ? p.name : `${p.name}  Lv ${p.level}`, x + 60, y + 4)
    const bw = 170
    g.fillStyle = '#d8d0c0'
    g.fillRect(x + 60, y + 28, bw, 8)
    if (endless) {
      const share = Math.min(1, this.f.dealt / CLOSE_AT)
      g.fillStyle = '#c9a86a'
      g.fillRect(x + 60, y + 28, bw * share, 8)
      g.font = '12px "Atkinson Hyperlegible", system-ui, sans-serif'
      g.fillStyle = '#3a3f4a'
      g.fillText('How close you are', x + 60, y + 40)
      return
    }
    const share = p.legs / p.stats.legs
    g.fillStyle = share > 0.5 ? '#5b8a3c' : share > 0.2 ? '#e8c95a' : '#be222a'
    g.fillRect(x + 60, y + 28, bw * share, 8)
    g.font = '12px "Atkinson Hyperlegible", system-ui, sans-serif'
    g.fillStyle = '#3a3f4a'
    g.fillText(`Legs ${Math.round(p.legs)}/${Math.round(p.stats.legs)}  \u00b7  Grit ${grit}`, x + 60, y + 40)
  }

  private drawRiding(g: CanvasRenderingContext2D): void {
    const r = this.riding!
    this.game.frame(g, 24, 252, 592, 92)
    g.font = '700 22px "Saira Condensed", system-ui, sans-serif'
    g.fillStyle = NIGHT
    g.textBaseline = 'top'
    g.fillText(r.move.name, 40, 258)
    this.game.write(g, r.move.ask, 200, 262, 400, 16, '#3a3f4a')
    const left = r.move.seconds - r.done
    g.font = '700 22px "Saira Condensed", system-ui, sans-serif'
    g.textAlign = 'right'
    g.fillText(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, 600, 258)
    g.textAlign = 'left'
    const gx = 40, gy = 296, gw = 380
    const at = (v: number) => gx + (Math.min(2, v) / 2) * gw
    g.fillStyle = '#d8d0c0'
    g.fillRect(gx, gy, gw, 16)
    g.fillStyle = '#5b8a3c'
    g.fillRect(at(r.move.lo), gy, (r.move.hi === null ? gx + gw : at(r.move.hi)) - at(r.move.lo), 16)
    const now = r.samples.at(-1) ?? (this.game.auto ? r.move.lo : this.game.power)
    g.fillStyle = NIGHT
    g.fillRect(at(now) - 2, gy - 3, 4, 22)
    this.game.write(g, `${Math.round(now * 100)} % FTP${this.game.auto ? ' \u00b7 auto-ride' : ''}`, gx + gw + 14, gy - 1, 180, 15, '#3a3f4a')
    g.fillStyle = '#e8c95a'
    g.fillRect(24, 340, 592 * (r.done / r.move.seconds), 4)
  }
}
