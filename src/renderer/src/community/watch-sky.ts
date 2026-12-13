// The sky over a watched ride: who's on a cloud, what they last said, the
// emotes falling and the high fives. The rider's screen (watch-host.ts) and a
// watcher's (watch-view.ts) keep one each, and features/watch/WatchSky.tsx
// draws either.
import type { AvatarCard } from '@core/avatar/card'
import { BUBBLE_MS, shownCheer, type Emote } from '@core/community/watch'

export interface SkyWatcher {
  id: string
  name: string
  avatar: AvatarCard | null
}

/** A cheer over its watcher's cloud: the database's id for it, so it can be reported. */
export interface SkyCheer {
  id: string
  from: string
  text: string
  at: number
}

/** An emote falling out of a cloud. */
export interface SkyEmote {
  key: number
  from: string
  emote: Emote
  at: number
}

export interface SkyState {
  watchers: SkyWatcher[]
  cheers: SkyCheer[]
  emotes: SkyEmote[]
  /** A high five the rider gave, to whom and when. */
  highFive: { to: string; at: number } | null
}

export const EMPTY_SKY: SkyState = { watchers: [], cheers: [], emotes: [], highFive: null }

/** How long an emote takes to fall and fade, ms. */
export const EMOTE_MS = 2_400

let emoteKey = 0

/** The sky with a cheer or an emote added, and anything that's had its time gone. */
export function withCheer(s: SkyState, c: { id: string; from: string; body: string | null; emote: Emote | null }, now: number): SkyState {
  const cheers = s.cheers.filter((x) => now - x.at < BUBBLE_MS && (c.body === null || x.from !== c.from))
  const emotes = s.emotes.filter((x) => now - x.at < EMOTE_MS)
  if (c.body !== null) cheers.push({ id: c.id, from: c.from, text: shownCheer(c.body), at: now })
  if (c.emote !== null) emotes.push({ key: ++emoteKey, from: c.from, emote: c.emote, at: now })
  return { ...s, cheers, emotes }
}

/** The sky with what's had its time taken down (none of it changes otherwise). */
export function tidySky(s: SkyState, now: number): SkyState {
  const cheers = s.cheers.filter((x) => now - x.at < BUBBLE_MS)
  const emotes = s.emotes.filter((x) => now - x.at < EMOTE_MS)
  const highFive = s.highFive && now - s.highFive.at < 3_000 ? s.highFive : null
  return cheers.length === s.cheers.length && emotes.length === s.emotes.length && highFive === s.highFive ? s : { ...s, cheers, emotes, highFive }
}
