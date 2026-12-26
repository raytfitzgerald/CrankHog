// The rider's battle FTP for showing a move's ask in watts (December 2026, the players' ask: what ride charges a move).
// Read once per screen from the athlete profile; null when the FTP is the app's stand-in, so the ask stays in % of FTP
// rather than watts made up from a guess.
import { useEffect, useState } from 'react'
import { battleFtp } from '@core/battles/clean'
import { athleteSnapshot } from '../db/athlete-repo'

export function useBattleFtp(): number | null {
  const [ftp, setFtp] = useState<number | null>(null)
  useEffect(() => {
    let live = true
    // a profile that can't be read leaves the asks in % of FTP, never an unhandled rejection
    athleteSnapshot().then(
      (a) => {
        if (live) setFtp(a.ftpDefault ? null : battleFtp(a.ftpW))
      },
      () => {},
    )
    return () => {
      live = false
    }
  }, [])
  return ftp
}
