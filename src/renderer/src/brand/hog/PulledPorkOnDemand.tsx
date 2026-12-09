// The pulled pork, fetched only once it's shown (`use-pulled-pork`).
import { lazy, Suspense } from 'react'

const PulledPork = lazy(() => import('./PulledPork').then((m) => ({ default: m.PulledPork })))

export function PulledPorkOnDemand({ onClose }: { onClose: () => void }) {
  return (
    <Suspense fallback={null}>
      <PulledPork onClose={onClose} />
    </Suspense>
  )
}
