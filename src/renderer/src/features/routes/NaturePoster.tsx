import type { CSSProperties, ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { cn } from '../../ui/cn'
import type { Poster } from './nature/posters'

/**
 * A nature route as its picture alone: the name across the top in the route's own lettering, what it's like along the
 * bottom. With a wide picture it takes the large spot. A route that's still to come has no `onOpen` and can't be pressed;
 * one that's `locked` opens to say what it takes.
 */
export function NaturePoster({ name, poster, wide, facts, shape, locked, onOpen }: { name: string; poster: Poster; wide?: string; facts: readonly string[]; shape?: ReactNode; locked?: { title: string; rule: string; line: string | null; share: number }; onOpen?: () => void }) {
  const { lettering: l } = poster
  const large = wide !== undefined
  const look = cn(
    'nature-poster @container relative block aspect-[4/5] w-full overflow-hidden rounded-2xl border border-line bg-panel text-left',
    large && '@lg:col-span-full @lg:aspect-[16/7]',
  )
  const inside = (
    <>
      <img src={poster.still} alt="" loading="lazy" className={cn('absolute inset-0 size-full object-cover', locked && 'grayscale', large && '@lg:hidden')} />
      {large && <img src={wide} alt="" loading="lazy" className={cn('absolute inset-0 hidden size-full object-cover @lg:block', locked && 'grayscale')} />}
      <span className="nature-poster-top absolute inset-x-0 top-0 h-2/5" />
      <span className={cn('nature-poster-foot absolute inset-x-0 bottom-0 h-[46%]', large && '@lg:h-2/5')} />
      <span className={cn('absolute inset-x-0 top-0 p-[5cqw]', large && '@lg:p-[2.6cqw]')}>
        <span
          className={cn('nature-poster-name block text-(length:--size)', l.capitals && 'uppercase', large && '@lg:text-(length:--large-size)')}
          style={{ '--size': l.size, '--large-size': l.largeSize, fontFamily: l.family, lineHeight: l.lineHeight, backgroundImage: l.fill } as CSSProperties}
        >
          {name}
        </span>
      </span>
      <span className={cn('absolute inset-x-0 bottom-0 flex items-end gap-4 p-4', large && '@lg:p-6')}>
        <span className="min-w-0 flex-1">
          {locked ? (
            <>
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                <Lock className="size-4 shrink-0" aria-hidden /> {locked.title}
              </span>
              <span className="mt-1 block text-xs text-white">{locked.rule}</span>
              <span className="nature-poster-fact mt-2 block h-1.5 overflow-hidden rounded-full">
                <span className="block h-full rounded-full bg-accent" style={{ width: `${locked.share * 100}%` }} />
              </span>
              {locked.line && <span className="tabular mt-1 block text-xs font-semibold text-white">{locked.line}</span>}
            </>
          ) : (
            <>
              <span className={cn('block text-sm leading-snug font-semibold text-balance text-white', large && '@lg:text-xl')}>{poster.words}</span>
              <span className="mt-2 flex flex-wrap gap-1.5">
                {facts.map((f) => (
                  <span key={f} className={cn('nature-poster-fact rounded px-2 py-0.5 text-xs text-white', large && '@lg:text-sm')}>
                    {f}
                  </span>
                ))}
              </span>
            </>
          )}
        </span>
        {!locked && shape}
      </span>
    </>
  )
  return onOpen ? (
    <button type="button" onClick={onOpen} className={cn(look, 'transition-colors hover:border-line-strong')} data-testid="nature-route-card">
      {inside}
    </button>
  ) : (
    <div className={look} data-testid="nature-route-soon">
      {inside}
    </div>
  )
}
