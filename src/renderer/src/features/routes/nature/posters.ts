// What stands on each nature route's card: its picture, its name in a lettering of its own, and what it's like
// (Jackson, December 2026: "each ride should be represented by only the still"). A route that can be ridden has a wide
// picture too, for the large spot. One that's still to come has a drawing that stands in until it's built.
import './posters.css'
import bristlefernWide from './stills/bristlefern-coast-wide.jpg'
import bristlefern from './stills/bristlefern-coast.jpg'
import cindermawWide from './stills/cindermaw-island-wide.jpg'
import cindermaw from './stills/cindermaw-island.jpg'
import everestWide from './stills/everest-wide.jpg'
import everest from './stills/everest.jpg'
import rustbackWide from './stills/rustback-canyon-wide.jpg'
import rustback from './stills/rustback-canyon.jpg'
import tuskhornWide from './stills/tuskhorn-loop-wide.jpg'
import tuskhorn from './stills/tuskhorn-loop.jpg'

export interface Poster {
  /** What you'd see there, in a line. */
  words: string
  /** The kind of country. */
  country: string
  /** The picture, 4 by 5. */
  still: string
  lettering: {
    /** A face from posters.css. */
    family: string
    /** The letters' colour, top to bottom. */
    fill: string
    /** How big the name is, as a share of the card's width: in two lines on a small card, in one on the large. */
    size: string
    largeSize: string
    lineHeight: number
    /** The face is at its best in capitals. */
    capitals?: true
  }
}

export interface RoutePoster extends Poster {
  /** The picture for the large spot, 16 by 7. */
  wide: string
}

/** The routes that can be ridden, by course id. */
export const POSTERS: Readonly<Record<string, RoutePoster>> = {
  'tuskhorn-loop': {
    words: 'Snowy giants, golden larches and still lakes',
    country: 'Snowy mountains',
    still: tuskhorn,
    wide: tuskhornWide,
    lettering: { family: '"Nature Tuskhorn"', fill: 'linear-gradient(#ffffff 35%, #bcd9f2)', size: '20.5cqw', largeSize: '11cqw', lineHeight: 0.95 },
  },
  'bristlefern-coast': {
    words: 'Mossy giants, sea cliffs and two old castles',
    country: 'Rainforest and sea cliffs',
    still: bristlefern,
    wide: bristlefernWide,
    lettering: { family: '"Nature Bristlefern"', fill: 'linear-gradient(#f4ffd9 30%, #b5dc7a)', size: '19cqw', largeSize: '10cqw', lineHeight: 1 },
  },
  'rustback-canyon': {
    words: 'Striped walls, stone arches and a rim of buttes',
    country: 'Red rock desert',
    still: rustback,
    wide: rustbackWide,
    lettering: { family: '"Nature Rustback"', fill: 'linear-gradient(#fff3d6 30%, #f6bd72)', size: '17.2cqw', largeSize: '8cqw', lineHeight: 1.05 },
  },
  'cindermaw-island': {
    words: 'Black sand, jungle and a smoking crater',
    country: 'Tropical volcano',
    still: cindermaw,
    wide: cindermawWide,
    lettering: { family: '"Nature Cindermaw"', fill: 'linear-gradient(#ffe08a 15%, #ff8a2b 60%, #e8401c)', size: '14.4cqw', largeSize: '7.5cqw', lineHeight: 1.12 },
  },
  everest: {
    words: 'Roped up, from Base Camp to the top of the world',
    country: 'The Himalaya',
    still: everest,
    wide: everestWide,
    lettering: { family: '"Nature Everest"', fill: 'linear-gradient(#ffffff 30%, #a9d3f5)', size: '29cqw', largeSize: '13cqw', lineHeight: 0.9, capitals: true },
  },
}

/** Routes still to be built, named and pictured beside the rest. None for now. */
export const COMING: readonly (Poster & { id: string; name: string })[] = []
