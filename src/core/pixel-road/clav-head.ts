// The secret rider's head in pixels: the approved photo head (the Clav coach's own cut-out,
// renderer/src/coach/toon/heads/clav-nyfw-2026-head.webp with its jaw shut, Taryn Segal, Free Art License 1.3; see
// that folder's ATTRIBUTION.md) scaled down to the Pixel Road's size and the avatar's, nothing drawn by hand. Made by
// averaging each pixel's patch of the photo (its white edge left out, the darks weighted so the eyes and brows
// survive), a little more contrast, a dozen colours at most, and any colour in the pink band nudged to peach: Sir Loin
// is the only pink thing on the road. In 3D the photo itself goes on (extras-3d/riders.ts). Never in the iPhone build
// (catalog.ts, `secret`).

export interface PixelHead {
  rows: readonly string[]
  pal: Readonly<Record<string, string>>
  /** The chin's column, where it sits over the neck. */
  chin: number
}

/** On the Pixel Road: 10 by 14, a size up from the rider's own head, as a caricature's is. */
export const CLAV_ROAD: PixelHead = {
  rows: [
    '...aaa....',
    '.baaaaaa..',
    '.bccdcbaa.',
    'cceegffca.',
    'bdeghgfeba',
    'bcchhdccba',
    'cccdfcceba',
    'dfeeffggcb',
    'egfddhhgd.',
    'effffhhfd.',
    'efefefgf..',
    '.egghhgf..',
    '.dfhhfe...',
    '..dddd....',
  ],
  pal: { a: '#201a16', b: '#483229', c: '#7c4c3c', d: '#9e604c', e: '#b47c5c', f: '#c48967', g: '#cc9574', h: '#d4a285' },
  chin: 4,
}

/** On the avatar, face on: 22 by 30, where the face and helmet go. */
export const CLAV_AVATAR: PixelHead = {
  rows: [
    '........bbb...........',
    '.......bbaaaabb.......',
    '....baaaaaaaaaaaa.....',
    '..ebaaaaaaaaaaaaa.....',
    '..cbbbbbccccbbbaaaa...',
    '.jbbceeefggggfdcbbaa..',
    'lcbdeggfgiihhhgecbba..',
    'lccefhigiiiiiihgfcaab.',
    'lbdfdighijiiiiihgdbab.',
    '.bdgggijkkjiiiiigdbaab',
    '.adfgijlllkkiihhgecbbb',
    '.acccceklljecccdeecbab',
    '.bdggggjlljhgiigcedbab',
    '.bgdceffikhfdcfhiedbaa',
    'ecfcbgfdiiffcadfjgdbb.',
    '.eghjhdehhhfhihhjgecb.',
    '.gikihdhkhhiikkkjhe.e.',
    '.gjkkiffifikkkllkge...',
    '.giikkhdhchklllkkge...',
    '.fiikkhhkihklllkife...',
    '.fhikihhiiikllkkife...',
    '.ghiiighhhhikkkiifg...',
    '.ghhkffjllffkkikif....',
    '.gghkhfhhhhhklikif....',
    '.gfhkkkkkkkllkiihg....',
    '..fgikkkikllkihhg.....',
    '..gfgikkllkiihhgj.....',
    '...edhjlllkigggj......',
    '....eegiiigffg........',
    '......eddde...........',
  ],
  pal: { a: '#1b1511', b: '#30241e', c: '#5a362b', d: '#814835', e: '#8e5c4d', f: '#a95c48', g: '#ad785a', h: '#c28460', i: '#c78e6d', j: '#c2967c', k: '#d49d7d', l: '#d3a991' },
  chin: 8,
}
