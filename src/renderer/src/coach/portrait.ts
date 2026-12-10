import { coachAvatar } from '@core/avatar/coaches'
import { drawCoachPortrait, PORTRAIT } from '@core/avatar/figure'

// The coaches drawn as avatars (core/avatar/coaches.ts), head and shoulders
// in the avatar's pixels, as an image for their icon: made once per coach.

const made = new Map<string, string | null>()

/** A drawn coach's portrait as an image URL; null for a coach with a photo caricature, a custom coach, or with no canvas to draw on. */
export function coachPortrait(personaId: string): string | null {
  const known = made.get(personaId)
  if (known !== undefined) return known
  const avatar = coachAvatar(personaId)
  const url = avatar ? paint(drawCoachPortrait(avatar.look, avatar.face).px) : null
  // a canvas that wouldn't draw (tests) is asked again next time
  if (url || !avatar) made.set(personaId, url)
  return url
}

function paint(px: Uint32Array): string | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = PORTRAIT
  canvas.height = PORTRAIT
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const img = new ImageData(PORTRAIT, PORTRAIT)
  new Uint32Array(img.data.buffer).set(px)
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}
