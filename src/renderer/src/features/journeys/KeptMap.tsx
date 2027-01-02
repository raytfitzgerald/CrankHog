import { createContext, lazy, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createStore, useStore, type StoreApi } from 'zustand'
import { FailsQuietly } from '../../ui/FailsQuietly'
import type { TileMapProps } from './TileMap'

const TileMap = lazy(() => import('./TileMap').then((m) => ({ default: m.TileMap })))

// One map for the ride screen's panel and the full window. Each asks for it
// with KeptMap; the map itself lives in an element of its own that moves to
// whichever asked last, so opening or closing the full window keeps the 3D
// view running rather than building it again from nothing.

type Asked = TileMapProps & {
  /** The map's code broke, or couldn't be fetched. */
  onCrash: () => void
}

interface Kept {
  props: StoreApi<{ asked: Asked | null }>
  host: HTMLElement
  /** Puts the map in `place`. Returns what gives it up again. */
  take(place: HTMLElement): () => void
  /** What the one who has it wants drawn. */
  ask(place: HTMLElement, asked: Asked): void
}

function keeper(): Kept {
  const host = document.createElement('div')
  host.style.width = '100%'
  host.style.height = '100%'
  const props = createStore(() => ({ asked: null as Asked | null }))
  let owner: HTMLElement | null = null
  return {
    props,
    host,
    take(place) {
      owner = place
      place.appendChild(host)
      return () => {
        if (owner !== place) return
        owner = null
        // the panel and the full window change places in one go: only with nobody asking does the map go
        queueMicrotask(() => {
          if (owner === null) props.setState({ asked: null })
        })
      }
    },
    ask(place, asked) {
      if (owner === place) props.setState({ asked })
    },
  }
}

const KeptContext = createContext<Kept | null>(null)

function Shown({ asked }: { asked: Asked }) {
  const { onCrash, ...map } = asked
  return (
    <FailsQuietly onFail={onCrash}>
      <Suspense fallback={<div className={map.fill ? 'size-full bg-panel-2' : 'w-full rounded-xl bg-panel-2'} style={map.fill ? undefined : { height: map.height }} />}>
        <TileMap {...map} />
      </Suspense>
    </FailsQuietly>
  )
}

/** Keeps the map for whichever KeptMap inside it is up. */
export function KeepsMap({ children }: { children: ReactNode }) {
  const [kept] = useState(keeper)
  return (
    <KeptContext.Provider value={kept}>
      {children}
      <KeptOne kept={kept} />
    </KeptContext.Provider>
  )
}

function KeptOne({ kept }: { kept: Kept }) {
  const asked = useStore(kept.props, (s) => s.asked)
  // after a crash the next to ask gets a fresh one
  const [crashes, setCrashes] = useState(0)
  if (!asked) return null
  const onCrash = () => {
    asked.onCrash()
    setCrashes((n) => n + 1)
  }
  return createPortal(<Shown key={crashes} asked={{ ...asked, onCrash }} />, kept.host)
}

/** The ride's map or 3D view, here: the one already running where there is one. */
export function KeptMap(props: Asked) {
  const kept = useContext(KeptContext)
  return kept ? <Slot kept={kept} asked={props} /> : <Shown asked={props} />
}

function Slot({ kept, asked }: { kept: Kept; asked: Asked }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => (ref.current ? kept.take(ref.current) : undefined), [kept])
  useEffect(() => {
    if (ref.current) kept.ask(ref.current, asked)
  })
  return <div ref={ref} className={asked.fill ? 'size-full' : 'w-full'} />
}
