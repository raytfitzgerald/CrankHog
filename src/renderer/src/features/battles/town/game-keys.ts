// The town's keys: arrows (or WASD) to move, A (Enter, Space, Z) and B (Esc, X, B), M for the menu, and the on-screen
// pad's presses the same. Only the box on top hears them. The A key itself walks left (WASD), so it isn't A; the hints
// name the keys that work on a computer, and A and B only where the pad has those buttons (`keyHint`).
import { useEffect, useId, useLayoutEffect, useRef } from 'react'

/** pageup and pagedown are for screens that scroll (a Hoggeymon's card); everything else ignores them. */
export type GameKey = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start' | 'pageup' | 'pagedown'

const KEY_OF: Record<string, GameKey> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
  W: 'up',
  S: 'down',
  A: 'left',
  D: 'right',
  Enter: 'a',
  ' ': 'a',
  z: 'a',
  Z: 'a',
  Escape: 'b',
  x: 'b',
  X: 'b',
  b: 'b',
  B: 'b',
  Backspace: 'b',
  m: 'start',
  M: 'start',
  PageUp: 'pageup',
  PageDown: 'pagedown',
}

/** The on-screen pad, with its A and B buttons, shows on screens you touch (TownPage's Pad). */
export const hasPad = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches

/**
 * A line of key hints in the words of the device in use (Ray, 25 December 2026: "A and B dont work" on the Mac):
 * where there's no pad, A is Enter and B is Esc, the keys a computer has for them.
 */
export function keyHint(hint: string, pad = hasPad()): string {
  if (pad) return hint
  return hint
    .split(' · ')
    .map((part) => part.replace(/^A(?= )/, 'Enter').replace(/^B(?= |$)/, 'Esc'))
    .join(' · ')
}

/** Only the box on top hears the keys: a menu over the talk box takes them, the talk box under it waits. */
const stack: string[] = []
/** The on-screen pad's presses, for whichever box is on top. */
const padListeners = new Set<(k: GameKey) => void>()
export const pressPad = (k: GameKey): void => {
  for (const f of padListeners) f(k)
}

/** Whether one of the app's own dialogs (Radix, open) is up over the game. */
export const appDialogOpen = (): boolean =>
  typeof document !== 'undefined' && !!document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')

export function useGameKeys(active: boolean, onKey: (k: GameKey) => void): void {
  const id = useId()
  const handler = useRef(onKey)
  useLayoutEffect(() => {
    handler.current = onKey
  })
  useEffect(() => {
    if (!active) return
    stack.push(id)
    const top = () => stack[stack.length - 1] === id
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
        if (e.key !== 'Escape') return
      }
      // a button reached with Tab (data-own-keys) takes its own Enter and Space
      if (typeof t?.closest === 'function' && t.closest('[data-own-keys]') && (e.key === 'Enter' || e.key === ' ')) return
      const k = KEY_OF[e.key]
      if (!k || !top()) return
      // an app dialog over the game (the Community terms, say) has the keys: Enter there never picks a starter behind it
      if (appDialogOpen()) return
      e.preventDefault()
      if (e.repeat && (k === 'a' || k === 'b' || k === 'start')) return
      handler.current(k)
    }
    const pad = (k: GameKey) => {
      if (top() && !appDialogOpen()) handler.current(k)
    }
    window.addEventListener('keydown', down)
    padListeners.add(pad)
    return () => {
      window.removeEventListener('keydown', down)
      padListeners.delete(pad)
      const i = stack.lastIndexOf(id)
      if (i >= 0) stack.splice(i, 1)
    }
  }, [active, id])
}
