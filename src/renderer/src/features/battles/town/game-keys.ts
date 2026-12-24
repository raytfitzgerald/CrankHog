// The town's keys: arrows (or WASD) to move, A (Enter, Space, Z) and B (Esc, X), M for the menu, and the on-screen pad's
// presses the same. Only the box on top hears them.
import { useEffect, useId, useLayoutEffect, useRef } from 'react'

export type GameKey = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start'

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
  Backspace: 'b',
  m: 'start',
  M: 'start',
}

/** Only the box on top hears the keys: a menu over the talk box takes them, the talk box under it waits. */
const stack: string[] = []
/** The on-screen pad's presses, for whichever box is on top. */
const padListeners = new Set<(k: GameKey) => void>()
export const pressPad = (k: GameKey): void => {
  for (const f of padListeners) f(k)
}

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
      const k = KEY_OF[e.key]
      if (!k || !top()) return
      e.preventDefault()
      if (e.repeat && (k === 'a' || k === 'b' || k === 'start')) return
      handler.current(k)
    }
    const pad = (k: GameKey) => {
      if (top()) handler.current(k)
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
