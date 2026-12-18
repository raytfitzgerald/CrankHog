import { useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Swords } from 'lucide-react'
import { Dialog } from '../../ui/Dialog'
import title from './title.jpg'

/**
 * PokéHog's front door, where the sidebar's Play card leads (Ray, December 2026): the rider picks the campaign (Sir
 * Loin's story, `/pokehog/campaign`, its title screen) or multiplayer, Hoggeymon battles against other riders, which
 * isn't built yet and says so.
 */
export function PokeHogHome() {
  const [soon, setSoon] = useState(false)
  const battles = useRef<HTMLButtonElement>(null)
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-8 bg-night px-4 pb-10 pt-14 text-board">
      <h1 className="font-display text-4xl font-bold uppercase tracking-[0.2em] sm:text-5xl">PokéHog</h1>
      <div className="grid w-full max-w-5xl gap-5 md:grid-cols-2">
        <Link
          to="/pokehog/campaign"
          className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl border border-board/15 shadow-2xl outline-none ring-board/60 focus-visible:ring-2"
        >
          <img
            src={title}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full object-cover opacity-85 transition-[opacity,transform] duration-500 group-hover:scale-[1.03] group-hover:opacity-100 motion-reduce:transition-none"
          />
          <div className="relative bg-gradient-to-t from-night via-night/85 to-transparent px-6 pb-6 pt-16">
            <div className="eyebrow text-board/70">Story</div>
            <div className="font-display text-3xl font-bold uppercase">Campaign</div>
            <p className="mt-1 text-sm text-board/80">Hogfather's Debt: Sir Loin's story, ridden on your bike chapter by chapter.</p>
          </div>
        </Link>
        <button
          ref={battles}
          type="button"
          onClick={() => setSoon(true)}
          className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl border border-board/15 bg-board/10 text-left shadow-2xl outline-none ring-board/60 hover:bg-board/15 focus-visible:ring-2"
        >
          <Swords className="absolute left-1/2 top-[38%] size-24 -translate-x-1/2 -translate-y-1/2 text-board/40 transition-colors group-hover:text-board/60" aria-hidden />
          <span className="eyebrow absolute right-4 top-4 rounded-full bg-board/15 px-2.5 py-1 text-board/80">Coming soon</span>
          <div className="relative px-6 pb-6 pt-16">
            <div className="eyebrow text-board/70">Against other riders</div>
            <div className="font-display text-3xl font-bold uppercase">Multiplayer</div>
            <p className="mt-1 text-sm text-board/80">Hoggeymon battles: your pets against your friends' pets, powered by your legs.</p>
          </div>
        </button>
      </div>
      <Dialog
        open={soon}
        onOpenChange={setSoon}
        title="Hoggeymon battles"
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          battles.current?.focus()
        }}
      >
        <div className="flex flex-col items-center gap-5 py-4 text-center">
          <div className="eyebrow text-accent">Multiplayer</div>
          <div className="font-display text-4xl font-bold uppercase sm:text-5xl">Coming soon</div>
          <p className="max-w-sm text-sm text-ink-dim">Battles against other riders are being built now. They land here when they're ready.</p>
          <button type="button" onClick={() => setSoon(false)} className="rounded-lg bg-accent px-5 py-2 font-semibold text-on-accent">
            Back
          </button>
        </div>
      </Dialog>
    </div>
  )
}
