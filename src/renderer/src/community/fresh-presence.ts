// While a page showing friends' presence is open (the Friends tab, a profile, a
// crew's board), their stamps are read every minute rather than only with the
// friends list after each sync, so "On CrankHog" comes and goes as it happens.
import { useEffect } from 'react'
import { windowShown } from '../stores/window-shown'
import { refreshFriendsNow } from './runtime'

const EVERY_MS = 60_000

let watching = 0
let timer: ReturnType<typeof setInterval> | null = null

export function useFreshPresence(): void {
  useEffect(() => {
    watching += 1
    if (watching === 1) {
      void refreshFriendsNow()
      timer = setInterval(() => {
        if (windowShown() && !(typeof document !== 'undefined' && document.hidden)) void refreshFriendsNow()
      }, EVERY_MS)
    }
    return () => {
      watching -= 1
      if (watching === 0 && timer) {
        clearInterval(timer)
        timer = null
      }
    }
  }, [])
}

/** useFreshPresence for a part of a page that's only sometimes there (a crew's Board tab). */
export function FreshPresence(): null {
  useFreshPresence()
  return null
}
