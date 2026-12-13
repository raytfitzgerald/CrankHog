// Watching a friend ride, live (core/community/watch.ts; migration
// *_watch_along.sql): the rider's room and a watcher's seat in someone else's,
// over Supabase Realtime. Shared by main on the Mac (the page may only talk to
// the app itself, and holds no token) and the page in the web and iPhone apps;
// both drive it through WatchSessions.run with the same ops, and hear back
// through `heard`.
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js'
import { EMOTES, readSignal, RIDER_SIGNALS, signalWire, type Emote, type RiderSignal, type WatcherSignal, type WatchHeard } from '@core/community/watch'

export type { WatchHeard }

export type WatchOp =
  /** The rider's room: `open` null shuts it (watching off); `fresh` gives it a new key (a new ride, or someone blocked). */
  | { op: 'room'; open: boolean | null; fresh: boolean }
  /** The rider sends into their room. */
  | { op: 'signal'; signal: RiderSignal }
  /** The rider stops listening to their room (the ride ended). */
  | { op: 'leaveRoom' }
  /** At launch with no ride on: a room left open by an app that never got to close it (a crash, a Mac asleep) shuts; `off` takes it away. */
  | { op: 'reset'; off: boolean }
  /** Joins a friend's room. */
  | { op: 'join'; rider: string }
  /** Still here (about every 30 s), or gone. */
  | { op: 'here'; on: boolean }
  | { op: 'cheer'; body: string | null; emote: Emote | null }
  /** Leaves the friend's room. */
  | { op: 'leave' }

export interface WatchOpResult {
  topic?: string | null
  refused?: 'closed' | 'off' | null
  id?: string
}

/** Every event a room carries: the rider's, and the database's for watchers. */
const EVENTS = [...RIDER_SIGNALS, 'here', 'cheer'] as const

/** One room, listened to (and, for its rider, sent into). */
class RoomLink {
  private readonly channel: RealtimeChannel
  private live = false
  constructor(
    private readonly client: SupabaseClient,
    readonly topic: string,
    onSignal: (s: RiderSignal | WatcherSignal) => void,
    onStatus: (s: 'joined' | 'dropped') => void,
  ) {
    this.channel = client.channel(topic, { config: { private: true, broadcast: { self: false, ack: false } } })
    for (const event of EVENTS)
      this.channel.on('broadcast', { event }, (m: { event?: string; payload?: unknown }) => {
        const s = readSignal(m.event ?? event, m.payload)
        if (s) onSignal(s)
      })
    this.channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        this.live = true
        onStatus('joined')
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        // realtime-js tries again by itself after an error or a time-out; a room it was refused stays refused
        if (this.live || status !== 'CLOSED') onStatus('dropped')
        this.live = false
      }
    })
  }
  /** Sends into the room (the rider's only); resolves once it's gone, or at once while the room isn't joined. */
  async send(s: RiderSignal): Promise<void> {
    if (!this.live) return
    const { event, payload } = signalWire(s)
    await this.channel.send({ type: 'broadcast', event, payload }).catch(() => undefined)
  }
  async close(): Promise<void> {
    this.live = false
    await this.client.removeChannel(this.channel)
  }
}

/** The database's side: rooms, joining, and what watchers say (all through security-definer functions). */
export class WatchApi {
  constructor(
    private readonly client: SupabaseClient,
    private readonly check: <T>(p: PromiseLike<{ data: T; error: unknown }>) => Promise<T>,
  ) {}

  /** The rider's room (watch_set): its name, or null when shut. */
  async setRoom(open: boolean | null, fresh: boolean): Promise<string | null> {
    return ((await this.check(this.client.rpc('watch_set', { p_open: open, p_new: fresh }))) as string | null) ?? null
  }

  /** Joins a friend's room (watch_join): its name, or why not. */
  async join(rider: string): Promise<{ topic: string | null; refused: 'closed' | 'off' | null }> {
    const rows = (await this.check(this.client.rpc('watch_join', { p_rider: rider }))) as { topic: string | null; refused: string | null } | { topic: string | null; refused: string | null }[]
    const r = Array.isArray(rows) ? rows[0] : rows
    const refused = r?.refused === 'closed' ? 'closed' : r?.refused ? 'off' : null
    return { topic: refused ? null : (r?.topic ?? null), refused }
  }

  async here(rider: string, on: boolean): Promise<void> {
    await this.check(this.client.rpc('watch_here', { p_rider: rider, p_on: on }))
  }

  async cheer(rider: string, body: string | null, emote: Emote | null): Promise<string> {
    return (await this.check(this.client.rpc('watch_cheer', { p_rider: rider, p_body: body, p_emote: emote }))) as string
  }

  /** Listens to a room; the private channel's token comes from the signed-in session. */
  async listen(topic: string, onSignal: (s: RiderSignal | WatcherSignal) => void, onStatus: (s: 'joined' | 'dropped') => void): Promise<RoomLink> {
    await this.client.realtime.setAuth()
    return new RoomLink(this.client, topic, onSignal, onStatus)
  }
}

/**
 * This device's room (while its rider rides with watching on) and its seat in a friend's room (while watching one):
 * one of each at most. Main and the web shim each keep one and pass its ops through.
 */
export class WatchSessions {
  private room: RoomLink | null = null
  private seat: { rider: string; link: RoomLink | null } | null = null

  constructor(
    private readonly api: () => WatchApi,
    private readonly heard: (h: WatchHeard) => void,
  ) {}

  async run(op: WatchOp): Promise<WatchOpResult> {
    switch (op.op) {
      case 'room': {
        const topic = await this.api().setRoom(op.open, op.fresh)
        if (this.room?.topic !== topic) {
          const old = this.room
          this.room = null
          // the old room's watchers are told to join again (someone was blocked, and they can't follow)
          if (old && topic) await old.send({ kind: 'moved' })
          await old?.close()
          if (topic) {
            this.room = await this.api().listen(
              topic,
              (signal) => this.heard({ role: 'rider', signal }),
              (status) => this.heard({ role: 'rider', status }),
            )
          }
        }
        return { topic }
      }
      case 'signal':
        void this.room?.send(op.signal)
        return {}
      case 'leaveRoom': {
        const old = this.room
        this.room = null
        if (old) {
          await old.send({ kind: 'end' })
          await old.close()
          // the ride is over: nobody new finds the room, and friends no longer see a ride to watch
          await this.api()
            .setRoom(false, false)
            .catch(() => undefined)
        }
        return {}
      }
      case 'reset':
        if (!this.room) await this.api().setRoom(op.off ? null : false, false)
        return {}
      case 'join': {
        if (this.seat?.rider !== op.rider) await this.leaveSeat()
        const { topic, refused } = await this.api().join(op.rider)
        if (refused) {
          this.heard({ role: 'watcher', status: refused })
          return { topic: null, refused }
        }
        const seat = { rider: op.rider, link: null as RoomLink | null }
        if (this.seat?.link) await this.seat.link.close()
        this.seat = seat
        seat.link = await this.api().listen(
          topic!,
          (signal) => this.seat === seat && this.heard({ role: 'watcher', signal }),
          (status) => this.seat === seat && this.heard({ role: 'watcher', status }),
        )
        return { topic, refused: null }
      }
      case 'here':
        if (this.seat) await this.api().here(this.seat.rider, op.on)
        return {}
      case 'cheer': {
        if (!this.seat) throw new Error('You’re not watching anyone.')
        if (op.emote !== null && !(EMOTES as readonly string[]).includes(op.emote)) throw new Error('Not an emote.')
        return { id: await this.api().cheer(this.seat.rider, op.body, op.emote) }
      }
      case 'leave':
        await this.leaveSeat()
        return {}
    }
  }

  private async leaveSeat(): Promise<void> {
    const seat = this.seat
    this.seat = null
    if (!seat) return
    await this.api()
      .here(seat.rider, false)
      .catch(() => undefined)
    await seat.link?.close()
  }

  /** Signed out, or the app closing: out of both rooms. */
  async closeAll(): Promise<void> {
    await this.run({ op: 'leaveRoom' }).catch(() => undefined)
    await this.leaveSeat().catch(() => undefined)
  }
}
