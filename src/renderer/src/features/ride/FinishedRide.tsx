import { useEffect, useRef } from 'react'
import { useRide } from '../../stores/ride'
import { FtpResultCard } from './FtpResultCard'
import { SavedRideCard } from './SavedRideCard'

/** The finish screen: the ride just saved, over everything about the next one, and scrolled to as it comes. */
export function FinishedRide() {
  const id = useRide((s) => s.lastSaved?.summary.id)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (id) top.current?.scrollIntoView?.({ block: 'start' })
  }, [id])
  return (
    <div ref={top} className="space-y-3 has-[>*]:pt-6 md:has-[>*]:pt-14">
      <FtpResultCard />
      <SavedRideCard />
    </div>
  )
}
