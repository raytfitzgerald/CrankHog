// The room under the picture on a narrow screen (a phone held upright): what it holds at a moment. It is there from the
// visit's first moment to its last on a narrow screen, whatever loaded, jumped or started afresh, so the page under it
// never moves (film round 10: after a reload in the yard it was gone and the Game panel jumped 64 px).

/** What the room under the picture shows: the film's subtitle, the ride's note, where to go next, or nothing (kept empty). */
export type RoomShows = 'subtitle' | 'ride' | 'fight' | 'next' | 'empty'

/** Whether the room is there at all: on a narrow screen, always. */
export function roomKept(narrow: boolean): boolean {
  return narrow
}

/**
 * What it shows: the subtitle while the film is up; the note to turn the phone only on a ride, whose cockpit is too
 * small to read upright (a scene's lines are read in the game's own box, so never for those); else what's next.
 */
export function roomShows(o: { film: boolean; riding: boolean; fighting?: boolean; today: string | null }): RoomShows {
  if (o.film) return 'subtitle'
  // (Chapter 6 round 1) a fight's small type, Legs and Grit and the move's help, is read here in the page's own type
  if (o.fighting) return 'fight'
  if (o.riding) return 'ride'
  return o.today ? 'next' : 'empty'
}

/**
 * Whether where to go next is shown in the picture's own corner: not where the room under it is kept, which says it in
 * full already (film round 11: on a phone it showed twice at once, tiny on the barn roof and again under the picture).
 */
export function objectiveInCanvas(narrow: boolean): boolean {
  return !roomKept(narrow)
}
