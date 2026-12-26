// Multiplayer, all of it in one window (Ray, 24 December 2026: "it should all be contained in the window where the user
// walks around... with like maybe a menu the user can bring up", "very much like pokemon please"). You walk the world;
// people, signs and doors open what they're for; the start menu (Esc or M) has your pets, your bouts, the badge case,
// the board and the map; and every fight opens over the world in the same window and closes back onto it.
import { newLuck } from '../../../battles/luck'
import type { Habitat } from '@core/battles/habitats'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import type { Dir } from '@core/world/types'
import { isOpen, meetsNow, replayWild, TIRED_RIDE_MIN, type Caught, type Encounter } from '@core/battles/catching'
import { xpForLevel } from '@core/battles/xp'
import { PetCard } from './PetCard'
import { IndexScreen } from './IndexScreen'
import { gymById, gymOpen, openRunAt, replayGym } from '@core/battles/gyms'
import { hallGuests } from '@core/battles/hub/hall'
import { inTheBarn, PADDOCK_ID, PADDOCK_IN, paddockGuests } from '@core/battles/hub/paddock'
import { roamGuests } from '@core/battles/hub/roam'
import type { HubPerson } from '@core/battles/hub/kit'
import { HUB, outdoorOf, TOWNS, type HubAction } from '@core/battles/hub/town'
import { boutView, isLiveBout, LUCK_FROM_RULES, TURN_CLOCKS, type BoutRow, type Turn, type TurnClock } from '@core/battles/match'
import { clockOf, rivalWords, type Rival } from '@core/battles/together'
import { kindWords, petKind, plainName } from '@core/battles/pets'
import { landmarkState, questById, questHints, rodeSinceIn } from '@core/battles/hub/quests'
import { gymTrainerPassed, isGuard, replayPractice, takePracticeTurn, trainerById, type Practice } from '@core/battles/trainers'
import { beatGuard, useGuards } from '../../../battles/guards'
import { townCard, type TownCard } from '@core/battles/hub/feel'
import { profileKey } from '../../../platform/web-profiles'
import { useCloud } from '../../../cloud/runtime'
import { communityStore, refreshCommunity, useCommunity } from '../../../community/runtime'
import { community } from '../../../community/client'
import { useWardrobe } from '../../../wardrobe/store'
import { friendLook } from '../../../wardrobe/friend-look'
import { useCharges } from '../../../battles/bank'
import { petBouts, takeTurn, useBouts, useHall, useRoam } from '../../../battles/bouts'
import { endingLines } from '../bout-lines'
import { payQuests, type QuestPaid } from '../../../battles/quest-rewards'
import { ALL_QUESTS, QUEST_REWARDS, rewardWords } from '@core/battles/hub/quest-rewards'
import { useBorrowed } from '../../../battles/borrow'
import { borrowsLeft, finishedBouts, NEW_RIDER_BOUTS, newcomerWords, withBorrows, wouldBorrow } from '@core/battles/borrow'
import { boutsStore, useBoutsState } from '../../../battles/bouts-store'
import { gainWords, newsWords } from '../../../battles/runtime'
import { sendWave } from '../../../community/waves'
import { whyNoWinXp, type Gain } from '@core/battles/earn-xp'
import type { Bout, BoutEvent, SideId } from '@core/battles/bout'
import { gymTurn, useGyms, walkIn, walkOut } from '../../../battles/gyms'
import { changeQuests, useQuests } from '../../../battles/quests'
import {
  chooseStarter,
  evolveInPen,
  fenGreets,
  FIRST_SYNC_WAIT_MS,
  mayStillSync,
  foundInGrass,
  HOG_BALL,
  nameCaught,
  PEN_LOADING,
  throwAtWild,
  letPetGo,
  notNowInPen,
  STAGES,
  startFight,
  meet,
  meetFromSave,
  usePen,
  wildTurn,
  putOutQuestFind,
  xpFromWin,
} from '../../../battles/pen'
import { pendingEvolutions, readyToEvolve, seenKinds } from '@core/battles/evolution'
import { EvolveScene } from './EvolveScene'
import { ShopScreen } from './ShopScreen'
import { sawNews, unseenNews } from '../../../battles/synced-rides'
import { syncedNewsLines } from './training-words'
import { LOAN_LEVEL, picksOf, useTeam } from '../../../battles/team'
import { useItem as spendItem } from '../../../hogbucks/shop'
import { spendItem as spendBattleItem, useItemCount, usePriceOf } from '../../../battles/items'
import { GEL, GEL_TURN, gelProblem } from '@core/battles/items'
import { catchChance, chanceWords } from '@core/battles/throw'
import { useNow } from '../../../ui/useNow'
import { useHogbucks } from '../../../hogbucks/store'
import { FightScreen, type FightName } from './FightScreen'
import { pushToast, useRide } from '../../../stores/ride'
import { GBox, MenuList, NameBox, TalkBox, type Choice } from './game-ui'
import { hasPad, pressPad, useGameKeys, type GameKey } from './game-keys'
import { HubGame, type HubSpot, type HubTalk } from './hub-game'
import { trackLayout, trackWorkout, type TrackOptions } from '@core/battles/track'
import { track } from '../../../usage/track'
import { followTraining, trainingRun, useTraining } from '../../../battles/training'
import { TrainingRide } from './TrainingRide'
import { TrainingScreen } from './TrainingScreen'
import { homeOf } from '@core/battles/areas'
import { startWorkout } from '../../workouts/start'
import { LiveBout } from './LiveBout'
import { type AskOpts, BadgesScreen, BoardScreen, DeskScreen, MapScreen, PetsScreen, PostScreen, StarterScreen, TrackScreen } from './screens'
import { crossedAsk, crossedAsks, errorWords, goneWords, shortWait } from '../bout-rows'

/**
 * How a fight that just ended stands, held on screen: the round that ended it plays out in the arena, then what it
 * means is said with the way on (Ray, 25 December 2026: the town used to jump off the fight before the last move
 * showed). The fight's own record has moved on by then (a lost wild fight starts again from nothing), so it's kept here.
 */
interface FightEnd {
  bout: Bout
  logs: BoutEvent[][]
  them: string
  theme: string
  ribbon: string
  said: string
  /** What comes next (the ball, the badge, the leader's words), once the rider has seen the end and picked Next. */
  then: () => void
}

/** What the box says while the end of a fight is being saved, should the round play out before the save lands. */
const WAIT = 'One moment…'

/** A fight's record with one more turn on it, as the arena should show it ending (the gel round counted as the core does). */
/** What a Hoggeymon can stand on in the paddock. */
const paddockWalk = (ch: string): boolean => HUB[PADDOCK_ID]?.map.legend[ch]?.walk ?? false

function withTurn<T extends { turns: readonly Turn[]; gels?: readonly number[] }>(x: T, t: Turn, gel: boolean): T {
  return { ...x, turns: [...x.turns, gel ? GEL_TURN : t], ...(gel ? { gels: [...(x.gels ?? []), x.turns.length] } : {}) }
}

const NO_EARNERS = 'No XP: test and loaned Hoggeymon don’t earn any. Put one of your own on the team.'

type Over =
  | { k: 'talk'; name?: string; lines: readonly string[]; choices?: readonly Choice[]; then?: () => void }
  | { k: 'menu' }
  | { k: 'pets' }
  | { k: 'index' }
  | { k: 'badges' }
  | { k: 'board' }
  | { k: 'map' }
  | { k: 'post' }
  | { k: 'desk' }
  | { k: 'bout'; id: string }
  | { k: 'practice'; p: Practice }
  | { k: 'gym'; end?: FightEnd }
  | { k: 'wild'; rideId: string; end?: FightEnd }
  | { k: 'starter' }
  | { k: 'track' }
  | { k: 'training' }
  | { k: 'name'; title: string; placeholder: string; done: (name: string) => void }
  | { k: 'evolve'; uid: string; name: string; from: string; into: string }
  | { k: 'shop'; town: string; keeper: string }
  | { k: 'card'; uid: string }

/** What a challenge taken may show over: a menu, shop, list or talk box, never a fight, a ride or an evolution. */
const OVER_NEWS: ReadonlySet<Over['k']> = new Set(['talk', 'menu', 'pets', 'index', 'badges', 'board', 'map', 'post', 'desk', 'starter', 'name', 'shop', 'card'])

/** Where you were and the towns you've been to, kept between visits (this device and profile). */
interface Kept {
  readonly at: HubSpot | null
  readonly visited: readonly string[]
}
const KEPT = 'battles.town.kept'
function readKept(): Kept {
  try {
    const v = JSON.parse(localStorage.getItem(profileKey(KEPT)) ?? 'null') as Partial<Kept> | null
    const at = v?.at && typeof v.at.map === 'string' && HUB[v.at.map] && typeof v.at.x === 'number' && typeof v.at.y === 'number' ? (v.at as HubSpot) : null
    const visited = Array.isArray(v?.visited) ? v.visited.filter((m): m is string => typeof m === 'string' && !!HUB[m]) : []
    return { at, visited: visited.length ? visited : ['hub.town'] }
  } catch {
    return { at: null, visited: ['hub.town'] }
  }
}
const writeKept = (k: Kept): void => {
  try {
    localStorage.setItem(profileKey(KEPT), JSON.stringify(k))
  } catch {
    // a full or blocked store: the town just opens in the square next time
  }
}

/** The chance a step finds a pet that followed the rider home, where one waits. */
const GRASS_CHANCE = 0.18

export function TownPage() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const game = useRef<HubGame | null>(null)
  const [first] = useState(readKept)
  const kept = useRef<Kept>(first)
  // back in town with a training session still on (or just over): straight to its screen
  const [over, setOver] = useState<Over | null>(() => (trainingRun() ? { k: 'training' } : null))
  // a step in the grass looking for a pet, and whether anything's open over the town by the time one turns up
  const finding = useRef(false)
  const overRef = useRef(over)
  useEffect(() => {
    overRef.current = over
  }, [over])
  const [busy, setBusy] = useState(false)
  const [where, setWhere] = useState(first.at?.map ?? 'hub.town')
  const [place, setPlace] = useState('')
  const [arrived, setArrived] = useState<TownCard | null>(null)
  useEffect(() => {
    if (!arrived) return
    const t = setTimeout(() => setArrived(null), 5000)
    return () => clearTimeout(t)
  }, [arrived])
  const [visited, setVisited] = useState<readonly string[]>(first.visited)
  const [size, setSize] = useState({ w: 640, h: 360 })
  // a phone held upright: the 16 by 9 window is a strip, so it goes to the top with a word to turn the phone
  const [upright, setUpright] = useState(false)
  const navigate = useNavigate()
  const linked = (useSearch({ strict: false }) as { bout?: string }).bout ?? null

  const signedIn = useCloud((s) => s.status.signedIn)
  const me = useCommunity((s) => s.profile?.userId ?? null)
  const everyone = useCommunity((s) => s.friends)
  const friends = useMemo(() => everyone.filter((f) => f.direction === 'friend').map((f) => ({ userId: f.userId, name: f.name })), [everyone])
  const nameOf = (id: string) => everyone.find((f) => f.userId === id)?.name ?? 'A friend'
  const knownName = (id: string) => everyone.find((f) => f.userId === id)?.name ?? null
  const mine = signedIn ? me : null
  // signed in with no Community profile yet (a first read that failed, or still under way): read it again every 10 s
  // while in the town, so the bouts and the board come back once CrankHog can be reached (the players' test)
  useEffect(() => {
    if (!signedIn || me) return
    void refreshCommunity()
    const t = setInterval(() => void refreshCommunity(), 10_000)
    return () => clearInterval(t)
  }, [signedIn, me])
  const here = useHall(where === 'hub.hall', !!mine)
  // everyone out in the town on the map you're on, walking; friends marked
  const roaming = useRoam(!!mine, () => game.current?.where() ?? null)
  // who's in the town as a wave lands, read after it's sent
  const roamingRef = useRef(roaming)
  const hereRef = useRef<readonly { userId: string }[]>([])
  useEffect(() => {
    roamingRef.current = roaming
  }, [roaming])
  useEffect(() => {
    hereRef.current = here
  }, [here])
  const bouts = useBouts(mine)
  const boutNewsNow = useBoutsState((s) => s.news)
  const paidNow = useBoutsState((s) => s.paid)
  const pen = usePen()
  const gyms = useGyms()
  const guards = useGuards()
  const guardsRef = useRef(guards)
  const quests = useQuests()
  // a gym trainer's way on is open once they're beaten, and for anyone who already holds the gym's badge
  const gymsRef = useRef(gyms)
  useEffect(() => {
    guardsRef.current = guards
    gymsRef.current = gyms
  }, [guards, gyms])
  const marks = useMemo(() => landmarkState(quests), [quests])
  const bank = useCharges()
  const { team, members } = useTeam()
  // the best rested ones standing in for tired or gone members are said once, never put in silently (the players' test)
  const standIns = team.filter((m) => m.standIn).map((m) => `${m.name} (level ${m.level})`)
  const saidStandIns = useRef<string | null>(null)
  useEffect(() => {
    const key = standIns.join(', ')
    // once for each change of who's standing in, kept across visits (the Mac's test: it came up every time the town opened)
    const kept = profileKey('crankhog.battles.standInsSaid')
    let said = saidStandIns.current
    try {
      said = localStorage.getItem(kept) ?? said
    } catch {
      // no storage: said once a visit, as before
    }
    if (key === (said ?? '')) return
    saidStandIns.current = key
    try {
      localStorage.setItem(kept, key)
    } catch {
      // as above
    }
    if (!key) return
    pushToast({
      tone: 'info',
      title: standIns.length === 1 ? `${key} is standing in` : `${standIns.slice(0, -1).join(', ')} and ${standIns.at(-1)} are standing in`,
      body: 'Your best rested Hoggeymon, while the ones you picked are tired or gone. They go back when yours are.',
    })
  })
  // whoever a save from before the index shows was met, and the Pen's lent ones on the team, are in the index
  const lent = team.flatMap((m) => (m.loan ? [m.id] : [])).join(' ')
  useEffect(() => void meetFromSave(), [])
  useEffect(() => void (lent && meet(lent.split(' '))), [lent])
  const ready = team.length === 3
  // the team's own names for the fight screen, place by place (by the Hoggeymon itself, never another of its kind)
  const fightNames = useMemo<FightName[]>(() => team.map((m) => ({ id: m.id, ...(!m.loan && m.name !== m.kindName ? { name: m.name } : {}) })), [team])
  // and by kind, for a kind the rider has one of named: a place that no longer matches (the team changed, or one tired
  // and sat out) still fights under its name, and so does a fight on the bike
  const namesOfKinds = useMemo(() => {
    const out: Record<string, string> = {}
    for (const m of members) {
      if (m.loan || m.test || m.name === m.kindName) continue
      out[m.id] = members.filter((x) => x.id === m.id && !x.loan && !x.test).length === 1 ? m.name : ''
    }
    return Object.fromEntries(Object.entries(out).filter(([, n]) => n))
  }, [members])
  // why a fight can't start yet: tired Hoggeymon are their own reason, not a missing pick (players' test). Counted
  // among the rider's own when they have any: a development build's test ones are never tired
  const own = members.some((m) => !m.test) ? members.filter((m) => !m.test) : members
  const rested = own.filter((m) => !m.tired).length
  const notReady =
    rested < 3 && own.some((m) => m.tired)
      ? `Your Hoggeymon are tired. A ride of ${TIRED_RIDE_MIN} minutes or more rests them, or a recovery shake from a shop does.`
      : 'You need three Hoggeymon with you. Choose them in your Hoggeymon.'
  const balls = useHogbucks((s) => s.owned.find((o) => o.item === HOG_BALL)?.uses ?? 0)
  // subscribed, so the session's end (saved or thrown away) swaps the road for the summary at once
  const trainingDone = useTraining((r) => !!r?.done)
  // a session followed in the town whose plan is over but whose ride isn't saved yet: said in the town too, so a rider
  // who walked off from the session view still knows to press Finish (players' test)
  const training = useTraining((r) => !!r && !r.done)
  const sessionOver = useRide((s) => s.planFinished) && training
  const gels = useItemCount(GEL)
  const gelPrice = usePriceOf(GEL)
  const gelOffer = (bout: Bout, used: readonly number[] | undefined) => ({ have: gels, price: gelPrice, why: gelProblem(bout, used) })
  const now = useNow(30_000)
  const waitingWild = pen.encounters.filter((e) => isOpen(e, now) && e.state === 'open')

  const say = (name: string | undefined, lines: readonly string[], choices?: readonly Choice[], then?: () => void) =>
    setOver({ k: 'talk', name, lines, choices, then })
  const close = () => {
    setOver(null)
    setFightNote(null)
  }
  // a refusal during a fight (a gel that can't be had) is said in the fight's own box and the fight goes on, rather
  // than a message box taking its place (the players' test: a trainer's fight was lost that way)
  const [fightNote, setFightNote] = useState<string | null>(null)
  const act = async (f: () => Promise<unknown>, name?: string, inFight?: () => void): Promise<boolean> => {
    setBusy(true)
    setFightNote(null)
    try {
      await f()
      return true
    } catch (e) {
      if (inFight) {
        inFight()
        setFightNote(errorWords(e))
      } else say(name, [errorWords(e)])
      return false
    } finally {
      setBusy(false)
    }
  }

  // the window fills the page at 16 by 9, as big as it goes
  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const fit = () => {
      // the room inside the padding, which grows under the top chips from md up
      const b = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      const px = (v: string) => parseFloat(v) || 0
      const r = { width: b.width - px(cs.paddingLeft) - px(cs.paddingRight), height: b.height - px(cs.paddingTop) - px(cs.paddingBottom) }
      const w = Math.min(r.width, (r.height * 16) / 9)
      setSize({ w: Math.max(320, Math.floor(w)), h: Math.max(180, Math.floor((w * 9) / 16)) })
      setUpright(r.height > r.width * 1.2 && r.width < 700)
    }
    fit()
    const o = new ResizeObserver(fit)
    o.observe(el)
    return () => o.disconnect()
  }, [])

  // the world
  const talkRef = useRef<(t: HubTalk) => void>(() => undefined)
  const stepRef = useRef<(map: string, x: number, y: number, hide: Habitat | null) => void>(() => undefined)
  useEffect(() => {
    const cv = canvas.current
    if (!cv || !cv.getContext('2d')) return
    const g = new HubGame(
      cv,
      (t) => talkRef.current(t),
      (id, name) => {
        setWhere(id)
        setPlace(name)
        const out = outdoorOf(id)
        const k = kept.current
        const visitedNow = TOWNS.some((t) => t.map === out) && !k.visited.includes(out) ? [...k.visited, out] : k.visited
        kept.current = { at: game.current?.where() ?? k.at, visited: visitedNow }
        setVisited(visitedNow)
        writeKept(kept.current)
        // a town walked into for the first time puts its card up
        const card = visitedNow !== k.visited ? townCard(out) : undefined
        if (card) setArrived(card)
      },
      {
        start: first.at ?? undefined,
        onStep: (m, x, y, hide) => stepRef.current(m, x, y, hide),
        gateOpen: (id) => guardsRef.current.includes(id) || gymTrainerPassed(id, gymsRef.current.badges),
        still: matchMedia('(prefers-reduced-motion: reduce)').matches,
      },
    )
    game.current = g
    const save = setInterval(() => {
      kept.current = { ...kept.current, at: g.where() }
      writeKept(kept.current)
    }, 5000)
    return () => {
      clearInterval(save)
      kept.current = { ...kept.current, at: g.where() }
      writeKept(kept.current)
      g.destroy()
    }
  }, [first.at])
  useEffect(() => game.current?.pause(over !== null), [over])
  useEffect(() => game.current?.setLandmarks(marks), [marks, first.at])

  // friends out in the town walk where they are, in their own looks; friends in the hall on an older build stand on
  // its spots; you walk as yourself
  // and in the paddock behind the Pen, every Hoggeymon you've caught (paddock.ts)
  const penKey = pen.pets.map((p) => `${p.uid}:${p.kind}:${p.name}:${p.xp}:${pen.tired?.[p.uid] ? 1 : 0}`).join(',') + `/${team.map((m) => m.uid).join(',')}`
  // a development build's stand-ins on the team stand out with the rest, so the field matches the team
  const testsOut: Caught[] = team
    .filter((m) => m.test)
    .map((m) => ({ uid: m.uid, kind: m.id, name: m.name, look: 'plain', xp: xpForLevel(m.level), caughtAt: 0 }))
  const guests = [...roaming.map((f) => `${f.userId}@${f.map}:${f.x},${f.y},${f.dir}`), ...here.map((f) => f.userId)].join('|') + `#${everyone.length}#${penKey}`
  useEffect(() => {
    const byMap = new Map<string, HubPerson[]>()
    for (const f of roaming) if (!byMap.has(f.map)) byMap.set(f.map, roamGuests(roaming, f.map, knownName))
    const out = new Set(roaming.map((f) => `friend:${f.userId}`))
    const hall = hallGuests(here, nameOf).filter((p) => !out.has(p.id))
    if (hall.length) byMap.set('hub.hall', [...(byMap.get('hub.hall') ?? []), ...hall])
    const field = HUB[PADDOCK_ID]?.map
    if (field) byMap.set(PADDOCK_ID, [...(byMap.get(PADDOCK_ID) ?? []), ...paddockGuests(pen, team.map((m) => m.uid), field.rows, paddockWalk, Date.now(), testsOut)])
    game.current?.setGuests(byMap)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guests])
  const myLook = useWardrobe((w) => w.look)
  useEffect(() => game.current?.setLook('you', myLook), [myLook])
  const seenIds = [...new Set([...here, ...roaming].map((f) => f.userId))]
  const hereIds = seenIds.join('|')
  useEffect(() => {
    let live = true
    for (const userId of seenIds)
      community
        .riderAvatar(userId)
        .then((card) => live && card && game.current?.setLook(`friend:${userId}`, friendLook(card)))
        .catch(() => undefined)
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hereIds])

  // a bout linked from the Inbox opens as the town does
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the bouts arrive after the town opens
    if (linked && bouts.rows?.some((r) => r.id === linked)) setOver({ k: 'bout', id: linked })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked, !!bouts.rows])

  // no starter yet: Fen says so the first time the town opens, once the pen is read and any first sync is in (a second
  // device's pen comes with it), never waiting on a sync longer than FIRST_SYNC_WAIT_MS
  const greeted = useRef(false)
  const syncing = useCloud((s) => mayStillSync({ ...s.status, lastSyncAt: s.lastSyncAt, lastError: s.lastError }))
  const [waitedOut, setWaitedOut] = useState(false)
  useEffect(() => {
    if (!syncing) return
    const t = setTimeout(() => setWaitedOut(true), FIRST_SYNC_WAIT_MS)
    return () => clearTimeout(t)
  }, [syncing])
  const holdGreeting = syncing && !waitedOut
  useEffect(() => {
    if (greeted.current || pen === PEN_LOADING || holdGreeting) return
    greeted.current = true
    if (fenGreets(pen))
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the pen is read after the town opens
      say(
        'Fen',
        ['There you are. Nobody walks this country without a Hoggeymon at their side.', 'I’ve three in the Pen looking for a rider. Come and pick one.'],
        [
          { label: 'Pick one now', run: () => setOver({ k: 'starter' }) },
          { label: 'Later', run: close },
        ],
      )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pen === PEN_LOADING, holdGreeting])

  // a Hoggeymon that has reached its next stage asks to evolve as soon as nothing else is open (once a visit each:
  // a not now that didn't save never asks twice in a row)
  const askedEvolve = useRef(new Set<string>())
  useEffect(() => {
    if (over || busy) return
    const next = pendingEvolutions(pen, STAGES).find((e) => !askedEvolve.current.has(e.pet.uid))
    if (!next) return
    askedEvolve.current.add(next.pet.uid)
    setOver({ k: 'evolve', uid: next.pet.uid, name: next.pet.name, from: next.pet.kind, into: next.into })
  }, [pen, over, busy])
  // rides synced from Garmin Connect or intervals.icu count while nobody's watching: the town says what they gave,
  // once on this device (battles/synced-rides.ts)
  const toldNews = useRef(false)
  useEffect(() => {
    if (over || busy || toldNews.current) return
    const fresh = unseenNews(pen.news)
    if (!fresh.length) return
    toldNews.current = true
    sawNews(fresh)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- said once, when the town opens with news waiting
    setOver({ k: 'talk', name: 'While you were out', lines: syncedNewsLines(fresh) })
  }, [pen, over, busy])
  const evolveNow = (uid: string) => {
    // asked from the menu: a not now said at the scene doesn't hold it back (the players' test)
    const p = pen.pets.find((x) => x.uid === uid)
    const into = p ? readyToEvolve({ ...p, notNowAt: undefined }, STAGES) : null
    if (p && into) setOver({ k: 'evolve', uid, name: p.name, from: p.kind, into })
  }

  /* ---------- what people and things do ---------- */

  const openWild = (rideId: string, found?: Encounter) => {
    const e = pen.encounters.find((x) => x.rideId === rideId) ?? found
    if (!e) return close()
    const k = petKind(e.kind)
    if (e.state === 'won') return offerBall(rideId)
    if (!ready)
      return say(undefined, [`A wild ${k ? plainName(k.name) : 'Hoggeymon'} is hiding here.`, notReady])
    const fight = () =>
      void (async () => {
        if (!e.turns.length || !e.team.length) {
          const ok = await act(() => startFight(rideId, picksOf(team)))
          if (!ok) return
        }
        setOver({ k: 'wild', rideId })
      })()
    // straight into the fight, as in the games (Ray, 26 December 2026: "a wild xyz appeared and immediately brings you
    // into the fight"); the fight's first line says so, and Run is in its menu
    fight()
  }
  /** Fen takes you out to the paddock, where everyone you've caught is out at once. */
  function walkAmongThem(name: string) {
    const field = HUB[PADDOCK_ID]?.map
    const barn = field ? inTheBarn(pen, field.rows, paddockWalk) : 0
    track('battles.paddock', { pets: pen.pets.length })
    close()
    game.current?.warp(PADDOCK_IN)
    say(name, [
      pen.pets.length === 1 ? 'Out you go. It’s only the one so far, but it’s thrilled.' : `Out you go. All ${pen.pets.length} of them are out there.`,
      ...(barn ? [`The field holds the rest but ${barn}: they’re asleep in the barn, and come out as the others move up.`] : []),
      'Walk up to one to say hello. The gate at the bottom brings you back.',
    ])
  }

  /** The wild fight's ribbon, with the Hog balls in the bag, since none can be bought once it's won. */
  const wildRibbon = (kn: string) =>
    `A WILD ${kn.toUpperCase()}  ·  ${balls > 0 ? 'WEAR IT DOWN, THEN THROW' : 'NO HOG BALLS'}  ·  ${balls} HOG BALL${balls === 1 ? '' : 'S'} IN THE BAG  ·  `

  /**
   * Caught: a name for it, then what it earned (the catch saved both the pet, under its kind's name, and its XP:
   * pen.ts throwAtWild). One caught while the app was closed is asked its name at the next open.
   */
  const afterCatch = (uid: string, kind: string, gains?: readonly Gain[]) => {
    const kn = kindWords(kind)
    setOver({
      k: 'name',
      title: `Name your ${kn}`,
      placeholder: kn,
      done: (name) =>
        void (async () => {
          await act(() => nameCaught(uid, name))
          say(undefined, [`Gotcha. ${name.trim() || kn} is yours, and gone to the Pen.`, ...(gains ? xpLines(gains) : [])])
        })(),
    })
  }

  /** Letting one go is for good, so it's asked again, with keeping it first. */
  const confirmLetGo = (rideId: string, kn: string) =>
    say(
      undefined,
      [`Let the ${kn} go? It’s gone for good, and you won’t see it again.`],
      [
        { label: 'Keep it here', run: () => offerBall(rideId) },
        {
          label: 'Let it go',
          run: () => void act(() => leaveBehind(rideId)).then((ok) => ok && say(undefined, [`The ${kn} wanders back into the grass and is gone.`])),
        },
      ],
    )

  /** One beaten before throws came in (its state kept as `won`): a ball keeps it for certain, as it did then. */
  const offerBall = (rideId: string) => {
    const e = pen.encounters.find((x) => x.rideId === rideId)
    const kn = kindWords(e?.kind ?? '')
    say(
      undefined,
      [
        `The wild ${kn} is still worn out from your fight.`,
        balls > 0
          ? `Throw a Hog ball? It’s sure to hold. You have ${balls}.`
          : 'You have no Hog balls. Buy one in a town shop or the Trough, then come back: it stays here until it wanders off.',
      ],
      [
        // keeping it comes first: Enter through the words never lets one go (Mac playtest, 25 Dec 2026)
        { label: 'Not now', run: close },
        ...(balls > 0
          ? [
              {
                label: 'Throw a Hog ball',
                run: () =>
                  void act(async () => {
                    const t = await throwAtWild(rideId, (key) => spendItem(HOG_BALL, key))
                    if (t.caught) afterCatch(t.caught.uid, t.caught.kind, t.gains)
                  }),
              },
            ]
          : []),
        { label: 'Let it go', run: () => confirmLetGo(rideId, kn) },
      ],
    )
  }

  // what's new to a rider's first bouts (idea 9): the Pen's lent Hoggeymon, and borrowed moves off the bike
  const newcomer = (offBike: boolean): string | null =>
    newcomerWords(team.some((m) => m.loan), offBike && !!mine && finishedBouts(bouts.rows ?? [], mine) < NEW_RIDER_BOUTS, LOAN_LEVEL)
  const askFriend = (userId: string, clock: TurnClock, ranked: boolean, opts: AskOpts = {}) => {
    if (!ready) return say(undefined, [notReady])
    // they've challenged us already: answer theirs rather than cross it with a second bout (the players' test: two fights)
    const theirs = crossedAsk(bouts.rows, userId, mine ?? '', Date.now())
    if (theirs)
      return say(undefined, [`${nameOf(userId)} has already challenged you. Answer theirs and it’s one bout.`], [
        { label: 'Answer it', run: () => setOver({ k: 'bout', id: theirs.id }) },
        { label: 'Not now', run: close },
      ])
    void act(async () => {
      await petBouts.ask(userId, picksOf(team), clock, ranked, opts)
      await bouts.refresh()
    }).then(
      (ok) =>
        ok &&
        say(undefined, [
          clock === 'live'
            ? `Challenge sent. When ${nameOf(userId)} takes it, you both get on the bike.`
            : `Challenge sent to ${nameOf(userId)}. It’ll be in your bouts when they answer.`,
          ...(newcomer(clock !== 'live') ? [newcomer(clock !== 'live')!] : []),
        ]),
    )
  }

  // only Hoggeymon in the Pen earn: a team of test or loaned ones gets none, and the win isn't counted as paid
  const earners = team.some((m) => pen.pets.some((p) => p.uid === m.uid))
  /** What a win brought each pet, a line each, and a level gone up in a line of its own. */
  const xpLines = (gains: readonly Gain[], why?: 'paid' | 'ride' | 'day' | null): string[] =>
    gains.length
      ? gains.flatMap((g) => [`${g.name} gained ${g.gained} XP.`, ...(g.to > g.from ? [`${g.name} grew to level ${g.to}.`] : [])])
      : !earners
        ? [NO_EARNERS]
        : why === 'paid'
          ? ['This win’s XP was paid when it ended.']
          : why === 'day'
            ? ['No XP for this one: that’s five paid wins today. Riding with them always counts.']
            : why === 'ride'
              ? ['No XP for this one: wins pay in the two days after a ride. Riding with them always counts.']
              : ['No XP for this one. Wins pay in the two days after a ride, five a day. Riding with them always counts.']

  /** A win's XP in a few words for the fight's last box: " Pip +12 XP, Bun +8 XP." */
  const xpWords = (gains: readonly Gain[]): string =>
    gains.length ? ` ${gains.map((g) => `${g.name} +${g.gained} XP`).join(', ')}.` : earners ? ' No XP: wins pay in the two days after a ride, five a day.' : ` ${NO_EARNERS}`
  /** Only the levels gone up, for after a box that already said the XP. */
  const levelLines = (gains: readonly Gain[]): string[] => gains.filter((g) => g.to > g.from).map((g) => `${g.name} grew to level ${g.to}.`)
  /** What finished quests paid: a line each and any level gone up, or one box for several paid at once (less to read). */
  const rewardLines = (paid: readonly QuestPaid[]): string[] => (paid.length > 1 ? [questsSum(paid)] : questLines(paid))
  const questsSum = (paid: readonly QuestPaid[]): string => {
    const quests = paid.filter((p) => p.quest !== ALL_QUESTS)
    const hogbucks = paid.reduce((n, p) => n + p.hogbucks, 0)
    const balls = paid.reduce((n, p) => n + p.balls, 0)
    const xp = quests.filter((p) => p.gains.length).reduce((n, p) => n + (QUEST_REWARDS[p.quest]?.xp ?? 0), 0)
    const got = [...(hogbucks || balls ? [rewardWords({ hogbucks, balls })] : []), ...(xp ? [`${xp} XP for each of your team`] : [])]
    const grew = new Map<string, Gain>()
    for (const g of paid.flatMap((p) => p.gains)) {
      const was = grew.get(g.uid)
      grew.set(g.uid, was ? { ...g, from: Math.min(was.from, g.from), to: Math.max(was.to, g.to) } : g)
    }
    const levels = [...grew.values()].filter((g) => g.to > g.from).map((g) => `${g.name} to level ${g.to}`)
    const badge = paid.some((p) => p.quest === ALL_QUESTS) ? ' and the quest badge' : ''
    const head = `${quests.length} quest${quests.length === 1 ? '' : 's'} paid${got.length ? `: ${got.join(', and ')}` : ''}${badge}.`
    return levels.length ? `${head} Grew: ${levels.join(', ')}.` : head
  }
  const questLines = (paid: readonly QuestPaid[]): string[] =>
    paid.flatMap((p) => {
      const name = p.quest === ALL_QUESTS ? null : (questById(p.quest)?.name ?? null)
      const xp = p.quest === ALL_QUESTS ? 0 : (QUEST_REWARDS[p.quest]?.xp ?? 0)
      const got = [
        ...(p.hogbucks || p.balls ? [rewardWords(p)] : []),
        ...(p.gains.length && xp ? [`${xp} XP for each of your team`] : []),
      ]
      if (p.quest === ALL_QUESTS) return [`Every quest done: the quest badge${got.length ? `, ${got.join(' and ')}` : ''}.`]
      return got.length ? [`${name ? `${name}, done` : 'Quest done'}: ${got.join(', and ')}.`, ...levelLines(p.gains)] : []
    })
  // quests finished before rewards came in, or on another device, pay as the town opens
  // once signed out and once signed in at most, so a sign-in landing after the town opens still pays the Hogbucks
  const questsPaidAtOpen = useRef<boolean | null>(null)
  useEffect(() => {
    if (questsPaidAtOpen.current === signedIn || questsPaidAtOpen.current === true || !pen.pets.length) return
    questsPaidAtOpen.current = signedIn
    void payQuests(signedIn).then((paid) => {
      const said = rewardLines(paid)
      if (said.length && !overRef.current) say(undefined, said)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pen.pets.length, signedIn])
  // a fight with one met out walking is there and then (Ray): it isn't in the menu to put off, and a page left or an
  // app closed mid-fight comes back straight into it, so nothing is lost and nothing waits
  // one run from or let go stays shut while the save that says so lands, or the fight would open again behind the Run
  const [leftBehind, setLeftBehind] = useState<readonly string[]>([])
  const leaveBehind = async (rideId: string) => {
    setLeftBehind((l) => [...l, rideId])
    try {
      return await letPetGo(rideId)
    } catch (e) {
      setLeftBehind((l) => l.filter((x) => x !== rideId))
      throw e
    }
  }
  const walkingFight = pen.encounters.find((e) => meetsNow(e, now) && !leftBehind.includes(e.rideId))?.rideId ?? null
  useEffect(() => {
    if (over || !walkingFight || !ready) return
    const t = setTimeout(() => openWild(walkingFight), 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over, walkingFight, ready])
  // caught while the app closed before it was named: asked when the town is next free
  // (once a visit: backing out of the box keeps the name it came with until the next)
  const askedName = useRef(new Set<string>())
  const unnamed = pen.pets.filter((x) => x.unnamed).map((x) => `${x.uid}|${x.kind}`).join(',')
  useEffect(() => {
    const owed = unnamed.split(',').find((u) => u && !askedName.current.has(u))
    if (over || !owed) return
    askedName.current.add(owed)
    const [uid, kind] = owed.split('|') as [string, string]
    // its XP was given when it was caught, and said then or never: nothing about XP here
    afterCatch(uid, kind)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over, unnamed])

  // a win ends on the town: the fight closes, whoever lost says their piece, then what the team earned
  const finishWin = (key: string, foeLevel: number, who: string | undefined, quip: string) => {
    setOver(null)
    // why it might pay nothing, read before it's paid (once paid, every win looks paid)
    const why = whyNoWinXp(pen, key, Date.now())
    // paid as it was read (battles/runtime.ts): what it paid then, rather than only that it was
    const before = why === 'paid' ? boutsStore.getState().paid[key] : undefined
    if (before?.length) return say(who, [quip, ...xpLines(before)])
    void xpFromWin(key, foeLevel).then((gains) => say(who, [quip, ...xpLines(gains, why)]))
  }

  // a wave goes as Community's waves do: a note on their screen, wherever they are in CrankHog
  const wave = (userId: string, them: string) =>
    void sendWave(userId).then(
      () =>
        say(undefined, [
          // gone from the town while the box was up: the wave still reaches them, wherever they are in CrankHog
          roamingRef.current.some((f) => f.userId === userId) || hereRef.current.some((f) => f.userId === userId)
            ? `You waved at ${them}.`
            : `You waved at ${them}. They’ve left the town, so it reaches them wherever they are in CrankHog.`,
        ]),
      (e: unknown) => say(undefined, [e instanceof Error && e.message ? e.message : 'That wave didn’t go. Try again in a moment.']),
    )

  const askToBeFriends = (userId: string, name: string) =>
    void community.askRider(userId).then(
      (r) => {
        // read again, so the next word with them knows it's been asked
        void refreshCommunity().catch(() => undefined)
        say(undefined, [
          r === 'requested' || r === 'pending'
            ? `Asked ${name} to be friends.`
            : r === 'accepted' || r === 'already'
              ? `You and ${name} are friends.`
              : `${name} can’t be asked right now.`,
        ])
      },
      () => say(undefined, ['That didn’t go. Try again in a moment.']),
    )

  // the session goes as a normal workout: the ride banks the moves itself once it's saved
  const rideTrack = (ids: readonly string[], opts: TrackOptions) => {
    const w = trackWorkout(ids, bank, opts)
    const layout = trackLayout(ids, bank, opts)
    if (!w || !layout) return
    void act(async () => {
      await followTraining(layout.steps, bank)
      await startWorkout(w)
      // the session plays in the game: the training screen follows the ride (the full ride screen is a button away)
      setOver({ k: 'training' })
    })
  }

  /** Someone or something in a side quest: what they say moves it on, and the end of one may put a find out. */
  const onQuest = (t: HubTalk, questId: string, part: string) => {
    const q = questById(questId)
    const name = t.name || undefined
    if (!q) return say(name, [t.says])
    const now = Date.now()
    let talk = q.talk(quests, part, { now, rodeSince: rodeSinceIn(pen.spans) })
    if (!talk && q.again?.part === part) {
      const waiting = pen.encounters.some((e) => e.rideId.startsWith(`quest:${q.id}:`) && isOpen(e, now))
      const caught = pen.pets.some((p) => p.kind === q.again!.kind)
      talk = q.again.talk(quests, now, waiting, caught)
    }
    if (!talk) return say(name, [t.says])
    const { lines, find } = talk
    const next = talk.quests
    void act(async () => {
      await changeQuests(() => next)
      const e = find ? await putOutQuestFind(find, q.map, q.habitat ?? 'water') : null
      // a quest just finished pays its rewards (quest-rewards.ts), said after its own words
      const paid = rewardLines(await payQuests(signedIn))
      if (!e) return say(name, [...lines, ...paid])
      say(name, [...lines, ...paid], [
        { label: 'Go and look', run: () => openWild(e.rideId, e) },
        { label: 'Later', run: close },
      ])
    }, name)
  }

  const riderRead = useRef(false)
  const onAction = (t: HubTalk, a: HubAction) => {
    const name = t.name || undefined
    if (a.k === 'pet')
      return say(
        name,
        [t.says],
        [
          { label: 'See its card', run: () => setOver({ k: 'card', uid: a.uid }) },
          { label: 'Leave it be', run: close },
        ],
      )
    if (a.k === 'rider' || a.k === 'friend') {
      // by where things stand now, not when they came into view: just friended, or a request either way since, read
      // afresh as the box opens (the players' test: a request sent 12 s before still offered Ask to be friends)
      if (signedIn && !riderRead.current) {
        riderRead.current = true
        void refreshCommunity()
          .catch(() => undefined)
          .finally(() => {
            onAction(t, a)
            riderRead.current = false
          })
        return
      }
      const row = communityStore.getState().friends.find((f) => f.userId === a.userId)
      const them = row?.name || (a.k === 'rider' ? a.name : t.name) || 'This rider'
      if (row?.direction === 'friend') return friendHere(a.userId, them)
      if (row?.direction === 'outgoing') return say(them, [`${them} is out here too.`, `You’ve asked ${them} to be friends. It’s up to them now.`])
      if (row?.direction === 'incoming')
        return say(
          them,
          [`${them} is out here too.`, `${them} has asked to be friends.`],
          [
            {
              label: 'Say yes',
              run: () =>
                void act(async () => {
                  await community.answerFriend(a.userId, true)
                  await refreshCommunity()
                  say(them, [`You and ${them} are friends.`])
                }, them),
            },
            { label: 'Not now', run: close },
          ],
        )
      return say(
        them,
        [`${them} is out here too.`],
        [
          { label: 'Ask to be friends', run: () => askToBeFriends(a.userId, them) },
          { label: 'Not now', run: close },
        ],
      )
    }
    if (a.k === 'quest') return onQuest(t, a.questId, a.part)
    if (a.k === 'trainer') {
      const tr = trainerById(a.trainerId)
      if (tr && isGuard(tr) && (guards.includes(tr.id) || gymTrainerPassed(tr.id, gyms.badges))) return say(name, [`“${tr.lost}”`])
      return say(
        name,
        [t.says],
        [
          {
            label: 'Fight',
            run: () =>
              ready
                ? setOver({ k: 'practice', p: { trainerId: a.trainerId, team: picksOf(team), turns: [], luck: newLuck() } })
                : say(name, [notReady]),
          },
          { label: 'Not now', run: close },
        ],
      )
    }
    if (a.k === 'gym') {
      const g = gymById(a.gymId)
      if (!g) return close()
      // a rematch left open at a gym already beaten holds nothing back: walking into another gym drops it (the players'
      // test: one started by accident blocked the next leader)
      const open = openRunAt(gyms, a.gymId)
      // a first try under way at another gym: named, with a way to leave it, so nobody's stuck (coordinator's ask)
      if (open === 'elsewhere') {
        const there = gymById(gyms.run!.gymId)
        return say(
          name,
          [t.says, `You’re still in the middle of a fight at ${there?.place.toLowerCase() ?? 'another gym'}. Finish that first, or walk out of it.`],
          [
            { label: `Back to ${there?.leader ?? 'that fight'}`, run: () => setOver({ k: 'gym' }) },
            {
              label: 'Walk out of it',
              run: () =>
                say(
                  name,
                  [`Walk out, and you lose that fight and start ${there?.leader ?? 'that'}’s gym from the first round next time. Your Hoggeymon aren’t worn out, and moves you spent stay spent.`],
                  [
                    { label: 'Not now', run: close },
                    { label: 'Walk out', run: () => void act(walkOut, name).then((ok) => ok && close()) },
                  ],
                ),
            },
            { label: 'Not now', run: close },
          ],
        )
      }
      if (open === 'here')
        return say(
          name,
          ['Back for more?'],
          [
            { label: 'Back to the fight', run: () => setOver({ k: 'gym' }) },
            { label: 'Not now', run: close },
          ],
        )
      if (!gymOpen(gyms, g.id)) return say(name, [t.says, 'Come back with the badge from the gym before mine.'])
      const won = g.id in gyms.badges
      const fight = {
        label: won ? 'Fight again' : 'Fight',
        run: () => {
          if (!ready) return say(name, [notReady])
          void act(() => walkIn(g.id, picksOf(team)), name).then((ok) => ok && setOver({ k: 'gym' }))
        },
      }
      const notNow = { label: 'Not now', run: close }
      // a rematch is never the one Enter lands on: pressing through a beaten leader's words leaves (the players' test)
      return say(name, won ? ['You again. Want another go?'] : [t.says, `I fight with ${TYPE_WORD[g.type]}. Level ${g.level}. Ready?`], won ? [notNow, fight] : [fight, notNow])
    }
    if (a.k === 'pen') {
      if (!pen.pets.some((p) => p.uid === 'starter') && !pen.pets.length)
        return say(
          name,
          ['First things first: pick your starter.'],
          [
            { label: 'Pick one', run: () => setOver({ k: 'starter' }) },
            { label: 'Later', run: close },
          ],
        )
      return say(
        name,
        [t.says],
        [
          { label: 'See your Hoggeymon', run: () => setOver({ k: 'pets' }) },
          { label: 'Walk among them', run: () => walkAmongThem(name ?? 'Fen') },
          { label: 'Not now', run: close },
        ],
      )
    }
    if (a.k === 'track' && trainingRun())
      return say(
        name,
        [sessionOver ? 'Your session’s done. Press Finish to save it.' : 'Your session is still going. Back to it?'],
        [
          { label: 'Back to my session', run: () => setOver({ k: 'training' }) },
          { label: 'Not now', run: close },
        ],
      )
    if (a.k === 'track')
      return say(
        name,
        [t.says],
        [
          { label: 'Set me a session', run: () => (ready ? setOver({ k: 'track' }) : say(name, [notReady])) },
          { label: 'Not now', run: close },
        ],
      )
    if (a.k === 'board')
      return say(
        name,
        [t.says],
        [
          { label: 'Read it', run: () => setOver({ k: 'board' }) },
          { label: 'Leave it', run: close },
        ],
      )
    if (a.k === 'map')
      return say(
        name,
        [t.says],
        [
          { label: 'Look at the map', run: () => setOver({ k: 'map' }) },
          { label: 'Leave it', run: close },
        ],
      )
    if (a.k === 'shop') {
      const map = game.current?.where().map ?? 'hub.town'
      const keeper = HUB[map]?.people.find((p) => p.action?.k === 'shop')?.name ?? 'The town'
      const open = () => setOver({ k: 'shop', town: outdoorOf(map), keeper })
      // the shelves and the counter open the shop as the keeper does
      if (!t.name || t.name !== keeper) return open()
      return say(
        name,
        [t.says],
        [
          { label: 'Show me', run: open },
          { label: 'Not now', run: close },
        ],
      )
    }
    if (a.k === 'post')
      return say(
        name,
        [t.says],
        [
          { label: 'Your bouts', run: () => setOver({ k: 'post' }) },
          { label: 'Not now', run: close },
        ],
      )
    if (a.k === 'desk')
      return say(
        name,
        [t.says],
        [
          { label: 'The desk', run: () => setOver({ k: 'desk' }) },
          { label: 'Not now', run: close },
        ],
      )
  }
  /** A friend met in the town: a wave, or a bout. */
  const friendHere = (userId: string, them: string) => {
    const inHall = where === 'hub.hall'
    return say(
      them,
      [inHall ? `${them} is here for a bout.` : `${them} is out here too.`, ...(ready ? [] : [notReady])],
      [
        { label: 'Wave', run: () => wave(userId, them) },
        { label: 'A minute a turn', disabled: !ready, run: () => askFriend(userId, 'quick', false) },
        { label: 'On the bike', disabled: !ready, run: () => askFriend(userId, 'live', false) },
        { label: 'Not now', run: close },
      ],
    )
  }
  useEffect(() => {
    talkRef.current = (heard) => {
      // once a quest has put the town right, people say so (the players' test: the mill still "stopped")
      const t = heard.after && marks[heard.after.mark] ? { ...heard, says: heard.after.says } : heard
      if (t.action) onAction(t, t.action)
      else say(t.name || undefined, [t.says])
    }
    stepRef.current = (m, _x, _y, hide) => {
      if (!hide || over || finding.current) return
      // a pet that followed you home from a ride waits in the grass where it lives; any other step may find one that
      // lives here, once the road guards on the way are beaten
      // a cave counts as the place outside it
      const area = outdoorOf(m)
      const w = waitingWild.filter((e) => !e.grass && homeOf(e.kind).map === area)
      const jump = (e: Encounter) => {
        game.current?.pause(true)
        openWild(e.rideId, e)
      }
      if (hide === 'grass' && w.length && Math.random() < GRASS_CHANCE) return jump(w[0]!)
      finding.current = true
      void foundInGrass(area, hide)
        .then((e) => e && !overRef.current && jump(e))
        .finally(() => (finding.current = false))
    }
  })

  /* ---------- the start menu and the keys ---------- */

  const waitingOnMe = mine ? (bouts.rows ?? []).filter((r) => ['go', 'answer'].includes(boutView(r, mine)?.next ?? '')).length : 0
  useGameKeys(over === null, (k) => {
    if (k === 'start' || k === 'b') setOver({ k: 'menu' })
  })

  const leave = () => void navigate({ to: '/pokehog' })
  const [fitRef, fitStyle] = useFitBelow()
  // A bout on the bike takes the whole page rather than the 16 by 9 window, which on a phone held upright is a strip a
  // couple of hundred pixels tall: the fight and the moves both have to be in view while riding (the Mac's check)
  // the oldest bout news still to read, with a way to the bout where there's something to do there
  const firstNews = boutNewsNow[0]
  const newsRow = firstNews ? bouts.rows?.find((r) => r.id === firstNews.id) : undefined
  const news =
    firstNews && mine
      ? {
          words: withGains(newsWords(firstNews, newsRow, newsRow ? nameOf(newsRow.a === mine ? newsRow.b : newsRow.a) : 'A friend', mine), paidNow[`bout:${firstNews.id}`]),
          open: !!newsRow && (firstNews.kind === 'asked' || firstNews.kind === 'taken' || firstNews.kind === 'liveOn'),
          urgent: firstNews.kind === 'taken' || firstNews.kind === 'liveOn',
        }
      : null
  // a bout opened any way (BOUTS, a link) has nothing left to tell: its news goes unread
  const openBout = over?.k === 'bout' ? over.id : null
  useEffect(() => {
    if (openBout) boutsStore.setState((x) => (x.news.some((n) => n.id === openBout) ? { news: x.news.filter((n) => n.id !== openBout) } : x))
  }, [openBout])
  // open on this screen: on a short clock round 1's clock waits until both riders have the bout open (idea 1)
  const openRow = openBout && mine ? (bouts.rows?.find((r) => r.id === openBout) ?? null) : null
  const notInYet = !!openRow && openRow.status === 'on' && !(openRow.a === mine ? openRow.aIn : openRow.bIn)
  // a rider new to bouts borrows a few moves a bout they haven't banked (idea 9)
  const borrowed = useBorrowed(openBout)
  useEffect(() => {
    if (!notInYet || !openBout) return
    // a call that fails (a slow or busy device, a dropped connection) tries again, or round 1's clock never starts
    let live = true
    let t: ReturnType<typeof setTimeout> | undefined
    const tell = (wait: number) => {
      void petBouts
        .here(openBout)
        .then(() => {
          if (live) void bouts.refresh()
        })
        .catch(() => {
          if (live) t = setTimeout(() => tell(Math.min(wait * 2, 30_000)), wait)
        })
    }
    tell(2_000)
    return () => {
      live = false
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notInYet, openBout])
  // a finished bout says where you stand with them now (idea 6): the record is read afresh each time one opens
  const openOver = !!openRow && openRow.status === 'over'
  const [record, setRecord] = useState<{ id: string; rivals: readonly Rival[] } | null>(null)
  useEffect(() => {
    if (!openOver || !openBout) return
    let live = true
    void petBouts
      .rivals()
      .then((rivals) => live && setRecord({ id: openBout, rivals }))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [openOver, openBout])
  const readNews = (open: boolean) => {
    boutsStore.setState((x) => ({ news: x.news.slice(1) }))
    if (open && firstNews) setOver({ k: 'bout', id: firstNews.id })
  }
  const newsBanner = news && (
<div
                  role="status"
                  className="absolute top-[2.5%] left-1/2 z-30 flex max-w-[70%] -translate-x-1/2 items-center gap-[0.6em] rounded-[0.3em] border border-line bg-panel px-[0.7em] py-[0.25em] text-[0.8em] text-ink shadow-lg"
                  data-testid="bout-news"
                >
                  <span className="min-w-0">
                    <span className="block font-display leading-tight">{news.words.title}</span>
                    <span className="block text-[0.85em] leading-tight text-ink-dim">{news.words.body}</span>
                  </span>
                  {news.open && (
                    <button type="button" className="shrink-0 rounded-[0.25em] bg-accent px-[0.5em] font-display text-on-accent" onClick={() => readNews(true)}>
                      Open
                    </button>
                  )}
                  <button type="button" className="shrink-0 font-display text-ink-dim hover:text-ink" onClick={() => readNews(false)}>
                    OK
                  </button>
                </div>
  )
  const liveRow = over?.k === 'bout' && mine ? (bouts.rows?.find((r) => r.id === over.id && isLiveBout(r) && r.status !== 'asked') ?? null) : null

  return (
    <div
      ref={fitRef}
      style={fitStyle}
      className="relative flex h-full min-h-[320px] flex-col bg-[#05070f]"
      data-testid="pet-town"
      data-own-space={over?.k === 'training' ? undefined : true}
    >
      <div
        ref={box}
        // from md up the piggy bank and device chips sit over the page's top 44 px: the game starts under them (a phone sideways)
        className={`flex min-h-0 flex-1 items-center p-[min(1.5vw,12px)] md:pt-11 ${upright ? 'flex-col justify-start gap-[1em] pt-[1.5em]' : 'justify-center'}`}
      >
        <div
          className="relative overflow-clip rounded-[6px] bg-black select-none"
          style={{ width: size.w, height: size.h, fontSize: Math.max(10, size.h / 22) }}
        >
          <canvas ref={canvas} className="block h-full w-full" style={{ imageRendering: 'pixelated' }} aria-label={`The town: ${place}`} />
          {!over && (
            <>
              {arrived && (
                <div
                  role="status"
                  className="pointer-events-none absolute top-[12%] left-1/2 w-[62%] -translate-x-1/2 rounded-[0.5em] border-[0.28em] border-double border-ink bg-panel px-[1em] py-[0.6em] text-center text-ink shadow-[0_0.3em_0_rgba(0,0,0,0.35)]"
                >
                  <span className="eyebrow block text-accent">New town</span>
                  <span className="block font-display text-[2em] leading-tight tracking-wide uppercase">{arrived.name}</span>
                  <span className="block text-[0.85em] text-ink-dim">{arrived.tagline}</span>
                  <span className="mt-[0.3em] block font-display text-[0.8em]">{arrived.here.join('  ·  ')}</span>
                </div>
              )}
              <div className="pointer-events-none absolute top-[2.5%] left-[2%] rounded-[0.3em] bg-black/45 px-[0.5em] py-[0.1em] font-display text-[0.8em] text-white/90">
                {place}
              </div>
              {/* never while a wild one met walking is being opened: the fight's menu would come up under it */}
              {news && !sessionOver && !walkingFight && newsBanner}
              {sessionOver && (
                <button
                  type="button"
                  role="status"
                  onClick={() => setOver({ k: 'training' })}
                  className="absolute top-[2.5%] left-1/2 flex -translate-x-1/2 items-center gap-[0.45em] rounded-[0.3em] border border-line bg-panel px-[0.7em] py-[0.25em] font-display text-[0.85em] text-ink shadow-lg hover:border-good"
                  data-testid="session-over"
                >
                  <span aria-hidden className="inline-block size-[0.6em] rounded-full bg-good" />
                  Session done. Press Finish to save it.
                </button>
              )}
              <button
                type="button"
                onClick={() => setOver({ k: 'menu' })}
                className="absolute top-[2.5%] right-[2%] rounded-[0.3em] bg-black/55 px-[0.6em] py-[0.15em] font-display text-[0.8em] text-white/90 hover:bg-black/75"
              >
                MENU{waitingOnMe ? ` · ${waitingOnMe}` : ''}
              </button>
              <p className="sr-only">Walk with the arrow keys, talk with Space or Enter, and open the menu with Esc or M.</p>
            </>
          )}
          {over && !liveRow && renderOver()}
          {/* a challenge taken starts its clock, so that news comes over a menu, shop or talk box too (never a fight or a ride) */}
          {news?.urgent && over && OVER_NEWS.has(over.k) && !liveRow && newsBanner}
          {/* the index is all taps and swipes, and the pad would lie over its places */}
          {over?.k !== 'index' && <Pad game={game} paused={over !== null} />}
        </div>
        {upright && <p className="max-w-[20em] text-center text-sm text-white/70">Turn your phone sideways to play with a bigger picture.</p>}
      </div>
      {liveRow && liveBoutBox(liveRow)}
    </div>
  )

  function renderOver() {
    if (!over) return null
    switch (over.k) {
      case 'talk':
        return <TalkBox key={over.lines.join('\n')} name={over.name} lines={over.lines} choices={over.choices} onDone={over.then ?? close} />
      case 'menu':
        return (
          <StartMenu
            waiting={waitingOnMe}
            badges={Object.keys(gyms.badges).length}
            training={trainingRun() !== null}
            quests={questHints(quests).length}
            onPick={(k) =>
              k === 'exit'
                ? leave()
                : k === 'close'
                  ? close()
                  : k === 'quests'
                    ? say('Side quests', questHints(quests).map((h) => `${h.name}: ${h.hint}`))
                    : setOver({ k })
            }
            onClose={close}
          />
        )
      case 'pets':
        return <PetsScreen onClose={close} onWild={openWild} onStarter={() => setOver({ k: 'starter' })} onEvolve={evolveNow} />
      case 'index':
        return <IndexScreen onClose={close} />
      case 'evolve':
        return (
          <EvolveScene
            key={over.uid}
            name={over.name}
            from={over.from}
            into={over.into}
            onYes={() => evolveInPen(over.uid)}
            onNotNow={() => notNowInPen(over.uid)}
            onClose={close}
          />
        )
      case 'badges':
        return <BadgesScreen onClose={close} />
      case 'board':
        return <BoardScreen me={mine} nameOf={nameOf} onClose={close} />
      case 'map':
        return (
          <MapScreen
            here={where}
            visited={visited}
            onClose={close}
            onTravel={(m) => {
              const t = TOWNS.find((x) => x.map === m)
              if (t) game.current?.warp({ ...t, dir: 'down' as Dir })
              close()
            }}
          />
        )
      case 'post':
        return (
          <PostScreen
            me={mine}
            rows={bouts.rows}
            friends={friends}
            ready={ready}
            whyNot={notReady}
            nameOf={nameOf}
            onBout={(id) => setOver({ k: 'bout', id })}
            onAsk={askFriend}
            onClose={close}
          />
        )
      case 'desk':
        return (
          <DeskScreen
            me={mine}
            rows={bouts.rows}
            here={here}
            ready={ready}
            whyNot={notReady}
            nameOf={nameOf}
            onBout={(id) => setOver({ k: 'bout', id })}
            onAsk={(u, c, o) => askFriend(u, c, false, o)}
            onClose={close}
          />
        )
      case 'bout':
        return boutOver(over.id)
      case 'practice':
        return practiceOver(over.p)
      case 'gym':
        return gymOver(over.end)
      case 'wild':
        return wildOver(over.rideId, over.end)
      case 'starter':
        return (
          <StarterScreen
            onBack={close}
            onPick={(kind) => {
              const kn = kindWords(kind)
              setOver({
                k: 'name',
                title: `Name your ${kn}`,
                placeholder: kn,
                done: (name) =>
                  void act(() => chooseStarter(kind, name)).then(
                    (ok) =>
                      ok &&
                      say('Fen', [
                        `${name.trim() || kn} it is. Look after each other.`,
                        'Ride with your Hoggeymon on and it levels up. Ride a move and it’s banked for fights. Catch two more on your rides and you’ve a team of three.',
                      ]),
                  ),
              })
            }}
          />
        )
      case 'track':
        return <TrackScreen onBack={close} onRide={rideTrack} />
      case 'card': {
        const m = members.find((x) => x.uid === over.uid)
        if (!m) return null
        return <PetCard member={m} pet={pen.pets.find((p) => p.uid === m.uid)} seen={seenKinds(pen)} onBack={close} />
      }
      case 'shop':
        return <ShopScreen town={over.town} keeper={over.keeper} onBack={close} />
      case 'training':
        // ridden full screen on the Pixel Road; once it's over, the town's own screen says how it went
        return trainingDone ? <TrainingScreen onClose={close} /> : <TrainingRide onClose={close} />
      case 'name':
        return <NameBox title={over.title} placeholder={over.placeholder} onDone={over.done} onBack={close} />
    }
  }

  /* ---------- fights ---------- */

  // (plain functions, not components: the fight's own state lives in FightScreen and in `over`, so nothing here is
  // thrown away when the town draws again)
  function practiceOver(p: Practice) {
    const setP = (next: Practice) => setOver({ k: 'practice', p: next })
    const tr = trainerById(p.trainerId)
    const r = replayPractice(p)
    // never nothing on screen with the town held still (the players' test: Fight closed the box and nothing started)
    if (!tr || !r) return <TalkBox key="no-practice" name={tr?.name} lines={[tr ? notReady : 'They’ve gone.']} onDone={close} />
    const won = r.bout.winner
    return (
      <FightScreen
        names={fightNames}
        byKind={namesOfKinds}
        bout={r.bout}
        logs={r.logs}
        side="a"
        them={tr.name}
        theme={tr.arena}
        lucky={!!p.luck}
        ribbon={
          tr.gym
            ? `GYM TRAINER  ·  ${tr.name.toUpperCase()}  ·  LEVEL ${tr.level}  ·  WIN TO GO ON  ·  `
            : isGuard(tr)
            ? `ROAD GUARD  ·  ${tr.name.toUpperCase()}  ·  LEVEL ${tr.level}  ·  WIN TO PASS  ·  `
            : `PRACTICE  ·  ${tr.name.toUpperCase()}  ·  A WIN EARNS XP  ·  `
        }
        bank={bank}
        note={fightNote}
        practice
        onTurn={(t) => setP(takePracticeTurn(p, t).practice)}
        gel={
          isGuard(tr)
            ? {
                ...gelOffer(r.bout, p.gels),
                use: () =>
                  void act(async () => {
                    const check = takePracticeTurn(p, { kind: 'rest' }, true)
                    if (check.problem) throw new Error(check.problem)
                    await spendBattleItem(GEL, gels, 'guard')
                    setP(check.practice)
                  }, undefined, () => setP(p)),
              }
            : undefined
        }
        over={won ? (won === 'a' ? 'You won.' : `${tr.name} won. “${tr.won}”`) : undefined}
        run={
          won === 'a'
            ? [
                {
                  label: 'Continue',
                  run: () => {
                    if (isGuard(tr)) void beatGuard(tr.id)
                    finishWin(`trainer:${tr.id}`, topLevel(r.bout, 'b'), tr.name, tr.gym ? `“${tr.lost}” The way on is open.` : isGuard(tr) ? `“${tr.lost}” The road on is open.` : `“${tr.lost}”`)
                  },
                },
              ]
            : won
              ? [
                  { label: 'Back to town', run: close },
                  { label: 'Again', run: () => setP({ trainerId: p.trainerId, team: p.team, turns: [], luck: newLuck() }) },
                ]
              : [
                  {
                    label: 'Walk away',
                    run: close,
                    warn: isGuard(tr)
                      ? 'You lose nothing but the road on: it stays shut until you beat them.'
                      : 'It’s only practice. You lose nothing, but this fight earns no XP.',
                  },
                ]
        }
      />
    )
  }

  /** The fight that just ended, held still: the last round plays out in the arena, then its words and Next. */
  function fightEnded(end: FightEnd) {
    return (
      <FightScreen
        names={fightNames}
        byKind={namesOfKinds}
        bout={end.bout}
        logs={end.logs}
        side="a"
        them={end.them}
        theme={end.theme}
        ribbon={end.ribbon}
        bank={bank}
        note={fightNote}
        over={end.said}
        run={[{ label: 'Next', run: end.then }]}
      />
    )
  }

  function gymOver(end?: FightEnd) {
    if (end) return fightEnded(end)
    const run = gyms.run
    const g = run ? gymById(run.gymId) : null
    const r = run ? replayGym(run) : null
    if (!run || !g || !r) return <TalkBox lines={['The fight is over.']} onDone={close} />
    // a turn that ends the fight is held on screen: the round plays out, then what it means (Ray, 25 December 2026)
    const gymGo = (t: Turn, gel: boolean) =>
      void act(async () => {
        // a turn that will end it shows the ended fight before the save lands, so the arena plays the round from where it was
        const ended = replayGym(withTurn(run, t, gel))
        const look = { them: g.leader, theme: g.arena, ribbon: `${g.leader.toUpperCase()}  ·  GYM LEADER  ·  ` }
        if (ended?.bout.winner) setOver({ k: 'gym', end: { ...ended, ...look, said: WAIT, then: () => undefined } })
        const res = await gymTurn(t, gel ? () => spendBattleItem(GEL, gels, 'gym') : undefined)
        if (!res) return
        const gains = res === 'won' ? await xpFromWin(`gym:${g.id}`, g.level) : []
        const then =
          res === 'won'
            ? async () => say(g.leader, [`That’s it. You beat me.`, `You get the ${g.place.replace(/^The /, '').toLowerCase()} badge.`, ...levelLines(gains)])
            : async () => say(g.leader, ['Not today.', 'Your Hoggeymon are worn out. Ride 20 minutes, or give them a recovery shake, and come back.'])
        if (!ended) return void (await then())
        setOver({
          k: 'gym',
          end: {
            ...ended,
            ...look,
            said: res === 'won' ? `You win.${xpWords(gains)}` : 'Your team is out.',
            then: () => void act(then, g.leader),
          },
        })
      }, g.leader, () => setOver({ k: 'gym' }))
    return (
      <FightScreen
        names={fightNames}
        byKind={namesOfKinds}
        bout={r.bout}
        logs={r.logs}
        side="a"
        them={g.leader}
        theme={g.arena}
        lucky={!!run.luck}
        ribbon={`${g.leader.toUpperCase()}  ·  GYM LEADER  ·  `}
        bank={bank}
        note={fightNote}
        busy={busy}
        gel={{
          ...gelOffer(r.bout, run?.gels),
          use: () => gymGo({ kind: 'rest' }, true),
        }}
        onTurn={(t) => gymGo(t, false)}
        run={[
          {
            label: 'Walk out',
            run: () => void act(walkOut).then(close),
            warn: `You lose this fight and start ${g.leader}’s gym from the first round next time. Your Hoggeymon aren’t worn out, and moves you spent stay spent.`,
          },
          { label: 'Back to town, keep the fight', run: close },
        ]}
      />
    )
  }

  function wildOver(rideId: string, end?: FightEnd) {
    if (end) return fightEnded(end)
    const e = pen.encounters.find((x) => x.rideId === rideId)
    const r = e ? replayWild(e) : null
    if (!e || !r || !e.team.length) return <TalkBox lines={['It’s gone.']} onDone={close} />
    const kn = kindWords(e.kind)
    // the last move plays out before the fight is over (Ray, 25 December 2026: it used to cut straight past it)
    const chance = catchChance(r.bout, e.kind)
    const thrown: { lost: boolean; gains: readonly Gain[] } = { lost: false, gains: [] }
    const ball = {
      // a throw the app was closed in the middle of lands as the fight opens, with the ball already spent
      held: !!e.ballHeld,
      have: balls,
      chance,
      words: chanceWords(chance),
      throw: async (): Promise<boolean | null> => {
        try {
          const t = await throwAtWild(rideId, (key) => spendItem(HOG_BALL, key))
          thrown.lost = t.lost
          thrown.gains = t.gains
          return !!t.caught
        } catch (err) {
          say(undefined, [err instanceof Error ? err.message : String(err)])
          return null
        }
      },
      after: (caught: boolean) => {
        if (caught) return afterCatch(rideId, e.kind, thrown.gains)
        if (thrown.lost) say(undefined, [`The ${kn} got away. Your team is worn out until a ${TIRED_RIDE_MIN}-minute ride or a recovery shake.`])
      },
    }
    const wildGo = (t: Turn, gel: boolean) =>
      void act(async () => {
        // as at the gym: the ended fight goes up before the save lands (a lost one's record starts again from nothing)
        const ended = replayWild(withTurn(e, t, gel))
        const look = { them: 'The wild', theme: 'forest', ribbon: wildRibbon(kn) }
        if (ended?.bout.winner) setOver({ k: 'wild', rideId, end: { ...ended, ...look, said: WAIT, then: () => undefined } })
        const res = await wildTurn(rideId, t, gel ? () => spendBattleItem(GEL, gels, 'wild') : undefined)
        if (!res.won && !res.lost) return
        // knocked out, it earns as a trainer's win does (Ray, 25 Dec 2026), but can't be caught, and it's gone
        const gains = res.won ? await xpFromWin(`wild:${rideId}`, e.level) : []
        // as few words as the games: only a level gone up has a box of its own
        const then = () => (levelLines(gains).length ? say(undefined, levelLines(gains)) : close())
        if (!ended) return then()
        setOver({
          k: 'wild',
          rideId,
          end: {
            ...ended,
            ...look,
            said: res.won ? `The wild ${kn} is knocked out.${xpWords(gains)}` : `Your team is out, worn out until a ${TIRED_RIDE_MIN}-minute ride or a recovery shake.`,
            then,
          },
        })
      }, undefined, () => setOver({ k: 'wild', rideId }))
    return (
      <FightScreen
        names={fightNames}
        byKind={namesOfKinds}
        bout={r.bout}
        logs={r.logs}
        side="a"
        them="The wild"
        theme="forest"
        ribbon={wildRibbon(kn)}
        opening={`A wild ${kn} appeared.`}
        lucky={!!e.luck}
        bank={bank}
        note={fightNote}
        busy={busy}
        ball={ball}
        throws={e.throws}
        gel={{
          ...gelOffer(r.bout, e.gels),
          use: () => wildGo({ kind: 'rest' }, true),
        }}
        onTurn={(t) => wildGo(t, false)}
        run={[
          {
            label: 'Run away',
            run: () => void act(() => leaveBehind(rideId)).then(close),
            // met out walking, Run just runs, as in the games (the Mac's test of Ray's ask); one a ride brought could
            // wait for later, so leaving it behind for good gets one line first
            ...(e.grass ? {} : { warn: `Run, and the ${kn} is gone for good.` }),
          },
          // a fight with one met out walking is there and then (Ray); one a ride brought can wait for later
          ...(e.grass ? [] : [{ label: 'Back to town, keep the fight', run: close }]),
        ]}
      />
    )
  }

  function liveBoutBox(row: BoutRow) {
    if (!mine) return null
    const them = nameOf(row.a === mine ? row.b : row.a)
    // a win on the bike pays as a turn fight's does (the players' test: it paid nothing): the same key, so once a bout
    // whichever device sees it end, the same five paid wins a day and the 48 hours after a ride (earnFromWin)
    const view = boutView(row, mine)
    const won = row.status === 'over' && !!view?.bout && row.winner === view.side
    const payWin = () => finishWin(`bout:${row.id}`, topLevel(view!.bout!, view!.side === 'a' ? 'b' : 'a'), undefined, `You beat ${them} on the bike.`)
    return (
      <GBox className="absolute inset-[min(1.5vw,12px)] z-10 overflow-y-auto px-3 py-2 text-sm" label={`On the bike with ${them}`}>
        <LiveBout
          row={row}
          me={mine}
          them={them}
          onClose={won ? payWin : close}
          onWon={won ? payWin : undefined}
          names={fightNames}
          byKind={namesOfKinds}
          run={async (f) => void (await act(async () => (await f(), await bouts.refresh())))}
        />
      </GBox>
    )
  }

  function boutOver(id: string) {
    const row = bouts.rows?.find((r) => r.id === id) ?? null
    if (!row || !mine) return <TalkBox lines={[bouts.rows === null ? 'Reading your post…' : 'That bout isn’t there any more.']} onDone={close} />
    const them = nameOf(row.a === mine ? row.b : row.a)
    const view = boutView(row, mine)
    const doit = (f: () => Promise<unknown>) =>
      void act(async () => {
        await f()
        await bouts.refresh()
      }, them)
    if (!view) return <TalkBox lines={['That bout can’t be read here.']} onDone={close} />
    if (view.next === 'update')
      return <TalkBox name={them} lines={[`You and ${them} are on different versions of CrankHog. Update both to fight it.`]} onDone={close} />
    if (view.next === 'answer')
      return (
        <TalkBox
          name={them}
          lines={[
            `${them} wants a bout${isLiveBout(row) ? ' on the bike, both of you riding' : row.turnS <= TURN_CLOCKS.quick ? ', a minute a turn' : ''}${row.size === 1 ? ', one Hoggeymon each' : ''}${row.even ? ', every Hoggeymon at the same level' : ''}${row.ranked ? ', ranked' : ''}.`,
            // who'd fight it, or why they can't yet (a gray Take it said nothing: the players' test)
            ready
              ? row.size === 1
                ? `You’d bring ${plainName(team[0]!.name)}${team[0]!.loan ? ', lent by the Pen' : ''}, the first of your team.`
                : `You’d bring ${namesWords(team.map((m) => plainName(m.name)))}${team.some((m) => m.loan) ? ', some of them lent by the Pen' : ''}.`
              : notReady,
            ...(ready && newcomer(!isLiveBout(row)) ? [newcomer(!isLiveBout(row))!] : []),
          ]}
          choices={[
            {
              label: 'Take it',
              disabled: !ready,
              run: () =>
                doit(async () => {
                  await petBouts.answer(row.id, picksOf(team), row.rules)
                  // our own challenge to them, sent as theirs came, goes: one bout between two riders, not two
                  for (const r of crossedAsks(bouts.rows, row.a, mine)) await petBouts.cancel(r.id).catch(() => undefined)
                }),
            },
            { label: 'Turn it down', run: () => doit(() => petBouts.answer(row.id, null, row.rules)) },
            { label: 'Not now', run: close },
          ]}
          onDone={close}
        />
      )
    if (row.status === 'asked')
      return (
        <TalkBox
          lines={[`Waiting for ${them} to answer.`]}
          choices={[
            // the safe choice first, so a second press of Enter never takes a challenge back
            { label: 'Leave it', run: close },
            { label: 'Take it back', run: () => doit(() => petBouts.cancel(row.id)) },
          ]}
          onDone={close}
        />
      )
    if (!view.bout) return <TalkBox name={them} lines={[sentence(boutWords(row, mine))]} onDone={close} />
    const done = row.status === 'over' || row.status === 'disputed' || view.next === 'settling' || view.next === 'report'
    const friend = row.a === mine ? row.b : row.a
    const left = isLiveBout(row) || row.status !== 'on' ? 0 : borrowsLeft(bouts.rows ?? [], mine, borrowed)
    const borrowable = [...new Set(view.bout[view.side].pets.flatMap((p) => p.moves))]
    // one press for the same bout again: the same clock, ranked or not, size and levels (idea 6)
    const rematch = {
      label: 'Rematch',
      run: () => askFriend(friend, clockOf(row.turnS), row.ranked, { size: row.size, even: row.even }),
    }
    // round 1's clock waits for them to open it (this screen says I'm in)
    const gathering = row.status === 'on' && !(view.side === 'a' ? row.bIn : row.aIn)
    return (
      <FightScreen
        names={fightNames}
        byKind={namesOfKinds}
        bout={view.bout}
        logs={view.logs}
        side={view.side}
        lucky={row.rules >= LUCK_FROM_RULES}
        them={them}
        ribbon={`CRANKHOG PEN  ·  YOU VS ${them.toUpperCase()}  ·  ROUND ${view.logs.length + 1}  ·  `}
        bank={withBorrows(bank, borrowable, left)}
        borrow={left > 0 ? { ids: borrowable.filter((id) => wouldBorrow(bank, id, left)), left } : undefined}
        note={fightNote}
        busy={busy}
        onTurn={view.next === 'go' ? (t) => doit(() => takeTurn(row, t, t.kind === 'move' && wouldBorrow(bank, t.moveId, left))) : undefined}
        status={
          gathering
            ? `${them} isn’t in yet: the clock starts when they open the bout. They have ${shortWait(row.dueAt - Date.now())} to turn up.`
            : view.next === 'wait'
              ? `Round ${row.round}: waiting on ${them}.`
              : undefined
        }
        dueAt={!gathering && row.status === 'on' && (view.next === 'go' || view.next === 'wait') ? row.dueAt : undefined}
        forgiven={row.missed[view.side] === 0}
        over={
          done
            ? [
                sentence(boutWords(row, mine)),
                ...(row.status === 'over'
                  ? endingLines(
                      { ranked: row.ranked, swing: row.swing, won: row.winner ? row.winner === view.side : null },
                      view.logs,
                      view.side,
                      record?.id === row.id ? rivalWords(record.rivals.find((r) => r.friend === friend), them) : null,
                      namesOfKinds,
                    )
                  : []),
              ].join('\n')
            : undefined
        }
        run={
          done && row.status === 'over' && row.winner === view.side
            ? [
                {
                  label: 'Continue',
                  run: () => finishWin(`bout:${row.id}`, topLevel(view.bout!, view.side === 'a' ? 'b' : 'a'), undefined, `You beat ${them}.`),
                },
                rematch,
              ]
            : done
              ? [{ label: 'Back to town', run: close }, ...(row.status === 'over' ? [rematch] : [])]
              : [
                  { label: 'Back to town', run: close },
                  {
                    label: `Give up (${them} wins)`,
                    run: () => doit(() => petBouts.resign(row.id)),
                    warn: `${them} wins the bout${row.ranked ? ' and your rating drops' : ''}. It counts as a loss, and your three are worn out until a 20-minute ride.`,
                  },
                ]
        }
      />
    )
  }
}

/** The highest level on a side of a bout: how strong the team beaten was. */
const topLevel = (b: Bout, side: SideId): number => Math.max(1, ...b[side].pets.map((p) => p.level))

const TYPE_WORD = { sprint: 'sprinters', climb: 'climbers', diesel: 'diesels', spin: 'spinners' } as const
/** Names in a list: "Pip, Bun and Nip". */
const namesWords = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
const sentence = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}.`
function boutWords(r: BoutRow, me: string): string {
  const mine = r.a === me ? 'a' : 'b'
  if (r.status === 'over') {
    if (r.ended === 'resigned') return r.winner === mine ? 'they gave up, so you won' : 'you gave up'
    // a turn missed loses the bout: say so, or a loss on time reads as one lost in the arena
    if (r.ended === 'timeout') return r.winner === mine ? 'you won on time: they missed two turns running' : 'you lost on time: you missed two turns running'
    // a fight lost in the arena tires the three who fought it (tireForLostBouts), so it says so
    return r.winner === mine ? 'you won' : `you lost, and your three are worn out until a ${TIRED_RIDE_MIN}-minute ride or a recovery shake`
  }
  if (r.status === 'disputed') return 'your two CrankHogs disagreed on who won, so it counts for nobody'
  if (r.status === 'declined') return mine === 'b' ? 'you turned it down' : 'they turned it down'
  if (r.status === 'gone') return goneWords(r, mine)
  if (r.status === 'cancelled') return mine === 'a' ? 'you took it back' : 'they took it back'
  return 'you won, waiting for theirs to agree'
}

/** The start menu, down the right like the games’: what’s in it says how many bouts wait on you. */
function StartMenu({
  waiting,
  badges,
  training,
  quests,
  onPick,
  onClose,
}: {
  waiting: number
  badges: number
  /** Side quests under way: a list of what to do next. */
  quests: number
  /** A training track session is running: a way back to its screen. */
  training: boolean
  onPick: (k: 'training' | 'pets' | 'index' | 'post' | 'badges' | 'quests' | 'board' | 'map' | 'close' | 'exit') => void
  onClose: () => void
}) {
  const items = [
    ...(training ? [{ key: 'training' as const, label: 'TRAINING' }] : []),
    { key: 'pets' as const, label: 'HOGGEYMON' },
    { key: 'index' as const, label: 'INDEX' },
    { key: 'post' as const, label: 'BOUTS', right: waiting ? `${waiting}` : undefined },
    { key: 'badges' as const, label: 'BADGES', right: `${badges}` },
    ...(quests ? [{ key: 'quests' as const, label: 'QUESTS', right: `${quests}` }] : []),
    { key: 'board' as const, label: 'BOARD' },
    { key: 'map' as const, label: 'MAP' },
    { key: 'close' as const, label: 'CLOSE' },
    { key: 'exit' as const, label: 'LEAVE TOWN' },
  ]
  return (
    <GBox className="absolute top-[3%] right-[2%] w-[30%] px-[0.5em] py-[0.4em]" label="Menu">
      <MenuList label="Menu" items={items} onPick={(i) => onPick(items[i]!.key)} onBack={onClose} />
    </GBox>
  )
}

/** Arrows, A, B and START on screens you touch, inside the window's corners. */
function Pad({ game, paused }: { game: React.RefObject<HubGame | null>; paused: boolean }) {
  const [touch] = useState(hasPad)
  if (!touch) return null
  const dir = (d: Dir) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault()
      if (paused) pressPad(d)
      else game.current?.press(d, true)
    },
    onPointerUp: () => game.current?.press(d, false),
    onPointerLeave: () => game.current?.press(d, false),
  })
  const btn = (k: GameKey) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault()
      if (paused || k !== 'a') pressPad(k)
      else game.current?.press('act', true)
    },
  })
  const key = 'flex h-[2.4em] w-[2.4em] items-center justify-center rounded-full bg-white/15 font-display text-white/90 active:bg-white/35 touch-none'
  return (
    <>
      <div className="absolute bottom-[4%] left-[2%] grid grid-cols-3 gap-[0.2em] opacity-80">
        <span />
        <button type="button" className={key} aria-label="Up" {...dir('up')}>
          ↑
        </button>
        <span />
        <button type="button" className={key} aria-label="Left" {...dir('left')}>
          ←
        </button>
        <span />
        <button type="button" className={key} aria-label="Right" {...dir('right')}>
          →
        </button>
        <span />
        <button type="button" className={key} aria-label="Down" {...dir('down')}>
          ↓
        </button>
        <span />
      </div>
      <div className="absolute right-[2%] bottom-[6%] flex gap-[0.4em] opacity-80">
        <button type="button" className={key} aria-label="B" {...btn('b')}>
          B
        </button>
        <button type="button" className={`${key} -translate-y-[0.8em]`} aria-label="A" {...btn('a')}>
          A
        </button>
      </div>
    </>
  )
}

/**
 * The page's height: the space left in the scroller under anything shown over it (the unfinished ride banner, the
 * reinstall notice), so the game never runs off the bottom of the window.
 */
function useFitBelow(): [(el: HTMLDivElement | null) => void, CSSProperties | undefined] {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [above, setAbove] = useState(0)
  useEffect(() => {
    const parent = el?.parentElement
    if (!el || !parent) return
    const measure = () => setAbove(Math.max(0, el.getBoundingClientRect().top - parent.getBoundingClientRect().top + parent.scrollTop))
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(parent)
    Array.from(parent.children).forEach((c) => c !== el && watch.observe(c))
    const kids = new MutationObserver(() => {
      Array.from(parent.children).forEach((c) => c !== el && watch.observe(c))
      measure()
    })
    kids.observe(parent, { childList: true })
    return () => {
      watch.disconnect()
      kids.disconnect()
    }
  }, [el])
  return [setEl, above > 0 ? { height: `calc(100% - ${above}px)` } : undefined]
}

/** A win's banner with what it paid, once that's in. */
function withGains(words: { title: string; body: string }, gains: readonly Gain[] | undefined): { title: string; body: string } {
  return gains?.length ? { ...words, body: `${words.body}${gainWords(gains)}` } : words
}
