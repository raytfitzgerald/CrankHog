// A ride moment (the picture CrankHog takes of a ride's best moments) posted
// to one of the rider's crews' smack boards. The picture is drawn again here
// (no more than 1600 px across, as a JPEG, which leaves nothing but the
// pixels), goes into the rider's own Storage folder, and the crew can see it
// while the post is up.
import { useState } from 'react'
import { Check, Users } from 'lucide-react'
import { agreedToTerms } from '@core/community/safety'
import { bridgeCloud, useCloud } from '../../../cloud/runtime'
import { community } from '../../../community/client'
import { useCommunity } from '../../../community/runtime'
import { useSettings } from '../../../stores/settings'
import { Button } from '../../../ui/Button'
import { Select } from '../../../ui/form'

const MAX_PX = 1600

/** The picture at `url`, drawn again as a JPEG no wider or taller than MAX_PX. */
async function pictureBytes(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob())
  const scale = Math.min(1, MAX_PX / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw the picture.')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
  if (!blob) throw new Error('Could not draw the picture.')
  return new Uint8Array(await blob.arrayBuffer())
}

export function SendMomentToCrew({ url, caption }: { url: string; caption: string }) {
  const signedIn = useCloud((s) => s.status.signedIn)
  const agreed = useSettings((s) => agreedToTerms(s.community))
  const all = useCommunity((s) => s.crews)
  const crews = all.filter((c) => c.myStatus === 'member')
  const [crew, setCrew] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [msg, setMsg] = useState<string | null>(null)
  if (!signedIn || !agreed || crews.length === 0) return null
  const send = async () => {
    const to = crew || crews[0]!.id
    setState('busy')
    setMsg(null)
    const id = crypto.randomUUID()
    try {
      const bytes = await pictureBytes(url)
      // the crew can read a picture of 2 MB or less (supabase crew_picture_visible): say so before it goes up
      if (bytes.length > 2_000_000) throw new Error('That picture is too big to post: 2 MB at most.')
      await bridgeCloud.putBlob(`crew/${id}.jpg`, bytes)
      await community.crewPost(to, { id, body: caption.slice(0, 280) || null, sticker: null, picture: true, mentions: [] })
      setState('sent')
    } catch (e) {
      await bridgeCloud.removeBlobs([`crew/${id}.jpg`]).catch(() => undefined)
      setMsg(e instanceof Error ? e.message : String(e))
      setState('idle')
    }
  }
  if (state === 'sent')
    return (
      <span className="inline-flex items-center gap-1 text-xs text-good">
        <Check className="size-3.5" aria-hidden /> On the smack board
      </span>
    )
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {crews.length > 1 && (
        <Select value={crew} onChange={(e) => setCrew(e.target.value)} aria-label="Crew" className="w-auto py-1 text-xs">
          {crews.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      )}
      <Button size="sm" variant="ghost" disabled={state === 'busy'} onClick={() => void send()} data-testid="moment-to-crew">
        <Users className="size-3.5" /> {crews.length > 1 ? 'Post' : `Post to ${crews[0]!.name}`}
      </Button>
      {msg && <span className="text-xs text-bad">{msg}</span>}
    </span>
  )
}
