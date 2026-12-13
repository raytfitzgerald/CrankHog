import { useLiveQuery } from 'dexie-react-hooks'
import { garminDataLine } from '@core/sport/garmin-activity'
import { db } from '../../db/db'
import { useSettings } from '../../stores/settings'

// Garmin's API brand guidelines: wherever Garmin device-sourced data shows (a calendar of activities, charts
// worked out partly from it, what an AI sees), Garmin is credited with the device: "Garmin [device model]",
// once at the top of a page that lists many entries. Shown only while there is Garmin data here.

/** The device models of the Garmin Connect activities kept here, newest first (empty when there are none). */
export function useGarminDevices(): string[] | undefined {
  return useLiveQuery(async () => {
    const rows = await db().activities.filter((a) => a.source === 'garmin').toArray()
    rows.sort((a, b) => b.startedAt - a.startedAt)
    return [...new Set(rows.map((a) => a.device ?? ''))]
  }, [])
}

/**
 * "Includes data from Garmin Forerunner 965." under a page's header, while Garmin Connect's activities are here.
 * `coach`: the coach chat's line, only while the rider lets the coach see Garmin data.
 */
export function GarminCredit({ coach = false }: { coach?: boolean }) {
  const devices = useGarminDevices()
  const allowed = useSettings((s) => s.coach.garminData)
  if (!devices || devices.length === 0 || (coach && !allowed)) return null
  const line = garminDataLine(devices)
  return (
    <p className="-mt-4 mb-4 text-xs text-ink-dim" data-testid="garmin-credit">
      {coach ? `Your coach sees ${line.replace(/^Includes /, '')}` : line}
    </p>
  )
}
