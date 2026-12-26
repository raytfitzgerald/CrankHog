// Hoggeymon items from the page (core/battles/items.ts): how many the rider has, and spending one, bought first when
// they have none (the same Hogbucks and the same database as the Trough and the Hog ball).
import { shopItem } from '@core/hogbucks/shop'
import { buyItem, tapKey, useItem as spendUse } from '../hogbucks/shop'
import { useHogbucks } from '../hogbucks/store'
import { track } from '../usage/track'

/** Uses of `item` the rider has. */
export const useItemCount = (item: string): number => useHogbucks((s) => s.owned.find((o) => o.item === item)?.uses ?? 0)

/** What an item costs, for the words: the database's price where it has it, else the catalogue's. */
export const usePriceOf = (item: string): number => useHogbucks((s) => s.prices?.get(item) ?? shopItem(item)?.price ?? 0)

/**
 * Spends one `item`, buying one first when the rider has none (`have`), and counts it on the admin page with where it
 * was used. Throws the database's words when it won't.
 */
export async function spendItem(item: string, have: number, where: string): Promise<void> {
  if (have <= 0)
    await buyItem(item, tapKey()).catch((e: unknown) => {
      // the shop's "30 to go" says what's short: in a fight, say it's Hogbucks
      const short = e instanceof Error ? /^([\d,]+) to go\.?$/.exec(e.message.trim()) : null
      throw short ? new Error(`${short[1]} more Hogbucks to go.`) : e
    })
  if (!(await spendUse(item, tapKey()))) throw new Error('That didn’t go through. Nothing was spent.')
  track('battles.item', { item, where, bought: have <= 0 })
}
