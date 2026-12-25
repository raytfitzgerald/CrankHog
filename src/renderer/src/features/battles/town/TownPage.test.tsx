import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BATTLE_RULES, readBoutRows } from '@core/battles/match'
import { freshMemory } from '@core/battles/learnset'

// The town drawn without a canvas (jsdom): the world can't be walked, but everything over it opens from the menu, in
// the same window: the post office's bouts, a bout on with my turn to take, the badge case.
const base = {
  a: 'me',
  b: 'sam',
  ranked: false,
  turn_s: 60,
  rules: BATTLE_RULES,
  round: 1,
  due_at: new Date(Date.now() + 60_000).toISOString(),
  winner: null,
  ended: null,
  rounds: [],
  mine: null,
  theirs_in: true,
  a_team: [
    { id: 'pet.dragon', level: 50 },
    { id: 'pet.ufo', level: 50 },
    { id: 'pet.dog', level: 50 },
  ],
  b_team: [
    { id: 'pet.ghost', level: 50 },
    { id: 'pet.crab', level: 50 },
    { id: 'pet.goose', level: 50 },
  ],
}
const rows = readBoutRows([
  { ...base, id: 'on', status: 'on' },
  { ...base, id: 'asked', a: 'sam', b: 'me', b_team: null, status: 'asked' },
])
const turn = vi.fn(async () => undefined)
const resign = vi.fn(async () => undefined)
const answer = vi.fn(async () => undefined)
vi.mock('../../../cloud/runtime', () => ({ useCloud: <T,>(pick: (s: { status: { signedIn: boolean } }) => T) => pick({ status: { signedIn: true } }) }))
vi.mock('../../../community/runtime', () => ({
  useCommunity: <T,>(pick: (s: unknown) => T) => pick({ profile: { userId: 'me' }, friends: [{ userId: 'sam', name: 'Sam', direction: 'friend' }] }),
}))
vi.mock('../../../community/client', () => ({ community: { riderAvatar: async () => null } }))
vi.mock('../../../wardrobe/store', () => ({ useWardrobe: <T,>(pick: (s: { look: null }) => T) => pick({ look: null }) }))
const team = ['pet.dragon', 'pet.ufo', 'pet.dog'].map((id) => ({ uid: id, id, name: id, kindName: id, type: 'climb', level: 50, tired: false }))
vi.mock('../../../battles/team', () => ({
  useTeam: () => ({ members: team, team }),
  setTeam: vi.fn(),
  picksOf: (t: typeof team) => t.map((m) => ({ id: m.id, level: m.level })),
  movesOf: (m: { type: 'climb' }) => freshMemory(m.type).moves,
}))
vi.mock('../../../battles/bank', () => ({ useCharges: () => ({ root: 1 }) }))
vi.mock('../../../battles/bouts', () => ({
  useBouts: () => ({ rows, error: null, refresh: async () => undefined }),
  useHall: () => [],
  useRoam: () => [],
  petBouts: {
    ask: vi.fn(),
    answer: (...a: unknown[]) => answer(...(a as [])),
    resign: (...a: unknown[]) => resign(...(a as [])),
    cancel: vi.fn(),
    saveCard: async () => undefined,
    board: async () => [],
  },
  takeTurn: (...a: unknown[]) => turn(...(a as [])),
}))
vi.mock('../../../battles/gyms', () => ({ useGyms: () => ({ badges: { 'gym.yard': 1 }, run: null }), walkIn: vi.fn(), walkOut: vi.fn(), gymTurn: vi.fn() }))
vi.mock('../../../battles/pen', () => ({
  usePen: () => ({ pets: [{ uid: 'starter', kind: 'pet.dog', name: 'Biscuit', xp: 0, look: 'plain' }], encounters: [], rides: [] }),
  HOG_BALL: 'hog-ball',
  chooseStarter: vi.fn(),
  keepPet: vi.fn(),
  letPetGo: vi.fn(),
  startFight: vi.fn(),
  wildTurn: vi.fn(),
  STAGES: () => [],
  evolveInPen: vi.fn(),
  notNowInPen: vi.fn(),
}))
vi.mock('../../../hogbucks/shop', () => ({ buyItem: vi.fn(), tapKey: () => 'k', useItem: vi.fn() }))
vi.mock('../../../hogbucks/store', () => ({ useHogbucks: <T,>(pick: (s: { owned: never[] }) => T) => pick({ owned: [] }) }))
vi.mock('../arena/BattleArena', () => ({ BattleArena: () => <div data-testid="arena" /> }))
vi.mock('./LiveBout', () => ({ LiveBout: () => null }))
vi.mock('@tanstack/react-router', () => ({ useSearch: () => ({}), useNavigate: () => vi.fn() }))

const { TownPage } = await import('./TownPage')
const { TrackScreen } = await import('./screens')

afterEach(cleanup)

describe('the town', () => {
  it('is one window, with the menu a key away', () => {
    render(<TownPage />)
    expect(screen.getByTestId('pet-town')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('menu', { name: 'Menu' })).toBeTruthy()
    // a bout waits on me (Sam's challenge, and my turn in the other)
    expect(screen.getByText('BOUTS').closest('button')!.textContent).toContain('2')
  })

  it('opens the post office from the menu, a bout from it, and takes a turn in the arena', async () => {
    render(<TownPage />)
    fireEvent.click(screen.getByText(/^MENU/))
    fireEvent.click(screen.getByText('BOUTS'))
    expect(screen.getByRole('dialog', { name: 'Post office' })).toBeTruthy()
    const sam = screen.getAllByText(/Sam/)
    fireEvent.click(sam.find((el) => el.closest('[data-i="1"]'))!)
    expect(screen.getByTestId('town-fight')).toBeTruthy()
    fireEvent.click(screen.getByText('FIGHT'))
    const move = screen.getByRole('menu', { name: 'Moves' }).querySelector('button:not([aria-disabled])') as HTMLButtonElement
    await act(async () => {
      fireEvent.click(move)
    })
    expect(turn).toHaveBeenCalled()
  })

  it('asks before giving up a bout, and says what it costs', async () => {
    render(<TownPage />)
    fireEvent.click(screen.getByText(/^MENU/))
    fireEvent.click(screen.getByText('BOUTS'))
    fireEvent.click(screen.getAllByText(/Sam/).find((el) => el.closest('[data-i="1"]'))!)
    fireEvent.click(screen.getByText('RUN'))
    fireEvent.click(screen.getByText(/Give up/))
    expect(resign).not.toHaveBeenCalled()
    expect(screen.getByText('Are you sure?', { selector: 'p' })).toBeTruthy()
    expect(screen.getByText(/counts as a loss/)).toBeTruthy()
    fireEvent.click(screen.getByText('Fight on'))
    expect(screen.queryByText(/counts as a loss/)).toBeNull()
    fireEvent.click(screen.getByText('RUN'))
    await act(async () => {
      fireEvent.click(screen.getByText(/Give up/))
    })
    await act(async () => {
      fireEvent.click(screen.getAllByText(/Give up/).at(-1)!)
    })
    expect(resign).toHaveBeenCalledWith('on')
  })

  it('answers a challenge in a talk box', async () => {
    render(<TownPage />)
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.click(screen.getByText('BOUTS'))
    fireEvent.click(screen.getAllByText(/Sam/).find((el) => el.closest('[data-i="2"]'))!)
    // the words type out; a press finishes them and the choices come up
    fireEvent.keyDown(window, { key: 'Enter' })
    await act(async () => {
      fireEvent.click(screen.getByText('Take it'))
    })
    expect(answer).toHaveBeenCalledWith('asked', expect.any(Array))
  })

  it('sets a training track session of the moves picked', () => {
    const ride = vi.fn()
    render(<TrackScreen onRide={ride} onBack={() => undefined} />)
    const list = screen.getByRole('menu', { name: 'Moves to charge' })
    const rows = list.querySelectorAll('button')
    expect(screen.getByText('Pick moves to charge').closest('button')!.getAttribute('aria-disabled')).toBe('true')
    // the ride, then the warm-up, the cool-down and the easy spin, then the moves
    fireEvent.click(rows[4]!)
    fireEvent.click(rows[5]!)
    expect(screen.getByText(/2 of 6 picked/)).toBeTruthy()
    expect(screen.getByTestId('track-preview')).toBeTruthy()
    // the cool-down off, and the easy spin from 2 minutes to 3
    fireEvent.click(rows[2]!)
    fireEvent.click(rows[3]!)
    fireEvent.click(rows[0]!)
    expect(ride).toHaveBeenCalledWith([expect.any(String), expect.any(String)], { warmup: true, cooldown: false, restS: 180 })
  })

  it('shows the badge case', () => {
    render(<TownPage />)
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByText('BADGES'))
    expect(screen.getByRole('dialog', { name: 'Badge case' }).textContent).toContain('1 of 8')
  })
})
