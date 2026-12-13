// The page's Hogbucks calls, over the community channel (src/cloud/hogbucks.ts
// does the work, in main on the Mac and in the page on the web and iPhone).
import type { EarnResult, HogbucksCard, HogbucksMe, LedgerRow, PaidRef } from '@cloud/hogbucks'
import type { CommunityOp } from '@shared/ipc/contract'
import { bridge } from '../platform/bridge'

async function call<T>(op: CommunityOp): Promise<T> {
  const r = await bridge().invoke('community', op)
  if (!r.ok) throw new Error(r.error ?? 'The cloud refused that.')
  return r.data as T
}

export const hogbucksCloud = {
  me: (feed = true) => call<HogbucksMe | null>({ op: 'hogbucksMe', feed }),
  ledger: (before?: number, limit?: number) => call<LedgerRow[]>({ op: 'hogbucksLedger', ...(before ? { before } : {}), ...(limit ? { limit } : {}) }),
  paidRefs: (since: number) => call<PaidRef[]>({ op: 'hogbucksPaidRefs', since }),
  earn: (kind: 'db:rides' | 'db:activities', key: string, zoneS: number[], basis: string, lthr: number) => call<EarnResult>({ op: 'hogbucksEarn', kind, key, zoneS, basis, lthr }),
  ftp: (key: string) => call<{ paid: number; from?: number; to?: number; reason?: string }>({ op: 'hogbucksFtp', key }),
  card: (userId: string) => call<HogbucksCard | null>({ op: 'hogbucksCard', userId }),
}
