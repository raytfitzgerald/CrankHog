import { Maximize2 } from 'lucide-react'
import { Button } from '../../ui/Button'

/** The ride panel's button that opens its view to the whole window (ExpandedRide), as F does: on the map, 3D and the Pixel Road. */
export function ExpandButton({ onExpand }: { onExpand: () => void }) {
  return (
    <Button size="iconSm" variant="ghost" onClick={onExpand} aria-label="Expand to the whole window" title="Expand to the whole window (F)" data-testid="ride-expand">
      <Maximize2 className="size-4" />
    </Button>
  )
}
