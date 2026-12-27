import { useEffect } from 'react'
import { CupSoda, Utensils } from 'lucide-react'
import { ALARM_SHOW_MS, FLASH_PERIOD_MS, fuelingWords } from '@core/ride/fueling'
import { dismissFuelAlarm, useRide } from '../../stores/ride'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { useReducedMotion } from '../../ui/use-reduced-motion'

/**
 * Time to eat or drink, said with the whole window: it pulses amber once a second behind a card big enough to read from
 * the bike, over the full-window ride too, until Got it, Esc or ALARM_SHOW_MS. Only the card takes clicks, so the
 * ride's buttons still work under it. Under Reduce Motion nothing flashes: the frame round the window and the card stay
 * still.
 */
export function FuelAlarm() {
  const alarm = useRide((s) => s.fuelAlarm)
  const imperial = useSettings((s) => s.units) === 'imperial'
  const still = useReducedMotion()
  useEffect(() => {
    if (!alarm) return
    const id = setTimeout(dismissFuelAlarm, Math.max(0, alarm.at + ALARM_SHOW_MS - Date.now()))
    // heard before the page: Esc puts the alarm away first, and leaves the full window or an open dialog as it is
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      dismissFuelAlarm()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      clearTimeout(id)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [alarm])
  if (!alarm) return null
  const { title, body } = fuelingWords(alarm.reminders, imperial)
  const Icon = alarm.reminders.some((r) => r.kind === 'eat') ? Utensils : CupSoda
  return (
    <div className="pointer-events-none fixed inset-0 z-[65]" data-testid="fuel-alarm">
      <div className="absolute inset-0 border-8 border-warn" aria-hidden />
      {!still && <div className="absolute inset-0 bg-warn/45" style={{ animation: `fuel-flash ${FLASH_PERIOD_MS}ms ease-in-out infinite` }} aria-hidden data-testid="fuel-flash" />}
      <div className="absolute inset-x-0 top-[22%] flex justify-center px-6">
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border-2 border-warn bg-panel px-6 py-4 shadow-2xl">
          <Icon className="size-10 shrink-0 text-warn" aria-hidden />
          <div className="min-w-0" role="alert">
            <div className="font-display text-3xl font-bold leading-tight sm:text-4xl">{title}</div>
            <div className="mt-0.5 text-base text-ink-dim">{body}</div>
          </div>
          <Button variant="primary" className="pointer-coarse:min-h-11" onClick={dismissFuelAlarm} title="Put it away (Esc)" data-testid="fuel-alarm-done">
            Got it
          </Button>
        </div>
      </div>
    </div>
  )
}
