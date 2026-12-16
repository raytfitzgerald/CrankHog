// Handlebar shifter buttons (Zwift Click) to the ride screen. The driver says
// "+ went down"; whichever ride screen is up listens with onShift and does
// what its ↑ / ↓ keys do there.
import { isShifterDriver, type ShifterPress } from '@core/devices/driver'
import type { ShiftDirection } from '@core/ble/codecs'
import type { Runtime } from './composition'

const listeners = new Set<(direction: ShiftDirection) => void>()
const pressListeners = new Set<(press: ShifterPress) => void>()

/** Calls `listener` with 'up' (harder) or 'down' (easier) for each shift press. */
export function onShift(listener: (direction: ShiftDirection) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Every button press, shifting or not (the Devices page's test line). */
export function onShifterPress(listener: (press: ShifterPress) => void): () => void {
  pressListeners.add(listener)
  return () => pressListeners.delete(listener)
}

/** For tests and the Devices page: as though the shifter was pressed. */
export function emitShift(press: ShifterPress): void {
  for (const l of pressListeners) l(press)
  if (press.direction) for (const l of listeners) l(press.direction)
}

export function startShifter(rt: Pick<Runtime, 'devices'>): () => void {
  let offs: (() => void)[] = []
  const bind = () => {
    for (const off of offs) off()
    offs = rt.devices
      .drivers('shifter')
      .filter(isShifterDriver)
      .map((d) => d.onPress(emitShift))
  }
  const offEvents = rt.devices.onEvent((e) => {
    if (e.role === 'shifter' && (e.type === 'connected' || e.type === 'reconnected')) bind()
  })
  bind()
  return () => {
    offEvents()
    for (const off of offs) off()
  }
}
