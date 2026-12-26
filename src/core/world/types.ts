// The walking world: tile maps, the people on them, and the scripts they run.
// Pure data and rules; the renderer draws it (features/world-art).

export type Dir = 'down' | 'left' | 'up' | 'right'

export const DIRS: readonly Dir[] = ['down', 'left', 'up', 'right']

export const STEP: Record<Dir, readonly [number, number]> = {
  down: [0, 1],
  left: [-1, 0],
  up: [0, -1],
  right: [1, 0],
}

/** Pixels in a tile at the game's 320 x 180. */
export const TILE = 16

/**
 * What a map character means. Walkable tiles can be stood on; the rest block.
 * `art` names how the renderer paints it (its own tile set).
 */
export interface TileDef {
  readonly art: string
  readonly walk: boolean
}

export interface Place {
  readonly map: string
  readonly x: number
  readonly y: number
  readonly dir?: Dir
}

/** Stepping on a warp tile moves the player to another map. */
export interface Warp {
  readonly x: number
  readonly y: number
  readonly to: Place
  /** A script run once Loin has come through, where its flags hold (a line on what's changed outside). */
  readonly arrive?: { readonly script: string; readonly when?: readonly string[] }
}

/** Someone (or something) on the map. `who` names the art; `talk` picks the script by story flags. */
export interface Npc {
  readonly id: string
  readonly who: string
  readonly x: number
  readonly y: number
  readonly dir?: Dir
  /** Wanders inside this many tiles of home, or stands still (0). */
  readonly wander?: number
  /** Tiles a wanderer never steps on (the only way into a corner, by Coyle's loft). */
  readonly keepOff?: readonly (readonly [number, number])[]
  /** Shown only while every flag here is set (prefix `!` for not set). */
  readonly when?: readonly string[]
  /** Scripts by condition, first match wins; the last one usually has no condition. */
  readonly talk: readonly TalkRule[]
  /** Doesn't turn to Loin when he talks to them (Brannock and Gristle, with the chain between them). */
  readonly keepsFacing?: boolean
  /** Sat behind a desk: talked to across it, from the tile in front of the desk, as well as from beside them. */
  readonly across?: boolean
  /**
   * Loin walked more than this many tiles off them and came back: a new visit, so their first line again rather than
   * their second (`<script>.twice`), which is only for asking again where he stands.
   */
  readonly newVisitAfter?: number
}

export interface TalkRule {
  readonly when?: readonly string[]
  readonly script: string
}

/** Walking onto a trigger tile runs its script (once, when `once`). */
export interface Trigger {
  readonly x: number
  readonly y: number
  readonly script: string
  readonly when?: readonly string[]
  readonly once?: boolean
  /**
   * (Chapter 8 round 11) Only stepped onto going this way (the Pan's east line, said on the way out east and never to
   * someone walking back west off the edge).
   */
  readonly going?: Dir
}

/** Something to look at or use: facing it and pressing the action key runs its script. */
export interface Thing {
  readonly x: number
  readonly y: number
  readonly talk: readonly TalkRule[]
}

/**
 * Something drawn on the map that doesn't stand in the way: the cheese on its table, bunting, a chair, a sheet on the
 * line. Shown only while its flags hold, like a person. Drawn by cast id (a prop, an animal or a person).
 */
export interface Decor {
  readonly who: string
  readonly x: number
  readonly y: number
  readonly dir?: Dir
  readonly when?: readonly string[]
  /** Pixels to nudge it by, for things that sit between tiles. */
  readonly dx?: number
  readonly dy?: number
  /** Stands in the way, like a person (a chair, a lantern). */
  readonly block?: boolean
  /** Held in someone's arms: drawn over the people on its row, however high it's lifted (the cheese at the prize-giving). */
  readonly held?: boolean
}

export interface GameMap {
  readonly id: string
  readonly name: string
  /** One string per row, one character per tile, all the same length. */
  readonly rows: readonly string[]
  readonly legend: Readonly<Record<string, TileDef>>
  readonly warps: readonly Warp[]
  readonly npcs: readonly Npc[]
  readonly triggers?: readonly Trigger[]
  readonly things?: readonly Thing[]
  readonly decor?: readonly Decor[]
  /** Indoors or out: the renderer's light and the sound. */
  readonly indoors?: boolean
  /** Its houses' windows stay lit at night as well as at dusk (a lamp left burning in the kitchen). */
  readonly nightLamps?: boolean
  /**
   * Under the trees (Gloamwood): its night is deeper than the open valley's, so the lanterns and the moths are the light,
   * and its dusk is longer and redder.
   */
  readonly deep?: boolean
}

/** A line of a script. */
export type Step =
  | { readonly say: string; readonly text: string; readonly mood?: number }
  | { readonly narrate: string }
  /**
   * A choice. `cancel` is the option X, Esc or Backspace picks (null: none, the options are all real answers; left out:
   * the last option when it says no). `start` is where the cursor starts (the content warning starts on "Not yet").
   */
  | { readonly choice: readonly string[]; readonly then: readonly (readonly Step[])[]; readonly cancel?: number | null; readonly start?: number }
  | { readonly set: string }
  | { readonly unset: string }
  | { readonly if: readonly string[]; readonly then: readonly Step[]; readonly else?: readonly Step[] }
  | { readonly warp: Place }
  | { readonly face: string; readonly dir: Dir }
  | { readonly ride: string }
  | { readonly chapter: number; readonly title: string }
  | { readonly shake: number }
  | { readonly fade: 'out' | 'in' }
  /** Runs another script here, then carries on with this one. */
  | { readonly run: string }
  /** A story fight (fights.ts): phase 1 the pets, phase 2 Loin. It leaves its flags (story.ts fightFlags). */
  | { readonly fight: string; readonly phase?: 1 | 2 }
  /** Loin steps back to the tile he came from, turned round (an edge of the map that isn't a way out). */
  | { readonly back: true }
  /** Holds the camera on someone's face, in a mood, until the next closeup (null lets go). */
  | { readonly closeup: string | null; readonly mood?: number }
  /**
   * A picture over the whole screen, by its id in the renderer's stills (the night in the barn, in the story's full
   * version), held until the next still or closeup (null takes it down). The closeup under it stays as it was, so the
   * pacing a closeup holds and how Loin looks go on, and the next closeup puts his face back.
   */
  | { readonly still: string | null }
  /**
   * A live stage over the whole screen, by its id in the renderer (the night in the barn, in the story's full version):
   * a place drawn from above in the game's style, with the people in it acted out by the `act` steps. `at`: it's set as
   * it stood when that act ended (a reload into the night mid-way), every act before it done at once; null takes it down.
   */
  | { readonly stage: string | null; readonly at?: string }
  /**
   * An action played out on the stage, by its id in the renderer (people dragged in, struck, cut, hung): the script waits
   * for it to finish, with no box up, then goes on. What it leaves (the blood, who's on which hook) stays on the stage.
   */
  | { readonly act: string }
  /** The end of an act: its card, which stays up (the act's last scene). */
  | { readonly end: number }
  /**
   * Someone on the map walks off mid-scene (fades out where they stand), by npc id; `now`: gone in that frame, no fade
   * (Chapter 8 round 2: Squall handed over, the npc swapped for the one who follows, never two of her on screen).
   */
  | { readonly leave: string; readonly now?: boolean }
  /** Loin steps back to the tile he came from, turned round (an edge of the map that isn't a way out). */
  | { readonly back: true }
  /**
   * Holds the camera on someone on the map (by npc id) until the scene ends or the next camera step (null: back on Loin).
   * Several ids joined by `+` frame the middle of them (both sides of the yard on the night).
   */
  | { readonly camera: string | null }
  /**
   * A scene starts here, even inside another (the morning after the night): the game saves as it starts, so closing
   * the page later in it brings it back from here, not from the start of the scene before.
   */
  | { readonly checkpoint: true }
  /**
   * A moment with no box up, so the whole picture can be seen (the riders in the yard), in seconds; `walks`: and until
   * everyone walking `together` has got where they were going.
   */
  | { readonly wait: number; readonly walks?: boolean }
  /**
   * Someone on the map walks a few tiles, one step at a time, with no box up, by npc id (Barnaby to the door): along
   * `path`, or the shortest way to the first of `to` they can reach without going through Loin, anyone standing or
   * anything in the way (a room's door, the free side of someone), then on along `path` from there (into the hedge).
   * `together`: the scene goes on while they walk (the family out of the door at once); `off`: they leave as they get
   * there; `toward`: they turn to face someone there; `facing`: they end facing that way; `apart`: only to a place
   * with nobody a tile off it, corners too (the door guard sitting down clear of Loin and Gristle), else the first
   * free. `loin` walks Loin himself (up to Fell's desk), with whoever walks with him following. `marks`: on getting to
   * one of `to`, the flag `<marks>.<x>` is set for where they got to (the door guard's seat, so his hat lies there).
   */
  | {
    readonly walk: string
    readonly path?: readonly Dir[]
    readonly to?: readonly (readonly [number, number])[]
    readonly together?: boolean
    readonly off?: boolean
    readonly toward?: string
    readonly facing?: Dir
    readonly apart?: boolean
    readonly marks?: string
    /**
     * (Chapter 8 round 2) to a free tile beside Loin or whoever walks with him, wherever they are when the walk starts:
     * the tile behind them first (Wren behind Loin with the crown, Squall to Gristle's cold side), then any side; with
     * every way round them shut, the way through them, so the player can never stand in it.
     */
    readonly near?: 'loin' | 'pal'
  }
  /** Someone on the map looks different from here to the scene's end, by npc id and cast id (the collector's hat off). */
  | { readonly look: string; readonly as: string }
  /**
   * Someone comes onto the map mid-scene, by npc id, whatever their flags: fading in at `at` (a door they come out of),
   * else at home, facing `dir`. A walk then takes them where they're going (Marjoram back out of the house at midsummer).
   */
  | { readonly come: string; readonly at?: readonly [number, number]; readonly dir?: Dir }

export type Script = readonly Step[]
