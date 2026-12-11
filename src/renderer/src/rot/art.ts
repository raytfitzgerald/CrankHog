// The secret mode's pictures: the two talking heads of the meme (each a head and a jaw that drops to talk, made by
// scripts/toon-cutout.swift like the coach caricatures; one of Clavicular's is the Clav coach's own), the still it came
// from, and the cast. Credits: ATTRIBUTION.md here and in coach/toon/heads.
import { CAST, type RotCharacter } from '@core/rot/cast'
import clavNyfwHead from '../coach/toon/heads/clav-nyfw-2026-head.webp'
import clavNyfwJaw from '../coach/toon/heads/clav-nyfw-2026-jaw.webp'
import clavFrameHead from './assets/heads/clavicular-frame-head.webp'
import clavFrameJaw from './assets/heads/clavicular-frame-jaw.webp'
import fratHead from './assets/heads/frat-lord-head.webp'
import fratJaw from './assets/heads/frat-lord-jaw.webp'
import frameMog from './assets/heads/frame-mog.webp'

export interface TalkingHead {
  id: string
  name: string
  head: string
  jaw: string
}

export const MOGGER: readonly TalkingHead[] = [
  { id: 'clav-nyfw', name: 'Clavicular', head: clavNyfwHead, jaw: clavNyfwJaw },
  { id: 'clav-frame', name: 'Clavicular', head: clavFrameHead, jaw: clavFrameJaw },
]
export const FRAT_LORD: TalkingHead = { id: 'frat', name: 'The ASU frat lord', head: fratHead, jaw: fratJaw }
export const FRAME_MOG = frameMog

const pictures = import.meta.glob<string>('./assets/cast/*.webp', { eager: true, import: 'default' })
const bySlug = new Map(Object.entries(pictures).map(([path, url]) => [path.replace(/^.*\/(.+)\.webp$/, '$1'), url]))

export interface CastArt extends RotCharacter {
  src: string
}

export const CAST_ART: readonly CastArt[] = CAST.flatMap((c) => {
  const src = bySlug.get(c.slug)
  return src ? [{ ...c, src }] : []
})

export function randomCast(): CastArt {
  return CAST_ART[Math.floor(Math.random() * CAST_ART.length)]!
}
