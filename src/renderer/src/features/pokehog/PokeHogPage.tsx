import { useRef, useState } from 'react'
import { Dialog } from '../../ui/Dialog'
import title from './title.jpg'

/**
 * PokéHog: the title screen of the Hogfather's Debt campaign (Ray's own art), up while the game is built on the
 * `pet-battles` branch (Ray, December 2026). Press start opens a window saying the campaign is coming soon, with Sir Loin's line. Not in the
 * iPhone app (the nav and the route leave it out).
 */
export function PokeHogPage() {
  const [open, setOpen] = useState(false)
  const start = useRef<HTMLButtonElement>(null)
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-6 bg-night px-4 pb-10 pt-14 text-board">
      <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-board/15 shadow-2xl">
        <img
          src={title}
          alt="Hogfather's Debt: a bloodied Sir Loin holds the legendary blade in front of a burning barn under a red moon."
          width={1280}
          height={720}
          className="block h-auto w-full"
        />
        <button
          ref={start}
          type="button"
          onClick={() => setOpen(true)}
          className="absolute bottom-[7%] left-1/2 -translate-x-1/2 rounded-lg bg-night/70 px-5 py-2 font-display text-xl font-bold uppercase tracking-[0.25em] text-board outline-none ring-board/60 hover:bg-night/90 focus-visible:ring-2 motion-safe:animate-pulse sm:text-2xl"
        >
          Press start
        </button>
      </div>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="The Hogfather campaign"
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          start.current?.focus()
        }}
      >
        <div className="flex flex-col items-center gap-5 py-4 text-center">
          <div className="eyebrow text-accent">Hogfather's Debt</div>
          <div className="font-display text-4xl font-bold uppercase sm:text-5xl">Coming soon</div>
          <blockquote className="max-w-sm border-l-2 border-accent pl-4 text-left font-display text-lg italic text-ink-dim">
            I would have lived in peace. But my enemies brought me war.
          </blockquote>
          <p className="max-w-sm text-sm text-ink-dim">Sir Loin's story is being built now, ridden on your bike chapter by chapter. It lands here when it's ready.</p>
          <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-accent px-5 py-2 font-semibold text-on-accent">
            Back to the title
          </button>
        </div>
      </Dialog>
    </div>
  )
}
