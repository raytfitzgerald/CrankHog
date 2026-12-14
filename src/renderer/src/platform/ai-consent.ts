// The rider's OK before the web or iPhone app sends anything to an AI provider
// (App Review guideline 5.1.2(i): personal data goes to a third party only
// with the person's permission). web-ai.ts asks here before every call; the
// answer is kept per provider in ai/cloud-consent.ts, and the question is put
// by features/settings/AiConsentPrompt.tsx, which registers itself as the gate
// while the app is up. With no gate (a test, or before the app is up), the
// answer is no.

export type ConsentProvider = 'anthropic' | 'openai' | 'grok'

export interface AiConsentGate {
  /** Whether the rider has said yes to this provider (and not taken it back). */
  allowed(p: ConsentProvider): Promise<boolean>
  /** Asks them, resolving with their answer (no, when it can't ask now). */
  ask(p: ConsentProvider): Promise<boolean>
}

let gate: AiConsentGate | null = null
// one question at a time per provider: two calls at once wait for the same answer
const asking = new Map<ConsentProvider, Promise<boolean>>()

/** Puts the gate up; the returned function takes it down. */
export function setAiConsentGate(g: AiConsentGate): () => void {
  gate = g
  return () => {
    if (gate === g) gate = null
  }
}

/** True once the rider allows `p`: already, or when asked now. */
export async function aiConsentFor(p: ConsentProvider): Promise<boolean> {
  const g = gate
  if (!g) return false
  if (await g.allowed(p)) return true
  const pending = asking.get(p)
  if (pending) return pending
  const answer = g.ask(p).finally(() => asking.delete(p))
  asking.set(p, answer)
  return answer
}
