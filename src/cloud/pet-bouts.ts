// Pet battles with friends in the cloud (supabase/migrations/*_pet_bouts.sql,
// pet-battles branch): ask a friend, answer, take turns, report who won. The
// database keeps the turns and the clock, hiding each side's turn until both
// are in; the bout itself is replayed on the phone (core/battles/match.ts).
import type { SupabaseClient } from '@supabase/supabase-js'
import { BATTLE_RULES, DEFAULT_CLOCK, readBoutRows, TURN_CLOCKS, type BoutRow, type TeamPick, type Turn, type TurnClock } from '@core/battles/match'
import type { SideId } from '@core/battles/bout'
import { readBoardRows, type PetBoardRow } from '@core/battles/board'
import { readHallRows, type HallFriend } from '@core/battles/hub/hall'
import { readRoamRows, type RoamFriend } from '@core/battles/hub/roam'
import type { Dir } from '@core/world/types'

export class PetBoutsApi {
  constructor(
    private readonly client: SupabaseClient,
    private readonly check: <T>(p: PromiseLike<{ data: T; error: unknown }>) => Promise<T>,
  ) {}

  private rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    return this.check(this.client.rpc(fn, args)) as Promise<T>
  }

  /** Ask a friend for a bout with these three, on a clock. Returns the bout's id. */
  ask(friendId: string, team: readonly TeamPick[], opts: { ranked?: boolean; clock?: TurnClock } = {}): Promise<string> {
    return this.rpc<string>('pet_bout_ask', {
      p_friend: friendId,
      p_team: team,
      p_ranked: opts.ranked ?? false,
      p_turn_s: TURN_CLOCKS[opts.clock ?? DEFAULT_CLOCK],
      p_rules: BATTLE_RULES,
    })
  }

  /**
   * Take a bout with your three, or turn it down with none. `rules`: the ask's own, so one asked from a build before
   * luck is fought by the rules it was asked under (match.ts PLAYABLE_RULES).
   */
  async answer(boutId: string, team: readonly TeamPick[] | null, rules: number = BATTLE_RULES): Promise<void> {
    await this.rpc('pet_bout_answer', { p_id: boutId, p_team: team, p_rules: rules })
  }

  /** Take back an ask nobody has answered. */
  async cancel(boutId: string): Promise<void> {
    await this.rpc('pet_bout_cancel', { p_id: boutId })
  }

  /** Close a bout asked under rules too old to play out: no result for either side. */
  async retire(boutId: string): Promise<void> {
    await this.rpc('pet_bout_retire', { p_id: boutId })
  }

  /** Give up a bout under way: they win it. */
  async resign(boutId: string): Promise<void> {
    await this.rpc('pet_bout_resign', { p_id: boutId })
  }

  /** Your turn for this round. */
  async turn(boutId: string, round: number, turn: Turn): Promise<void> {
    await this.rpc('pet_bout_turn', { p_id: boutId, p_round: round, p_turn: turn })
  }

  /** Who won, as this phone's replay has it. Returns the bout's status: over once the loser agrees, or the clock runs out on them. */
  result(boutId: string, winner: SideId): Promise<string> {
    return this.rpc<string>('pet_bout_result', { p_id: boutId, p_winner: winner })
  }

  /** Past the clock, settle it: whoever went this round wins. Returns the bout's status. */
  timeout(boutId: string): Promise<string> {
    return this.rpc<string>('pet_bout_timeout', { p_id: boutId })
  }

  /** My bouts of the last 30 days, newest first. */
  async mine(): Promise<BoutRow[]> {
    return readBoutRows(await this.rpc<unknown>('my_pet_bouts', {}))
  }

  /** The rider and their friends: rating, wins, badges, pets caught. */
  async board(): Promise<PetBoardRow[]> {
    return readBoardRows(await this.rpc<unknown>('pet_board', {}))
  }

  /** In the live hall, or gone from it (*_pet_hall.sql). */
  async hallHere(on: boolean): Promise<void> {
    await this.rpc('pet_hall_here', { p_on: on })
  }

  /** Where this rider stands in the town, or null as they leave it (*_pet_world.sql). */
  async worldHere(place: { map: string; x: number; y: number; dir: Dir } | null): Promise<void> {
    await this.rpc(
      'pet_world_here',
      place ? { p_map: place.map, p_x: place.x, p_y: place.y, p_dir: place.dir } : { p_map: null, p_x: null, p_y: null, p_dir: null },
    )
  }

  /** Everyone out on one of the town's maps now, and where. */
  async worldNow(map: string): Promise<RoamFriend[]> {
    return readRoamRows(await this.rpc<unknown>('pet_world_now', { p_map: map }), map)
  }

  /** Friends standing in the live hall now. */
  async hallNow(): Promise<HallFriend[]> {
    return readHallRows(await this.rpc<unknown>('pet_hall_now', {}))
  }

  /** Put up what this rider's pen holds, for the boards. */
  async saveCard(badges: number, caught: number, kinds: number): Promise<void> {
    await this.rpc('pet_card_save', { p_badges: badges, p_caught: caught, p_kinds: kinds })
  }
}
