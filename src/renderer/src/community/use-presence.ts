// A friend's presence (core/community/presence.ts) from their latest stamps in friends_now.
import { presenceOf, type Presence } from '@core/community/presence'
import { useNow } from '../ui/useNow'
import { useCommunity } from './runtime'

/** Riding, on CrankHog, or when they last were; null for anyone who isn't a friend, or with nothing to say. */
export function usePresence(userId: string, ridingAt?: number | null): Presence | null {
  const live = useCommunity((s) => s.now.find((n) => n.userId === userId))
  const now = useNow(30_000)
  return presenceOf(ridingAt ?? live?.ridingAt ?? null, live?.seenAt ?? null, now)
}
