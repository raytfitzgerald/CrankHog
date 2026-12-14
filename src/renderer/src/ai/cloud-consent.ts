// Whether the rider lets the web and iPhone apps send their data to their AI
// provider (App Review guideline 5.1.2(i)): asked once per provider before the
// first call (features/settings/AiConsentPrompt.tsx), and taken back in
// Settings → AI. Each answer is a kv row, a synced record of its own, as
// Garmin's consents are (plan/garmin-consent.ts): one rider's yes holds on all
// their devices, and a device that slept through a withdrawal can't put the old
// answer back the way a settings record can. Another account signing in on the
// device drops them (cloud/data-sync.ts ensureAccount): a new rider says yes
// for themselves. The Mac app, which calls the provider the rider set up there
// itself, doesn't ask.
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type CrankHogDb } from '../db/db'
import type { ConsentProvider } from '../platform/ai-consent'

const PROVIDERS: readonly ConsentProvider[] = ['anthropic', 'openai', 'grok']

/** The kv row of each provider's answer. Never rename one: riders' answers are kept under it. */
export const aiConsentKey = (p: ConsentProvider) => `ai.consent.${p}`

/** Whether the rider allows it now. Never throws: no answer, or a database that can't be read, is no. */
export async function aiConsent(p: ConsentProvider): Promise<boolean> {
  try {
    return (await db().kv.get(aiConsentKey(p)))?.value === true
  } catch {
    return false
  }
}

export async function setAiConsent(p: ConsentProvider, on: boolean): Promise<void> {
  await db().kv.put({ key: aiConsentKey(p), value: on })
}

/** The answer as it is now, for Settings: false until read. */
export function useAiConsent(p: ConsentProvider | null): boolean {
  return useLiveQuery(() => (p ? aiConsent(p) : false), [p]) ?? false
}

/** Drops every answer on this device: another rider's account is signing in. */
export async function forgetAiConsent(d: CrankHogDb): Promise<void> {
  await d.kv.bulkDelete(PROVIDERS.map(aiConsentKey))
}
