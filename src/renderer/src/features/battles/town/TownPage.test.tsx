import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BATTLE_RULES, LIVE_TURN_S, readBoutRows } from '@core/battles/match'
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
// challenges to fight on the bike, still being asked: one to me, one from me (opened by a link, as the Inbox does)
const liveAsked = readBoutRows([
  { ...base, id: 'live-to-me', a: 'sam', b: 'me', b_team: null, status: 'asked', turn_s: LIVE_TURN_S },
  { ...base, id: 'live-from-me', b_team: null, status: 'asked', turn_s: LIVE_TURN_S },
  { ...base, id: 'live-won', status: 'over', winner: 'a', ended: 'won', turn_s: LIVE_TURN_S },
])
const xpFromWin = vi.fn(async () => [])
const searchNow: { bout?: string } = {}
const turn = vi.fn(async () => undefined)
const resign = vi.fn(async () => undefined)
const answer = vi.fn(async () => undefined)
// signed in and synced, unless a test sets lastSyncAt back to null (a second device's first sync still running)
const cloudNow = { status: { signedIn: true, available: true }, lastSyncAt: 1 as number | null, lastError: null }
vi.mock('../../../cloud/runtime', () => ({ useCloud: <T,>(pick: (s: typeof cloudNow) => T) => pick(cloudNow) }))
vi.mock('../../../community/runtime', () => ({
  useCommunity: <T,>(pick: (s: unknown) => T) => pick({ profile: { userId: 'me' }, friends: [{ userId: 'sam', name: 'Sam', direction: 'friend' }] }),
  communityStore: { getState: () => ({ profile: { userId: 'me' }, friends: [{ userId: 'sam', name: 'Sam', direction: 'friend' }] }) },
  refreshCommunity: async () => undefined,
}))
vi.mock('../../../community/client', () => ({ community: { riderAvatar: async () => null } }))
vi.mock('../../../wardrobe/store', () => ({ useWardrobe: <T,>(pick: (s: { look: null }) => T) => pick({ look: null }) }))
const team = ['pet.dragon', 'pet.ufo', 'pet.dog'].map((id) => ({ uid: id, id, name: id, kindName: id, type: 'climb', level: 50, tired: false }))
vi.mock('../../../battles/team', () => ({
  useTeam: () => ({ members: team, team }),
  setTeam: vi.fn(),
  LOAN_LEVEL: 5,
  picksOf: (t: typeof team) => t.map((m) => ({ id: m.id, level: m.level })),
  movesOf: (m: { type: 'climb' }) => freshMemory(m.type).moves,
}))
vi.mock('../../../battles/bank', () => ({ useCharges: () => ({ root: 1 }) }))
vi.mock('../../../battles/bouts', () => ({
  useBouts: () => ({ rows: [...rows, ...liveAsked], error: null, refresh: async () => undefined }),
  useHall: () => [],
  useRoam: () => [],
  petBouts: {
    ask: vi.fn(),
    answer: (...a: unknown[]) => answer(...(a as [])),
    resign: (...a: unknown[]) => resign(...(a as [])),
    cancel: vi.fn(),
    saveCard: async () => undefined,
    board: async () => [],
    rivals: async () => [],
    here: async () => true,
  },
  takeTurn: (...a: unknown[]) => turn(...(a as [])),
}))
vi.mock('../../../battles/gyms', () => ({ useGyms: () => ({ badges: { 'gym.yard': 1 }, run: null }), walkIn: vi.fn(), walkOut: vi.fn(), gymTurn: vi.fn() }))
// the pen as read: a starter by default, nobody for a brand new player (penNow.pets emptied)
const penNow = { pets: [{ uid: 'starter', kind: 'pet.dog', name: 'Biscuit', xp: 0, look: 'plain' }] as unknown[], encounters: [], rides: [] }
const PEN_LOADING = { pets: [], encounters: [], rides: [] }
vi.mock('../../../battles/pen', () => ({
  usePen: () => penNow,
  meet: async () => undefined,
  meetFromSave: async () => undefined,
  xpFromWin,
  PEN_LOADING,
  fenGreets: (p: { pets: unknown[] }, syncing = false) => p !== PEN_LOADING && !syncing && !p.pets.length,
  mayStillSync: (c: { signedIn: boolean; available: boolean; lastSyncAt: number | null; lastError: string | null }) =>
    c.available && c.signedIn && c.lastSyncAt === null && c.lastError === null,
  FIRST_SYNC_WAIT_MS: 20_000,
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
vi.mock('./LiveBout', () => ({ LiveBout: (p: { onWon?: () => void }) => (p.onWon ? <button onClick={p.onWon}>live won</button> : null) }))
vi.mock('@tanstack/react-router', () => ({ useSearch: () => searchNow, useNavigate: () => vi.fn() }))

const { TownPage } = await import('./TownPage')
const { TrackScreen } = await import('./screens')

afterEach(cleanup)

describe('the town', () => {
  it('is one window, with the menu a key away', () => {
    render(<TownPage />)
    expect(screen.getByTestId('pet-town')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('menu', { name: 'Menu' })).toBeTruthy()
    // bouts wait on me (Sam's two challenges, one on the bike, and my turn in the other)
    expect(screen.getByText('BOUTS').closest('button')!.textContent).toContain('3')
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
    // press through the lines until the choices come up
    for (let i = 0; i < 6 && !screen.queryByText('Turn it down'); i++) fireEvent.keyDown(window, { key: 'Enter' })
    await act(async () => {
      fireEvent.click(screen.getByText('Take it'))
    })
    expect(answer).toHaveBeenCalledWith('asked', expect.any(Array), BATTLE_RULES)
  })

  it('sets a training track session of the reps picked', () => {
    const ride = vi.fn()
    render(<TrackScreen onRide={ride} onBack={() => undefined} />)
    const go = screen.getByTestId('track-ride') as HTMLButtonElement
    expect(go.disabled).toBe(true)
    // two moves, one rep of the first and two of the second
    const more = screen.getAllByRole('button', { name: /One rep more of/ })
    fireEvent.click(more[0]!)
    fireEvent.click(more[1]!)
    fireEvent.click(more[1]!)
    expect(screen.getByText(/2 of 6 moves/)).toBeTruthy()
    expect(screen.getByTestId('track-preview')).toBeTruthy()
    // the cool-down off (5 min down to nothing), a minute more warm-up, and the easy spin at 3 minutes
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: 'Shorter cool down' }))
    fireEvent.click(screen.getByRole('button', { name: 'Longer warm up' }))
    fireEvent.click(screen.getByRole('button', { name: 'Longer easy spin between reps' }))
    fireEvent.click(screen.getByRole('button', { name: 'Longer easy spin between reps' }))
    fireEvent.click(go)
    const [ids, opts] = ride.mock.calls[0]!
    expect(ids).toHaveLength(2)
    expect(opts).toMatchObject({ warmup: true, cooldown: false, cooldownS: 0, restS: 180 })
    expect(opts.warmupS).toBeGreaterThan(0)
    expect(opts.reps[ids[0]]).toBe(1)
    expect(opts.reps[ids[1]]).toBe(2)
  })

  it('shows the badge case', () => {
    render(<TownPage />)
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByText('BADGES'))
    expect(screen.getByRole('dialog', { name: 'Badge case' }).textContent).toContain('1 of 9')
  })

  it('has the index in its menu: gray and nameless until met, then a card to open', () => {
    render(<TownPage />)
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByText('INDEX'))
    expect(screen.getByRole('dialog', { name: 'Hoggeymon index' }).textContent).toMatch(/1 of \d+ met/)
    // one not met says so, and opens nothing
    fireEvent.click(screen.getAllByRole('button', { name: 'Not met yet' })[0]!)
    expect(document.body.textContent).toContain('Not met yet. ')
    expect(screen.queryByRole('dialog', { name: 'Sausage dog' })).toBeNull()
    // search finds only those met
    const search = screen.getByRole('searchbox')
    fireEvent.change(search, { target: { value: 'drag' } })
    expect(document.body.textContent).toContain('Nobody you’ve met has that name.')
    fireEvent.change(search, { target: { value: 'saus' } })
    fireEvent.click(screen.getByRole('button', { name: /^Sausage dog/ }))
    const card = screen.getByRole('dialog', { name: 'Sausage dog' })
    expect(card.textContent).toContain('From the start')
    fireEvent.click(screen.getByRole('button', { name: 'About' }))
    expect(card.textContent).toContain('One in your Pen, level 1.')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Sausage dog' })).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Hoggeymon index' })).toBeTruthy()
  })

  it('has Fen greet a brand new player, with nothing saved, and offer a starter', () => {
    const was = penNow.pets
    penNow.pets = []
    try {
      render(<TownPage />)
      expect(document.body.textContent).toContain('Nobody walks this country without a Hoggeymon')
    } finally {
      penNow.pets = was
    }
  })
  it('has Fen wait for a second device’s first sync before offering a starter, and not for ever', () => {
    vi.useFakeTimers()
    const was = penNow.pets
    penNow.pets = []
    cloudNow.lastSyncAt = null
    try {
      render(<TownPage />)
      expect(document.body.textContent).not.toContain('Nobody walks this country')
      act(() => void vi.advanceTimersByTime(20_000))
      expect(document.body.textContent).toContain('Nobody walks this country')
    } finally {
      penNow.pets = was
      cloudNow.lastSyncAt = 1
      vi.useRealTimers()
    }
  })
  it('lets both sides answer a challenge to fight on the bike: take it or turn it down, or take it back', async () => {
    const cancel = (await import('../../../battles/bouts')).petBouts.cancel as ReturnType<typeof vi.fn>
    try {
      searchNow.bout = 'live-to-me'
      render(<TownPage />)
      // press through the lines until the choices come up
      for (let i = 0; i < 6 && !screen.queryByText('Turn it down'); i++) fireEvent.keyDown(window, { key: 'Enter' })
      expect(screen.getByText('Turn it down')).toBeTruthy()
      await act(async () => {
        fireEvent.click(screen.getByText('Take it'))
      })
      expect(answer).toHaveBeenCalledWith('live-to-me', expect.any(Array), BATTLE_RULES)
      cleanup()
      searchNow.bout = 'live-from-me'
      render(<TownPage />)
      fireEvent.keyDown(window, { key: 'Enter' })
      await act(async () => {
        fireEvent.click(screen.getByText('Take it back'))
      })
      expect(cancel).toHaveBeenCalledWith('live-from-me')
    } finally {
      delete searchNow.bout
    }
  })
  it('tells the rider in town that their challenge was taken, over a menu too; other news waits for the menu to close', async () => {
    const { boutsStore } = await import('../../../battles/bouts-store')
    boutsStore.setState({ news: [{ id: 'on', kind: 'taken' }] })
    try {
      render(<TownPage />)
      expect(screen.getByTestId('bout-news').textContent).toContain('Sam took your challenge')
      // the clock is running, so it shows over the menu
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(screen.getByTestId('bout-news')).toBeTruthy()
      act(() => screen.getByText('OK').click())
      expect(boutsStore.getState().news).toEqual([])
      act(() => boutsStore.setState({ news: [{ id: 'on', kind: 'declined' }] }))
      expect(screen.queryByTestId('bout-news')).toBeNull()
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(screen.getByTestId('bout-news').textContent).toContain('turned your challenge down')
      act(() => screen.getByText('OK').click())
      expect(screen.queryByTestId('bout-news')).toBeNull()
      expect(boutsStore.getState().news).toEqual([])
    } finally {
      boutsStore.setState({ news: [] })
    }
  })
  it('pays a win on the bike as a turn fight’s, once by the bout’s key', async () => {
    try {
      searchNow.bout = 'live-won'
      render(<TownPage />)
      await act(async () => screen.getByText('live won').click())
      expect(xpFromWin).toHaveBeenCalledWith('bout:live-won', 50)
    } finally {
      delete searchNow.bout
    }
  })
})
