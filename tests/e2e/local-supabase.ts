// A Supabase stack on this machine (`npx supabase start`), never the hosted
// project: its addresses and keys, the sign-in codes Mailpit catches, and
// signing a Mac app profile in through Settings → Account. Shared by the
// opt-in cloud check and the Community screenshots.
import { execFileSync } from 'node:child_process'
import { expect, type Page } from '@playwright/test'

export interface LocalStack {
  url: string
  /** The publishable key, as a build would carry it. */
  key: string
  /** The service role key, for seeding made-up riders past row-level security. */
  service: string
  mail: string
}

export function stack(): LocalStack {
  const out = execFileSync('npx', ['-y', 'supabase@3.4.0', 'status', '-o', 'json'], { encoding: 'utf8' })
  const s = JSON.parse(out.slice(out.indexOf('{'))) as Record<string, string>
  return { url: s.API_URL!, key: s.PUBLISHABLE_KEY!, service: s.SERVICE_ROLE_KEY!, mail: s.MAILPIT_URL! }
}

type MailList = { messages?: { ID: string }[] }

async function mailTo(mail: string, email: string): Promise<string[]> {
  const list = (await (await fetch(`${mail}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as MailList
  return (list.messages ?? []).map((m) => m.ID)
}

/**
 * The code in the first email to `email` that isn't one of `seen`. Told apart
 * by id, not by time: Docker's clock can drift seconds from this Mac's.
 */
export async function codeFor(mail: string, email: string, seen: readonly string[]): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const id = (await mailTo(mail, email)).find((x) => !seen.includes(x))
    if (id) {
      const msg = (await (await fetch(`${mail}/api/v1/message/${id}`)).json()) as { Text?: string }
      const code = /\b(\d{6})\b/.exec(msg.Text ?? '')?.[1]
      if (code) return code
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`no code for ${email}`)
}

export async function signIn(page: Page, mail: string, email: string): Promise<void> {
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('tab', { name: 'Account' }).click()
  await page.getByLabel('Email').fill(email)
  // signing up agrees to the Community terms (asked only on a device that hasn't agreed yet)
  const terms = page.getByTestId('cloud-agree-terms')
  if (await terms.count()) await terms.check()
  const seen = await mailTo(mail, email)
  await page.getByTestId('cloud-send-code').click()
  await page.getByLabel('Code').fill(await codeFor(mail, email, seen))
  await page.getByTestId('cloud-verify').click()
  await expect(page.getByTestId('cloud-signed-in')).toContainText(email)
  await expect(page.getByTestId('cloud-sync-status')).toContainText('Up to date', { timeout: 60_000 })
}
