// The room under the picture on a narrow screen (a phone held upright): what it holds at a moment. It is there from the
// visit's first moment to its last on a narrow screen, whatever loaded, jumped or started afresh, so the page under it
// never moves (film round 10: after a reload in the yard it was gone and the Game panel jumped 64 px).

/** What the room under the picture shows: the film's subtitle, the ride's note, where to go next, or nothing (kept empty). */
export type RoomShows = 'subtitle' | 'ride' | 'fight' | 'line' | 'next' | 'empty'

/** Whether the room is there at all: on a narrow screen, always. */
export function roomKept(narrow: boolean): boolean {
  return narrow
}

/**
 * What it shows: the subtitle while the film is up; the note to turn the phone only on a ride, whose cockpit is too
 * small to read upright; a fight's note; a scene's line or question on the map (Chapter 6 round 2: the box's type was
 * 7 px on a phone); else what's next.
 */
export function roomShows(o: { film: boolean; riding: boolean; fighting?: boolean; talking?: boolean; today: string | null }): RoomShows {
  if (o.film) return 'subtitle'
  // (Chapter 6 round 1) a fight's small type, Legs and Grit and the move's help, is read here in the page's own type
  if (o.fighting) return 'fight'
  if (o.riding) return 'ride'
  // (Chapter 6 round 2) a scene's line or question on the map: the box's 7 px type, read here in the page's own
  if (o.talking) return 'line'
  return o.today ? 'next' : 'empty'
}

/**
 * Whether where to go next is shown in the picture's own corner: not where the room under it is kept, which says it in
 * full already (film round 11: on a phone it showed twice at once, tiny on the barn roof and again under the picture).
 */
export function objectiveInCanvas(narrow: boolean): boolean {
  return !roomKept(narrow)
}

/**
 * (Chapter 8 round 9) Whether the game is up on a short phone: a short window where the app's chip doesn't float over the
 * page (a phone's own top bar sits above it, so the picture's top can go right up under that), or one where the picture
 * is narrower than the grid. Round 8 asked only the second, so a 667 x 375 phone held sideways, whose picture is exactly
 * the grid's 480, kept 48 px clear of a chip that wasn't there and lost the picture's foot under the tab bar.
 */
export function shortPhone(o: { innerH: number; short: number; chipFloats: boolean; shownW: number; gridW: number }): boolean {
  return o.innerH <= o.short && (!o.chipFloats || o.shownW < o.gridW)
}

/**
 * (Chapter 8 round 8, round 9) The width the picture is shown at on a phone held sideways, so everything along its foot
 * (a scene's line, where to go next, a fight's menu, a ride's or a fight ride's cockpit) is never under the tab bar:
 * scaled down to the scroller's height (less the strip kept over it, the tab bar's round Ride button rising over its
 * top, `rise`, and a little room) where the grid at its own size is taller than that (a 667 x 375 phone's scroller is
 * 267 high), else null, shown as it is. Round 8 did it only on a ride, so the debrief straight after it, a fight and a
 * scene were cut off again; now it's the whole time. Never on a short window held upright (`shownW` under the grid: a
 * ride says to turn the phone there), never where the app's chip floats over the page (a laptop, an 844 wide phone,
 * both of which fit).
 */
export function phoneFitWidth(o: { shownW: number; port: number; rise?: number; innerH: number; chipFloats: boolean; short: number; strip: number; gridW: number; gridH: number }): number | null {
  if (o.chipFloats || o.innerH > o.short || o.shownW < o.gridW) return null
  const w = Math.floor(((o.port - (o.rise ?? 0) - o.strip - 6) * o.gridW) / o.gridH)
  return w < o.shownW ? Math.max(1, w) : null
}

/**
 * (Chapter 8 round 10) Whether the copy and the touch pad go in a column beside the picture: wherever the picture is
 * fitted to a short phone held sideways (`phoneFitWidth` gave it a width), as a 667 x 375 or 568 x 320 phone leaves a
 * third of its width empty beside it; never upright, on an 844 x 390 phone or a laptop, where the picture isn't fitted.
 */
export function besidePicture(fitW: number | null): boolean {
  return fitW !== null
}

/**
 * (Chapter 8 round 11) What the touch pad keeps in the column beside the picture: all of it while Loin can walk; only A
 * and B under a plain line or the film's subtitle (a tap goes on as well); nothing while a choice, a fight or a ride is
 * up, whose rows and picture take the taps and the arrows aren't wanted, so their copy has the whole column and no row
 * of it ever lies hidden under a key.
 */
export type SidePad = 'full' | 'keys' | 'none'
export function sidePad(shows: RoomShows, options: boolean): SidePad {
  if (shows === 'next' || shows === 'empty') return 'full'
  if (shows === 'subtitle' || (shows === 'line' && !options)) return 'keys'
  return 'none'
}

/** (Chapter 8 round 11) How wide the pad's own column beside the picture is on a bigger phone held sideways (32 px keys). */
export const PAD_COLUMN = 100

/**
 * (Chapter 8 round 11) Whether the pad goes in a column of its own beside the picture: a bigger phone held sideways
 * (812 x 375, 844 x 390, 896 x 414), whose picture isn't fitted (no copy column beside it: its own type is big enough
 * to read there) and fills the height, so a pad under it was off the bottom of the screen. Never upright, on a laptop
 * (no touch) or a tall tablet, which keep their layout.
 */
export function padColumn(o: { coarse: boolean; fitted: boolean; shownW: number; gridW: number; innerH: number; short: number }): boolean {
  return o.coarse && !o.fitted && o.shownW >= o.gridW && o.innerH <= o.short
}

/**
 * (Chapter 8 round 11) The picture's width beside the pad's column: as wide as the room leaves (less the column and a
 * gap) and no taller than the window lets it be, kept sharp where that is one of the grid's own steps.
 */
export function besidePadWidth(o: { room: number; tall: number; gridW: number; gridH: number; steps: readonly number[] }): { w: number; smooth: boolean } {
  const w = Math.max(1, Math.floor(Math.min(o.room - PAD_COLUMN - 8, (o.tall * o.gridW) / o.gridH)))
  return { w, smooth: !o.steps.includes(w) }
}

/** A line of a story ride in the column beside the picture: the power first, the rest dimmer, a voice's line named. */
export interface RideCopyLine {
  readonly kind: 'lead' | 'dim' | 'say'
  readonly name?: string
  readonly text: string
}

/**
 * (Chapter 8 round 11) A story ride in words, for the column beside the picture: the power and its band, the ride and
 * its clock ("The heath: after them · 4:32 ridden", never two colons running), the speed, the fury once it has a number
 * (before Isolde names it the picture's bar says "?", which reads as a stray mark in words, so it's left out), and the
 * line from the road with its speaker, or while it shows the ride's brief: in the picture they come out a few pixels high.
 */
export function rideCopy(o: {
  power: string
  title: string
  clock: string
  speed: string
  fury: { named: boolean; value: string } | null
  say: { name: string; text: string } | null
  brief: { label: string; text: string } | null
}): RideCopyLine[] {
  const out: RideCopyLine[] = [
    { kind: 'lead', text: o.power },
    { kind: 'dim', text: `${o.title.replace(/[\s:]+$/, '')} \u00b7 ${o.clock}` },
    { kind: 'dim', text: o.speed },
  ]
  if (o.fury?.named) out.push({ kind: 'dim', text: `Fury ${o.fury.value}` })
  if (o.say) out.push({ kind: 'say', name: o.say.name, text: o.say.text })
  else if (o.brief) out.push({ kind: 'say', name: o.brief.label, text: o.brief.text })
  return out
}

/**
 * (Chapter 8 round 12) The picked move's help beside the picture: always four lines high, the most any help takes there
 * (a move short of Grit says what it needs and when it comes back), so picking a move never moves the rows under it and
 * a second tap takes the row the first picked. Anything longer scrolls in its own box rather than pushing the list.
 */
export const HELP_BESIDE = 'h-[4lh] overflow-y-auto'

/**
 * (Chapter 8 round 12) Once a turned phone or a resized window settles: how far to scroll so the picture's top lands
 * where a fresh load at that size puts it (just under the bar on a short phone, on the chip's strip on a bigger phone
 * held sideways with the pad beside it), 0 to leave it (already there, or scrolled on down to the panel under it), or
 * null where the page's own rest decides (clear of the devices chip).
 */
export function turnScroll(o: { short: boolean; padColumn: boolean; top: number; height: number; shortStrip: number; chipStrip: number }): number | null {
  if (!o.short && !o.padColumn) return null
  if (o.top < -o.height / 3) return 0
  const by = o.top - (o.short ? o.shortStrip : o.chipStrip)
  return Math.abs(by) < 1 ? 0 : by
}

/** (Chapter 8 round 13) A window's shape, for telling a turn from a toolbar coming or going. */
export interface Shape { readonly w: number; readonly h: number }
/**
 * (Chapter 8 round 13) Whether a resize is a real change of shape, the phone turned or the window made wider or
 * narrower, that the scroll settles after. A phone's toolbar collapsing or coming back as the page scrolls changes
 * only the height: that's not one, and the scroll stays where the player put it.
 */
export function newShape(was: Shape, now: Shape): boolean {
  return Math.round(was.w) !== Math.round(now.w) || (was.w > was.h) !== (now.w > now.h)
}
/** (Chapter 8 round 13) How soon after a resize a scroll is still the browser keeping the page in bounds, not the player. */
export const TURN_CLAMP_MS = 60
/**
 * (Chapter 8 round 13) Whether the settle after a turn goes ahead: never once the player has scrolled the page
 * themselves since the turn (a scroll that comes with the resize itself, the browser's, doesn't count).
 */
export function settlesAfterTurn(o: { turnedAt: number; handAt: number }): boolean {
  return o.handAt <= o.turnedAt + TURN_CLAMP_MS
}
