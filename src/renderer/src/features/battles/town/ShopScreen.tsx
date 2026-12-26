// A town's shop (Ray, 25 Dec 2026: "You can have the buyable trough items in the shops too"): the Hoggeymon items
// first, then everything the Trough sells for a set price, at the Trough's prices from the same piggy bank. Buying here
// is buying in the Trough (hogbucks/shop.ts buyItem), so what's bought shows up there and in the Locker too.
import { useEffect, useState } from 'react'
import { buyProblem, owns, SHOP, shopShows, type ShopItem } from '@core/hogbucks/shop'
import { BAIT, FEED_BAG, GEL, SHAKE } from '@core/battles/items'
import { buyItem, refreshShop, tapKey } from '../../../hogbucks/shop'
import { useHogbucks } from '../../../hogbucks/store'
import { isNative } from '../../../platform/native'
import { track } from '../../../usage/track'
import { useNow } from '../../../ui/useNow'
import { GBox, MenuList, Panel } from './game-ui'
import { errorWords } from '../bout-rows'

/** What the shop sells for the Hoggeymon, in this order. */
const HOGGEYMON_ITEMS = ['hog-ball', SHAKE, FEED_BAG, GEL, BAIT]

/** The Trough's items a town shop sells too: a set price, nothing secret, never the burn pile. */
export function townShopItems(phone: boolean): { hoggeymon: ShopItem[]; trough: ShopItem[] } {
  const sold = SHOP.filter((i) => i.price !== null && i.kind !== 'burn' && !i.secret && shopShows(i, { phone, secrets: [] }))
  const hoggeymon = HOGGEYMON_ITEMS.flatMap((id) => sold.filter((i) => i.id === id))
  return { hoggeymon, trough: sold.filter((i) => !HOGGEYMON_ITEMS.includes(i.id)) }
}

export function ShopScreen({ town, keeper, onBack }: { town: string; keeper: string; onBack: () => void }) {
  const balance = useHogbucks((s) => s.me?.balance ?? null)
  const owed = useHogbucks((s) => s.me?.owed ?? 0)
  const owned = useHogbucks((s) => s.owned)
  const prices = useHogbucks((s) => s.prices)
  const now = useNow(60_000)
  const [asking, setAsking] = useState<ShopItem | null>(null)
  const [said, setSaid] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    track('battles.shop', { town })
    void refreshShop().catch(() => undefined)
  }, [town])
  const { hoggeymon, trough } = townShopItems(isNative())
  const priceOf = (i: ShopItem) => prices?.get(i.id) ?? i.price
  const row = (i: ShopItem) => {
    const o = owned.find((x) => x.item === i.id)
    const have = i.kind === 'use' ? (o?.uses ?? 0) : null
    const mine = i.kind !== 'use' && owns(owned, i.id, now)
    return {
      key: i.id,
      label: i.name,
      hint: `${i.blurb}${have ? ` You have ${have}.` : ''}`,
      right: mine ? 'Yours' : `${(priceOf(i) ?? 0).toLocaleString('en-US')} HB`,
      disabled: mine && (i.kind === 'wear' || i.kind === 'keep'),
    }
  }
  const items = [...hoggeymon, ...trough]
  const rows = [
    ...hoggeymon.map(row),
    ...(trough.length ? [{ key: 'trough', label: 'From the Trough', hint: 'Things for you, your road and your coach', disabled: true }] : []),
    ...trough.map(row),
  ]
  const pickRow = (i: number) => {
    const key = rows[i]?.key
    const item = items.find((x) => x.id === key)
    if (item) {
      setSaid(null)
      setAsking(item)
    }
  }
  const problem = asking && balance !== null ? buyProblem(asking, priceOf(asking), balance, owned, now, owed) : null
  const buy = async (item: ShopItem) => {
    setBusy(true)
    try {
      await buyItem(item.id, tapKey())
      setSaid(item.kind === 'use' ? `${item.name}: one more in your bag.` : `${item.name} is yours.`)
    } catch (e) {
      setSaid(errorWords(e, 'That didn’t go through. Nothing was spent.'))
    } finally {
      setBusy(false)
      setAsking(null)
    }
  }
  return (
    <Panel
      title={`${keeper}’s shop`}
      right={balance === null ? 'Sign in to shop' : `${balance.toLocaleString('en-US')} Hogbucks`}
      onBack={onBack}
      hint="↑ ↓ choose · A buy · B back"
    >
      <div className="flex h-full min-h-0 flex-col gap-[0.4em]">
        {said && (
          <p className="text-[0.75em]" role="status">
            {said}
          </p>
        )}
        <MenuList label="For sale" items={rows} active={!asking} onPick={pickRow} onBack={onBack} className="min-h-0 flex-1 overflow-y-auto" />
      </div>
      {asking && (
        <GBox className="absolute right-[4%] bottom-[12%] w-[44%] px-[0.6em] py-[0.4em]" label={asking.name}>
          <span className="block font-display text-[0.9em]">
            {asking.name} · {(priceOf(asking) ?? 0).toLocaleString('en-US')} Hogbucks
          </span>
          <span className="mb-[0.3em] block text-[0.65em] text-ink-dim">
            {balance === null ? 'Sign in to CrankHog to spend Hogbucks.' : (problem ?? asking.blurb)}
          </span>
          <MenuList
            items={[
              { key: 'buy', label: busy ? 'Buying…' : 'Buy it', disabled: busy || balance === null || !!problem },
              { key: 'no', label: 'Not now' },
            ]}
            onPick={(i) => (i === 0 ? void buy(asking) : setAsking(null))}
            onBack={() => setAsking(null)}
          />
        </GBox>
      )}
    </Panel>
  )
}
