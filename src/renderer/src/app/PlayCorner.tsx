import { Link } from '@tanstack/react-router'
import title from '../features/pokehog/title.jpg'
import type { NavItem } from './nav'

/**
 * The sidebar's Play corner: games kept apart from the training tabs, near the foot (Ray's pick of the mockups,
 * December 2026). PokéHog is a little cartridge of its title art rather than a row like the rest. Nothing shows where
 * no game is offered (the iPhone app).
 */
export function PlayCorner({ items }: { items: NavItem[] }) {
  if (items.length === 0) return null
  return (
    <nav className="flex flex-col gap-1 px-2 pb-2" aria-label="Play">
      <div className="eyebrow px-3 text-ink-faint">Play</div>
      {items.map((n) => (n.to === '/pokehog' ? <PokeHogCartridge key={n.to} label={n.label} /> : null))}
    </nav>
  )
}

/** PokéHog's card: the title art's wordmark across the top, the name under it in the game's own lettering. */
function PokeHogCartridge({ label }: { label: string }) {
  return (
    <Link
      to="/pokehog"
      aria-label={label}
      className="no-drag group relative block h-16 overflow-hidden rounded-lg border border-board/30 bg-night outline-none ring-accent focus-visible:ring-2 [@media(max-height:820px)]:h-12"
      activeProps={{ className: 'ring-2' }}
    >
      <img
        src={title}
        alt=""
        aria-hidden
        className="absolute inset-0 size-full object-cover object-[50%_8%] opacity-80 transition-opacity group-hover:opacity-100"
      />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night via-night/80 to-transparent px-3 pb-1.5 pt-4 font-display text-base font-bold uppercase tracking-[0.18em] text-board">
        {label}
      </span>
    </Link>
  )
}
