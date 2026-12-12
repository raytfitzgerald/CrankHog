// The Mac's side of cloud sync. Main holds the Supabase session (in the
// SecretStore, so the page never sees a token), signs in and out, runs its own
// pass over keys, tokens and files, and relays the page's 'data' records.
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import type { SupportedStorage } from '@supabase/supabase-js'
import { CloudApi, CloudError, toCloudError, type CloudConfig } from '@cloud/api'
import type { HeldDelete } from '@core/cloud/plan'
import type { CloudStatus } from '@shared/ipc/contract'
import type { SecretStore } from '../secrets/secret-store'
import type { SettingsStore } from '../store/settings-store'
import { FilesSync } from './files-sync'
import { SecretsSync, isSyncedSecret } from './secrets-sync'

const SESSION = 'cloud.session'
const LAST_USER = 'cloud.user'
/** A secret changed here: push it after this quiet spell. */
const SECRET_PUSH_DELAY_MS = 3000

/** The Supabase session, kept encrypted with the other secrets. */
export function secretSessionStorage(secrets: SecretStore): SupportedStorage {
  const read = () => secrets.getJson<Record<string, string>>(SESSION) ?? {}
  return {
    getItem: (k) => read()[k] ?? null,
    setItem: (k, v) => secrets.setJson(SESSION, { ...read(), [k]: v }),
    removeItem: (k) => {
      const all = read()
      delete all[k]
      if (Object.keys(all).length > 0) secrets.setJson(SESSION, all)
      else secrets.delete(SESSION)
    },
  }
}

export interface CloudServiceDeps {
  config: CloudConfig | null
  /** A stand-in for the Supabase client, for tests. */
  api?: CloudApi
  secrets: SecretStore
  settings: SettingsStore
  userData: string
  /** ~/Documents/CrankHog */
  documents: () => string
  exportDir: () => string
  trash: (path: string) => Promise<void>
  /** Empties the Strava and intervals.icu upload queue: the last rider's rides, when another account signs in. */
  clearUploads: () => void
  onStatus: (status: CloudStatus) => void
}

export class CloudService {
  readonly api: CloudApi | null
  private readonly secretsSync: SecretsSync
  private readonly filesSync: FilesSync
  private status: CloudStatus
  private running: Promise<void> | null = null
  private secretTimer: ReturnType<typeof setTimeout> | null = null

  constructor(private readonly deps: CloudServiceDeps) {
    if (!deps.settings.get().cloud.deviceId) deps.settings.patch({ cloud: { deviceId: randomUUID() } })
    const deviceId = () => deps.settings.get().cloud.deviceId
    this.api = deps.api ?? (deps.config ? new CloudApi(deps.config, secretSessionStorage(deps.secrets)) : null)
    this.secretsSync = new SecretsSync(deps.secrets, deviceId)
    this.filesSync = new FilesSync({
      documents: deps.documents,
      exportDir: deps.exportDir,
      outboxFile: join(deps.userData, 'outbox.json'),
      stateFile: join(deps.userData, 'cloud-files.json'),
      deviceId,
      trash: deps.trash,
    })
    this.status = { available: this.api !== null, signedIn: false, email: null, syncing: false, lastSyncAt: null, lastError: null, held: [] }
    deps.secrets.onChange((name) => {
      if (name.startsWith('cloud.') || !this.status.signedIn) return
      if (this.secretTimer) clearTimeout(this.secretTimer)
      this.secretTimer = setTimeout(() => void this.syncSecrets(), SECRET_PUSH_DELAY_MS)
      this.secretTimer.unref?.()
    })
  }

  /** Reads the saved session and follows sign-ins and sign-outs from then on. */
  async start(): Promise<void> {
    if (!this.api) return
    this.api.onAccountChange((account) => this.set({ signedIn: account !== null, email: account?.email ?? null }))
    const account = await this.api.account().catch(() => null)
    this.set({ signedIn: account !== null, email: account?.email ?? null })
  }

  get(): CloudStatus {
    return this.status
  }

  private set(patch: Partial<CloudStatus>): void {
    this.status = { ...this.status, ...patch }
    this.deps.onStatus(this.status)
  }

  private need(): CloudApi {
    if (!this.api) throw new Error('This build has no cloud project.')
    return this.api
  }

  async sendCode(email: string): Promise<void> {
    await this.need().sendCode(email)
  }

  /**
   * Signs in. A Mac that never signed in takes everything it holds to the account. One that synced with another
   * account holds that rider's keys, tokens and files, which never go to this one: unless the rider chose to start
   * fresh (`fresh`), it signs straight back out and says so; with it, they leave this Mac first (their account keeps
   * its copy). Either way a different account starts its sync from scratch.
   */
  async verifyCode(email: string, code: string, fresh = false): Promise<void> {
    const api = this.need()
    const account = await api.verifyCode(email, code)
    const last = this.deps.secrets.get(LAST_USER)
    if (last !== account.userId) {
      try {
        if (last !== null && !fresh) throw new CloudError("This Mac holds another account's rides, keys and files. Sign in again and choose Start fresh.", 'other-account')
        if (fresh) await this.clearLastRider()
      } catch (e) {
        await api.signOut().catch(() => undefined)
        this.set({ signedIn: false, email: null })
        throw e
      }
      this.secretsSync.reset()
      this.filesSync.reset()
      this.deps.secrets.set(LAST_USER, account.userId)
    }
    this.set({ signedIn: true, email: account.email, lastError: null })
  }

  /** The last rider's keys and tokens, files (to the Trash) and upload queue leave this Mac, and so does their Google Calendar. */
  private async clearLastRider(): Promise<void> {
    for (const name of this.deps.secrets.names()) if (isSyncedSecret(name)) this.deps.secrets.delete(name)
    await this.filesSync.trashAll()
    this.deps.clearUploads()
    const google = this.deps.settings.get().googleCalendar
    if (google.enabled) this.deps.settings.patch({ googleCalendar: { ...google, enabled: false } })
  }

  /** Signs this Mac out. Its data and the cloud copy both stay. */
  async signOut(): Promise<void> {
    await this.need().signOut()
    this.set({ signedIn: false, email: null, held: [] })
  }

  /** Deletes the cloud copy and the account. This Mac keeps everything. */
  async deleteMe(): Promise<void> {
    await this.need().deleteMe()
    this.secretsSync.reset()
    this.filesSync.reset()
    this.deps.secrets.delete(LAST_USER)
    this.set({ signedIn: false, email: null, held: [], lastSyncAt: null })
  }

  /** Keys and tokens, then files and the outbox. One pass at a time; a second call waits for the running one. */
  async syncMain(allowDeletes: readonly string[] = []): Promise<void> {
    if (!this.api || !this.status.signedIn) return
    if (this.running) return this.running
    const api = this.api
    const allow = new Set(allowDeletes)
    this.running = (async () => {
      this.set({ syncing: true })
      try {
        const held: HeldDelete[] = []
        held.push(...(await this.secretsSync.pass(api, { allowMassDelete: allow })).held)
        held.push(...(await this.filesSync.pass(api, { allowMassDelete: allow })).held)
        this.set({ syncing: false, lastSyncAt: Date.now(), lastError: null, held: held.map(({ kind, count, of }) => ({ kind, count, of })) })
      } catch (e) {
        this.set({ syncing: false, lastError: toCloudError(e).message })
        throw e
      } finally {
        this.running = null
      }
    })()
    return this.running
  }

  /** Just the keys and tokens: after a change here, or when Strava refuses a refresh token another Mac may have rotated. */
  async syncSecrets(): Promise<void> {
    if (!this.api || !this.status.signedIn) return
    try {
      await this.secretsSync.pass(this.api)
    } catch (e) {
      this.set({ lastError: toCloudError(e).message })
    }
  }
}
