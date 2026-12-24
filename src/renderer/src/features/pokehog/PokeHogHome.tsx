import { Link } from '@tanstack/react-router'
import title from './title.jpg'
import battle from './battle.jpg'

/** Each choice's picture, whole (both are 16:9), brightening on hover. */
const PICTURE =
  'block size-full object-cover opacity-90 transition-[opacity,transform] duration-500 group-hover:scale-[1.03] group-hover:opacity-100 motion-reduce:transition-none'

/**
 * PokéHog's front door, where the sidebar's Play card leads (Ray, December 2026): the rider picks the campaign (Sir
 * Loin's story, `/pokehog/campaign`, its title screen) or multiplayer, Hoggeymon battles against other riders
 * (`/pokehog/town`, the walking world; its picture is a bout in the pet battles draft's arena).
 */
export function PokeHogHome() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-8 bg-night px-4 pb-10 pt-14 text-board">
      <h1 className="font-display text-4xl font-bold uppercase tracking-[0.2em] sm:text-5xl">PokéHog</h1>
      <div className="grid w-full max-w-5xl gap-5 md:grid-cols-2">
        <Link
          to="/pokehog/campaign"
          className="group flex flex-col overflow-hidden rounded-2xl border border-board/15 bg-board/5 shadow-2xl outline-none ring-board/60 hover:bg-board/10 focus-visible:ring-2"
        >
          <span className="block aspect-video overflow-hidden">
            <img src={title} alt="" aria-hidden className={PICTURE} />
          </span>
          <div className="px-6 pb-6 pt-4">
            <div className="eyebrow text-board/70">Story</div>
            <div className="font-display text-3xl font-bold uppercase">Campaign</div>
            <p className="mt-1 text-sm text-board/80">Hogfather's Debt: Sir Loin's story, ridden on your bike chapter by chapter.</p>
          </div>
        </Link>
        <Link
          to="/pokehog/town"
          className="group flex flex-col overflow-hidden rounded-2xl border border-board/15 bg-board/5 shadow-2xl outline-none ring-board/60 hover:bg-board/10 focus-visible:ring-2"
        >
          {/* a look at a bout, from the pet battles draft's arena (the Pen) */}
          <span className="block aspect-video overflow-hidden">
            <img src={battle} alt="" aria-hidden className={PICTURE} />
          </span>
          <div className="px-6 pb-6 pt-4">
            <div className="eyebrow text-board/70">Against other riders</div>
            <div className="font-display text-3xl font-bold uppercase">Multiplayer</div>
            <p className="mt-1 text-sm text-board/80">Hoggeymon battles: your pets against your friends' pets, powered by your legs.</p>
          </div>
        </Link>
      </div>
    </div>
  )
}
