import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { CloudApi } from '@cloud/api'
import { SecretStore, type Cipher } from '../secrets/secret-store'
import { SettingsStore } from '../store/settings-store'
import { CloudService } from './service'

const plain: Cipher = { isAvailable: () => true, encrypt: (s) => Buffer.from(s, 'utf8'), decrypt: (b) => b.toString('utf8') }

let dir: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'crankhog-service-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

/** A Mac with Ana's keys, files and upload queue on it, and a sign-in that answers for whichever address is given. */
function ridersMac() {
  const users: Record<string, string> = { 'ana@example.test': 'user-ana', 'friend@example.test': 'user-friend' }
  const signedOut: string[] = []
  const api = {
    verifyCode: async (email: string) => ({ userId: users[email]!, email }),
    signOut: async () => void signedOut.push('out'),
  } as unknown as CloudApi
  const secrets = SecretStore.inDir(join(dir, 'userData'), plain)
  const settings = SettingsStore.inDir(join(dir, 'userData'))
  settings.patch({ googleCalendar: { ...settings.get().googleCalendar, enabled: true } })
  const docs = join(dir, 'Documents', 'CrankHog')
  mkdirSync(join(docs, 'Rides'), { recursive: true })
  writeFileSync(join(docs, 'Rides', 'ana.fit'), 'ana')
  const trashed: string[] = []
  let uploadsCleared = 0
  const service = new CloudService({
    config: null,
    api,
    secrets,
    settings,
    userData: join(dir, 'userData'),
    documents: () => docs,
    exportDir: () => join(docs, 'Rides'),
    trash: async (p) => {
      trashed.push(p)
      rmSync(p)
    },
    clearUploads: () => void uploadsCleared++,
    onStatus: () => undefined,
  })
  return { service, secrets, settings, docs, trashed, signedOut, uploadsCleared: () => uploadsCleared }
}

describe('signing in on a Mac that synced with another account', () => {
  it("takes a Mac that never signed in to the first account, keys, files and all", async () => {
    const mac = ridersMac()
    mac.secrets.set('strava.tokens', 'ana-strava')
    await mac.service.verifyCode('ana@example.test', '123456')
    expect(mac.service.get()).toMatchObject({ signedIn: true, email: 'ana@example.test' })
    expect(mac.secrets.get('strava.tokens')).toBe('ana-strava')
    expect(mac.trashed).toEqual([])
  })

  it('lets the same rider back in with everything left as it was', async () => {
    const mac = ridersMac()
    await mac.service.verifyCode('ana@example.test', '123456')
    await mac.service.signOut()
    mac.secrets.set('strava.tokens', 'ana-strava')
    await mac.service.verifyCode('ana@example.test', '654321')
    expect(mac.secrets.get('strava.tokens')).toBe('ana-strava')
    expect(mac.trashed).toEqual([])
    expect(mac.signedOut).toEqual(['out']) // only the sign-out asked for
  })

  it("signs a friend straight back out rather than send them the last rider's keys and files", async () => {
    const mac = ridersMac()
    await mac.service.verifyCode('ana@example.test', '123456')
    await mac.service.signOut()
    mac.secrets.set('strava.tokens', 'ana-strava')
    await expect(mac.service.verifyCode('friend@example.test', '111111')).rejects.toMatchObject({ kind: 'other-account' })
    expect(mac.service.get()).toMatchObject({ signedIn: false, email: null })
    expect(mac.signedOut).toEqual(['out', 'out'])
    expect(mac.secrets.get('strava.tokens')).toBe('ana-strava')
    expect(existsSync(join(mac.docs, 'Rides', 'ana.fit'))).toBe(true)
    expect(mac.uploadsCleared()).toBe(0)
  })

  it("starts fresh for a friend: the last rider's keys, files, uploads and calendar leave this Mac first", async () => {
    const mac = ridersMac()
    await mac.service.verifyCode('ana@example.test', '123456')
    await mac.service.signOut()
    mac.secrets.set('strava.tokens', 'ana-strava')
    mac.secrets.set('intervals.key', 'ana-intervals')
    await mac.service.verifyCode('friend@example.test', '111111', true)
    expect(mac.service.get()).toMatchObject({ signedIn: true, email: 'friend@example.test' })
    expect(mac.secrets.get('strava.tokens')).toBeNull()
    expect(mac.secrets.get('intervals.key')).toBeNull()
    expect(mac.trashed).toEqual([join(mac.docs, 'Rides', 'ana.fit')])
    expect(mac.uploadsCleared()).toBe(1)
    expect(mac.settings.get().googleCalendar.enabled).toBe(false)
    // the friend is this Mac's account now: signing in again needs no fresh start
    await mac.service.signOut()
    await mac.service.verifyCode('friend@example.test', '222222')
    expect(mac.service.get()).toMatchObject({ signedIn: true, email: 'friend@example.test' })
  })
})
