import { useEffect, useRef, useState } from 'react'
import type { Dir } from '@core/world/types'
import { gymById, gymOpen } from '@core/battles/gyms'
import { replayPractice, takePracticeTurn, trainerById, type Practice } from '@core/battles/trainers'
import type { HubAction } from '@core/battles/hub/town'
import { hallGuests, liveRow } from '@core/battles/hub/hall'
import { boutView, isLiveBout } from '@core/battles/match'
import { useCloud } from '../../../cloud/runtime'
import { useCommunity } from '../../../community/runtime'
import { community } from '../../../community/client'
import { useWardrobe } from '../../../wardrobe/store'
import { friendLook } from '../../../wardrobe/friend-look'
import { useCharges } from '../../../battles/bank'
import { petBouts, useBouts, useHall } from '../../../battles/bouts'
import { useGyms, walkIn } from '../../../battles/gyms'
import { picksOf, useTeam } from '../../../battles/team'
import { Button } from '../../../ui/Button'
import { PageHeader } from '../../../ui/PageHeader'
import { Arena, Log, Moves, TeamCard } from '../BoutsPage'
import { BoardCard } from '../BoardCard'
import { GymsCard } from '../GymsCard'
import { PenCard } from '../PenCard'
import { HubGame, type HubTalk } from './hub-game'
import { LiveDesk } from './LiveDesk'

type Open = { k: 'talk'; t: HubTalk } | { k: 'gym' } | { k: 'pen' } | { k: 'board' } | { k: 'practice'; p: Practice } | { k: 'desk'; id: string | null }

/** The town: walk up to trainers, the gyms, the Pen and the live hall. Every fight opens in the arena over it. */
export function TownPage() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef<HubGame | null>(null)
  const [open, setOpen] = useState<Open | null>(null)
  const [place, setPlace] = useState('')
  const [where, setWhere] = useState('')
  const signedIn = useCloud((s) => s.status.signedIn)
  const me = useCommunity((s) => s.profile?.userId ?? null)
  const friends = useCommunity((s) => s.friends)
  const nameOf = (id: string) => friends.find((f) => f.userId === id)?.name ?? 'A friend'
  const here = useHall(where === 'hub.hall', signedIn && !!me)
  const bouts = useBouts(signedIn ? me : null)
  const asked = me ? (bouts.rows ?? []).filter((r) => liveRow(r) && boutView(r, me)?.next === 'answer') : []

  useEffect(() => {
    const cv = canvas.current
    if (!cv || !cv.getContext('2d')) return
    const g = new HubGame(
      cv,
      (t) => setOpen({ k: 'talk', t }),
      (id, name) => {
        setWhere(id)
        setPlace(name)
      },
    )
    game.current = g
    return () => g.destroy()
  }, [])
  // friends in the hall stand on its floor
  const guests = here.map((f) => `${f.userId}:${nameOf(f.userId)}`).join('|')
  useEffect(() => {
    game.current?.setGuests('hub.hall', hallGuests(here, nameOf))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guests])
  // you walk the town as your own avatar, in your Locker look, and friends in the hall as theirs
  const myLook = useWardrobe((w) => w.look)
  useEffect(() => game.current?.setLook('you', myLook), [myLook])
  const hereIds = here.map((f) => f.userId).join('|')
  useEffect(() => {
    let live = true
    for (const f of here)
      community
        .riderAvatar(f.userId)
        .then((card) => live && card && game.current?.setLook(`friend:${f.userId}`, friendLook(card)))
        .catch(() => undefined)
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hereIds])
  useEffect(() => {
    game.current?.pause(open !== null)
    if (open && open.k !== 'talk') window.scrollTo?.({ top: 0 })
  }, [open])
  // Esc closes what's open
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])

  return (
    <div className="mx-auto max-w-5xl space-y-3 px-4 pb-16 md:px-8" data-testid="pet-town">
      <PageHeader title="The town" subtitle="Walk with the arrow keys, talk with Space. Trainers to practise on, eight gyms, the Pen and the live hall." />
      {asked.length > 0 && me && open?.k !== 'desk' && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-accent bg-accent/10 px-4 py-2">
          <span className="font-semibold">
            {asked.length === 1
              ? `${nameOf(asked[0]!.a === me ? asked[0]!.b : asked[0]!.a)} challenged you to a bout, ${isLiveBout(asked[0]!) ? 'both of you on the bike' : 'a minute a turn'}.`
              : `${asked.length} challenges are waiting at the desk.`}
          </span>
          <Button size="sm" onClick={() => setOpen({ k: 'desk', id: asked.length === 1 ? asked[0]!.id : null })}>
            Answer
          </Button>
        </div>
      )}
      <div className={`relative overflow-hidden rounded-xl border border-line bg-panel-2 ${open && open.k !== 'talk' ? 'hidden' : ''}`}>
        <canvas ref={canvas} className="block aspect-[16/9] w-full" style={{ imageRendering: 'pixelated' }} aria-label={`The town: ${place}`} />
        {open?.k === 'talk' && <TalkBox t={open.t} me={signedIn ? me : null} nameOf={nameOf} onClose={() => setOpen(null)} onGo={(o) => setOpen(o)} />}
      </div>
      {(!open || open.k === 'talk') && <Pad game={game} />}
      {open && open.k !== 'talk' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="ghost" onClick={() => setOpen(null)}>
              Back to town
            </Button>
          </div>
          {open.k === 'gym' && <GymPanel />}
          {open.k === 'pen' && <PenPanel />}
          {open.k === 'board' && <BoardPanel />}
          {open.k === 'desk' &&
            (me && signedIn ? (
              <LiveDesk
                me={me}
                rows={bouts.rows}
                here={here}
                nameOf={nameOf}
                refresh={bouts.refresh}
                openId={open.id}
                onOpen={(id) => setOpen({ k: 'desk', id })}
              />
            ) : (
              <p className="text-sm text-ink-dim">Sign in to CrankHog in Settings → Account to fight your friends in the hall.</p>
            ))}
          {open.k === 'practice' && <PracticePanel start={open.p} onDone={() => setOpen(null)} />}
        </div>
      )}
    </div>
  )
}

function TalkBox({
  t,
  me,
  nameOf,
  onClose,
  onGo,
}: {
  t: HubTalk
  me: string | null
  nameOf: (id: string) => string
  onClose: () => void
  onGo: (o: Open) => void
}) {
  const { team } = useTeam()
  const gyms = useGyms()
  const [said, setSaid] = useState<string | null>(null)
  const ready = team.length === 3
  const go = async (a: HubAction, onBike = false) => {
    setSaid(null)
    try {
      if (a.k === 'trainer') {
        if (!ready) throw new Error('Pick your three at the Pen first.')
        onGo({
          k: 'practice',
          p: { trainerId: a.trainerId, team: picksOf(team), turns: [] },
        })
      } else if (a.k === 'gym') {
        if (!gyms.run) {
          if (!ready) throw new Error('Pick your three at the Pen first.')
          await walkIn(a.gymId, picksOf(team))
        }
        onGo({ k: 'gym' })
      } else if (a.k === 'pen') onGo({ k: 'pen' })
      else if (a.k === 'board') onGo({ k: 'board' })
      else if (a.k === 'desk') onGo({ k: 'desk', id: null })
      else if (a.k === 'friend') {
        if (!me) throw new Error('Sign in to challenge a friend.')
        if (!ready) throw new Error('Pick your three at the Pen first.')
        await petBouts.ask(a.userId, picksOf(team), onBike ? 'live' : 'quick')
        onGo({ k: 'desk', id: null })
      }
    } catch (e) {
      setSaid(e instanceof Error ? e.message : String(e))
    }
  }
  const a = t.action
  const gym = a?.k === 'gym' ? gymById(a.gymId) : null
  const gymWon = gym ? gym.id in gyms.badges : false
  const gymShut = gym ? !gymOpen(gyms, gym.id) : false
  const label = !a
    ? null
    : a.k === 'trainer'
      ? 'Practice fight'
      : a.k === 'gym'
        ? gyms.run
          ? 'Back to the fight'
          : gymWon
            ? 'Fight again'
            : 'Fight'
        : a.k === 'pen'
          ? 'Your pets'
          : a.k === 'board'
            ? 'Leaderboard'
            : a.k === 'desk'
              ? 'The desk'
              : `Challenge ${nameOf(a.userId)}`
  // Space or Enter takes the offer, Esc walks away (on keyup, so the key that opened it doesn't take it at once)
  const take = useRef(() => {})
  useEffect(() => {
    take.current = () => {
      if (a && !(a.k === 'gym' && gymShut)) void go(a)
      else onClose()
    }
  })
  useEffect(() => {
    let armed = false
    const down = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') armed = true
    }
    const up = (e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && armed) {
        e.preventDefault()
        take.current()
      }
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])
  return (
    <div
      className="absolute inset-x-2 bottom-2 rounded-xl border-2 border-line-strong bg-panel/95 px-4 py-3 shadow-lg"
      role="dialog"
      aria-label={t.name || 'Sign'}
    >
      {t.name && <div className="eyebrow text-accent">{t.name}</div>}
      <p className="text-sm">{t.says}</p>
      {gym && gymShut && <p className="text-xs text-ink-dim">Beat the gym before this one first.</p>}
      {said && <p className="text-xs text-warn">{said}</p>}
      <div className="mt-2 flex gap-2">
        {a && label && (
          <Button size="sm" disabled={gymShut} onClick={() => void go(a)}>
            {label}
          </Button>
        )}
        {a?.k === 'friend' && (
          <Button size="sm" variant="secondary" onClick={() => void go(a, true)}>
            On the bike
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onClose}>
          {a ? 'Not now' : 'OK'}
        </Button>
      </div>
    </div>
  )
}

function GymPanel() {
  const { team } = useTeam()
  const bank = useCharges()
  return <GymsCard team={team} bank={bank} />
}

function PenPanel() {
  const { members, team } = useTeam()
  const bank = useCharges()
  const banked = Object.values(bank).reduce((a, n) => a + n, 0)
  return (
    <>
      <TeamCard members={members} team={team} banked={banked} />
      <PenCard team={team} bank={bank} />
    </>
  )
}

function BoardPanel() {
  const signedIn = useCloud((s) => s.status.signedIn)
  const me = useCommunity((s) => s.profile?.userId ?? null)
  const friends = useCommunity((s) => s.friends)
  if (!signedIn || !me) return <p className="text-sm text-ink-dim">Sign in to CrankHog in Settings → Account to see the board.</p>
  return <BoardCard me={me} nameOf={(id) => friends.find((f) => f.userId === id)?.name ?? 'A rider'} />
}

/** A practice fight with a trainer: nothing spent, nothing won or lost, gone when you walk away. */
function PracticePanel({ start, onDone }: { start: Practice; onDone: () => void }) {
  const [p, setP] = useState(start)
  const bank = useCharges()
  const tr = trainerById(p.trainerId)
  const r = replayPractice(p)
  if (!tr || !r) return null
  const over = r.bout.winner
  return (
    <div className="space-y-3" data-testid="practice-fight">
      <p className="font-semibold">
        Practice with {tr.name}. Round {r.bout.round}
      </p>
      {r.logs.length === 0 && <p className="text-ink-dim">“{tr.says}”</p>}
      <Arena
        bout={r.bout}
        logs={r.logs}
        side="a"
        theirs={`${tr.name}’s`}
        theme={tr.arena}
        ribbon={`PRACTICE  ·  ${tr.name.toUpperCase()}  ·  NOTHING ON IT  ·  `}
      />
      {over ? (
        <div className="flex items-center gap-3">
          <p className="font-semibold">{over === 'a' ? `You won. ${tr.name}: “${tr.lost}”` : `${tr.name} won. “${tr.won}”`}</p>
          <Button size="sm" onClick={() => setP({ ...p, turns: [] })}>
            Again
          </Button>
          <Button size="sm" variant="ghost" onClick={onDone}>
            Back to town
          </Button>
        </div>
      ) : (
        <Moves bout={r.bout} side="a" bank={bank} practice onTurn={(t) => setP(takePracticeTurn(p, t).practice)} />
      )}
      {r.logs.length > 0 && <Log logs={r.logs} side="a" them={tr.name} />}
    </div>
  )
}

/** Arrows and A for touch screens. */
function Pad({ game }: { game: React.RefObject<HubGame | null> }) {
  const hold = (d: Dir | 'act') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault()
      game.current?.press(d, true)
    },
    onPointerUp: () => game.current?.press(d, false),
    onPointerLeave: () => game.current?.press(d, false),
  })
  const key = 'h-12 w-12 rounded-lg border border-line-strong bg-panel-2 font-display text-lg active:bg-panel-3 select-none touch-none'
  return (
    <div className="flex items-center justify-between md:hidden">
      <div className="grid grid-cols-3 gap-1">
        <span />
        <button type="button" className={key} aria-label="Up" {...hold('up')}>
          ↑
        </button>
        <span />
        <button type="button" className={key} aria-label="Left" {...hold('left')}>
          ←
        </button>
        <span />
        <button type="button" className={key} aria-label="Right" {...hold('right')}>
          →
        </button>
        <span />
        <button type="button" className={key} aria-label="Down" {...hold('down')}>
          ↓
        </button>
        <span />
      </div>
      <button type="button" className={`${key} h-16 w-16 rounded-full`} aria-label="Talk" {...hold('act')}>
        A
      </button>
    </div>
  )
}
