// Little pixel icons for the Hoggeymon card: one for each type, each stat and each kind of move, drawn on a 9 by 9 grid
// as squares so they keep to the game's pixels, in the text's own colour. Never the only sign: a word goes beside each.
import type { MoveKind } from '@core/battles/moves'
import type { BattleType } from '@core/battles/types'

/** Rows of a 9×9 icon: `#` a pixel, anything else empty. */
type Art = readonly string[]

const ART = {
  // a bolt
  sprint: ['....###..', '...###...', '..###....', '.#######.', '....###..', '...###...', '..###....', '.##......', '.#.......'],
  // a mountain with snow
  climb: ['.........', '....#....', '...###...', '..##.##..', '..#####..', '.#######.', '.########', '#########', '.........'],
  // a cog
  diesel: ['...#.#...', '.#######.', '.##...##.', '##.....##', '.#..#..#.', '##.....##', '.##...##.', '.#######.', '...#.#...'],
  // round and round
  spin: ['..####...', '.#....#..', '#......#.', '#....####', '#......#.', '#.......#', '.#.....#.', '..#####..', '.........'],
  // a heart
  legs: ['.........', '.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  // a fist's knuckles
  punch: ['.........', '.##.##.#.', '#######.#', '#######.#', '########.', '#######..', '.######..', '..####...', '.........'],
  // a shield
  guard: ['#########', '#.......#', '#..###..#', '#..###..#', '#.......#', '.#.....#.', '.#.....#.', '..#...#..', '...###...'],
  // a stopwatch
  snap: ['...###...', '....#....', '..#####..', '.#..#..#.', '#...#...#', '#...##..#', '#.......#', '.#.....#.', '..#####..'],
  // a burst
  strike: ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....'],
  // a twist
  trick: ['..####...', '.#....#..', '.#..#..#.', '.#.#.#.#.', '.#.#..#..', '.#..##...', '..#......', '...####..', '.........'],
  // a star
  skill: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'],
  // a question
  mystery: ['..####...', '.#....#..', '......#..', '.....#...', '....#....', '....#....', '.........', '....#....', '.........'],
  // a flat line
  dud: ['.........', '.........', '.........', '.........', '#########', '.........', '.........', '.........', '.........'],
} as const satisfies Record<string, Art>

export type IconName = keyof typeof ART

export function PixelIcon({ name, size = '1em', className = '' }: { name: IconName; size?: string; className?: string }) {
  const art: Art = ART[name]
  return (
    <svg viewBox="0 0 9 9" width={size} height={size} className={`inline-block shrink-0 ${className}`} aria-hidden="true" shapeRendering="crispEdges">
      {art.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill="currentColor" /> : null)))}
    </svg>
  )
}

export const typeIcon = (t: BattleType): IconName => t
/** A move's icon by its kind: guards shield, strikes burst, and so on. */
export const kindIcon = (k: MoveKind): IconName => (k === 'guard' ? 'guard' : k)
