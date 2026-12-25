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
