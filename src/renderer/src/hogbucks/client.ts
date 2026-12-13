// The page's Hogbucks calls, over the community channel (src/cloud/hogbucks.ts
// does the work, in main on the Mac and in the page on the web and iPhone).
import type { DareResult, EarnResult, HogbucksCard, HogbucksMe, LedgerRow, MyDare, PaidRef, SendResult, WaitingRoast } from '@cloud/hogbucks'
import type { Flair } from '@core/hogbucks/flair'
import type { DareMode } from '@core/hogbucks/tray'
import type { Owned } from '@core/hogbucks/shop'
import type { MyBoard, Showcase, SillyRoad } from '@core/hogbucks/silly'
import type { CommunityOp } from '@shared/ipc/contract'
import { bridge } from '../platform/bridge'

/** One Hogbucks op over the community channel; throws the cloud's words. */
export async function call<T>(op: CommunityOp): Promise<T> {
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
  prices: () => call<{ item: string; price: number | null }[]>({ op: 'hogbucksPrices' }),
  owned: () => call<Owned[]>({ op: 'hogbucksOwned' }),
  buy: (item: string, key: string) => call<{ price: number; balance: number }>({ op: 'hogbucksBuy', item, key }),
  use: (item: string, key: string) => call<boolean>({ op: 'hogbucksUse', item, key }),
  burn: (amount: number, key: string) => call<{ balance: number }>({ op: 'hogbucksBurn', amount, key }),
  send: (rider: string, item: string, amount: number | null, key: string) => call<SendResult>({ op: 'hogbucksSend', rider, item, amount, key }),
  watchMode: (mode: DareMode) => call<void>({ op: 'hogbucksWatchMode', mode }),
  shaveBlocked: () => call<boolean>({ op: 'hogbucksShaveBlocked' }),
  myFlair: () => call<Flair>({ op: 'hogbucksMyFlair' }),
  wear: (slot: 'title' | 'frame' | 'wave', item: string | null) => call<Flair>({ op: 'hogbucksWear', slot, item }),
  bribe: (what: string, coach: string | null, key: string) => call<{ paid: number; balance: number; crews: number }>({ op: 'hogbucksBribe', what, coach, key }),
  roast: (friend: string, coach: string | null, line: number, key: string) => call<{ paid: number; balance: number }>({ op: 'hogbucksRoast', friend, coach, line, key }),
  roastsWaiting: () => call<WaitingRoast[]>({ op: 'hogbucksRoastsWaiting' }),
  roastPlayed: (id: string) => call<boolean>({ op: 'hogbucksRoastPlayed', id }),
  roastMode: (mode: DareMode) => call<void>({ op: 'hogbucksRoastMode', mode }),
  roastsBack: () => call<number>({ op: 'hogbucksRoastsBack' }),
  sillyRoad: () => call<SillyRoad>({ op: 'hogbucksSillyRoad' }),
  showcase: (userId: string) => call<Showcase | null>({ op: 'hogbucksShowcase', userId }),
  nameSet: (kind: 'star' | 'hill', name: string, course: string | null, climb: string | null) => call<void>({ op: 'hogbucksNameSet', kind, name, course, climb }),
  statueSet: (course: string, atM: number) => call<void>({ op: 'hogbucksStatueSet', course, atM: Math.round(atM) }),
  boardBuy: (friend: string, words: string, key: string) => call<{ id: string; until: number | null; balance: number }>({ op: 'hogbucksBoardBuy', friend, words, key }),
  boardDown: (id: string) => call<boolean>({ op: 'hogbucksBoardDown', id }),
  boardsMine: () => call<MyBoard[]>({ op: 'hogbucksBoardsMine' }),
  dare: (rider: string, item: string, double: boolean, stake: number, key: string) => call<DareResult>({ op: 'hogbucksDare', rider, item, double, stake, key }),
  storm: (rider: string, amount: number, key: string) => call<{ id: string; pooled: number; full: boolean }>({ op: 'hogbucksStorm', rider, amount, key }),
  dareGate: (open: boolean, shield: boolean, budget: number, offer: readonly string[]) => call<void>({ op: 'hogbucksDareGate', open, shield, budget, offer: [...offer] }),
  dareStart: (id: string) => call<number | 'busy' | null>({ op: 'hogbucksDareStart', id }),
  dareResult: (id: string, result: string) => call<{ status: string; won: number; capped: boolean }>({ op: 'hogbucksDareResult', id, result }),
  daresMine: (since: number) => call<MyDare[]>({ op: 'hogbucksDaresMine', since }),
  dareWire: () => call<boolean>({ op: 'hogbucksDareWire' }),
}
