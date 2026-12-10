import { EARLY_COLOURS } from './colours'
import { ACCENT, type LookOf, type Slot } from './look'
import type { Unlock } from './unlock'

// Everything there is to wear. Free items first in each slot; the first free
// one is today's look. The Roman set (one piece per helmet, jersey, pants and
// bike) is behind the one secret and stays unlisted until it's found. The
// plainer things come in the first weeks; the loud ones (gold, chrome, flames,
// a propeller) take months of riding or something hard done once.

export interface WardrobeItem<S extends Slot = Slot> {
  /** `<slot>.<name>`; kept forever once shipped, because outfits store it. */
  id: string
  slot: S
  name: string
  look: LookOf<S>
  unlock: Unlock
  /** One of the early plain colours, shown as a swatch rather than a card. */
  swatch?: true
}

type AnyItem = { [S in Slot]: WardrobeItem<S> }[Slot]

const FREE: Unlock = { kind: 'free' }
const SPQR: Unlock = { kind: 'secret', id: 'spqr' }
const BRONZE = '#b8862b'
const ROMAN_RED = '#a8212b'
const GOLD = '#d4a72c'
const CHROME = '#c9ccd1'
const achievement = (...ids: string[]): Unlock => ({ kind: 'achievement', ids })

const item = <S extends Slot>(slot: S, name: string, label: string, look: LookOf<S>, unlock: Unlock): WardrobeItem<S> => ({
  id: `${slot}.${name}`,
  slot,
  name: label,
  look,
  unlock,
})

const helmets: WardrobeItem<'helmet'>[] = [
  // the Pixel Road rider's own helmet: white with a côte d'azur stripe
  item('helmet', 'road-white', 'Road, white', { shape: 'road', shell: '#f2f6fb', trim: '#77c3ff' }, FREE),
  item('helmet', 'road-black', 'Road, black', { shape: 'road', shell: '#1b1d22', trim: '#f3f3f0' }, FREE),
  item('helmet', 'aero', 'Aero', { shape: 'aero', shell: '#e8e8e4', trim: '#2456c9' }, { kind: 'hours', hours: 100 }),
  item('helmet', 'leather', 'Leather hairnet', { shape: 'leather', shell: '#6b3f22', trim: '#2a1a10' }, { kind: 'achievement', ids: ['ftp-test'] }),
  item('helmet', 'climber', "Climber's dots", { shape: 'road', shell: '#f5f3ec', trim: '#d7263d', dots: true }, { kind: 'month-goal', goal: 'climb' }),
  item('helmet', 'visor', 'Track visor', { shape: 'visor', shell: '#1b1d22', trim: '#3a8fd6' }, { kind: 'achievement', ids: ['wkg-4'] }),
  item('helmet', 'road-red', 'Road, red', { shape: 'road', shell: '#d7263d', trim: '#f2f2ee' }, { kind: 'rides', count: 5 }),
  item('helmet', 'road-yellow', 'Road, yellow', { shape: 'road', shell: '#f2c230', trim: '#1b1d22' }, { kind: 'hours', hours: 15 }),
  // a cotton cap, the peak flipped up, a red band round it
  item('helmet', 'cap', 'Cotton cap', { shape: 'cap', shell: '#f2f2ee', trim: '#d7263d' }, { kind: 'rides', count: 25 }),
  item('helmet', 'cap-navy', 'Cotton cap, navy', { shape: 'cap', shell: '#1b2a4a', trim: '#f2c230' }, achievement('week-5')),
  item('helmet', 'trail', 'Trail', { shape: 'mtb', shell: '#5d6232', trim: '#ec7a1c' }, { kind: 'distance', km: 1500 }),
  item('helmet', 'propeller', 'Propeller cap', { shape: 'propeller', shell: '#2456c9', trim: '#f2c230', crest: '#d7263d' }, achievement('sprint-1000')),
  item('helmet', 'aero-gold', 'Aero, gold', { shape: 'aero', shell: GOLD, trim: '#1b1d22' }, { kind: 'hours', hours: 250 }),
  item('helmet', 'visor-gold', 'Track visor, gold', { shape: 'visor', shell: '#1b1d22', trim: GOLD }, achievement('wkg-4.5')),
  item('helmet', 'chrome', 'Chrome', { shape: 'road', shell: CHROME, trim: '#3a3d44' }, { kind: 'rides', count: 250 }),
  // a full-face bronze helm with an eye slot and nose guard, and a tall plume front to back
  item('helmet', 'crested', 'Centurion helm', { shape: 'crested', shell: BRONZE, trim: '#7a5a1e', crest: ROMAN_RED }, SPQR),
]

const jerseys: WardrobeItem<'jersey'>[] = [
  item('jersey', 'plain', 'Plain', { pattern: 'plain', base: ACCENT, trim: [] }, FREE),
  item('jersey', 'band', 'Club band', { pattern: 'band', base: '#f2f2ee', trim: [ACCENT] }, FREE),
  item('jersey', 'hoops', 'Hoops', { pattern: 'hoops', base: '#1b2a4a', trim: ['#f2c230'] }, { kind: 'distance', km: 1000 }),
  item('jersey', 'sash', 'Sash', { pattern: 'sash', base: '#f2f2ee', trim: ['#d7263d'] }, { kind: 'rides', count: 100 }),
  item('jersey', 'dots', 'Polka dot', { pattern: 'dots', base: '#f5f3ec', trim: ['#d7263d'] }, { kind: 'month-goal', goal: 'climb' }),
  // the velodrome's four lines, top to bottom: stayers', sprinters', measurement, côte d'azur
  item('jersey', 'lanes', 'Track lines', { pattern: 'lanes', base: '#f2f2ee', trim: ['#1e59cd', '#e0383b', '#13213c', '#77c3ff'] }, { kind: 'month-goal', goal: 'time' }),
  item('jersey', 'stripes', 'Pinstripes', { pattern: 'stripes', base: '#f2f2ee', trim: ['#1b2a4a'] }, { kind: 'rides', count: 20 }),
  item('jersey', 'chevron', 'Chevron', { pattern: 'chevron', base: '#1b1d22', trim: ['#f2c230'] }, { kind: 'hours', hours: 30 }),
  item('jersey', 'halves', 'Halves', { pattern: 'halves', base: '#d7263d', trim: ['#f2f2ee'] }, { kind: 'distance', km: 750 }),
  item('jersey', 'hoops-green', 'Hoops, green', { pattern: 'hoops', base: '#1d6b3f', trim: ['#f2f2ee'] }, { kind: 'rides', count: 50 }),
  // gold stars on the night sky
  item('jersey', 'starry', 'Starry night', { pattern: 'dots', base: '#13213c', trim: ['#f2c230'] }, achievement('night-owl')),
  item('jersey', 'sunrise', 'Sunrise fade', { pattern: 'fade', base: '#6b3fb3', trim: ['#ec7a1c'] }, achievement('early-bird')),
  item('jersey', 'ocean', 'Ocean fade', { pattern: 'fade', base: '#1b2a4a', trim: ['#4fb3d9'] }, { kind: 'distance', km: 2000 }),
  item('jersey', 'sunset-lines', 'Sunset lines', { pattern: 'lanes', base: '#1b1d22', trim: ['#f2c230', '#ec7a1c', '#d7263d', '#6b3fb3'] }, achievement('tss-100')),
  item('jersey', 'checker', 'Chequered', { pattern: 'checker', base: '#f2f2ee', trim: ['#1b1d22'] }, { kind: 'journeys', count: 5 }),
  item('jersey', 'flames', 'Flames', { pattern: 'flames', base: '#1b1d22', trim: ['#d7263d', '#f2c230'] }, achievement('kj-1000')),
  item('jersey', 'gold', 'Gold', { pattern: 'band', base: GOLD, trim: ['#1b1d22'] }, { kind: 'distance', km: 10_000 }),
  // trims: the sculpting's shadow, then its shine
  item('jersey', 'cuirass', 'Breastplate and cape', { pattern: 'cuirass', base: BRONZE, trim: ['#7a5a1e', '#e8c374'], cape: ROMAN_RED }, SPQR),
]

const pants: WardrobeItem<'pants'>[] = [
  item('pants', 'bibs-black', 'Bibs, black', { pattern: 'bibs', base: '#17191e', trim: '#17191e', socks: '#f1f1ee' }, FREE),
  item('pants', 'bibs-navy', 'Bibs, navy', { pattern: 'bibs', base: '#2e3a5c', trim: '#2e3a5c', socks: '#f1f1ee' }, FREE),
  item('pants', 'panel', 'Side panel', { pattern: 'panel', base: '#17191e', trim: '#d7263d', socks: '#f1f1ee' }, { kind: 'hours', hours: 50 }),
  item('pants', 'tights', 'Tights', { pattern: 'tights', base: '#17191e', trim: '#3a3d44', socks: '#17191e' }, { kind: 'distance', km: 2500 }),
  item('pants', 'knickers', 'Knickers and argyles', { pattern: 'knickers', base: '#6b4a2e', trim: '#d7263d', socks: '#1f9d55' }, { kind: 'achievement', ids: ['early-bird', 'night-owl'] }),
  item('pants', 'warmers', 'Knee warmers', { pattern: 'warmers', base: '#17191e', trim: '#17191e', socks: '#f1f1ee' }, { kind: 'solo', id: 'streak-7' }),
  item('pants', 'panel-blue', 'Side panel, blue', { pattern: 'panel', base: '#17191e', trim: '#2456c9', socks: '#f1f1ee' }, { kind: 'hours', hours: 25 }),
  item('pants', 'jeans', 'Rolled jeans', { pattern: 'jeans', base: '#2e4a7a', trim: '#9fb4d0', socks: '#d7263d' }, achievement('week-3')),
  item('pants', 'trail', 'Trail shorts', { pattern: 'baggies', base: '#5d6232', trim: '#3a3d44', socks: '#1b1d22' }, { kind: 'distance', km: 1500 }),
  item('pants', 'tweed', 'Tweed knickers', { pattern: 'knickers', base: '#6e6a60', trim: '#d7263d', socks: '#1f9d55' }, { kind: 'distance', km: 3000 }),
  item('pants', 'panel-gold', 'Side panel, gold', { pattern: 'panel', base: '#17191e', trim: GOLD, socks: '#f1f1ee' }, { kind: 'hours', hours: 150 }),
  item('pants', 'tights-navy', 'Tights, navy', { pattern: 'tights', base: '#1b2a4a', trim: '#3a3d44', socks: '#1b2a4a' }, { kind: 'distance', km: 4000 }),
  // a red tunic under bronze shin guards, and leather sandal straps
  item('pants', 'greaves', 'Leg armour', { pattern: 'greaves', base: ROMAN_RED, trim: BRONZE, socks: '#6b3f22' }, SPQR),
]

const bikes: WardrobeItem<'bike'>[] = [
  item('bike', 'road', 'Road', { frame: 'road', colour: '#dfe5ee', trim: '#9aa6b8', wheels: 'spoked' }, FREE),
  item('bike', 'steel', 'Steel classic', { frame: 'steel', colour: '#2a5a8c', trim: '#c9ccd1', wheels: 'spoked' }, FREE),
  item('bike', 'aero', 'Aero', { frame: 'aero', colour: '#1b1d22', trim: '#d7263d', wheels: 'deep' }, { kind: 'distance', km: 5000 }),
  item('bike', 'track', 'Track', { frame: 'track', colour: '#f2f2ee', trim: '#1b1d22', wheels: 'deep' }, { kind: 'solo', id: 'journey' }),
  item('bike', 'tt', 'Time trial', { frame: 'tt', colour: '#1b1d22', trim: '#f2c230', wheels: 'disc' }, { kind: 'solo', id: 'workout-2h' }),
  item('bike', 'gravel', 'Gravel', { frame: 'gravel', colour: '#5d6232', trim: '#c9a227', wheels: 'spoked' }, { kind: 'solo', id: 'climb-2000' }),
  item('bike', 'road-red', 'Road, red', { frame: 'road', colour: '#d7263d', trim: '#f2f2ee', wheels: 'spoked' }, { kind: 'rides', count: 15 }),
  item('bike', 'steel-green', 'Steel, racing green', { frame: 'steel', colour: '#1d6b3f', trim: GOLD, wheels: 'spoked' }, { kind: 'hours', hours: 40 }),
  item('bike', 'aero-white', 'Aero, white', { frame: 'aero', colour: '#f2f2ee', trim: '#2456c9', wheels: 'deep' }, achievement('wkg-3.5')),
  item('bike', 'mtb', 'Mountain bike', { frame: 'mtb', colour: '#ec7a1c', trim: '#1b1d22', wheels: 'spoked' }, { kind: 'climb', m: 10_000 }),
  item('bike', 'track-gold', 'Track, gold', { frame: 'track', colour: GOLD, trim: '#1b1d22', wheels: 'deep' }, { kind: 'journeys', count: 10 }),
  item('bike', 'chrome', 'Chrome', { frame: 'road', colour: CHROME, trim: '#1b1d22', wheels: 'deep' }, { kind: 'distance', km: 20_000 }),
  item('bike', 'chariot', 'War chariot', { frame: 'chariot', colour: '#3a2414', trim: BRONZE, wheels: 'spoked', spokes: ROMAN_RED }, SPQR),
]

const eyewear: WardrobeItem<'eyewear'>[] = [
  item('eyewear', 'none', 'None', { shape: 'none', frame: '#1b1d22', lens: '#1b1d22' }, FREE),
  item('eyewear', 'classic', 'Classic shades', { shape: 'wrap', frame: '#1b1d22', lens: '#2a2f3c' }, { kind: 'rides', count: 2 }),
  item('eyewear', 'mirror-blue', 'Mirrored, blue', { shape: 'wrap', frame: '#f2f2ee', lens: '#3a8fd6' }, { kind: 'hours', hours: 20 }),
  item('eyewear', 'round', 'Round specs', { shape: 'round', frame: '#6b3f22', lens: '#cfe0ec' }, achievement('workout')),
  item('eyewear', 'goggles', 'Racing goggles', { shape: 'goggles', frame: '#6b3f22', lens: '#7fb3c8' }, { kind: 'hours', hours: 75 }),
  item('eyewear', 'mirror-gold', 'Mirrored, gold', { shape: 'wrap', frame: '#1b1d22', lens: GOLD }, { kind: 'hours', hours: 100 }),
  item('eyewear', 'shield', 'Shield', { shape: 'shield', frame: '#f2f2ee', lens: '#ec7a1c' }, achievement('two-hours')),
]

const swatches = <S extends 'jersey' | 'pants'>(slot: S): WardrobeItem<S>[] =>
  EARLY_COLOURS.map(({ unlock, ...c }) => {
    const { id, name, colour } = c[slot]
    const look = (slot === 'jersey' ? { pattern: 'plain', base: colour, trim: [] } : { pattern: 'bibs', base: colour, trim: colour, socks: '#f1f1ee' }) as LookOf<S>
    return { id, slot, name, look, unlock, swatch: true as const }
  })

export const CATALOG: readonly AnyItem[] = [...helmets, ...jerseys, ...swatches('jersey'), ...pants, ...swatches('pants'), ...bikes, ...eyewear]

export function itemsFor<S extends Slot>(slot: S): WardrobeItem<S>[] {
  return CATALOG.filter((i): i is WardrobeItem<S> & AnyItem => i.slot === slot)
}

export function itemById(id: string): AnyItem | undefined {
  return CATALOG.find((i) => i.id === id)
}
