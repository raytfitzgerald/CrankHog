// The web app's copy of each ride's FIT file, for sending it to Strava. In a
// browser a saved ride's file is a download the page can't read back, so the
// bytes are kept here too, in IndexedDB, for 30 days (Strava's offer after
// connecting goes back as far, `STRAVA_BACKFILL_DAYS`) or until Strava has the
// ride. The iPhone app reads its own file in Documents instead (native.ts).
// Best effort throughout: a browser that won't keep it (private mode, storage
// full) only means that ride can't go to Strava from this browser.
import { STRAVA_BACKFILL_DAYS } from '@core/ride/upload-policy'
import { profileKey } from './web-profiles'

const STORE = 'fits'
const KEEP_MS = STRAVA_BACKFILL_DAYS * 86_400_000

interface Kept {
  path: string
  bytes: Uint8Array
  at: number
}

let opening: Promise<IDBDatabase | null> | null = null

function open(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    try {
      // the open profile's own (web-profiles.ts), like every other store of the rider's
      const req = indexedDB.open(profileKey('freegaz.web.fits'), 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'path' })
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return opening
}

function done(req: IDBRequest | IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    if ('oncomplete' in req) {
      req.oncomplete = () => resolve()
      req.onerror = () => reject(req.error)
      req.onabort = () => reject(req.error)
    } else {
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    }
  })
}

/** Keeps a ride's file under the path `files.saveFit` gave it, and lets go of any past 30 days. */
export async function stashFit(path: string, bytes: Uint8Array, now = Date.now()): Promise<void> {
  const db = await open()
  if (!db) return
  try {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    store.put({ path, bytes: bytes.slice(), at: now } satisfies Kept)
    const all = store.getAll()
    all.onsuccess = () => {
      for (const k of all.result as Kept[]) if (now - k.at > KEEP_MS) store.delete(k.path)
    }
    await done(tx)
  } catch {
    // storage full or refused: this ride just can't go to Strava from this browser
  }
}

export async function stashedFit(path: string): Promise<Uint8Array | null> {
  const db = await open()
  if (!db) return null
  try {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(path)
    await done(req)
    const k = req.result as Kept | undefined
    return k?.bytes ?? null
  } catch {
    return null
  }
}

export async function dropStashedFit(path: string): Promise<void> {
  const db = await open()
  if (!db) return
  try {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(path)
    await done(tx)
  } catch {
    // it goes with the rest after 30 days
  }
}
