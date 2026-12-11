// A field-level listener: every text box in the app reports what's typed into it, and two phrases flip the whole
// page into its other mode and back (`@core/rot/trigger`). Kept per device. The mode itself is fetched only when it's
// on (`./layer`), and never in the iPhone build. Password, key, code and number fields are never read. Whoever has
// been in finds the brainrot set on the Wardrobe and Clav among the coaches afterwards: going in adds the secret to the
// rider's found secrets, which sync like the Roman one.
import { onlyTheWord, rotWord, SETTLE_MS, type RotWord } from '@core/rot/trigger'
import { MOG_SECRET } from '@core/wardrobe'
import { isNative } from '../platform/native'
import { patchSettings, settingsStore } from '../stores/settings'
import { quietly } from '../app/stale-build'

const KEY = 'crankhog.rot'
const SKIP_TYPES = new Set(['password', 'email', 'number', 'tel', 'url', 'date', 'time', 'datetime-local', 'month', 'week', 'range', 'color', 'checkbox', 'radio', 'file', 'hidden'])

let on = false
let busy: Promise<void> = Promise.resolve()
let settle: ReturnType<typeof setTimeout> | null = null

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}
function write(v: boolean): void {
  try {
    if (v) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
  } catch {
    // a browser that won't store it just forgets on reload
  }
}

type Field = HTMLInputElement | HTMLTextAreaElement

/** A text box worth listening to, or null for anything secret, numeric or not a text box. */
function field(t: EventTarget | null): Field | null {
  if (t instanceof HTMLTextAreaElement) return t
  if (!(t instanceof HTMLInputElement)) return null
  if (SKIP_TYPES.has(t.type) || t.autocomplete === 'one-time-code' || t.inputMode === 'numeric') return null
  return t
}

/** Empties a field that held nothing but the phrase, the way React hears it. */
function empty(el: Field): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, '')
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function act(word: RotWord, el: Field | null): void {
  if (el && onlyTheWord(el.value)) setTimeout(() => empty(el), 0)
  setRot(word === 'on')
}

/** Keeps the secret with the rider's found ones, once. */
function remember(): void {
  const { secrets } = settingsStore.getState().wardrobe
  if (secrets.includes(MOG_SECRET)) return
  patchSettings({ wardrobe: { secrets: [...secrets, MOG_SECRET] } }).catch(() => undefined)
}

/** Turns the mode on or off, with its entrance or exit. */
export function setRot(next: boolean, entrance = true): void {
  if (next === on) return
  on = next
  write(next)
  if (next) remember()
  busy = busy
    .then(() => quietly(() => import('./layer')))
    .then((m) => (next ? m.enter(entrance) : m.exit()))
    .catch(() => undefined) // offline web app with the chunk not cached: nothing happens
}

export function startRot(): void {
  if (isNative()) return
  document.addEventListener(
    'input',
    (e) => {
      const el = field(e.target)
      if (!el) return
      if (settle) clearTimeout(settle)
      const word = rotWord(el.value, false)
      if (word) return act(word, el)
      if (rotWord(el.value, true)) settle = setTimeout(() => {
        const w = rotWord(el.value, true)
        if (w) act(w, el)
      }, SETTLE_MS)
    },
    true,
  )
  // Enter on a field holding only the phrase does nothing else: the coach never gets "mog", a search never runs it
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Enter') return
      const el = field(e.target)
      if (!el) return
      const word = rotWord(el.value, true)
      if (!word) return
      if (onlyTheWord(el.value)) {
        e.preventDefault()
        e.stopPropagation()
      }
      act(word, el)
    },
    true,
  )
  if (read()) setRot(true, false)
}
