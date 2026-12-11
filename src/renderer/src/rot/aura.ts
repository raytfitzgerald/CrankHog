// The rider's aura in the secret mode: won and lost by clicks, quiz answers and corner hits, kept on this device.
import { useSyncExternalStore } from 'react'

const KEY = 'crankhog.rot.aura'
const listeners = new Set<() => void>()
let aura = (() => {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
})()

export function addAura(n: number): void {
  aura += n
  try {
    localStorage.setItem(KEY, String(aura))
  } catch {
    // forgotten on reload, then
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useAura(): number {
  return useSyncExternalStore(subscribe, () => aura)
}
