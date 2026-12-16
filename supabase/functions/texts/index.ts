// The texts function (see handler.ts): a text when a friend starts riding.
// Deploy with JWT checks off, as the other functions are (the handler checks
// the rider's session itself, and the trigger's call carries none):
//   npx supabase functions deploy texts --no-verify-jwt
// Secrets (Supabase dashboard → Edge Functions → Secrets):
//   TWILIO_ACCOUNT_SID  the Twilio account (AC…)
//   TWILIO_AUTH_TOKEN   its auth token
//   TWILIO_FROM         the verified toll-free number (+1…) or a Messaging Service (MG…) holding it
//   TEXTS_SECRET        a long random string; Vault's `texts.ride_url` ends /ride/<it>
// Until all four are set the app offers no texts. Setup: docs/CLOUD.md, "Texts when friends ride".
import { handle, type Db, type Twilio } from './handler.ts'

/** Supabase's edge runtime: keeps the worker alive for work past the response. */
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void } | undefined

declare const Deno: {
  env: { get(name: string): string | undefined }
  serve(handler: (req: Request) => Response | Promise<Response>): unknown
}

const url = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/+$/, '')

/** The first of a JSON map of keys Supabase gives functions (SUPABASE_SECRET_KEYS). */
function firstOf(name: string): string {
  try {
    const keys = JSON.parse(Deno.env.get(name) ?? '{}') as Record<string, string>
    return Object.values(keys)[0] ?? ''
  } catch {
    return ''
  }
}

/** The service role's key: the legacy JWT, or the first of the new secret keys. */
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || firstOf('SUPABASE_SECRET_KEYS')
const serviceHeaders: Record<string, string> = key.startsWith('sb_') ? { apikey: key } : { apikey: key, authorization: `Bearer ${key}` }

const db: Db | null =
  url && key
    ? {
        async rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
          const res = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { ...serviceHeaders, 'content-type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(10_000) })
          if (!res.ok) throw new Error(`${fn}: ${res.status}`)
          const text = await res.text()
          return (text ? JSON.parse(text) : null) as T
        },
        async user(jwt: string): Promise<string | null> {
          const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization: `Bearer ${jwt}` }, signal: AbortSignal.timeout(10_000) })
          if (!res.ok) return null
          const u = (await res.json()) as { id?: unknown }
          return typeof u.id === 'string' ? u.id : null
        },
      }
    : null

const sid = Deno.env.get('TWILIO_ACCOUNT_SID') ?? ''
const token = Deno.env.get('TWILIO_AUTH_TOKEN') ?? ''
const from = Deno.env.get('TWILIO_FROM') ?? ''
const twilio: Twilio | null = sid && token && from ? { accountSid: sid, authToken: token, from } : null
const secret = Deno.env.get('TEXTS_SECRET') ?? ''

Deno.serve((req) =>
  handle(req, {
    db,
    // texts are offered only once the trigger can reach this function too
    twilio: secret.length >= 24 ? twilio : null,
    secret,
    ...(typeof EdgeRuntime !== 'undefined' ? { waitUntil: (work: Promise<unknown>) => EdgeRuntime!.waitUntil(work) } : {}),
  }),
)
