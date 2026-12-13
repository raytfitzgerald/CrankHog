// A friend's Garmin activity copy, read from its bytes (core/community/garmin-share.ts readGarminShare). The copy is
// the friend's own writing, so it's held to a size before it's unzipped and checked field by field after.
import { gunzipSync, strFromU8 } from 'fflate'
import { readGarminShare, type GarminShare } from '@core/community/garmin-share'

/** No copy is near this: an hour is about 50 KB zipped, a day's ultra a few MB. */
const MAX_ZIPPED = 16 * 1024 * 1024
const MAX_UNZIPPED = 96 * 1024 * 1024

/** The copy, or null when it isn't one this build reads. */
export function readGarminCopy(bytes: Uint8Array): GarminShare | null {
  const n = bytes.length
  if (n < 18 || n > MAX_ZIPPED || bytes[0] !== 0x1f || bytes[1] !== 0x8b) return null
  // a gzip's last four bytes say how big it is unzipped
  const size = (bytes[n - 4]! | (bytes[n - 3]! << 8) | (bytes[n - 2]! << 16) | (bytes[n - 1]! << 24)) >>> 0
  if (size > MAX_UNZIPPED) return null
  try {
    return readGarminShare(JSON.parse(strFromU8(gunzipSync(bytes))))
  } catch {
    return null
  }
}
