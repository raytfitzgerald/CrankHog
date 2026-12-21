import { useEffect, useState } from 'react'
import { BOARDS, cardOf, sortBoard, type BoardBy, type PetBoardRow } from '@core/battles/board'
import { GYMS } from '@core/battles/gyms'
import { petKind } from '@core/battles/pets'
import { petBouts } from '../../battles/bouts'
import { useGyms } from '../../battles/gyms'
import { usePen } from '../../battles/pen'
import { Card, CardBody, CardHeader } from '../../ui/Card'
import { Segmented } from '../../ui/Segmented'

/** Leaderboards with friends: rating from ranked bouts, wins, gym badges and pets caught. */
export function BoardCard({ me, nameOf }: { me: string; nameOf: (userId: string) => string }) {
  const pen = usePen()
  const gyms = useGyms()
  const [rows, setRows] = useState<PetBoardRow[] | null>(null)
  const [by, setBy] = useState<BoardBy>('rating')
  const [error, setError] = useState<string | null>(null)
  const card = cardOf(pen, Object.keys(gyms.badges).length)
  const cardKey = `${card.badges}.${card.caught}.${card.kinds}`

  // this rider's card goes up whenever it changes, then the board is read again
  useEffect(() => {
    let live = true
    void (async () => {
      try {
        await petBouts.saveCard(card).catch(() => undefined)
        const got = await petBouts.board()
        if (live) {
          setRows(got)
          setError(null)
        }
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardKey])

  const sorted = rows ? sortBoard(rows, by) : []
  const value = (r: PetBoardRow): string =>
    by === 'rating' ? (r.ranked ? `${r.rating} · ${r.ranked} ranked` : 'No ranked bouts') : by === 'wins' ? `${r.wins} won · ${r.losses} lost` : by === 'badges' ? `${r.badges} of ${GYMS.length}` : `${r.caught} caught · ${r.kinds} kinds`
  return (
    <Card data-testid="pet-board">
      <CardHeader title="Leaderboards" subtitle="You and your friends. Rating moves only in ranked bouts, where every pet fights at level 50." />
      <CardBody className="space-y-3 py-4">
        <Segmented ariaLabel="Board" size="sm" value={by} onChange={setBy} options={BOARDS.map((b) => ({ value: b.by, label: b.label }))} />
        {error && <p className="text-sm text-bad">{error}</p>}
        {rows === null ? (
          <p className="text-sm text-ink-dim">Reading the boards…</p>
        ) : (
          <ol className="divide-y divide-line">
            {sorted.map((r, i) => (
              <li key={r.userId} className={`flex items-center justify-between gap-3 py-2 ${r.userId === me ? 'font-semibold' : ''}`}>
                <span>
                  <span className="font-display text-ink-dim">{i + 1}.</span> {r.userId === me ? 'You' : nameOf(r.userId)}
                  {r.topPet && <span className="text-sm font-normal text-ink-dim"> · brings {petKind(r.topPet)?.name ?? 'a pet'}</span>}
                </span>
                <span className="font-display text-sm">{value(r)}</span>
              </li>
            ))}
          </ol>
        )}
      </CardBody>
    </Card>
  )
}
