import { holds, type Flags } from '../../world/flags'
import { type Dir, type Place, type Script, type Step } from '../../world/types'

/**
 * Running a script: the UI asks for the next thing to show, shows it, and comes back with the player's answer.
 * Flags change as the script runs. Pure: every call returns a new run.
 */
export interface Run {
  /** The steps left, innermost block first. */
  readonly stack: readonly (readonly Step[])[]
  readonly flags: Flags
  /** The branches of a choice waiting for its answer. */
  readonly pending?: readonly (readonly Step[])[]
}

/** What the UI must do next. */
export type Beat =
  | { readonly kind: 'say'; readonly who: string; readonly text: string; readonly mood: number }
  | { readonly kind: 'narrate'; readonly text: string }
  | { readonly kind: 'choice'; readonly options: readonly string[]; readonly cancel: number | null; readonly start: number }
  | { readonly kind: 'warp'; readonly to: Place }
  | { readonly kind: 'face'; readonly who: string; readonly dir: Dir }
  | { readonly kind: 'ride'; readonly ride: string }
  | { readonly kind: 'chapter'; readonly chapter: number; readonly title: string }
  | { readonly kind: 'shake'; readonly seconds: number }
  | { readonly kind: 'fade'; readonly to: 'out' | 'in' }
  | { readonly kind: 'run'; readonly script: string }
  | { readonly kind: 'fight'; readonly fight: string; readonly phase: 1 | 2 }
  | { readonly kind: 'closeup'; readonly who: string | null; readonly mood: number }
  | { readonly kind: 'still'; readonly id: string | null }
  | { readonly kind: 'stage'; readonly id: string | null; readonly at?: string }
  | { readonly kind: 'act'; readonly id: string }
  | { readonly kind: 'end'; readonly act: number }
  | { readonly kind: 'leave'; readonly who: string; readonly now?: boolean }
  | { readonly kind: 'camera'; readonly who: string | null }
  | { readonly kind: 'back' }
  | { readonly kind: 'wait'; readonly seconds: number; readonly walks?: boolean }
  | {
    readonly kind: 'walk'
    readonly who: string
    readonly path: readonly Dir[]
    readonly to?: readonly (readonly [number, number])[]
    readonly together?: boolean
    readonly off?: boolean
    readonly toward?: string
    readonly facing?: Dir
    readonly apart?: boolean
    readonly marks?: string
    readonly near?: 'loin' | 'pal'
  }
  | { readonly kind: 'look'; readonly who: string; readonly as: string }
  | { readonly kind: 'come'; readonly who: string; readonly at?: readonly [number, number]; readonly dir?: Dir }
  | { readonly kind: 'done' }

/**
 * Whether the screen is faded out after a beat, given whether it was before. A ride or a fight draws its own world
 * (the road, the fight's ground), so a fade held out for the narration before it lifts as it starts; a chapter card
 * comes up out of black on its own.
 */
export function fadedAfter(beat: Beat, faded: boolean): boolean {
  if (beat.kind === 'fade') return beat.to === 'out'
  if (beat.kind === 'ride' || beat.kind === 'fight') return false
  return faded
}

/**
 * Whether a script opens a chapter or holds a closeup or a still (a new chapter's opening, the night): run from a talk, it's a
 * scene of its own, saved as it starts, so closing the page brings it back from its first line.
 */
export function opensScene(script: Script): boolean {
  return script.some((s) => 'chapter' in s || 'closeup' in s || 'still' in s || 'stage' in s || 'checkpoint' in s || ('if' in s && (opensScene(s.then) || opensScene(s.else ?? []))))
}

/**
 * The script a reload plays for a saved scene: `<id>.resumed` where there is one (a line to say where things stand,
 * then the scene), else the scene itself. Only a reload plays it, never the story on its way through.
 */
export function resumeWith(id: string, scripts: Readonly<Record<string, Script>>): string {
  const back = `${id}.resumed`
  return scripts[back] ? back : id
}

/** Whether a script is a checkpoint: a scene of its own that's saved as it starts even when run inside another. */
export function isCheckpoint(script: Script): boolean {
  return script.some((s) => 'checkpoint' in s)
}

/**
 * Whether a script opens on black (its first beat fades out): a reload into it, or a ride ending into it, goes
 * straight to black rather than showing the map for the moment a fade takes.
 */
export function startsDark(script: Script, flags?: Flags): boolean {
  for (const s of script) {
    if ('checkpoint' in s || 'set' in s || 'unset' in s) continue
    // (film round 5: the morning after opens on the film in the full version and on black in the other)
    if ('if' in s && flags) return startsDark((holds(flags, s.if) ? s.then : s.else) ?? [], flags)
    return 'fade' in s && s.fade === 'out'
  }
  return false
}

export function start(script: Script, flags: Flags): Run {
  return { stack: [script], flags }
}

/**
 * Runs to the next beat the UI has to show. Flag changes and branches happen on the way. A choice's answer goes
 * to `answer` before calling again.
 */
export function next(run: Run): { run: Run; beat: Beat } {
  let stack = [...run.stack]
  const flags = new Set(run.flags)
  for (let guard = 0; guard < 10_000; guard++) {
    const top = stack[stack.length - 1]
    if (!top) return { run: { stack: [], flags }, beat: { kind: 'done' } }
    const [step, ...rest] = top
    if (!step) {
      stack.pop()
      continue
    }
    stack[stack.length - 1] = rest
    if ('set' in step) flags.add(step.set)
    else if ('unset' in step) flags.delete(step.unset)
    else if ('checkpoint' in step) continue
    else if ('if' in step) {
      const branch = holds(flags, step.if) ? step.then : step.else
      if (branch) stack = [...stack, branch]
    } else if ('choice' in step) {
      return { run: { stack, flags, pending: step.then }, beat: { kind: 'choice', options: step.choice, cancel: cancelOf(step), start: step.start ?? 0 } }
    } else return { run: { stack, flags }, beat: beatOf(step) }
  }
  throw new Error('Script runs forever')
}

/** A last option that says no, which the cancel key picks when a choice doesn't name its own. */
const SAYS_NO = /^(Not |Leave it|Leave him|Let her go|Suit yourself)/

/** The option the cancel key picks: the choice's own `cancel`, else its last option when that one says no, else none. */
export function cancelOf(step: { readonly choice: readonly string[]; readonly cancel?: number | null }): number | null {
  if (step.cancel !== undefined) return step.cancel
  const last = step.choice.length - 1
  return SAYS_NO.test(step.choice[last] ?? '') ? last : null
}

function beatOf(step: Step): Beat {
  if ('say' in step) return { kind: 'say', who: step.say, text: step.text, mood: step.mood ?? 0 }
  if ('narrate' in step) return { kind: 'narrate', text: step.narrate }
  if ('warp' in step) return { kind: 'warp', to: step.warp }
  if ('face' in step) return { kind: 'face', who: step.face, dir: step.dir }
  if ('ride' in step) return { kind: 'ride', ride: step.ride }
  if ('chapter' in step) return { kind: 'chapter', chapter: step.chapter, title: step.title }
  if ('shake' in step) return { kind: 'shake', seconds: step.shake }
  if ('fade' in step) return { kind: 'fade', to: step.fade }
  if ('run' in step) return { kind: 'run', script: step.run }
  if ('fight' in step) return { kind: 'fight', fight: step.fight, phase: step.phase ?? 2 }
  if ('closeup' in step) return { kind: 'closeup', who: step.closeup, mood: step.mood ?? 0 }
  if ('still' in step) return { kind: 'still', id: step.still }
  if ('stage' in step) return step.at ? { kind: 'stage', id: step.stage, at: step.at } : { kind: 'stage', id: step.stage }
  if ('act' in step) return { kind: 'act', id: step.act }
  if ('end' in step) return { kind: 'end', act: step.end }
  if ('leave' in step) return step.now ? { kind: 'leave', who: step.leave, now: true } : { kind: 'leave', who: step.leave }
  if ('camera' in step) return { kind: 'camera', who: step.camera }
  if ('back' in step) return { kind: 'back' }
  if ('wait' in step) return step.walks ? { kind: 'wait', seconds: step.wait, walks: true } : { kind: 'wait', seconds: step.wait }
  if ('walk' in step) {
    const { walk, path, ...more } = step
    return { kind: 'walk', who: walk, path: path ?? [], ...more }
  }
  if ('look' in step) return { kind: 'look', who: step.look, as: step.as }
  if ('come' in step) return { kind: 'come', who: step.come, ...(step.at ? { at: step.at } : {}), ...(step.dir ? { dir: step.dir } : {}) }
  return { kind: 'done' }
}

/**
 * Whether the script's next beat on screen (past fades, warps, turns and the like) is a line or a choice: a fade
 * between two lines keeps the box's camera lift, so the fade is all that moves.
 */
export function lineAhead(run: Run, scripts: Readonly<Record<string, Script>>, pastWalks = false): boolean {
  let r = run
  for (let guard = 0; guard < 200; guard++) {
    const { run: on, beat } = next(r)
    r = on
    if (beat.kind === 'say' || beat.kind === 'narrate' || beat.kind === 'choice') return true
    if (beat.kind === 'run') { const sc = scripts[beat.script]; if (!sc) return false; r = call(r, sc); continue }
    if (['fade', 'warp', 'face', 'shake', 'leave', 'camera', 'look', 'come', 'back', 'closeup', 'still', 'stage'].includes(beat.kind)) continue
    // (Chapter 8 round 9) and, asked, past walks and waits: a walking beat between two lines of a scene
    if (pastWalks && (beat.kind === 'walk' || beat.kind === 'wait')) continue
    return false
  }
  return false
}

/**
 * (Chapter 8 round 10) Who speaks the script's next line, when the next beat on screen (past the beats nobody sees) is
 * someone's say: a narrated line about them ("Ivo sits down on the salt") is framed as their own line after it is.
 */
export function sayerAhead(run: Run, scripts: Readonly<Record<string, Script>>): string | null {
  let r = run
  for (let guard = 0; guard < 200; guard++) {
    const { run: on, beat } = next(r)
    r = on
    if (beat.kind === 'say') return beat.who
    if (beat.kind === 'run') { const sc = scripts[beat.script]; if (!sc) return null; r = call(r, sc); continue }
    if (['face', 'shake', 'leave', 'camera', 'look', 'come', 'back', 'closeup', 'still', 'stage'].includes(beat.kind)) continue
    return null
  }
  return null
}

/**
 * (Chapter 8 round 11) Who speaks next in this stretch of the scene, past other narrated lines too ("Ivo is delighted",
 * then "He went at every easy minute", then Ivo's "A final!"): the next say, or null at anything else (a choice, a fade,
 * a walk, the scene's end), so a narration is never framed for someone a scene away.
 */
export function sayerSoon(run: Run, scripts: Readonly<Record<string, Script>>): string | null {
  let r = run
  for (let guard = 0; guard < 200; guard++) {
    const { run: on, beat } = next(r)
    r = on
    if (beat.kind === 'say') return beat.who
    if (beat.kind === 'run') { const sc = scripts[beat.script]; if (!sc) return null; r = call(r, sc); continue }
    if (['narrate', 'face', 'shake', 'leave', 'camera', 'look', 'come', 'back', 'closeup', 'still', 'stage'].includes(beat.kind)) continue
    return null
  }
  return null
}

/**
 * (Chapter 8 round 11) Whoever a narrated line opens on by name ("Wren doesn\u2019t look at him", "Ivo is delighted"), of
 * those given (the people in the picture, by id and the name they go by), else null: the line is about them, so it's
 * framed for them rather than for whoever speaks after it.
 */
export function namedFirst(text: string, people: readonly { id: string; name: string }[]): string | null {
  for (const p of people) {
    if (!p.name) continue
    const rest = text.slice(p.name.length)
    if (text.startsWith(p.name) && /^(\s|\u2019s\b|,)/.test(rest)) return p.id
  }
  return null
}

/**
 * Whether the line just shown ends a section: past the beats nobody sees (turns, warps, the stage put back, a still
 * coming or going), the script runs into a checkpoint, fades, ends or asks something. The night's film plays its lines
 * on by themselves and stops for Z only there, so the player keeps the pace at each break; `runsOn` names checkpoints
 * it plays straight on into (saved all the same).
 */
export function breakAhead(run: Run, scripts: Readonly<Record<string, Script>>, runsOn: ReadonlySet<string> = new Set()): boolean {
  let r = run
  for (let guard = 0; guard < 200; guard++) {
    const { run: on, beat } = next(r)
    r = on
    if (beat.kind === 'run') {
      const sc = scripts[beat.script]
      // (a checkpoint the film runs on into is saved as it starts all the same: only the pause is gone)
      if (!sc || (isCheckpoint(sc) && !runsOn.has(beat.script))) return true
      r = call(r, sc)
      continue
    }
    if (['warp', 'face', 'shake', 'leave', 'camera', 'look', 'come', 'back', 'closeup', 'still', 'stage'].includes(beat.kind)) continue
    return !['say', 'narrate', 'act', 'wait', 'walk'].includes(beat.kind)
  }
  return true
}

/** Carries on into another script (a `run` beat), then back to the rest of this one. */
export function call(run: Run, script: Script): Run {
  return { stack: [...run.stack, script], flags: run.flags }
}

/** The answer to the choice `next` just returned: its branch runs next. */
export function answer(run: Run, index: number): Run {
  if (!run.pending) throw new Error('No choice waiting')
  const branch = run.pending[index] ?? []
  return { stack: [...run.stack, branch], flags: run.flags }
}

/**
 * The map a run warps to next, if a warp is still to come in it (its own steps, innermost block first, never inside a
 * branch it may not take): so the game can paint that map's picture before the warp (film round 11).
 */
export function warpAhead(run: Run): string | null {
  for (let i = run.stack.length - 1; i >= 0; i--) for (const s of run.stack[i]!) if ('warp' in s) return s.warp.map
  return null
}
