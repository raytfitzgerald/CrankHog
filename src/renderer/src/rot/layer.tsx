// The secret mode itself, fetched only once it's turned on (`./start`): the page's class for the styles, the labels
// rewritten, and its own React root over the app with everything else. The way out plays the frat lord's entrance,
// then puts every label back and takes it all away.
import { StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { startRelabel, stopRelabel } from './relabel'
import { RotLayer, type Phase } from './RotLayer'
import { hush } from './sfx'
import './rot.css'

/** How long the entrance and the way out hold the screen. */
export const STAGE_MS = 2600

let root: Root | null = null
let host: HTMLDivElement | null = null
let leaving: ReturnType<typeof setTimeout> | null = null

function render(phase: Phase): void {
  if (!host) {
    host = document.createElement('div')
    host.id = 'rot-host'
    document.body.appendChild(host)
    root = createRoot(host)
  }
  root!.render(
    <StrictMode>
      <RotLayer phase={phase} />
    </StrictMode>,
  )
}

export function enter(entrance: boolean): void {
  if (leaving) clearTimeout(leaving)
  leaving = null
  document.documentElement.classList.add('rot')
  startRelabel()
  render(entrance ? 'enter' : 'on')
}

export function exit(): void {
  if (!host) return
  render('exit')
  leaving = setTimeout(() => {
    leaving = null
    hush()
    root?.unmount()
    host?.remove()
    root = null
    host = null
    stopRelabel()
    document.documentElement.classList.remove('rot', 'rot-roll', 'rot-shake', 'rot-flip')
  }, STAGE_MS)
}
