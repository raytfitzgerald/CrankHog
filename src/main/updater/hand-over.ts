import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { access } from 'node:fs/promises'
import { dirname } from 'node:path'

const writable = (path: string): Promise<boolean> =>
  access(path, constants.W_OK).then(
    () => true,
    () => false,
  )

/**
 * Lets Squirrel replace the app as this user, just before "Restart to update" installs. Squirrel itself installs as
 * root, after asking for an admin's password, wherever this user can't write to the app, and what it puts there is
 * root's too, so every update after asks again (up to 2.3.5 that's how a root-owned app updated; 2.3.6 and 2.3.7
 * didn't update one at all). So where only the app is in the way (the folder holding it is this user's to write, as
 * Applications is an admin's), macOS asks for the password once and the app, and Squirrel's cache (`cache`), become
 * this user's: Squirrel then installs without asking, now and from then on. Where the folder isn't theirs either (a
 * standard account), it's left to Squirrel's own ask. False when the rider said no or it didn't take.
 */
export async function makeReplaceable(bundle: string, cache: string, handOver: (paths: string[]) => Promise<HandOver> = giveToUser): Promise<boolean> {
  if (await writable(bundle)) return true
  if (!(await writable(dirname(bundle)))) return true
  const outcome = await handOver([bundle, cache])
  if (outcome !== 'done') {
    console.warn(`[update] the app is still not this user's to replace (${outcome})`)
    return false
  }
  return writable(bundle)
}

/** What asking macOS to hand the app over came to. */
export type HandOver = 'done' | 'cancelled' | 'failed'

const PROMPT = 'CrankHog needs your password once to install its update. Updates after this install without asking.'

/**
 * Makes `paths` (and everything in them) this user's and writable by them, as root: macOS shows its own password
 * dialog. Paths that don't exist are skipped. The paths go in as arguments, never as script text. `admin` false runs
 * the same script as this user, for tests.
 */
export function giveToUser(paths: string[], opts: { admin?: boolean } = {}): Promise<HandOver> {
  return new Promise((done) => {
    execFile('/usr/bin/osascript', ['-e', handOverScript(opts.admin ?? true), owner(), PROMPT, ...paths], { timeout: 10 * 60_000 }, (err, _stdout, stderr) => {
      if (!err) return done('done')
      // -128: the rider pressed Cancel
      if (/-128/.test(String(stderr))) return done('cancelled')
      console.warn('[update] handing the app over failed', String(stderr).trim() || err)
      done('failed')
    })
  })
}

/** This user, as chown takes them: uid:gid. */
function owner(): string {
  const uid = process.getuid?.()
  const gid = process.getgid?.()
  if (uid === undefined || gid === undefined) throw new Error('no user id on this platform')
  return `${uid}:${gid}`
}

/** argv: owner (uid:gid), the prompt, then the paths. */
export function handOverScript(admin: boolean): string {
  return [
    'on run argv',
    '  set cmd to "true"',
    '  repeat with i from 3 to count of argv',
    '    set p to quoted form of (item i of argv)',
    '    set cmd to cmd & " && if [ -e " & p & " ]; then /usr/sbin/chown -R " & (item 1 of argv) & " " & p & " && /bin/chmod -R u+w " & p & "; fi"',
    '  end repeat',
    admin ? '  do shell script cmd with prompt (item 2 of argv) with administrator privileges' : '  do shell script cmd',
    'end run',
  ].join('\n')
}
