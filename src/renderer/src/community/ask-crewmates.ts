// Asking crew-mates to be friends with one tap (ask_crewmate, *_crew_friends.sql),
// for the crew page and the Friends tab (features/community/CrewmateFriends.tsx).
import { useState } from 'react'
import { askedWords, type AddFriendResult, type FriendOffer } from '@core/community/crewmates'
import { community } from './client'
import { refreshCommunity } from './runtime'

export interface Mate {
  userId: string
  name: string
  photo: string | null
}

export interface AskCrewmates {
  busy: boolean
  /** How the last ask went, in words; null before one. */
  said: string | null
  ask: (offers: readonly FriendOffer<Mate>[]) => Promise<void>
}

/** Asks crew-mates one at a time (saying yes to any who asked first), then refreshes the friends list. */
export function useAskCrewmates(after?: () => void): AskCrewmates {
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<string | null>(null)
  const ask = async (offers: readonly FriendOffer<Mate>[]) => {
    if (offers.length === 0) return
    setBusy(true)
    setSaid(null)
    const results: { name: string; result: AddFriendResult }[] = []
    try {
      // ask_crewmate says yes to one who had already asked, so incoming and new go the same way
      for (const o of offers) results.push({ name: o.mate.name, result: await community.askCrewmate(o.mate.userId) })
      setSaid(askedWords(results))
    } catch (e) {
      setSaid([askedWords(results), e instanceof Error ? e.message : String(e)].filter(Boolean).join(' '))
    } finally {
      await refreshCommunity().catch(() => undefined)
      after?.()
      setBusy(false)
    }
  }
  return { busy, said, ask }
}

