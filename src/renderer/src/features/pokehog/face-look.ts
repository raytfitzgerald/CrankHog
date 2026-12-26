/**
 * (Chapter 8 round 13) Whose face a portrait shows for someone a scene's look beat left in another look. A look that's a
 * face of its own in the cast (the collector with his hat off, Agathe with her lantern) is drawn as it is; one that's
 * only how they're placed (sat on the salt, lying in the road, held) has no face of its own, so the person's own
 * shows: their cast id, else the look with its last part taken off until it is one (`ivo.sat` is Ivo).
 */
export function faceLook(as: string | undefined, who: string, inCast: (look: string) => boolean): string {
  const lying = as?.replace(/\.lying$/, '')
  if (lying && inCast(lying)) return lying
  for (const look of [who, lying]) {
    if (!look) continue
    let k = look
    while (!inCast(k) && k.includes('.')) k = k.slice(0, k.lastIndexOf('.'))
    if (inCast(k)) return k
  }
  return lying ?? who
}
