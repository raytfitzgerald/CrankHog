// Saving a backup of everything CrankHog holds on this device (db/backup.ts):
// Settings → Data & backup, and the iPhone's sign-in for a rider who can't get
// in (HostedGate.tsx). On the iPhone the share sheet opens with it.
import { createBackup } from '../../db/backup'
import { bridge } from '../../platform/bridge'

/** Saves a backup where the rider says. What was saved, for a line under the button, or null when they cancelled. */
export async function saveBackup(): Promise<string | null> {
  const zip = await createBackup()
  const stamp = new Date().toISOString().slice(0, 10)
  const res = await bridge().invoke('files.saveAs', { defaultName: `CrankHog backup ${stamp}.zip`, bytes: new Uint8Array(zip), filters: [{ name: 'CrankHog backup', extensions: ['zip'] }] })
  return res.path ? `Saved ${(zip.byteLength / 1024 / 1024).toFixed(1)} MB to ${res.path}` : null
}
