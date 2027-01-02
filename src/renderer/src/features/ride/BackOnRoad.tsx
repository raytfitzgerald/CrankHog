import { Mountain, Route } from 'lucide-react'
import { chooseRoad, useRoadDropped } from '../../journeys/road'
import { courseTickOf, useRide } from '../../stores/ride'
import { Button } from '../../ui/Button'
import { cn } from '../../ui/cn'

/**
 * In the full window, where the trainer's modes don't show: back to the road's own gradient, for a free ride on a
 * journey that ↑ or ↓ has taken off it (or, up a mountain on foot, that any other mode has).
 */
export function BackOnRoad({ className }: { className?: string }) {
  const off = useRide((s) => {
    const j = courseTickOf(s)
    return s.active && s.kind === 'free' && j !== null && !j.scenery && !j.routeRide && !j.trainerOnRoad
  })
  const climb = useRide((s) => s.journeyCourse?.summit !== undefined)
  const dropped = useRoadDropped()
  if (!off || !(climb || dropped)) return null
  const Icon = climb ? Mountain : Route
  return (
    <Button
      size="sm"
      variant="secondary"
      className={cn('pointer-events-auto bg-panel/85 shadow-lg backdrop-blur-sm', className)}
      onClick={() => chooseRoad(true)}
      title={climb ? 'The trainer has a slope of its own. Give it the mountain’s again.' : 'The trainer has a slope of its own. Give it the road’s again.'}
      data-testid="back-on-road"
    >
      <Icon className="size-3.5" /> {climb ? 'Follow the mountain' : 'Follow the road'}
    </Button>
  )
}
