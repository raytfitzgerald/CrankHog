import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { readSave, type Dir, type SaveGame } from '@core/campaign'
import { profileKey } from '../../platform/web-profiles'
import { liveStore } from '../../stores/live'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { PageHeader } from '../../ui/PageHeader'
import { Game, H, UI, W, type Input } from './game'
import { MOVE_LINE, MoveList } from './MoveList'
import { besidePadWidth, besidePicture, HELP_BESIDE, PAD_COLUMN, padColumn, phoneFitWidth, roomKept, roomShows, shortPhone as isShortPhone, sidePad, settlesAfterTurn, turnScroll, newShape, TURN_CLAMP_MS, type RideCopyLine, type Shape } from './phone-room'
import { TouchPad, type Pad } from './TouchPad'
import { useCoarsePointer } from './use-coarse-pointer'

/** How long after a tap on the film the page's game buttons ignore a tap. */
const FILM_TAP_GUARD_MS = 700
/** Whether a tap comes too soon after one on the film to be meant for a button. */
function tappedFilmJustNow(at: { current: number }): boolean {
  return performance.now() - at.current < FILM_TAP_GUARD_MS
}
const SAVE_KEY = profileKey('pokehog.save')
/** The story ride the page was closed on before it finished, to say so on the next load. */
const CUT_KEY = profileKey('pokehog.rideCut')
/** The app's top strip, where the piggy bank and the devices chip float over the page (AppShell's h-11), and a little room. */
const CHIP_STRIP = 48
/** A window this tall or shorter is a short one (the page's gaps close up, and on a phone it opens on the picture). */
const SHORT_WINDOW = 740
/** On a short phone the picture's top goes this close under the app's top bar (no chip over its corner there). */
const SHORT_STRIP = 2
/**
 * Whether the game is up on a short phone: a short window, the picture narrower than the game's grid, or (Chapter 8
 * round 9) no chip floating over the page, as on a 667 x 375 phone held sideways (phone-room.ts shortPhone).
 */
function shortPhone(view: HTMLCanvasElement | null): boolean {
  return !!view && isShortPhone({ innerH: window.innerHeight, short: SHORT_WINDOW, chipFloats: chipFloats(), shownW: view.getBoundingClientRect().width, gridW: W })
}
/**
 * (Chapter 8 round 9) How far the phone's tab bar reaches up over the scroller's foot: its round Ride button rises
 * above the bar, over the picture's foot. 0 where there's no tab bar (md wide and up).
 */
function tabRise(): number {
  const nav = document.querySelector('nav[aria-label="Tabs"]')
  if (!nav) return 0
  const bar = nav.getBoundingClientRect()
  if (!bar.height) return 0
  let top = bar.top
  nav.querySelectorAll('*').forEach((el) => { const r = el.getBoundingClientRect(); if (r.height > 0 && r.top < top) top = r.top })
  return Math.max(0, Math.ceil(bar.top - top))
}
/** How far under the scroller's top the picture's top is kept clear (of the devices chip, or on a short phone the bar). */
function stripFor(view: HTMLCanvasElement | null): number {
  return shortPhone(view) ? SHORT_STRIP : CHIP_STRIP
}
/** Whether the app's devices chip floats over the page's top (a window md wide and up; a phone's top bar sits above it). */
function chipFloats(): boolean {
  return window.matchMedia('(min-width: 768px)').matches
}
/** How long after the player last scrolled the page before a scene's next line or act may bring the picture back. */
const SCROLL_REST_MS = 1500
/** How far the mouse wheel goes (in pixels) to scroll a fight's move list one row (a mouse's notch is 100). */
const WHEEL_NOTCH = 50
/** A save stamped with the time it's kept, as one the game made itself would be. */
const stampedNow = (s: SaveGame): SaveGame => ({ ...s, at: Date.now() })

const KEYS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' }
const ACT = new Set(['KeyZ', 'Space', 'Enter'])
const CANCEL = new Set(['KeyX', 'Escape', 'Backspace'])

const C1_DONE = ['c1.awake', 'seen:lowfield.house:3,2', 'c1.told', 'c1.tusker', 'c1.haul', 'c1.haul.steady', 'c1.toll', 'c1.home', 'c1.slice']
const C2_DONE = [...C1_DONE, 'c2', 'seen:lowfield.lane:9,8', 'c2.lane', 'c2.lane.steady', 'c2.collector', 'c2-hester.won', 'c2-hester.done', 'pip', 'c2-badger.won', 'mouse']
const A1_DONE = [...C2_DONE, 'c3', 'c3.letter', 'c3.green', 'c3-fair.done', 'c3-fair.close', 'c3.packet', 'c1.barn', 'c4', 'c4.short', 'c4.lights', 'c4.dawn', 'c4.road', 'act1.done']
const C5_DITCH = ['c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'c5.brannock.wardens', 'c5.unclipped', 'gristle']

const C5_DONE = [...A1_DONE, ...C5_DITCH, 'c5-counting-house.won', 'c5.fell', 'c5.shelf.halden', 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley', 'c5.ledgers', 'c5.stew', 'c5.done']
const C6_TOP = [...C5_DONE, 'c6', 'c6.climb.1', 'c6.half', 'c6.climb.2', 'c6.climb.3', 'c6.top']

const C6_DONE = [...C6_TOP, 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.won', 'c6-agathe.won', 'c6-agathe.done', 'c6.choice', 'c6.agathe.wardens', 'c6.done']
const C7_IN = [...C6_DONE, 'c7', 'c7.sable.1', 'c7.jem.in', 'c7.wood.1', 'c7.in', 'night']
const C7_EDGE = [...C7_IN, 'c7-ambush.won', 'c7-ambush.done', 'c7.wood.2', 'c7.through', 'c7.shadow.ridden', 'c7.shadow']
const C7_DONE = [...C7_EDGE.filter((f) => f !== 'night'), 'c7.sable.2', 'c7-sable.p1.won', 'c7-sable.won', 'c7-sable.done', 'moth', 'c7-moth.won', 'c7.choice', 'c7.sable.listened', 'c7.pip.up', 'c7.done']
const C8_CAMP = [...C7_DONE, 'c8', 'c8.holdup.1', 'c8-heath.won', 'c8-heath.done', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning', 'c8.wren.1']
const C8_PAN = [...C8_CAMP, 'c8.form.ridden', 'c8.form', 'c8.drills.ridden', 'c8.drills', 'fury.named', 'c8.pan', 'night']
const C8_DONE = [...C8_PAN.filter((f) => f !== 'night'), 'c8.ivo.1', 'c8.bracket.ridden', 'c8.bracket', 'c8-twins.p1.won', 'c8-twins.won', 'c8-twins.done', 'squall', 'c8.raid', 'c8.raid.in', 'c8.raid.ask', 'c8.choice', 'c8.twins.fined', 'c8.twins.gone', 'c8.fans.gone', 'c8.squall.given', 'c8.done']
const C9_DAY = [...C8_DONE, 'c9', 'c9.arrived', 'c9.vey.1', 'c9.isolde.1', 'c9.morning']
const C9_RACE = [...C9_DAY, 'c9.race.1', 'c9-vey.p1.won', 'c9.bridges.ridden', 'c9.wren.stopped', 'c9.pullout.ridden']
const C4_NIGHT = [...C2_DONE, 'c3', 'c3.letter', 'c3.green', 'c3-fair.done', 'c3-fair.close', 'c3.packet', 'c1.barn', 'c4', 'c4.full', 'night', 'c4.sat', 'c4.hester.in', 'c4.lights']

/** Places in the story the dev panel can jump to, with the flags the story would have set by then. */
const JUMPS: { label: string; save: SaveGame }[] = [
  { label: 'Chapter 1, waking up', save: { v: 1, chapter: 1, map: 'lowfield.house', x: 3, y: 2, dir: 'left', flags: [], at: 0 } },
  { label: 'Told to go (in the house)', save: { v: 1, chapter: 1, map: 'lowfield.house', x: 10, y: 3, dir: 'down', flags: ['c1.awake', 'seen:lowfield.house:3,2', 'c1.told'], at: 0 } },
  { label: 'Ready to ride (yard)', save: { v: 1, chapter: 1, map: 'lowfield.yard', x: 11, y: 7, dir: 'left', flags: ['c1.awake', 'seen:lowfield.house:3,2', 'c1.told', 'c1.tusker'], at: 0 } },
  { label: 'At the bridge, after the toll', save: { v: 1, chapter: 1, map: 'bramblecross.bridge', x: 8, y: 5, dir: 'right', flags: ['c1.awake', 'seen:lowfield.house:3,2', 'c1.told', 'c1.tusker', 'c1.haul', 'c1.haul.steady', 'c1.toll'], at: 0 } },
  { label: 'Home, end of the chapter', save: { v: 1, chapter: 1, map: 'lowfield.yard', x: 16, y: 12, dir: 'up', flags: ['c1.awake', 'seen:lowfield.house:3,2', 'c1.told', 'c1.tusker', 'c1.haul', 'c1.haul.steady', 'c1.toll', 'c1.home', 'c1.slice'], at: 0 } },
  { label: 'Chapter 2, the lane', save: { v: 1, chapter: 2, map: 'lowfield.lane', x: 9, y: 16, dir: 'down', flags: [...C1_DONE, 'c2', 'seen:lowfield.lane:9,8'], at: 0 } },
  { label: 'Hester’s race (a Loin fight)', save: { v: 1, chapter: 2, map: 'lowfield.yard', x: 16, y: 12, dir: 'right', flags: [...C1_DONE, 'c2', 'c2.lane', 'c2.lane.steady', 'c2.collector'], at: 0 } },
  { label: 'The badger (a pet fight)', save: { v: 1, chapter: 2, map: 'lowfield.lane', x: 9, y: 11, dir: 'down', flags: [...C2_DONE.filter((f) => f !== 'mouse' && f !== 'c2-badger.won')], at: 0 } },
  { label: 'Chapter 3, the Fair', save: { v: 1, chapter: 3, map: 'lowfield.green', x: 8, y: 7, dir: 'left', flags: [...C2_DONE, 'c3', 'c3.letter', 'away', 'c3.green'], at: 0 } },
  { label: 'Chapter 4, midsummer (18+)', save: { v: 1, chapter: 3, map: 'lowfield.house', x: 2, y: 2, dir: 'left', flags: [...C2_DONE, 'c3', 'c3.letter', 'c3.green', 'c3-fair.done', 'c3-fair.close', 'c3.packet', 'c1.barn', 'dusk'], at: 0 } },
  ...(['c4.night.barn', 'c4.night.tusker', 'c4.night.hours', 'c4.night.marjoram', 'c4.night.hester', 'c4.night.barnaby', 'c4.night.iron', 'c4.night.end'] as const).map((resume, i) => ({
    label: `Chapter 4, the night ${['in the barn', 'Tusker', 'the hours', 'Marjoram', 'the lamp', 'Barnaby', 'the iron', 'the end'][i]} (18+)`,
    save: { v: 1 as const, chapter: 4, map: 'lowfield.barn.night', x: 12, y: 6, dir: 'down' as const, flags: C4_NIGHT, at: 0, resume },
  })),
  { label: 'Chapter 4, the morning in the yard', save: { v: 1, chapter: 4, map: 'lowfield.yard', x: 12, y: 9, dir: 'up', flags: [...C2_DONE, 'c3', 'c3.letter', 'c3.green', 'c3-fair.done', 'c3-fair.close', 'c3.packet', 'c1.barn', 'c4', 'c4.full', 'c4.lights', 'c4.dawn', 'c4.dawn.sheet'], at: 0, resume: 'c4.dawn.yard' } },
  { label: 'Chapter 4, the morning after', save: { v: 1, chapter: 4, map: 'lowfield.yard', x: 12, y: 9, dir: 'up', flags: [...C2_DONE, 'c3', 'c3.letter', 'c3.green', 'c3-fair.done', 'c3-fair.close', 'c3.packet', 'c1.barn', 'c4', 'c4.short', 'c4.lights', 'c4.dawn'], at: 0 } },
  { label: 'Chapter 5, the bridge (Act II)', save: { v: 1, chapter: 5, map: 'bramblecross.bridge', x: 1, y: 5, dir: 'right', flags: [...A1_DONE, 'c5'], at: 0 } },
  { label: 'Brannock (a boss fight)', save: { v: 1, chapter: 5, map: 'bramblecross.bridge', x: 8, y: 5, dir: 'right', flags: [...A1_DONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-dogs.done'], at: 0 } },
  { label: 'The ditch, the choice', save: { v: 1, chapter: 5, map: 'bramblecross.ditch', x: 12, y: 11, dir: 'down', flags: [...A1_DONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won'], at: 0, resume: 'c5.ditch' } },
  { label: 'Bramblecross, the counting house', save: { v: 1, chapter: 5, map: 'bramblecross.town', x: 13, y: 8, dir: 'up', flags: [...A1_DONE, ...C5_DITCH], at: 0 } },
  { label: 'The Toll Gate inn, after the ledgers', save: { v: 1, chapter: 5, map: 'bramblecross.inn', x: 6, y: 6, dir: 'up', flags: [...A1_DONE, ...C5_DITCH, 'c5-counting-house.won', 'c5.fell', 'c5.shelf.halden', 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley', 'c5.ledgers', 'dusk'], at: 0 } },
  { label: 'Chapter 6, the Sawtooth road', save: { v: 1, chapter: 6, map: 'sawtooth.road', x: 3, y: 6, dir: 'right', flags: [...C5_DONE, 'c6'], at: 0 } },
  { label: 'The hairpin, halfway up', save: { v: 1, chapter: 6, map: 'sawtooth.hairpin', x: 4, y: 11, dir: 'up', flags: [...C5_DONE, 'c6', 'c6.climb.1', 'c6.half'], at: 0 } },
  { label: 'Agathe’s gate, at the top', save: { v: 1, chapter: 6, map: 'sawtooth.farm', x: 10, y: 11, dir: 'up', flags: C6_TOP, at: 0, resume: 'c6.gate' } },
  { label: 'Agathe’s kitchen, at night', save: { v: 1, chapter: 6, map: 'sawtooth.house', x: 2, y: 2, dir: 'left', flags: [...C6_TOP, 'c6.gate', 'c6.supper', 'c6.crosses', 'night'], at: 0 } },
  { label: 'Agathe in the morning (a boss fight)', save: { v: 1, chapter: 6, map: 'sawtooth.farm', x: 10, y: 10, dir: 'up', flags: [...C6_TOP, 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning'], at: 0 } },
  { label: 'The foot of the Sawtooth, the choice', save: { v: 1, chapter: 6, map: 'sawtooth.road', x: 12, y: 6, dir: 'right', flags: [...C6_TOP, 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.won', 'c6-agathe.won', 'c6-agathe.done'], at: 0, resume: 'c6.foot' } },
  { label: 'Chapter 7, Gloamwood at dusk', save: { v: 1, chapter: 7, map: 'gloamwood.gate', x: 3, y: 6, dir: 'right', flags: [...C6_DONE, 'c7', 'dusk'], at: 0 } },
  { label: 'The clearing, at night', save: { v: 1, chapter: 7, map: 'gloamwood.clearing', x: 4, y: 12, dir: 'up', flags: C7_IN, at: 0 } },
  { label: 'The shadow ride, the Hogfather', save: { v: 1, chapter: 7, map: 'gloamwood.clearing', x: 13, y: 2, dir: 'up', flags: [...C7_IN, 'c7-ambush.won', 'c7-ambush.done', 'c7.wood.2', 'c7.through'], at: 0, resume: 'c7.shadow.ask' } },
  { label: 'Sable at the far gate (a boss fight)', save: { v: 1, chapter: 7, map: 'gloamwood.edge', x: 15, y: 7, dir: 'right', flags: C7_EDGE, at: 0 } },
  { label: 'After Sable, what she says', save: { v: 1, chapter: 7, map: 'gloamwood.edge', x: 15, y: 7, dir: 'right', flags: [...C7_EDGE, 'c7.sable.2', 'c7-sable.p1.won', 'c7-sable.won', 'c7-sable.done'], at: 0, resume: 'c7.listen' } },
  { label: 'Chapter 8, the hold-up on the heath', save: { v: 1, chapter: 8, map: 'heath.road', x: 2, y: 6, dir: 'right', flags: [...C7_DONE, 'c8'], at: 0 } },
  { label: 'The road company\u2019s camp, the morning', save: { v: 1, chapter: 8, map: 'heath.camp', x: 16, y: 7, dir: 'up', flags: C8_CAMP, at: 0 } },
  { label: 'The Pan, under the full moon', save: { v: 1, chapter: 8, map: 'pan.flats', x: 2, y: 7, dir: 'right', flags: C8_PAN, at: 0 } },
  { label: 'The Dacre twins (a boss fight)', save: { v: 1, chapter: 8, map: 'pan.flats', x: 7, y: 7, dir: 'right', flags: [...C8_PAN, 'c8.ivo.1', 'c8.bracket.ridden', 'c8.bracket'], at: 0, resume: 'c8.final.ask' } },
  { label: 'After the final, the raid', save: { v: 1, chapter: 8, map: 'pan.flats', x: 7, y: 7, dir: 'right', flags: [...C8_PAN, 'c8.ivo.1', 'c8.bracket.ridden', 'c8.bracket', 'c8-twins.p1.won', 'c8-twins.won', 'c8-twins.done', 'squall'], at: 0, resume: 'c8.raid' } },
  { label: 'Chapter 9, Bridgewater', save: { v: 1, chapter: 8, map: 'pan.flats', x: 25, y: 7, dir: 'right', flags: C8_DONE, at: 0, resume: 'c9.open' } },
  { label: 'Bridgewater, race day (a boss fight)', save: { v: 1, chapter: 9, map: 'bridgewater.square', x: 18, y: 9, dir: 'right', flags: C9_DAY, at: 0 } },
  { label: 'The last bridges (the Baron, on the bike)', save: { v: 1, chapter: 9, map: 'bridgewater.square', x: 12, y: 13, dir: 'down', flags: C9_RACE, at: 0, resume: 'c9.last' } },
  { label: 'The night after the bridges', save: { v: 1, chapter: 9, map: 'bridgewater.billet', x: 11, y: 3, dir: 'up', flags: [...C9_RACE, 'c9-vey.won', 'c9-vey.done', 'c9.won'], at: 0, resume: 'c9.night' } },
]

/** What the dev panel shows, copied out of the game whenever it changes. */
interface View {
  auto: boolean
  power: number
  speed: number
  riding: boolean
  /** A scene or ride is under way: saving now would skip the rest of it. */
  busy: boolean
  fighting: boolean
  flags: string[]
  place: string
  today: string | null
}

function viewOf(gm: Game | null): View {
  if (!gm) return { auto: true, power: 0.65, speed: 60, riding: false, busy: false, fighting: false, flags: [], place: '', today: null }
  return { auto: gm.auto, power: gm.power, speed: gm.speed, riding: !!gm.ride, busy: gm.busy, fighting: !!gm.fight, flags: [...gm.flags].filter((f) => !f.startsWith('seen:')), place: gm.map.name, today: gm.today }
}

function readStored(): SaveGame | null {
  try {
    return readSave(JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null'))
  } catch {
    return null
  }
}

/**
 * pokeHog, Hogfather's Debt: the campaign's top-down story, drawn on a 480 x 270 grid and shown at twice that (960 x 540
 * where the page has room, scaled to fit where it hasn't). Work in progress
 * on the pet-battles branch, with a dev panel for playtesting without riding. Never in the iPhone build (18+ story).
 */
/**
 * The widest of 960, 720 and 480 that fits (whole and half steps of the grid), kept sharp. Where the best of those
 * would leave more than a sixth of the room empty (a laptop window with the sidebar: 704 wide, 480 the best step), the
 * game fills the room instead, scaled smoothly rather than in uneven pixels. On a phone, the room itself.
 */
function shownWidth(room: number): { w: number; smooth: boolean } {
  const step = [W * UI, (W * UI * 3) / 4, W].find((w) => room >= w)
  if (step && step >= room * (5 / 6)) return { w: step, smooth: false }
  if (step) return { w: Math.floor(room), smooth: true }
  return { w: Math.max(1, Math.floor(room)), smooth: false }
}

/** (Chapter 7 round 1) A number and its % kept on one line in the phone's copy ("60 to 75 %" never wraps before the %). */
const keepPercent = (text: string): string => text.replace(/(\d) %/g, '$1\u00a0%')

export function CampaignPage() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef<Game | null>(null)
  const [view, setView] = useState<View>(() => viewOf(null))
  const [saved, setSaved] = useState<SaveGame | null>(readStored)
  const autosaveRef = useRef<(() => void) | null>(null)
  const room = useRef<HTMLDivElement>(null)
  /** When the player last scrolled the page themselves (performance.now()), and when the page last did it for them. */
  const scrolledAt = useRef(0)
  const weScrolled = useRef(0)
  const bringBack = useRef<() => void>(() => {})
  const [shown, setShown] = useState<{ w: number; smooth: boolean }>({ w: W * UI, smooth: false })
  const shownW = shown.w
  /** The picture's width on a phone held sideways, scaled to fit its height (phoneFitWidth), else null. */
  const [rideW, setRideW] = useState<number | null>(null)
  /** The film's subtitle, shown under the picture on a narrow screen (a phone held upright), where the bar's type is too small. */
  const [sub, setSub] = useState<Game['subtitle']>(null)
  /** A fight's small type, for the room under the picture on a narrow screen. */
  const [fightNote, setFightNote] = useState<readonly string[] | null>(null)
  const [phoneLine, setPhoneLine] = useState<Game['phoneLine']>(null)
  const subOutside = useRef(false)
  const subBox = useRef<HTMLDivElement>(null)
  /** Whether the night's film is up (its subtitles' room is kept under it the whole time, so nothing below moves). */
  const [filmUp, setFilmUp] = useState(false)
  /** When a tap last went to the film (performance.now()): New game, Load and the jumps ignore a tap just after one. */
  const filmTapAt = useRef(-1e9)
  /** The touch pad's way into the game's input (set while the game runs). */
  const pad = useRef<Pad | null>(null)
  const coarse = useCoarsePointer()
  // (Chapter 8 round 10) a short phone held sideways: the column beside the fitted picture holds the copy and the pad
  const side = besidePicture(rideW)
  const sideRef = useRef(false)
  useEffect(() => { subOutside.current = shownW < W || side; sideRef.current = side }, [shownW, side])
  /** A story ride's numbers in words, for the column beside the picture. */
  const [rideNote, setRideNote] = useState<readonly RideCopyLine[] | null>(null)
  /** (Chapter 8 round 11) A bigger phone held sideways: the pad in a narrow column of its own beside the picture. */
  const [padCol, setPadCol] = useState(false)
  /** (Chapter 8 round 12) the pad in its own column beside the picture, as the last fit had it, for the resize settle. */
  const padColNow = useRef(false)
  // (Chapter 6 round 3) the copy box under the picture keeps one height, so nothing under it moves; when what's in it
  // is longer (a choice with many options, a fight's move list), it scrolls, back to the top for a new line and to the
  // option picked whenever the pick moves, so the picked option is never cut off
  const lineText = phoneLine?.text ?? ''
  useEffect(() => { if (subBox.current) subBox.current.scrollTop = 0 }, [lineText])
  useEffect(() => {
    const box = subBox.current
    // (Chapter 8 round 11) a fight's moves scroll in their own list; the box round them stays at its top, so the Legs
    // lines are never opened scrolled away
    if (box && fightNote) { box.scrollTop = 0; return }
    const el = box?.querySelector<HTMLElement>('[data-picked]')
    if (!box || !el) return
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop, bottom = top + el.offsetHeight
    if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight + 4
    else if (top < box.scrollTop) box.scrollTop = Math.max(0, top - 4)
  }, [phoneLine, fightNote])

  // (before the first paint, so a phone never sees the wide layout and then the room under the picture come in)
  useLayoutEffect(() => {
    const el = room.current
    if (!el) return
    // as wide as the room, and no taller than the window under the chip strip, so a ride's cockpit fits on a short
    // window (a laptop browser) with the picture's top clear of the chip
    const scroller = el.closest('.overflow-auto')
    const fit = () => {
      const tall = scroller ? scroller.clientHeight - CHIP_STRIP - 8 : Infinity
      const next = shownWidth(Math.min(el.clientWidth, Math.max(W, (tall * W) / H)))
      const fitted = phoneFitWidth({ shownW: next.w, port: scroller?.clientHeight ?? Infinity, rise: tabRise(), innerH: window.innerHeight, chipFloats: chipFloats(), short: SHORT_WINDOW, strip: SHORT_STRIP, gridW: W, gridH: H })
      // (Chapter 8 round 11) a bigger phone held sideways: the picture as large as fits beside the pad's own column
      const col = fitted === null && padColumn({ coarse: !!window.matchMedia?.('(pointer: coarse)').matches, fitted: false, shownW: next.w, gridW: W, innerH: window.innerHeight, short: SHORT_WINDOW })
      const shownNow = col ? besidePadWidth({ room: el.clientWidth, tall, gridW: W, gridH: H, steps: [W, (W * UI * 3) / 4, W * UI] }) : next
      setShown((was) => (was.w === shownNow.w && was.smooth === shownNow.smooth ? was : shownNow))
      setPadCol(col)
      padColNow.current = col
      setRideW(fitted)
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    if (scroller) watch.observe(scroller)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    const view = canvas.current
    if (!view) return
    const g = view.getContext('2d')
    const worldCanvas = document.createElement('canvas')
    worldCanvas.width = W
    worldCanvas.height = H
    // (film round 11: the film's light reads the frame back every frame, so it's kept where reading it is cheap)
    const world = worldCanvas.getContext('2d', { willReadFrequently: true })
    if (!g || !world) return
    g.imageSmoothingEnabled = false
    const gm = new Game()
    game.current = gm
    gm.onChange = () => setView(viewOf(gm))
    // the title first: Continue, or New game (which asks before it wipes a save)
    gm.showTitle(readStored())
    // (left in storage until it's been said, so a remount before then still has it)
    gm.rideCut = localStorage.getItem(CUT_KEY)
    gm.onRideCutSaid = () => localStorage.removeItem(CUT_KEY)

    const held: Dir[] = []
    let fresh = false
    // a tap shorter than a frame still counts once
    let tapped: Dir | null = null
    let act = false
    let cancel = false
    let up = false
    let down = false
    const onDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      const d = KEYS[e.code]
      if (d) {
        e.preventDefault()
        if (!held.includes(d)) { held.push(d); fresh = true; tapped = d }
        if (d === 'up') up = true
        if (d === 'down') down = true
      } else if (ACT.has(e.code)) {
        e.preventDefault()
        if (!e.repeat) act = true
      } else if (CANCEL.has(e.code)) {
        e.preventDefault()
        if (!e.repeat) cancel = true
      }
    }
    const onUp = (e: KeyboardEvent) => {
      const d = KEYS[e.code]
      if (d) held.splice(held.indexOf(d), 1)
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    // the night's film on a touch screen: a tap on the picture, or on its subtitle under it, goes on as Z does (film
    // round 3: a phone held upright has no Z key), and only while a subtitle is up. (Film round 4) a tap goes on once,
    // for the line that was up when the finger went down: a second pointer, the mouse events a browser makes after a
    // touch, or a line that changed under the finger never count, so one tap never takes two lines.
    let tapLine: string | null = null
    let tapId = -1
    let touchAt = -1e9
    let tappedAt = -1e9
    // (Chapter 6 round 1) everywhere else a tap on the picture is Z too: a line goes on, a choice is taken, a move is
    // picked, someone is talked to; only a film's act with no line up takes no tap
    const lineUp = () => { const s = gm.subtitle; return s ? `${s.name}|${s.text}` : gm.stage ? null : 'tap' }
    const inFilm = (t: EventTarget | null) => t instanceof Node && (view.contains(t) || !!subBox.current?.contains(t))
    // (Chapter 6 round 5) a tap or click on an option (a choice's, a fight's move, the title's), in the picture or in the
    // copy under it, picks that one; a second on the same one takes it, as A does. A tap anywhere else in the copy box
    // while options are listed there does nothing, so a near miss never takes the highlighted one.
    // (Chapter 6 round 6) the picture keeps the same rule: while a list is up in it (a choice and its question, a
    // fight's menu, the title), a tap or click that isn't on one of its rows does nothing; on a fight list's ▲ or ▼ it
    // scrolls the list
    let tapOpt: number | null = null
    const onGrid = (e: { clientX: number; clientY: number }): [number, number] | null => {
      const r = view.getBoundingClientRect()
      if (!r.width || !r.height) return null
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]
    }
    const optionUnder = (e: PointerEvent): number | null | 'none' | 'up' | 'down' => {
      const t = e.target
      if (t instanceof Element && subBox.current?.contains(t)) {
        const row = t.closest<HTMLElement>('[data-opt]')
        if (row) return Number(row.dataset.opt)
        return subBox.current.querySelector('[data-opt]') ? 'none' : null
      }
      if (t !== view) return null
      const at = onGrid(e)
      if (!at) return null
      const hit = gm.optionAt(at[0], at[1])
      return hit === 'off' ? 'none' : hit
    }
    const onTapDown = (e: PointerEvent) => {
      tapLine = null
      tapOpt = null
      if (!e.isPrimary || e.button > 0) return
      if (e.pointerType !== 'mouse') touchAt = performance.now()
      else if (performance.now() - touchAt < 800) return
      if (!inFilm(e.target)) return
      filmTapAt.current = performance.now()
      const opt = optionUnder(e)
      if (opt === 'none') return
      if (opt === 'up' || opt === 'down') { gm.scrollMenu(opt === 'up' ? -1 : 1); return }
      tapOpt = opt
      tapLine = lineUp()
      tapId = e.pointerId
    }
    const onTap = (e: PointerEvent) => {
      const line = tapLine, opt = tapOpt
      tapLine = null
      tapOpt = null
      if (inFilm(e.target)) filmTapAt.current = performance.now()
      if (!line || e.pointerId !== tapId || !inFilm(e.target)) return
      if (e.pointerType !== 'mouse') touchAt = performance.now()
      if (lineUp() !== line) return
      const now = performance.now()
      if (now - tappedAt < 250) return
      tappedAt = now
      if (opt !== null) {
        // (the finger must come up on the option it went down on)
        if (optionUnder(e) !== opt) return
        if (gm.tapOption(opt) === 'take') act = true
        return
      }
      act = true
    }
    window.addEventListener('pointerdown', onTapDown)
    window.addEventListener('pointerup', onTap)
    // (Chapter 6 round 6) the mouse wheel over a fight's move list scrolls the list, a row a notch, not the page
    let wheelBy = 0
    const onWheel = (e: WheelEvent) => {
      const at = onGrid(e)
      if (!at || !gm.overMenu(at[0], at[1])) { wheelBy = 0; return }
      e.preventDefault()
      wheelBy += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY
      // (one row at most a wheel event, so a mouse's notch is a row and a trackpad's swipe a few)
      if (Math.abs(wheelBy) >= WHEEL_NOTCH) {
        const by = wheelBy > 0 ? 1 : -1
        wheelBy = 0
        gm.scrollMenu(by)
      }
    }
    view.addEventListener('wheel', onWheel, { passive: false })
    // the on-screen pad on a touch screen: the arrows walk while held, A is Z, B is X
    pad.current = {
      press: (d) => { if (!held.includes(d)) { held.push(d); fresh = true; tapped = d } if (d === 'up') up = true; if (d === 'down') down = true },
      release: (d) => { const i = held.indexOf(d); if (i >= 0) held.splice(i, 1) },
      act: () => { act = true },
      cancel: () => { cancel = true },
    }

    // saves by itself whenever a scene ends, Loin walks onto another map, or a ride or fight is over (at once, with the
    // scene after it to play on loading), so closing the page never loses the story or a ride
    const autosave = () => {
      const s = gm.save()
      localStorage.setItem(SAVE_KEY, JSON.stringify(s))
      setSaved(s)
      gm.markSaved()
    }
    autosaveRef.current = autosave
    let wasBusy = gm.busy
    let lastStep = ''
    let lastMap = gm.map.id
    // on the road out past its stop, closing the page stops there: the scene after it plays on loading
    // closed mid-ride (a ride is never saved halfway), the next load says so, once
    const onHide = () => {
      const riding = gm.ride?.ride.id
      if (gm.stopOpenRide() || !gm.busy) autosave()
      else if (riding && gm.ride) localStorage.setItem(CUT_KEY, riding)
    }
    window.addEventListener('pagehide', onHide)

    let last = performance.now()
    let frame = 0
    let lastSub = ''
    let lastNote = ''
    let lastRide = ''
    let lastLine = ''
    let lastFilm = false
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const input: Input = { dir: held.at(-1) ?? tapped, fresh, act, up, down, cancel }
      fresh = act = up = down = cancel = false
      tapped = null
      gm.heartRate = liveStore.getState().hr
      gm.update(dt, input)
      // a new line, or an act starting, in a scene: the picture comes back into view if it was scrolled away and the
      // player's let the page be for a moment (round 24: scrolled down more than a third, it never came back)
      const step = gm.busy ? `${gm.beat?.kind ?? ''}|${gm.beat && 'text' in gm.beat ? gm.beat.text : ''}|${gm.stage?.busy ? gm.stage.last : ''}` : ''
      if (step !== lastStep) {
        lastStep = step
        if (step && now - scrolledAt.current > SCROLL_REST_MS) bringBack.current()
      }
      if (gm.wantSave || (!gm.busy && (wasBusy || gm.map.id !== lastMap))) autosave()
      wasBusy = gm.busy
      lastMap = gm.map.id
      gm.subOutside = subOutside.current
      const st = gm.subOutside ? gm.subtitle : null
      const subKey = st ? `${st.name}|${st.text}|${st.waits}` : ''
      if (subKey !== lastSub) { lastSub = subKey; setSub(st) }
      const pl = gm.subOutside ? gm.phoneLine : null
      const lineKey = pl ? `${pl.name}|${pl.text}|${pl.options?.join('|') ?? ''}|${pl.picked}` : ''
      if (lineKey !== lastLine) { lastLine = lineKey; setPhoneLine(pl) }
      const note = gm.subOutside && gm.fight ? gm.fight.phoneNote().join('\n') : ''
      if (note !== lastNote) { lastNote = note; setFightNote(note ? note.split('\n') : null) }
      const rn = sideRef.current ? gm.phoneRide : null
      const rideKey = rn ? JSON.stringify(rn) : ''
      if (rideKey !== lastRide) { lastRide = rideKey; setRideNote(rn) }
      const film = !!gm.stage
      if (film !== lastFilm) { lastFilm = film; setFilmUp(film) }
      gm.draw(g, world, worldCanvas)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      onHide()
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('pointerup', onTap)
      window.removeEventListener('pointerdown', onTapDown)
      view.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      gm.onChange = () => {}
      pad.current = null
      game.current = null
      autosaveRef.current = null
    }
  }, [])

  // the app's devices chip floats over the page's top right corner, where the picture's corner (a ride's cards, a
  // scene's riders) would go under it: as a ride or a scene starts, and whenever the page comes to rest with the
  // picture's top tucked up under the chip's strip, it's brought down below the strip (as the app's own ride screen
  // keeps it clear), and the cockpit along its foot in view too where the window lets it be (round 23)
  const clearChip = (bring = false) => requestAnimationFrame(() => {
    const el = room.current
    const scroller = el?.closest('.overflow-auto')
    if (!el || !scroller) return
    const box = el.getBoundingClientRect(), port = scroller.getBoundingClientRect()
    const top = box.top - port.top, bottom = box.bottom - port.top
    const strip = stripFor(canvas.current)
    // (only with most of the picture in view: scrolled on down to the panel under it, it's left where it is)
    // (a jump from the panel under it brings it all the way back up)
    const foot = scroller.clientHeight - tabRise()
    let by = 0
    if (top < strip && (bring || top > -box.height / 3)) by = top - strip
    // (Chapter 8 round 9) the foot clear of the tab bar's Ride button too, where it rises over the scroller
    else if (top >= strip && bottom > foot) by = Math.min(bottom - foot + 8, top - strip)
    if (Math.abs(by) < 1) return
    weScrolled.current = performance.now()
    scroller.scrollBy({ top: by })
  })
  useEffect(() => { bringBack.current = () => clearChip(true) })
  // (Chapter 6 round 7) on a short phone the page opens with the picture's top just under the app's top bar, so the
  // whole picture and the pad under it show without nudging the page (the heading goes up out of the way)
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const el = room.current, view = canvas.current
      const scroller = el?.closest('.overflow-auto')
      if (!el || !view || !scroller || !shortPhone(view)) return
      const by = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top - SHORT_STRIP
      if (by < 1) return
      weScrolled.current = performance.now()
      scroller.scrollBy({ top: by })
    })
    return () => cancelAnimationFrame(id)
  }, [])
  // (Chapter 8 round 12) the phone turned, or the window resized, into another shape: once it settles, the picture's top
  // goes where a fresh load at that size puts it (just under the bar on a short phone, else clear of the devices chip),
  // never left where the old shape's scroll had it (under the chip, on a bigger phone held sideways)
  // (Chapter 8 round 13) only a real change of shape, never a toolbar coming or going as the page scrolls (that changes
  // only the height), and never once the player has scrolled the page themselves since the turn
  useEffect(() => {
    let wait = 0
    let shape: Shape = { w: window.innerWidth, h: window.innerHeight }
    let turnedAt = -1e9, handAt = -1e9, watch = 0
    // how far the page can scroll, as last seen: a scroll that comes with it changing is the browser keeping the page in
    // bounds as the new shape lays out, not the player
    const extent = () => { const sc = room.current?.closest('.overflow-auto'); return sc ? sc.scrollHeight - sc.clientHeight : 0 }
    let seen = 0
    const onScroll = () => {
      const now = performance.now(), was = seen
      seen = extent()
      // (the page's own scrolls, and the browser's as the resize itself lands, aren't the player's)
      if (now - weScrolled.current > 400 && now - turnedAt > TURN_CLAMP_MS && seen === was) handAt = now
    }
    const onResize = () => {
      const now: Shape = { w: window.innerWidth, h: window.innerHeight }
      const turned = newShape(shape, now)
      shape = now
      if (!turned) return
      turnedAt = performance.now()
      clearTimeout(wait)
      cancelAnimationFrame(watch)
      // (while it settles, how far the page can scroll is looked at every frame, so a scroll is judged against the last)
      const look = () => { seen = extent(); if (performance.now() - turnedAt < 400) watch = requestAnimationFrame(look) }
      look()
      wait = window.setTimeout(() => {
        if (!settlesAfterTurn({ turnedAt, handAt })) return
        const el = room.current, view = canvas.current
        const scroller = el?.closest('.overflow-auto')
        if (!el || !view || !scroller) return
        const box = el.getBoundingClientRect(), top = box.top - scroller.getBoundingClientRect().top
        const by = turnScroll({ short: shortPhone(view), padColumn: padColNow.current, top, height: box.height, shortStrip: SHORT_STRIP, chipStrip: CHIP_STRIP })
        // (anywhere else but a short phone or a bigger one held sideways, as clear of the chip as a page at rest keeps it)
        if (by === null) { clearChip(); return }
        if (!by) return
        weScrolled.current = performance.now()
        scroller.scrollBy({ top: by })
      }, 250)
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => { clearTimeout(wait); cancelAnimationFrame(watch); window.removeEventListener('resize', onResize); window.removeEventListener('scroll', onScroll, { capture: true }) }
  }, [])
  const playing = view.riding || view.busy
  useEffect(() => {
    if (!playing) return
    clearChip()
    const scroller = room.current?.closest('.overflow-auto')
    if (!scroller) return
    // scrolled by hand while it plays: once the page settles, out from under the chip again (never fighting the scroll)
    let settle = 0
    const onScroll = () => {
      // (the page's own scrolls aren't the player's)
      if (performance.now() - weScrolled.current > 400) scrolledAt.current = performance.now()
      clearTimeout(settle)
      // (Chapter 8 round 9) on a short phone there's no chip to clear and the whole picture fits: a scroll is left where
      // the player put it, never snapped back
      if (shortPhone(canvas.current)) return
      settle = window.setTimeout(clearChip, 220)
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => { clearTimeout(settle); scroller.removeEventListener('scroll', onScroll) }
  }, [playing])

  // the ride's numbers in the rider's own units
  const units = useSettings((s) => s.units)
  useEffect(() => {
    if (game.current) game.current.imperial = units === 'imperial'
  }, [units])

  const save = () => {
    const s = game.current?.save()
    if (!s) return
    localStorage.setItem(SAVE_KEY, JSON.stringify(s))
    setSaved(s)
  }
  /** A tap meant for the film that lands on a button (a second tap, a finger still coming down): ignored. */
  const tooSoon = () => tappedFilmJustNow(filmTapAt)
  const load = () => {
    if (tooSoon()) return
    const s = readStored()
    if (s) game.current?.load(s)
  }
  // a jump is kept as the save, as the checkpoint it starts at would be in play, so leaving and coming back resumes there
  const jump = (jumpTo: SaveGame) => {
    if (tooSoon()) return
    // stamped now, as a save the game made itself would be (round 23: a jump said it was saved at midnight in 1970)
    const s = stampedNow(jumpTo)
    game.current?.load(s)
    if (s.flags.length === 0) {
      game.current?.newGame()
      return
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(s))
    setSaved(s)
    game.current?.markSaved()
    clearChip(true)
  }
  const controls = (c: Parameters<Game['setRideControls']>[0]) => game.current?.setRideControls(c)

  const shows = roomShows({ film: filmUp, riding: view.riding, fighting: !!fightNote, talking: !!phoneLine, today: view.today })
  const sidePadNow = sidePad(shows, !!phoneLine?.options)
  // (round 11) the shortest phones held sideways (568 x 320, a picture under 200 high): smaller keys, tighter type
  const tight = side && Math.round(((rideW ?? 0) * H) / W) < 200
  // the copy of what's on the picture, in the page's own type: under it upright, beside it sideways on a short phone
  const copy = (
    <>
              {shows === 'ride' && !rideNote && <p className="text-sm text-ink-dim">Turn your phone sideways to read the ride.</p>}
              {/* (Chapter 8 round 10) beside the picture on a short phone held sideways: the ride's power, band and time */}
              {/* (round 11) and the line from the road with its speaker, or the brief while it's up */}
              {shows === 'ride' && rideNote && rideNote.map((l, i) => (
                <p key={i} className={l.kind === 'lead' ? 'font-display text-ink' : l.kind === 'say' ? 'mt-1 text-ink' : 'text-ink-dim'}>
                  {l.name && <span className="font-semibold text-accent">{l.name}: </span>}
                  {keepPercent(l.text)}
                </p>
              ))}
              {shows === 'fight' && fightNote && (
                // (Chapter 6 round 4) the box doesn't scroll in a fight: Legs, the picked move's help and the foe's tell stay
                // at the top, and the moves under them scroll by themselves, one column as the canvas and the pad have them
                <div className={`flex h-full flex-col ${side ? 'overflow-hidden text-xs' : 'text-sm'}`}>
                  {/* (Chapter 8 round 11) beside the picture each side's Legs and Grit on one line where it fits, the
                      numbers to the right, so the moves under them get the room */}
                  {fightNote.filter((l) => !MOVE_LINE.test(l)).slice(0, 2).map((l, i) => {
                    const at = l.indexOf(': ')
                    return side && at > 0
                      ? <p key={i} className="flex shrink-0 flex-wrap gap-x-2 font-display leading-tight text-ink"><span>{l.slice(0, at)}</span><span className="ml-auto">{l.slice(at + 2)}</span></p>
                      : <p key={i} className="shrink-0 font-display text-ink">{l}</p>
                  })}
                  {/* (round 5) the picked move's help keeps room for three lines whatever its length, so the list under it never hops */}
                  {fightNote.some((l) => MOVE_LINE.test(l))
                    // (round 11) beside the picture, set tighter; (round 12) and a fixed height there, so a picked move whose
                    // help is shorter or longer never moves the list under the finger
                    ? fightNote.filter((l) => !MOVE_LINE.test(l)).slice(2).map((l, i) => <p key={i} className={`mt-0.5 shrink-0 text-xs text-ink-dim ${side ? `leading-tight ${i === 0 ? HELP_BESIDE : ''}` : i === 0 ? 'min-h-[3lh]' : ''}`}>{l}</p>)
                    // (round 5) no menu: the round's telling (or the effort being ridden) in the copy's own type
                    : fightNote.slice(2).map((l, i) => <p key={i} className="mt-1 shrink-0 text-ink">{l}</p>)}
                  {fightNote.some((l) => MOVE_LINE.test(l)) && <MoveList lines={fightNote.filter((l) => MOVE_LINE.test(l))} />}
                </div>
              )}
              {shows === 'line' && phoneLine && (
                <div>
                  {phoneLine.text && (
                    <p className={phoneLine.italic ? 'italic' : ''}>
                      {phoneLine.name && <span className="font-semibold text-accent">{phoneLine.name}: </span>}
                      {keepPercent(phoneLine.text)}
                    </p>
                  )}
                  {phoneLine.options && (
                    <ul className={`mt-1 ${side ? 'text-xs' : 'text-sm'}`}>
                      {phoneLine.options.map((o, i) => (
                        <li key={i} data-opt={i} data-picked={i === phoneLine.picked ? '' : undefined} className={`py-0.5 ${i === phoneLine.picked ? 'font-semibold text-ink' : 'text-ink-dim'}`}>
                          <span aria-hidden className="inline-block w-4 align-middle text-[0.75em] leading-none">{i === phoneLine.picked ? '\u25b6' : ''}</span>{keepPercent(o)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {shows === 'next' && (
                <div>
                  <div className={`eyebrow ${tight ? 'mb-0.5' : 'mb-1'}`}>Next</div>
                  <p className={`${tight ? 'text-[11px] leading-tight' : side ? 'text-xs' : 'text-sm'} text-ink-dim`}>{view.today}</p>
                </div>
              )}
              {shows === 'subtitle' && sub && (
                <p className={sub.italic ? 'italic' : ''}>
                  {sub.name && <span className="font-semibold text-accent">{sub.name}: </span>}
                  {sub.text}
                  {sub.waits && <span className="ml-2 text-ink-dim not-italic">(tap to go on)</span>}
                </p>
              )}
    </>
  )
  return (
    <div data-own-space className={`mx-auto max-w-[1008px] ${side || padCol ? 'px-2' : 'px-6'} pb-16`}>
      <PageHeader title="pokeHog" subtitle="Hogfather's Debt. Act I and Act II (Chapters 5 to 9). Work in progress." />
      {/* (Chapter 6 round 6) a little closer on a short phone, so the pad under the picture clears the app's bottom bar */}
      <div className="flex flex-col gap-4 [@media(max-height:740px)]:gap-1">
        {/* the game's grid at two screen pixels a pixel where there's room, else one and a half or one, so every pixel
            stays the same size; the edge is a ring drawn outside the 960 x 540, so it never squeezes the picture */}
        <div ref={room} className="w-full max-w-[960px] scroll-mt-12">
          {/* (Chapter 8 round 10) on a short phone held sideways, the fitted picture with a column beside it: the copy
              (a scene's line, a fight's note, a ride's numbers) in the page's own type, and the touch pad under it, so
              walking is never blind and nothing is read at a few pixels */}
          <div className={side ? 'flex items-start gap-2' : padCol ? 'flex items-end gap-2' : ''}>
            <canvas
              ref={canvas}
              width={W * UI}
              height={H * UI}
              tabIndex={0}
              style={{ width: rideW ?? shownW, height: Math.round(((rideW ?? shownW) * H) / W) }}
              className={`block rounded-lg bg-black outline-none ring-1 ring-line ${shown.smooth || rideW ? '' : '[image-rendering:pixelated]'}`}
            />
            {/* (Chapter 8 round 11) a bigger phone held sideways: the pad in a narrow column of its own beside the picture,
                at its foot, never under it off the bottom of the screen */}
            {padCol && coarse && <div className="shrink-0 pb-1" style={{ width: PAD_COLUMN }}><TouchPad pad={pad} column /></div>}
            {side && (
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-1" style={{ height: Math.round(((rideW ?? 0) * H) / W) }}>
                <div ref={subBox} className="min-h-0 flex-1 cursor-pointer select-none overflow-y-auto text-xs leading-snug text-ink" aria-live="polite">
                  {copy}
                </div>
                {/* (round 11) the arrows give way while a line, a choice, a fight or a ride is up: A and B under a plain
                    line, nothing under a list (its rows take taps) */}
                {coarse && sidePadNow === 'full' && <TouchPad pad={pad} beside small={tight} />}
                {coarse && sidePadNow === 'keys' && <TouchPad pad={pad} beside keys small={tight} />}
              </div>
            )}
          </div>
          {/* the night's film on a narrow screen: its subtitles under the picture, in the page's own type, in a box of
              one height the whole time the film is up, a line there or not (film round 5: the page under it jumped as
              lines came and went, and a second tap landed on Load) */}
          {/* (film round 10) on a narrow screen the room under the picture is there from the first moment of the visit
              to the last, whatever loaded or jumped, so nothing below it ever moves: the film's subtitles while it's up,
              else where to go next (a scene's lines are read in the game's own box, so it never says turn the phone) */}
          {!side && roomKept(shownW < W) && (
            // (Chapter 6 round 5) a little taller, so a fight keeps four moves in view under the three lines kept for the help
            // (round 6: on a short phone the pad is made smaller instead, so the four moves stay)
            <div ref={subBox} className="mt-2 h-[12em] cursor-pointer select-none overflow-y-auto text-base leading-snug text-ink" aria-live="polite">
              {copy}
            </div>
          )}
        </div>
        {coarse && !side && !padCol && <TouchPad pad={pad} />}
        <Card className="grid w-full max-w-[960px] gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <div className="eyebrow mb-2">Game</div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => { if (!tooSoon()) game.current?.askNewGame() }}>New game</Button>
              <Button size="sm" onClick={save} disabled={view.busy}>Save</Button>
              <Button size="sm" onClick={load} disabled={!saved}>Load</Button>
            </div>
            {saved && <div className="mt-1 text-xs text-ink-dim">Saved {new Date(saved.at).toLocaleTimeString()}. It saves by itself after each scene.</div>}
          </div>
          <div>
            <div className="eyebrow mb-2">Jump to</div>
            <div className="flex flex-col gap-1">
              {JUMPS.map((j) => (
                <Button key={j.label} size="sm" variant="ghost" className="justify-start" onClick={() => jump(j.save)}>{j.label}</Button>
              ))}
            </div>
          </div>
          <div>
            <div className="eyebrow mb-2">Story rides</div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={view.auto} onChange={(e) => controls({ auto: e.target.checked })} />
              Auto-ride
            </label>
            <label className="mt-2 block text-sm">
              Power <span className="font-display">{Math.round(view.power * 100)} %</span> of FTP
              <input className="w-full" type="range" min={0} max={1.5} step={0.01} value={view.power} onChange={(e) => controls({ power: Number(e.target.value) })} />
            </label>
            <label className="mt-2 flex items-center gap-2 text-sm">
              Time
              <select className="rounded border border-line bg-panel-2 px-2 py-1" value={view.speed} onChange={(e) => controls({ speed: Number(e.target.value) })}>
                {[1, 10, 60, 300].map((s) => <option key={s} value={s}>{s}x</option>)}
              </select>
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" disabled={!view.riding} onClick={() => game.current?.finishRide(true)}>Finish well</Button>
              <Button size="sm" disabled={!view.riding} onClick={() => game.current?.finishRide(false)}>Finish badly</Button>
            </div>
          </div>
          <div>
            <div className="eyebrow mb-2">Fights</div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={!view.fighting} onClick={() => game.current?.finishFight(true)}>Win it</Button>
              <Button size="sm" disabled={!view.fighting} onClick={() => game.current?.finishFight(false)}>Lose it</Button>
            </div>
          </div>
          <div>
            <div className="eyebrow mb-2">Story flags</div>
            <div className="max-h-40 overflow-auto font-mono text-xs text-ink-dim">
              {view.flags.join(', ') || 'none yet'}
            </div>
            <div className="mt-1 text-xs text-ink-dim">{view.place}</div>
            {view.today && <div className="mt-1 text-xs text-ink-dim">Today: {view.today}</div>}
          </div>
        </Card>
      </div>
      <p className="mt-4 text-xs text-ink-dim">Arrows or WASD to walk, Z, Space or Enter to talk, X or Esc to say no. 18+. Story rides run as stand-ins here, with auto-ride and the power slider (or ↑ and ↓ while riding); they become real rides later. Loin's fights ride each ask the same way; pet fights play on banked charges.</p>
    </div>
  )
}
