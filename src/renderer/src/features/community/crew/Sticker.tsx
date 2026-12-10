import { medalRuns } from '@core/awards/medal-art'
import { BOOK_STICKERS, STICKER_H, STICKER_W, STICKERS, stickerGrid, stickerLabel } from '@core/crew-race/stickers'
import { bookShown } from '../../../community/crew-race'

interface Layer {
  fill: string
  d: string
}

// Stickers repeat down the smack board, so each drawing is built once per id:
// one path per colour, a unit-high rect for each run of it along a row. Only
// known ids are kept, so the cache can't outgrow the set.
const drawn = new Map<string, Layer[]>()

function layersFor(id: string): Layer[] | null {
  const kept = drawn.get(id)
  if (kept) return kept
  const px = stickerGrid(id)
  if (!px) return null
  const paths = new Map<string, string>()
  for (const r of medalRuns({ w: STICKER_W, h: STICKER_H, px })) paths.set(r.fill, `${paths.get(r.fill) ?? ''}M${r.x} ${r.y}h${r.w}v1h${-r.w}z`)
  const layers = [...paths].map(([fill, d]) => ({ fill, d }))
  drawn.set(id, layers)
  return layers
}

/**
 * A smack-board sticker, drawn as pixel art in one SVG (core/crew-race/stickers.ts).
 * `size` is its width and height in CSS pixels: the art is 32 pixels square, so
 * 48 is 1.5× and 64 is 2×. Nothing at all for an id this version doesn't know
 * (a post from a newer one).
 */
export function Sticker({ id, size = 48, className }: { id: string; size?: number; className?: string }) {
  const label = stickerLabel(id)
  const layers = layersFor(id)
  if (!label || !layers) return null
  return (
    <svg
      viewBox={`0 0 ${STICKER_W} ${STICKER_H}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      className={className}
    >
      {layers.map((l) => (
        <path key={l.fill} d={l.d} fill={l.fill} />
      ))}
    </svg>
  )
}

/** Every sticker as a button, in a compact grid: the label is each one's tooltip and name. */
export function StickerPicker({ onPick }: { onPick: (id: string) => void }) {
  return (
    <div role="group" aria-label="Stickers" className="grid grid-cols-6 gap-1">
      {/* where the book is left out, so are its stickers (one a crew-mate sent still shows) */}
      {STICKERS.filter((s) => bookShown() || !BOOK_STICKERS.has(s.id)).map((s) => (
        <button
          key={s.id}
          type="button"
          title={s.label}
          aria-label={s.label}
          onClick={() => onPick(s.id)}
          className="flex items-center justify-center rounded-lg p-1 transition-colors hover:bg-panel-2 active:bg-panel-3"
        >
          <Sticker id={s.id} size={40} />
        </button>
      ))}
    </div>
  )
}
