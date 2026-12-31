import { beforeEach, describe, expect, it } from 'vitest'
import { announceFind, clearFinds, dismissFind, findsStore, foundOnRide } from './finds'
import { rideStore } from '../stores/ride'

describe('finds on the ride being recorded', () => {
  beforeEach(() => {
    clearFinds()
    dismissFind()
    rideStore.setState({ active: true })
  })

  it('keeps one once, and only while a ride records', () => {
    foundOnRide('lavawalk')
    foundOnRide('lavawalk')
    expect(findsStore.getState().ride).toEqual(['lavawalk'])
    clearFinds()
    rideStore.setState({ active: false })
    foundOnRide('lavawalk')
    expect(findsStore.getState().ride).toEqual([])
  })

  it('announces what was found, once a ride, and says when it won’t count', () => {
    announceFind('lavawalk')
    expect(findsStore.getState().shown).toBeNull()
    foundOnRide('lavawalk')
    announceFind('lavawalk')
    expect(findsStore.getState().shown).toEqual({ id: 'lavawalk', counts: true })
    dismissFind()
    announceFind('lavawalk')
    expect(findsStore.getState().shown).toBeNull()
    clearFinds(true)
    foundOnRide('lavawalk')
    announceFind('lavawalk')
    expect(findsStore.getState().shown?.counts).toBe(false)
  })
})
