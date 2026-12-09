import { useState } from 'react'
import { Hand } from 'lucide-react'
import { justWaved, sendWave, useWavedAt } from '../../community/waves'
import { Button } from '../../ui/Button'
import { useNow } from '../../ui/useNow'

/** Waves at a friend who's out riding: a note pops up on their screen, with a wave back. */
export function WaveButton({ userId, name, variant = 'secondary' }: { userId: string; name: string; variant?: 'primary' | 'secondary' | 'ghost' }) {
  const at = useWavedAt(userId)
  const now = useNow(5_000)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const waved = justWaved(at, now)
  const wave = async () => {
    setBusy(true)
    setMsg(null)
    try {
      await sendWave(userId)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <span className="inline-flex flex-col items-end">
      <Button size="sm" variant={variant} disabled={busy || waved} onClick={() => void wave()} aria-label={`Wave at ${name}`} data-testid="wave-open">
        <Hand className="size-3.5" /> {waved ? 'Waved' : 'Wave'}
      </Button>
      {msg && (
        <span className="mt-1 max-w-56 text-right text-xs text-bad" role="alert">
          {msg}
        </span>
      )}
    </span>
  )
}
