// Standing apart: the sprites are taller than a tile, so two people a tile apart up and down stand in each other, and
// two side by side touch noses. While Loin stands still next to someone, they step a little apart, sideways only, and
// only toward room: nobody is ever pushed into someone else, a prop, the tricycle or a hay bike. Props and graves never
// move. Pure, so the renderer and the tests agree.

/** Someone or something on the map near Loin. */
export interface Spot {
  readonly x: number
  readonly y: number
  /** Never steps aside (a prop, a grave, someone walking). */
  readonly fixed?: boolean
  /** Low enough that standing next to it needs no step aside (a grave's mound, a sign). */
  readonly low?: boolean
  /**
   * Lying down, but with the feet up at one end as high as a head (someone asleep on their side, Hester at midsummer):
   * Loin standing straight below it steps aside as he would from someone standing, or her shoes sit on his head.
   */
  readonly feet?: boolean
  /** (Chapter 8 round 4) Which way they face: straight above or below Loin and facing him while he faces them, neither steps aside. */
  readonly dir?: 'up' | 'down' | 'left' | 'right'
  /**
   * (Chapter 8 round 20) Sat on the ground: low, so nobody steps aside for them up and down, but their body still fills
   * their tile, so nobody is pushed sideways into it (held Ivo on the Pan, with the lurcher below Loin on his right).
   */
  readonly sits?: boolean
}

/** How far Loin steps aside for someone above or below him, and they the other way, in grid pixels. */
export const STEP_UP_DOWN = 12
/** How far apart side by side, each way. */
export const STEP_SIDE = 7

/**
 * How far apart up and down two people a tile apart stand when there's no room sideways for either (a crowd round a
 * stall): the one above stands this much higher, the one below this much lower, in grid pixels. Half that when they
 * did step aside, so a head never sits in the face above it.
 */
export const NUDGE_UP_DOWN = 6

/**
 * Pixels each steps sideways: `me` for Loin, `spots` in the order given (0 for those that stay); and up or down
 * (`meDy`, `dys`) when someone stands straight above or below him.
 */
export function apart(me: { x: number; y: number; dir?: Spot['dir'] }, spots: readonly Spot[], pip?: { x: number; y: number } | null): { me: number; spots: number[]; meDy: number; dys: number[]; pip: number } {
  const tall = spots.filter((s) => !s.low)
  const at = (x: number, y: number) => tall.some((s) => s.x === x && s.y === y)
  const satAt = (x: number, y: number) => spots.some((s) => s.low && s.sits && s.x === x && s.y === y)
  // (Chapter 8 round 4) face to face across a tile, up and down (a talk): neither steps aside, so they line up and look
  // at each other; the lift up and down still keeps a head out of the face above
  const facing = (s: Spot) => !s.low && !s.fixed && s.x === me.x && ((s.y === me.y - 1 && me.dir === 'up' && s.dir === 'down') || (s.y === me.y + 1 && me.dir === 'down' && s.dir === 'up'))
  const faceToFace = spots.filter((s) => s.x === me.x && Math.abs(s.y - me.y) === 1 && !s.low).length === 1 && spots.some(facing)
  // a column beside a tile is crowded when anyone stands in it a row up, level, or a row down
  // (someone sat on the ground counts only on their own row: their body fills their tile, their head reaches no higher)
  const crowded = (x: number, y: number, skip?: { x: number; y: number }) =>
    [-1, 0, 1].some((dy) => !(skip && skip.x === x && skip.y === y + dy) && at(x, y + dy)) || (!(skip && skip.x === x && skip.y === y) && satAt(x, y))
  const vertical = at(me.x, me.y - 1) || at(me.x, me.y + 1) || spots.some((s) => s.feet && s.x === me.x && s.y === me.y - 1)
  const leftSide = at(me.x - 1, me.y), rightSide = at(me.x + 1, me.y)
  // (Chapter 8 final check) Loin's own step aside also keeps off a column with someone sat a row up: stepped under them,
  // his head sits on their lap (held Ivo's tied wrists at the raid, Loin on (3,5) with Gristle on (2,4))
  const sideFree = (x: number) => !crowded(x, me.y) && !satAt(x, me.y - 1)
  const leftFree = sideFree(me.x - 1), rightFree = sideFree(me.x + 1)
  // Pip, beside him (level or a row off): he'd rather step the other way, so the two never share a half tile
  const pipSide = pip && Math.abs(pip.x - me.x) === 1 && Math.abs(pip.y - me.y) <= 1 ? Math.sign(pip.x - me.x) : 0
  let mine = 0
  if (vertical && faceToFace) mine = 0
  else if (vertical) {
    const first = pipSide === -1 ? 1 : -1
    const free = (d: number) => (d < 0 ? leftFree : rightFree)
    mine = free(first) ? first * STEP_UP_DOWN : free(-first) ? -first * STEP_UP_DOWN : 0
  } else if (leftSide && !rightSide && rightFree) mine = STEP_SIDE
  else if (rightSide && !leftSide && leftFree) mine = -STEP_SIDE
  else if (!leftSide && !rightSide) {
    // only someone on a corner (a row up or down, a tile over): his head in their side, or theirs in his
    const cornerLeft = at(me.x - 1, me.y - 1) || at(me.x - 1, me.y + 1), cornerRight = at(me.x + 1, me.y - 1) || at(me.x + 1, me.y + 1)
    if (cornerLeft && !cornerRight && rightFree) mine = STEP_SIDE
    else if (cornerRight && !cornerLeft && leftFree) mine = -STEP_SIDE
  }
  // the only way he can step is toward her: she hops the same way off it if there's room past her, or he stays put
  let pipDx = 0
  if (pip && pipSide && Math.sign(mine) === pipSide) {
    if (!crowded(pip.x + pipSide, pip.y)) pipDx = mine
    else mine = 0
  }
  // those above or below him who'd have stepped into Pip's column, and stood still for her
  const forPip = new Set<number>()
  const theirs = spots.map((s, i) => {
    if (s.fixed || s.low) return 0
    // above or below him: the other way from him, if that way is clear for them (Loin's own tile doesn't count)
    if (s.x === me.x && Math.abs(s.y - me.y) === 1) {
      if (faceToFace && facing(s)) return 0
      const way = mine < 0 ? 1 : mine > 0 ? -1 : !crowded(s.x + 1, s.y, me) ? 1 : !crowded(s.x - 1, s.y, me) ? -1 : 0
      // never into Pip's column beside him: they stay put and take the lift instead
      if (pipSide && way === pipSide) { forPip.add(i); return 0 }
      if (!way || crowded(s.x + way, s.y, me)) return 0
      return way * STEP_UP_DOWN
    }
    // beside him: away from him, if nobody stands just past them
    if (s.y === me.y && Math.abs(s.x - me.x) === 1) {
      const way = s.x > me.x ? 1 : -1
      return at(s.x + way, s.y) || satAt(s.x + way, s.y) ? 0 : way * STEP_SIDE
    }
    // on a corner: away from him a little, if nobody stands just past them
    if (Math.abs(s.x - me.x) === 1 && Math.abs(s.y - me.y) === 1) {
      const way = s.x > me.x ? 1 : -1
      return at(s.x + way, s.y) || satAt(s.x + way, s.y) ? 0 : way * STEP_SIDE
    }
    return 0
  })
  // straight above or below him: the two stand a little further apart up and down, the more when neither stepped aside
  const dys = spots.map(() => 0)
  const lyingAt = (x: number, y: number) => spots.some((t) => t.low && t.x === x && t.y === y)
  let meDy = 0
  spots.forEach((s, i) => {
    if (s.low || s.x !== me.x || Math.abs(s.y - me.y) !== 1) return
    // stood still for Pip (Loin stepped, they couldn't): the whole lift, as in a crowd
    const nudge = (mine || theirs[i]) && !forPip.has(i) ? NUDGE_UP_DOWN / 2 : NUDGE_UP_DOWN
    const up = s.y < me.y
    // someone fixed (a prop, a walker) stays where they are, and Loin takes all of it; someone lifted up toward
    // something lying flat straight above them takes only half a nudge, as Loin does (`most`), so the dropped hat
    // against the wall never sits on their head
    if (!s.fixed) dys[i] = up ? -(lyingAt(s.x, s.y - 1) ? Math.min(nudge, NUDGE_UP_DOWN / 2) : nudge) : nudge
    meDy += (up ? 1 : -1) * (s.fixed ? nudge * 2 : nudge)
  })
  // never lifted onto someone lying down: toward a lying neighbour he takes only half a nudge
  const lying = (dy: number) => spots.some((s) => s.low && s.x === me.x && s.y === me.y + dy)
  const most = (dy: number) => (lying(dy) ? NUDGE_UP_DOWN / 2 : NUDGE_UP_DOWN * 2)
  return { me: mine, spots: theirs, meDy: Math.max(-most(-1), Math.min(most(1), meDy)), dys, pip: pipDx }
}

/** Things wider than their tile (the tricycle, in bits or whole, and the riders' bikes), which take the tiles either side too. */
export const WIDE_DECOR: ReadonlySet<string> = new Set(['trike', 'trike.bits', 'bike.rider', 'bike.rider.down'])

/**
 * Blocking things that lie flat in the grass (the riders' bike where it went down, the tricycle in bits on its sack,
 * the door guard's dropped hat against the wall): nothing stands up off them, so nobody steps aside for them and Pip
 * stays in sight on the tile above them.
 */
export const LOW_DECOR: ReadonlySet<string> = new Set(['bike.rider.down', 'trike.bits', 'hat.dropped', 'bowl',
  // (Chapter 8 round 12) the tile a parked Warden bike's back wheel reaches into on the Pan, kept clear of everybody
  'blank.low'])

/** Whether a piece of dressing covers a tile: its own, and for a wide one the tiles either side of it. */
export function covers(d: { readonly who: string; readonly x: number; readonly y: number }, x: number, y: number): boolean {
  return d.y === y && (d.x === x || (WIDE_DECOR.has(d.who) && Math.abs(d.x - x) === 1))
}

/**
 * How fast a standing nudge (a step aside, a lift, Pip's hop off someone) slides in and out, in pixels a second at
 * most: a 24 pixel hop takes about a sixth of a second, and added to walking it never moves anyone more than a few
 * pixels between two frames.
 */
export const NUDGE_SPEED = 140
/** Near the end it slows down, as the camera does: this much of what's left goes each this many seconds. */
export const NUDGE_TAU = 0.04
/** ...but never slower than this, in pixels a second, so it lands. */
export const NUDGE_MIN_SPEED = 30
/** A frame longer than this (a tab in the background, a new map) puts everyone straight where they stand. */
export const NUDGE_SNAP_DT = 0.25

/** One step of a nudge toward where it's going, `dt` seconds on. */
export function easeNudge(cur: number, target: number, dt: number): number {
  const d = target - cur
  if (dt <= 0) return cur
  if (dt > NUDGE_SNAP_DT || Math.abs(d) < 0.25) return target
  const prop = Math.abs(d) * (1 - Math.exp(-dt / NUDGE_TAU))
  const step = Math.min(Math.abs(d), NUDGE_SPEED * dt, Math.max(NUDGE_MIN_SPEED * dt, prop))
  return cur + Math.sign(d) * step
}

/**
 * Everyone's nudge on the screen, eased: each frame the renderer says where each sprite should stand off its tile and
 * gets back where it stands now. Someone not seen last frame starts where they should be.
 */
export class Nudges<K> {
  private at = new Map<K, { x: number; y: number }>()
  private seen = new Set<K>()

  ease(key: K, x: number, y: number, dt: number): { x: number; y: number } {
    const was = this.at.get(key)
    const now = was ? { x: easeNudge(was.x, x, dt), y: easeNudge(was.y, y, dt) } : { x, y }
    this.at.set(key, now)
    this.seen.add(key)
    return now
  }

  /** After a frame: forget whoever wasn't drawn in it. */
  sweep(): void {
    for (const k of this.at.keys()) if (!this.seen.has(k)) this.at.delete(k)
    this.seen.clear()
  }

  clear(): void {
    this.at.clear()
    this.seen.clear()
  }
}

/**
 * Which of Loin's shoulders Pip rides in Act II (1 his left on screen's right, -1 the other): the one she wants (away
 * from Gristle), else the other, else neither (0: up behind his head, or on his back), so she's never over his face nor
 * in the gap between him and whoever he's talking to.
 */
export function perchOn(want: 1 | -1, ok: (way: 1 | -1) => boolean): 1 | -1 | 0 {
  if (ok(want)) return want
  const other: 1 | -1 = want === 1 ? -1 : 1
  return ok(other) ? other : 0
}
