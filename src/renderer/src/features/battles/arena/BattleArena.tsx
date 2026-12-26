import { useEffect, useRef, useState } from 'react'
import { arenaBeats, arenaPet } from '@core/battles/arena-script'
import { MAX_GRIT, type Bout, type BoutEvent, type SideId } from '@core/battles/bout'
import { moveById } from '@core/battles/moves'
import { plainName } from '@core/battles/pets'
import { cameOut } from '@core/battles/dex/index-list'
import { meet } from '../../../battles/pen'
import { createArena, type ArenaStage } from './stage'
import { stagePet } from './pet-sprite'

const SPEEDS = [1, 2, 4] as const

/**
 * The bout in the arena: both pets on their pads, and each new round played out move by move, its numbers the
 * round's own. A round already played when the arena opens isn't played again; the arena starts as the bout stands.
 */
export function BattleArena({
  bout,
  logs,
  side,
  theirs,
  theme = 'pen',
  ribbon,
  fill = false,
  onPlayed,
  inBall = false,
  boxed = false,
  what,
}: {
  bout: Bout
  logs: readonly BoutEvent[][]
  side: SideId
  theirs: string
  theme?: string
  ribbon?: string
  /** Fills the box it's in (the town's window), with no rounded frame or Grit line under it: the window shows those. */
  fill?: boolean
  /** Told how many rounds have played out in the arena, once each new one has: what's said after a fight waits for it. */
  onPlayed?: (rounds: number) => void
  /** The wild one is in a Hog ball: drawn into it where it stands, and back out when this goes false. */
  inBall?: boolean
  /** With `fill`, a box that keeps the arena's own 16 by 9 (a live bout's): nothing is drawn over its foot, so the
   * pets stand on their pads rather than lifted clear of the town window's boxes. */
  boxed?: boolean
  /** The kind of fight, for the log lines when the picture goes wrong. */
  what?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<ArenaStage | null>(null)
  const seen = useRef<{ bout: Bout; rounds: number } | null>(null)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1)
  // bumped to make the stage afresh when it's on screen and hasn't drawn its Hoggeymon for a while (a black picture)
  const [made, setMade] = useState(0)
  const foe: SideId = side === 'a' ? 'b' : 'a'
  // the fight as it stands, for a stage made afresh (a new arena with the same rounds): it starts with the pets on it
  const current = useRef({ bout, side, foe, rounds: logs.length })
  useEffect(() => {
    current.current = { bout, side, foe, rounds: logs.length }
  })

  useEffect(() => {
    const cv = canvas.current
    if (!cv || !cv.getContext('2d')) return // no canvas (tests): the words below still say it all
    const s = createArena(cv, {
      lift: fill && !boxed ? 24 : 0,
      plateScale: fill ? 0.68 : 1,
      theme,
      ribbon,
      petView: stagePet,
      moveName: (id) => moveById(id)?.name,
      what,
    })
    stage.current = s
    // a stage made again with nothing new to play (its arena changed, say) would otherwise wait for pets forever: black
    const c = current.current
    s.setPets(stagePet(arenaPet(c.bout, c.side)), stagePet(arenaPet(c.bout, c.foe)))
    s.setGrit(c.bout[c.side].grit, c.bout[c.foe].grit, MAX_GRIT)
    seen.current = { bout: c.bout, rounds: c.rounds }
    // the safety net: on screen with nothing drawn for over a second, the stage is made again in the same round
    // (three times at most, so a canvas that can't draw never loops)
    const born = performance.now()
    const watch = setInterval(() => {
      if (!s.shown() || made >= 3) return
      if (performance.now() - (s.drawnAt() || born) < 1200) return
      clearInterval(watch)
      console.warn(`battle arena: nothing drawn for a second, made again (arena ${theme}, ${c.bout[c.side].pets[c.bout[c.side].active]?.id ?? '?'} against ${c.bout[c.foe].pets[c.bout[c.foe].active]?.id ?? '?'}${what ? `, ${what}` : ''})`)
      setMade((n) => n + 1)
    }, 500)
    return () => {
      clearInterval(watch)
      s.destroy()
      stage.current = null
    }
  }, [theme, made]) // eslint-disable-line react-hooks/exhaustive-deps

  // whoever has come out on the other side is met, for the index
  const out = cameOut(bout, foe).join(' ')
  useEffect(() => {
    void meet(out.split(' '))
  }, [out])

  const wasInBall = useRef(false)
  useEffect(() => {
    if (inBall === wasInBall.current) return
    wasInBall.current = inBall
    stage.current?.inBall(inBall)
  }, [inBall])

  useEffect(() => {
    if (ribbon) stage.current?.setRibbon(ribbon)
  }, [ribbon])
  useEffect(() => {
    stage.current?.setSpeed(speed)
  }, [speed])

  useEffect(() => {
    const s = stage.current
    const told = logs.length
    if (!s) {
      onPlayed?.(told)
      return
    }
    const was = seen.current
    seen.current = { bout, rounds: logs.length }
    const grit = () => s.setGrit(bout[side].grit, bout[foe].grit, MAX_GRIT)
    if (!was) {
      s.setPets(stagePet(arenaPet(bout, side)), stagePet(arenaPet(bout, foe)))
      grit()
      onPlayed?.(told)
      return
    }
    if (logs.length === was.rounds + 1) {
      const beats = arenaBeats(was.bout, logs[logs.length - 1] ?? [], bout)
      void s.play(beats, side).then(() => {
        s.sync(stagePet(arenaPet(bout, side)), stagePet(arenaPet(bout, foe)))
        grit()
        onPlayed?.(told)
      })
    } else if (logs.length !== was.rounds) {
      void s.busy().then(() => {
        s.setPets(stagePet(arenaPet(bout, side)), stagePet(arenaPet(bout, foe)))
        grit()
        onPlayed?.(told)
      })
      // the same rounds again (the fight shown afresh as it ended): told once what's playing has played
    } else
      void s.busy().then(() => {
        // the same rounds with new names (the rider's own, read after the fight opened from a link): the plates say them
        if (bout !== was.bout) s.sync(stagePet(arenaPet(bout, side)), stagePet(arenaPet(bout, foe)))
        onPlayed?.(told)
      })
  }, [bout, logs, side, foe]) // eslint-disable-line react-hooks/exhaustive-deps

  const mine = arenaPet(bout, side)
  const them = arenaPet(bout, foe)
  const speedButton = (
    <button
      type="button"
      onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)}
      // just under their name card, top right
      className={`absolute right-2 rounded-md bg-black/50 px-2 py-0.5 font-display text-xs text-white/80 hover:bg-black/70 ${fill ? 'top-[14%]' : 'top-[19%]'}`}
      title="Play faster"
    >
      {speed}x
    </button>
  )
  if (fill)
    return (
      <div className="absolute inset-0 bg-[#05070f]">
        <canvas ref={canvas} className="block h-full w-full" aria-hidden="true" />
        {speedButton}
        <span className="sr-only">
          Your {plainName(mine.name)}, Legs {mine.max ? `${Math.round((mine.pct * mine.max) / 100)} of ${mine.max}` : `${Math.round(mine.pct)} %`}. {theirs} {plainName(them.name)},
          Legs {them.max ? `${Math.round((them.pct * them.max) / 100)} of ${them.max}` : `${Math.round(them.pct)} %`}.
        </span>
      </div>
    )
  return (
    <div className="space-y-1">
      <div className="relative overflow-hidden rounded-xl bg-[#05070f]">
        <canvas ref={canvas} className="block aspect-video w-full" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)}
          // just under their name card, top right
          className={`absolute right-2 rounded-md bg-black/50 px-2 py-0.5 font-display text-xs text-white/80 hover:bg-black/70 ${fill ? 'top-[14%]' : 'top-[19%]'}`}
          title="Play faster"
        >
          {speed}x
        </button>
      </div>
      <p className="font-display text-xs text-ink-dim">
        <span className="sr-only">
          Your {plainName(mine.name)}, Legs {mine.max ? `${Math.round((mine.pct * mine.max) / 100)} of ${mine.max}` : `${Math.round(mine.pct)} %`}. {theirs} {plainName(them.name)},
          Legs {them.max ? `${Math.round((them.pct * them.max) / 100)} of ${them.max}` : `${Math.round(them.pct)} %`}.{' '}
        </span>
        Your Grit {bout[side].grit} / {MAX_GRIT} · {theirs} Grit {bout[foe].grit} / {MAX_GRIT}
      </p>
    </div>
  )
}
