import { memo, useMemo } from 'react'
import { BADGE_SIZE, rankBadgePixels } from '@core/hogbucks/rank-art'
import { hogbucks, rankFor, type Rank } from '@core/hogbucks/ranks'
import { cn } from '../../ui/cn'

/** The Hogbucks coin: a gold coin with a snout. Decoration unless given a `title`. */
export function HogCoin({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('inline-block shrink-0', className)} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <circle cx="12" cy="12" r="10.5" fill="var(--color-gold)" stroke="var(--color-gold-edge)" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="7.6" fill="none" stroke="var(--color-gold-edge)" strokeWidth="1" opacity=".55" />
      <ellipse cx="12" cy="13" rx="4.4" ry="3.3" fill="var(--color-gold-edge)" />
      <circle cx="10.4" cy="13" r="1.05" fill="var(--color-gold)" />
      <circle cx="13.6" cy="13" r="1.05" fill="var(--color-gold)" />
    </svg>
  )
}

/** An amount of Hogbucks: the coin and the number, in the display face. `sign` puts a + on gains. */
export function HogAmount({ n, sign = false, className, coin = true }: { n: number; sign?: boolean; className?: string; coin?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1 font-display tabular-nums', className)}>
      {coin && <HogCoin className="size-[1em]" />}
      {sign && n > 0 ? '+' : ''}
      {hogbucks(n)}
      <span className="sr-only"> Hogbucks</span>
    </span>
  )
}

/** A rank's pixel badge (core/hogbucks/rank-art.ts), `size` CSS pixels wide (the art is 16). */
export const RankBadge = memo(function RankBadge({ rank, size = 32, className }: { rank: Rank['id']; size?: number; className?: string }) {
  const rects = useMemo(() => {
    const px = rankBadgePixels(rank)
    const out: { x: number; y: number; w: number; c: string }[] = []
    px.forEach((row, y) => {
      let x = 0
      while (x < row.length) {
        const c = row[x]
        if (!c) {
          x++
          continue
        }
        let w = 1
        while (row[x + w] === c) w++
        out.push({ x, y, w, c })
        x += w
      }
    })
    return out
  }, [rank])
  return (
    <svg viewBox={`0 0 ${BADGE_SIZE} ${BADGE_SIZE}`} width={size} height={size} shapeRendering="crispEdges" className={cn('shrink-0', className)} aria-hidden>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </svg>
  )
})

/** The lifetime meter as an odometer: each digit in its own window. */
export function Odometer({ n, className }: { n: number; className?: string }) {
  const digits = Math.max(0, Math.round(n)).toString().padStart(6, '0')
  return (
    <span className={cn('inline-flex gap-0.5 font-display text-2xl font-bold tabular-nums', className)} aria-label={`${hogbucks(n)} Hogbucks earned`} role="img">
      {[...digits].map((d, i) => (
        <span key={i} className="grid w-[1.15em] place-items-center rounded-sm border border-line-strong bg-panel-3 py-0.5 leading-none" aria-hidden>
          {d}
        </span>
      ))}
    </span>
  )
}

/** The rank's name and badge for a lifetime meter reading. */
export function RankLine({ earned, size = 28 }: { earned: number; size?: number }) {
  const rank = rankFor(earned)
  return (
    <span className="inline-flex items-center gap-2">
      <RankBadge rank={rank.id} size={size} />
      <span className="font-display text-lg font-semibold">{rank.name}</span>
    </span>
  )
}
