// The desert outfit, found on Rustback Canyon (nature/rustback/sandwalk.ts): its colours, for the catalogue, the Pixel Road, the avatar and the 3D
// rider alike.

export const DESERT = {
  /** The hood and the long cloak, undyed cloth the colour of the dunes. */
  sand: '#b08a5c',
  sandDark: '#86663f',
  /** The wraps round the face, the forearms and the shins. */
  linen: '#c9ab80',
  linenDark: '#a58a62',
  /** The water suit, quilted, and the seams that run over it. */
  suit: '#3b2c22',
  seam: '#1d1713',
  /** Straps, belt and cords. */
  hide: '#3a271a',
  /** The boots, soft hide. */
  boot: '#5d4029',
  /** The belt's pouches and the knife's sheath and bone handle. */
  pouch: '#4e3624',
  sheath: '#6b4a2e',
  bone: '#efe3c6',
  brass: '#a87b3e',
  /** The nose tube and the hoses. */
  hose: '#211a16',
  /** The visor: near black in the glass itself, the sky's blue in what it reflects, which is all a small drawing has. */
  lens: '#04103a',
  lensBlue: '#1f58d8',
  dark: '#17120f',
} as const

/** All of it, by slot. */
export const DESERT_KIT = { helmet: 'helmet.desert', jersey: 'jersey.desert', pants: 'pants.desert', eyewear: 'eyewear.desert', back: 'back.desert' } as const
