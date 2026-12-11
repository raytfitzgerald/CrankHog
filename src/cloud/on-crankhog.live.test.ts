// Opt-in checks of "On CrankHog" (supabase/migrations/*_on_crankhog.sql)
// against a Supabase stack running on this machine, never the hosted project:
//
//   npx supabase start
//   CRANKHOG_LIVE_SUPABASE=1 npx vitest run src/cloud/on-crankhog.live.test.ts
import { execFileSync } from 'node:child_process'
import { beforeAll, describe, expect, it } from 'vitest'
import { CloudApi, type CloudConfig } from './api'

const LIVE = !!process.env.CRANKHOG_LIVE_SUPABASE
const DB_CONTAINER = 'supabase_db_crankhog'

function localStack(): CloudConfig & { mail: string } {
  const out = execFileSync('npx', ['-y', 'supabase@3.4.0', 'status', '-o', 'json'], { encoding: 'utf8' })
  const s = JSON.parse(out.slice(out.indexOf('{'))) as Record<string, string>
  return { url: s.API_URL!, key: s.PUBLISHABLE_KEY ?? s.ANON_KEY!, mail: s.MAILPIT_URL ?? s.INBUCKET_URL! }
}

const sql = (query: string): string => execFileSync('docker', ['exec', DB_CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-tA', '-c', query], { encoding: 'utf8' }).trim()

const memoryStorage = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

async function codeFor(mail: string, email: string, after: number): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${mail}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)
    const list = (await res.json()) as { messages?: { ID: string; Created: string }[] }
    const fresh = (list.messages ?? []).filter((m) => Date.parse(m.Created) >= after - 10_000)
    if (fresh[0]) {
      const msg = (await (await fetch(`${mail}/api/v1/message/${fresh[0].ID}`)).json()) as { Text?: string; HTML?: string }
      const code = /\b(\d{6})\b/.exec(`${msg.Text ?? ''} ${msg.HTML ?? ''}`)?.[1]
      if (code) return code
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`no code arrived for ${email}`)
}

describe.skipIf(!LIVE)('"On CrankHog" for friends, against a local Supabase', () => {
  let cfg: CloudConfig & { mail: string }
  const run = `s${Date.now().toString(36)}`
  const who = ['a', 'b', 'c'] as const
  type Who = (typeof who)[number]
  const emails = { a: `ana-${run}@crankhog.test`, b: `bo-${run}@crankhog.test`, c: `cy-${run}@crankhog.test` }
  const api: Record<Who, CloudApi> = {} as never
  const stores = { a: memoryStorage(), b: memoryStorage(), c: memoryStorage() }
  const uid: Record<Who, string> = {} as never
  const token = (w: Who) => (JSON.parse(stores[w].getItem('crankhog-cloud')!) as { access_token: string }).access_token
  const seenBy = async (w: Who, of: Who) => (await api[w].community.friendsNow()).find((f) => f.userId === uid[of])?.seenAt ?? null
  const stamp = (w: Who) => sql(`select coalesce(extract(epoch from seen_at)::text, 'null') from public.profiles where user_id = '${uid[w]}'`)

  beforeAll(async () => {
    cfg = localStack()
    for (const w of who) {
      const a = new CloudApi(cfg, stores[w])
      const at = Date.now()
      await a.sendCode(emails[w])
      await a.verifyCode(emails[w], await codeFor(cfg.mail, emails[w], at))
      api[w] = a
      await a.community.saveProfile({ displayName: { a: 'Ana', b: 'Bo', c: 'Cy' }[w], photo: null, ftpW: 250, weightKg: 75, shareRides: true, status: null, card: null })
      uid[w] = (await a.community.profile())!.userId
    }
    // Ana and Bo are friends; Cy is a stranger to both
    await api.a.community.addFriend(emails.b)
    await api.b.community.addFriend(emails.a)
  }, 90_000)

  it('shows friends a stamp by the database’s clock, and nobody else', async () => {
    expect(await seenBy('b', 'a')).toBeNull()
    await api.a.community.markSeen(true)
    const seen = await seenBy('b', 'a')
    expect(seen).not.toBeNull()
    expect(Math.abs(seen! - Date.now())).toBeLessThan(60_000)
    expect((await api.c.community.friendsNow()).map((f) => f.userId)).not.toContain(uid.a)
  })

  it('takes one stamp a minute at most, and clears it when turned off', async () => {
    sql(`update public.profiles set seen_at = now() - interval '30 seconds' where user_id = '${uid.a}'`)
    const was = stamp('a')
    await api.a.community.markSeen(true)
    expect(stamp('a')).toBe(was)
    sql(`update public.profiles set seen_at = now() - interval '2 minutes' where user_id = '${uid.a}'`)
    await api.a.community.markSeen(true)
    expect(Number(stamp('a'))).toBeGreaterThan(Number(was))
    await api.a.community.markSeen(false)
    expect(stamp('a')).toBe('null')
    expect(await seenBy('b', 'a')).toBeNull()
  })

  it('lets nobody write the stamp but through mark_seen', async () => {
    const res = await fetch(`${cfg.url}/rest/v1/profiles?user_id=eq.${uid.a}`, {
      method: 'PATCH',
      headers: { apikey: cfg.key, authorization: `Bearer ${token('a')}`, 'content-type': 'application/json' },
      body: JSON.stringify({ seen_at: new Date(Date.now() + 86_400_000).toISOString() }),
    })
    expect(res.ok).toBe(false)
    expect(stamp('a')).toBe('null')
    expect(sql(`select has_function_privilege('anon', 'public.mark_seen(boolean)', 'execute')`)).toBe('f')
    expect(sql(`select has_function_privilege('anon', 'public.friends_now()', 'execute')`)).toBe('f')
  })
})
