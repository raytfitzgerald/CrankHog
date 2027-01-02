// Names beside the dots of a small drawing of a road (the journey's map, a mountain from the side): each goes on the
// side there's room for, and only where it clears the names already there and the line itself.

const CHAR_W = 6.6
const LABEL_H = 13

export interface PlacedLabel {
  x: number
  y: number
  /** The name ends at x rather than starting there. */
  end: boolean
}

/**
 * Where each mark's name goes, null for one there's no room for. `rank` says which names come first (least first, ties
 * in the order given), `keep` is points no name may cover, and a name passed twice (up a mountain and back down) is
 * written once.
 */
export function placeLabels<T extends { name: string; x: number; y: number }>(
  marks: readonly T[],
  { w, h, rank, keep = [], extra = () => 0, prefer = () => false }: { w: number; h: number; rank: (m: T) => number; keep?: readonly (readonly [number, number])[]; extra?: (m: T) => number; prefer?: (m: T) => boolean },
): (T & { label: PlacedLabel | null })[] {
  const taken: [number, number, number, number][] = []
  const named = new Set<string>()
  const put = new Map<T, PlacedLabel>()
  for (const m of [...marks].sort((a, b) => rank(a) - rank(b))) {
    if (named.has(m.name)) continue
    const wide = (m.name.length + extra(m)) * CHAR_W
    const left = prefer(m)
    for (const [end, dy] of [[left, -6], [!left, -6], [left, 14], [!left, 14], [left, 4], [!left, 4]] as const) {
      const x = end ? m.x - 8 : m.x + 8
      const y = m.y + dy
      const box: [number, number, number, number] = [end ? x - wide : x, y - LABEL_H + 2, end ? x : x + wide, y + 3]
      if (box[0] < 2 || box[2] > w - 2 || box[1] < 2 || box[3] > h - 2) continue
      if (taken.some((t) => t[0] < box[2] && t[2] > box[0] && t[1] < box[3] && t[3] > box[1])) continue
      if (keep.some(([px, py]) => px > box[0] && px < box[2] && py > box[1] && py < box[3])) continue
      taken.push(box)
      named.add(m.name)
      put.set(m, { x, y, end })
      break
    }
  }
  return marks.map((m) => ({ ...m, label: put.get(m) ?? null }))
}
