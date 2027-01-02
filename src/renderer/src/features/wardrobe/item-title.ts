import type { WardrobeItem } from '@core/wardrobe'

/** An item's name as it reads on its own: "Red jersey", "Aero helmet", "Steel classic bike". */
export function itemTitle(i: WardrobeItem): string {
  // one piece of a suit says which already, and a comma in it would read as two things in a list
  if (/^Summit suit, /.test(i.name)) return i.name.replace(', ', ' ')
  if (i.swatch) return `${i.name} ${i.slot === 'jersey' ? 'jersey' : 'bibs'}`
  if (i.slot === 'helmet' && !/helm/i.test(i.name)) return `${i.name} helmet`
  if (i.slot === 'jersey' && !/jersey|breastplate/i.test(i.name)) return `${i.name} jersey`
  if (i.slot === 'bike' && !/bike|chariot|snowmobile/i.test(i.name)) return `${i.name} bike`
  return i.name
}
