import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { COMMUNITY_TERMS_VERSION } from '@core/community/safety'
import type { LiveRide } from '@shared/live'
import { cloudStore } from '../../cloud/runtime'
import { rideWithFriendsStore } from '../../community/ride-with-friends'
import { rideStore } from '../../stores/ride'
import { settingsStore } from '../../stores/settings'
import { RideWithFriendsBox, RidingWithFriends } from './RidingWithFriends'

const RIDE = rideStore.getState()
const SETTINGS = settingsStore.getState()
const CLOUD = cloudStore.getState()
const FRIENDS = rideWithFriendsStore.getState()

const riding = () => act(() => rideStore.setState({ active: true, rideId: 'r1', snapshot: { state: 'riding', distanceM: 100, movingS: 30 } as LiveRide }))
const community = (patch: Partial<typeof SETTINGS.community>) =>
  settingsStore.setState({ ...SETTINGS, community: { ...SETTINGS.community, termsAgreed: COMMUNITY_TERMS_VERSION, termsAccepted: COMMUNITY_TERMS_VERSION, ...patch } })

beforeEach(() => {
  rideStore.setState(RIDE, true)
  rideWithFriendsStore.setState(FRIENDS, true)
  cloudStore.setState({ ...CLOUD, status: { ...CLOUD.status, available: true, signedIn: true } })
  community({})
})
afterEach(() => {
  cleanup()
  cloudStore.setState(CLOUD, true)
  settingsStore.setState(SETTINGS, true)
})

describe('RideWithFriendsBox', () => {
  it('starts ticked and unticks for the ride about to start', () => {
    render(<RideWithFriendsBox />)
    const box = screen.getByTestId('ride-with-friends-check') as HTMLInputElement
    expect(box.checked).toBe(true)
    fireEvent.click(box)
    expect(rideWithFriendsStore.getState().withFriends).toBe(false)
  })

  it('isn’t offered with the switch off, rides not shared, or signed out', () => {
    community({ rideWithFriends: { on: false, watts: true } })
    const { rerender } = render(<RideWithFriendsBox />)
    expect(screen.queryByTestId('ride-with-friends-box')).toBeNull()
    community({ shareRides: false })
    rerender(<RideWithFriendsBox />)
    expect(screen.queryByTestId('ride-with-friends-box')).toBeNull()
    community({})
    act(() => cloudStore.setState({ ...CLOUD, status: { ...CLOUD.status, signedIn: false } }))
    rerender(<RideWithFriendsBox />)
    expect(screen.queryByTestId('ride-with-friends-box')).toBeNull()
  })
})

describe('RidingWithFriends', () => {
  it('shows nothing before the ride', () => {
    render(<RidingWithFriends />)
    expect(screen.queryByTestId('riding-with-friends')).toBeNull()
  })

  it('lists friends out riding by first name, with their watts or paused', () => {
    render(<RidingWithFriends />)
    riding()
    expect(screen.getByTestId('riding-with-friends').dataset.state).toBe('alone')
    act(() =>
      rideWithFriendsStore.setState({
        out: true,
        rideId: 'r1',
        friends: [
          { userId: 'w', name: 'Will Turner', watts: 250, paused: false, at: 0 },
          { userId: 's', name: 'Sam Okafor', watts: null, paused: true, at: 0 },
        ],
      }),
    )
    const rows = screen.getAllByTestId('riding-friend').map((el) => el.textContent)
    expect(rows).toEqual(['Will250 W', 'Sampaused'])
  })

  it('rides solo, and with friends again', () => {
    render(<RidingWithFriends />)
    riding()
    fireEvent.click(screen.getByTestId('riding-with-friends-off'))
    expect(rideWithFriendsStore.getState().withFriends).toBe(false)
    expect(screen.getByTestId('riding-with-friends').dataset.state).toBe('solo')
    fireEvent.click(screen.getByTestId('riding-with-friends-on'))
    expect(rideWithFriendsStore.getState().withFriends).toBe(true)
  })

  it('never shows friends heard on another ride', () => {
    render(<RidingWithFriends />)
    riding()
    act(() => rideWithFriendsStore.setState({ out: true, rideId: 'old', friends: [{ userId: 'w', name: 'Will', watts: 200, paused: false, at: 0 }] }))
    expect(screen.queryAllByTestId('riding-friend')).toHaveLength(0)
  })
})
