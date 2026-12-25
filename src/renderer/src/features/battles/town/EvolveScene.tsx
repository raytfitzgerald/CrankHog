// A Hoggeymon evolving, over the whole game window (core/battles/evolution.ts). It glows, swings between what it is
// and what it's becoming, quicker and quicker, then a soft bloom and the new stage. Nothing flashes: every change is a
// fade, at most three a second, and there's no full-window white. The rider can stop it while it changes
// (B, or Not now): it settles back and asks again after its next level. Under Reduce Motion the two shapes fade across slowly
// and the light holds still.
import { useEffect, useRef, useState } from 'react'
import { petKind } from '@core/battles/pets'
import { GBox } from './game-ui'
import { useGameKeys } from './game-keys'
import { pictureOf } from './pet-picture'

const INTRO_MS = 1600
const MORPH_MS = 5200
const FLASH_MS = 700
const SETTLE_MS = 900

type Phase = 'intro' | 'morph' | 'flash' | 'done' | 'stopping' | 'stopped'

function image(id: string): HTMLImageElement | null {
  const url = pictureOf(id, 768)
  if (!url) return null
  const im = new Image()
  im.src = url
  return im
}

/** A picture filled white (or `tint`), for the glowing shapes. */
function silhouette(im: HTMLImageElement, tint: string): HTMLCanvasElement | null {
  if (!im.complete || !im.naturalWidth) return null
  const c = document.createElement('canvas')
  c.width = im.naturalWidth
  c.height = im.naturalHeight
  const g = c.getContext('2d')
  if (!g) return null
  g.drawImage(im, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = tint
  g.fillRect(0, 0, c.width, c.height)
  return c
}

interface Spark {
  x: number
  y: number
  v: number
  r: number
  life: number
}

export function EvolveScene({
  name,
  from,
  into,
  onYes,
  onNotNow,
  onClose,
}: {
  name: string
  from: string
  into: string
  onYes: () => unknown
  onNotNow: () => unknown
  onClose: () => void
}) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<Phase>('intro')
  const phaseRef = useRef<{ p: Phase; at: number }>({ p: 'intro', at: 0 })
  const [reduce] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  const fromName = petKind(from)?.name ?? 'Hoggeymon'
  const intoName = petKind(into)?.name ?? 'Hoggeymon'

  const go = (p: Phase) => {
    phaseRef.current = { p, at: performance.now() }
    setPhase(p)
  }

  const stop = () => {
    if (phaseRef.current.p !== 'intro' && phaseRef.current.p !== 'morph') return
    go('stopping')
    void onNotNow()
  }

  useGameKeys(true, (k) => {
    const p = phaseRef.current.p
    if (k === 'b' && (p === 'intro' || p === 'morph')) stop()
    else if ((k === 'a' || k === 'b') && (p === 'done' || p === 'stopped')) onClose()
  })

  useEffect(() => {
    const c = cv.current
    const g = c?.getContext('2d')
    if (!c || !g) return
    const a = image(from)
    const b = image(into)
    const shapes: { a?: HTMLCanvasElement | null; b?: HTMLCanvasElement | null } = {}
    const sparks: Spark[] = []
    phaseRef.current = { p: 'intro', at: performance.now() }
    let raf = 0
    let last = performance.now()

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const r = c.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const W = Math.max(1, Math.round(r.width * dpr))
      const H = Math.max(1, Math.round(r.height * dpr))
      if (c.width !== W || c.height !== H) {
        c.width = W
        c.height = H
      }
      if (a && !shapes.a) shapes.a = silhouette(a, '#ffffff')
      if (b && !shapes.b) shapes.b = silhouette(b, '#ffffff')

      const { p, at } = phaseRef.current
      const t = now - at
      // advance the phases by the clock
      if (p === 'intro' && t >= INTRO_MS) go('morph')
      else if (p === 'morph' && t >= MORPH_MS) go('flash')
      else if (p === 'flash' && t >= FLASH_MS) {
        go('done')
        void onYes()
      } else if (p === 'stopping' && t >= SETTLE_MS) go('stopped')

      // the backdrop: night, a glow from the middle
      const cx = W / 2
      const cy = H * 0.46
      const size = Math.min(W, H) * 0.62
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-over'
      g.fillStyle = '#0b0a18'
      g.fillRect(0, 0, W, H)
      const glowing = p === 'morph' || p === 'flash' || p === 'intro'
      const strength = p === 'intro' ? Math.min(1, t / INTRO_MS) * 0.5 : p === 'morph' ? 0.5 + 0.5 * (t / MORPH_MS) : p === 'flash' || p === 'done' ? 1 : 0.25
      const glow = g.createRadialGradient(cx, cy, 0, cx, cy, size * 1.4)
      glow.addColorStop(0, `rgba(255,236,170,${0.55 * strength})`)
      glow.addColorStop(0.5, `rgba(120,150,255,${0.25 * strength})`)
      glow.addColorStop(1, 'rgba(11,10,24,0)')
      g.fillStyle = glow
      g.fillRect(0, 0, W, H)

      // rays turning slowly behind it
      if (glowing || p === 'done') {
        const n = 14
        const turn = reduce ? 0 : now / 4000
        g.save()
        g.translate(cx, cy)
        g.rotate(turn)
        g.globalCompositeOperation = 'lighter'
        g.fillStyle = `rgba(255,240,200,${0.07 * strength})`
        for (let i = 0; i < n; i++) {
          g.rotate((Math.PI * 2) / n)
          g.beginPath()
          g.moveTo(0, 0)
          g.lineTo(size * 2, -size * 0.12)
          g.lineTo(size * 2, size * 0.12)
          g.closePath()
          g.fill()
        }
        g.restore()
      }

      // sparks rising while it changes, a burst when it's done
      if (!reduce && (p === 'morph' || p === 'flash') && Math.random() < 0.6) {
        sparks.push({
          x: cx + (Math.random() - 0.5) * size,
          y: cy + size * 0.5,
          v: (0.3 + Math.random() * 0.7) * size,
          r: (1 + Math.random() * 2.5) * dpr,
          life: 1,
        })
      }
      g.globalCompositeOperation = 'lighter'
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]!
        s.y -= s.v * dt
        s.life -= dt * 0.8
        if (s.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        g.fillStyle = `rgba(255,245,210,${s.life})`
        g.beginPath()
        g.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        g.fill()
      }
      g.globalCompositeOperation = 'source-over'

      // the pet
      const bob = reduce ? 0 : Math.sin(now / 380) * size * 0.02
      const draw = (src: CanvasImageSource | null | undefined, alpha: number, scale = 1) => {
        if (!src || alpha <= 0) return
        const s = size * scale
        g.globalAlpha = Math.min(1, alpha)
        g.drawImage(src, cx - s / 2, cy - s / 2 + bob, s, s)
        g.globalAlpha = 1
      }
      if (p === 'intro') {
        draw(a, 1 - (t / INTRO_MS) * 0.6)
        draw(shapes.a, (t / INTRO_MS) * 0.9)
      } else if (p === 'morph') {
        const k = t / MORPH_MS
        if (reduce) {
          // a slow cross-fade between the two shapes
          const x = 0.5 - 0.5 * Math.cos(k * Math.PI * 3)
          draw(shapes.a, 1 - x)
          draw(shapes.b, x)
        } else {
          // swing between the two shapes, quicker as it goes but never past three changes a second (safe for
          // photosensitive riders: each swing fades, nothing snaps), the new one growing as it wins
          // the swing's rate rises from 0.5 to 1.4 a second (2.8 changes): its phase is that rate added up over time
          const ts = t / 1000
          const phase = Math.PI * 2 * (0.5 * ts + (0.45 * ts * ts) / (MORPH_MS / 1000))
          const x = Math.min(1, Math.max(0, 0.5 - 0.5 * Math.cos(phase) + k * k * 0.5))
          draw(shapes.a, 1 - x, 1 - 0.04 * k)
          draw(shapes.b, x, 1 + 0.08 * k)
        }
      } else if (p === 'flash') {
        // a soft bloom from the middle, never a full-window white flash
        const k = t / FLASH_MS
        draw(shapes.b, 1 - k)
        draw(b, k)
        const bloom = g.createRadialGradient(cx, cy, 0, cx, cy, size)
        bloom.addColorStop(0, `rgba(255,240,200,${0.45 * (1 - k)})`)
        bloom.addColorStop(1, 'rgba(255,240,200,0)')
        g.fillStyle = bloom
        g.fillRect(0, 0, W, H)
      } else if (p === 'done') {
        const pop = reduce ? 1 : 1 + 0.06 * Math.exp(-t / 250) * Math.sin(t / 40)
        draw(b, 1, pop)
      } else if (p === 'stopping') {
        const k = Math.min(1, t / SETTLE_MS)
        draw(shapes.a, 1 - k)
        draw(a, k)
      } else {
        draw(a, 1)
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [from, into, reduce]) // eslint-disable-line react-hooks/exhaustive-deps

  const words =
    phase === 'intro'
      ? `What's this? ${name} is glowing.`
      : phase === 'morph' || phase === 'flash'
        ? `${name} is evolving.`
        : phase === 'done'
          ? `${name} evolved into a ${intoName}.`
          : phase === 'stopping'
            ? `${name} settles down.`
            : `${name} is still a ${fromName}. It'll want to evolve again after its next level.`

  return (
    <div className="absolute inset-0 z-20" role="dialog" aria-label={`${name} is evolving`}>
      <canvas ref={cv} className="absolute inset-0 h-full w-full" />
      {(phase === 'intro' || phase === 'morph') && (
        <button
          type="button"
          onClick={stop}
          className="absolute top-[4%] right-[3%] rounded-[0.3em] bg-black/55 px-[0.7em] py-[0.2em] font-display text-[0.8em] text-white/90 hover:bg-black/75"
        >
          NOT NOW (B)
        </button>
      )}
      <GBox className="absolute inset-x-[2%] bottom-[3%] min-h-[20%] px-[0.9em] pt-[0.55em] pb-[0.5em]" label="Evolving">
        <button
          type="button"
          className="block h-full w-full cursor-default text-left"
          onClick={() => (phase === 'done' || phase === 'stopped' ? onClose() : undefined)}
        >
          <span className="block text-[1.02em] leading-snug" aria-live="polite">
            {words}
          </span>
          {(phase === 'done' || phase === 'stopped') && (
            <span className="absolute right-[0.7em] bottom-[0.35em] animate-pulse font-display text-accent motion-reduce:animate-none">▼</span>
          )}
        </button>
      </GBox>
    </div>
  )
}
