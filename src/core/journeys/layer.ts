// JourneyLayer: a free ride or workout, somewhere. The ride session applies
// it on top of the ride's own plan, which keeps its say over the trainer (so a
// workout is still a WorkoutPlan everywhere that matters), and it moves a dot
// along the journey's road at the speed the rider's power would give them there
// (the same physics as route rides). The dot's position goes into the FIT file
// as GPS, and its speed into the ride's speed and distance, so the activity's
// numbers match its map.
//
// Road (December 2026, Ray's decision): where the plan says the trainer may
// ride the journey's road (`PlanTick.followsRoad`: a free ride in Road mode, a
// workout's ERG-off step), the layer gives it the road's grade under the dot,
// `{ mode: 'sim' }`, so the rider feels the climbs and descents through their
// Trainer feel scaling, as on a route. Anywhere else a journey never sets the
// trainer: ERG holds its watts, and Level or the rider's own Slope stay as set.
//
// Zero watts is freewheeling: the dot rolls on (faster down a descent). In
// Road on real terrain, where the rider rides the real course (Ray's call),
// that's a coast, not a stop: auto-pause waits until the dot has nearly
// stopped (`freewheels`, `rollsOn`), with no limit for now. In any other mode
// (ERG, Level, Slope, a drop from Road) a stop is a stop, as on a flat ride. A
// pause stands still. A bike that has given no power reading this ride but a wheel speed (a
// classic trainer's speed sensor) rides at its wheel speed, which the ride
// keeps. Once a power reading has come, a missing one is coasting (pedals that
// sleep when the cranks stop), so a trainer's flywheel spinning down never
// slows the dot on a descent; only after a minute without one does a wheel
// still turning say the meter is gone, and the dot rides on the wheel again.
//
// A mountain climbed on foot (expedition.ts) goes at the climber's pace, never a
// bike's: no power is standing still, and a bike with only a wheel speed climbs
// on what that speed would take on the flat. The climber stops a moment at the top
// (SUMMIT_REST_S) before the way down. It ends where it began, and they stay there.
//
// Scenery (Journeys off, a road just to look at) records exactly what a flat
// road would (FlatRoadLayer: the same speed, wheel speed passed through, no
// freewheeling past auto-pause), never sets the trainer, and the dot only
// follows that distance.
import { DEFAULT_BIKE, powerForSpeed, stepSpeed, type BikeParams } from '../physics/bike'
import { FlatRoadLayer } from '../ride/flat-road'
import type { ErgOffDesired, PlanInput, PlanTick } from '../ride/plan'
import { sampleAt } from '../routes/lookup'
import { displayElevation, distanceUnit, elevationUnit, type UnitSystem } from '../units'
import { isLoop, type JourneyCourse, type Milestone } from './course'
import { climbRate, climbSpeed, isExpedition, stepClimb, SUMMIT_REST_S, timeToTopS, trainerGrade } from './expedition'
import type { JourneyTick, MilestoneEvent } from './types'

export interface JourneyRider {
  riderKg?: number
  bikeKg?: number
  cda?: number
  crr?: number
}

export interface JourneyLayerOptions {
  course: JourneyCourse
  /** Saved journey being continued, or null for a one-off. */
  journeyId: string | null
  /** Where on the course this ride starts, m. */
  startM: number
  /** Real terrain slows you on the climbs; flat is watts to distance only. */
  terrain: 'real' | 'flat'
  rider: JourneyRider
  /** Write the position into the ride (and so its FIT file). */
  gps: boolean
  /**
   * Just for the view (Journeys off: the rider is dropped somewhere at random to look at). The ride is recorded as on
   * a flat road with no journey (FlatRoadLayer), and nothing of where goes into it: no position, altitude or grade.
   * The dot follows the ride's distance along the road.
   */
  scenery?: boolean
  /** The rider's units, for what a milestone says on the screen. Default metric. */
  units?: UnitSystem
}

/** Moving time standing still this long (a pause) means the dot has stopped. */
const STOPPED_AFTER_MS = 1500
/** After a power reading, none for this long and a wheel still turning means the meter is gone, not a coast. */
const POWER_GONE_MS = 60_000
/** On a mountain: the effort the time to the top goes by is this long a look back, s, shown once there's this much of it, and above this. */
const EFFORT_OVER_S = 180
const EFFORT_LEAST_S = 30
const EFFORT_LEAST_WKG = 0.3
const TO_TOP_EVERY_S = 5
/** Two heights for one named spot, up and down, no further apart than this are the same one. */
const SAME_SPOT_M = 3
/** A wheel turning at least this fast (about 7 km/h) after that minute is being pedalled. */
const WHEEL_TURNING_MPS = 2

const positiveOr = (v: number | undefined, fallback: number) => (v !== undefined && Number.isFinite(v) && v > 0 ? v : fallback)

/**
 * Position on an out-and-back of a course: past the end, ride back; past the start again, turn again. A course that ends
 * where it starts (`loop`) is ridden round and round instead, always forwards.
 */
export function foldPosition(distM: number, lengthM: number, loop = false): { positionM: number; reversed: boolean } {
  if (lengthM <= 0) return { positionM: 0, reversed: false }
  if (loop) return { positionM: Math.max(0, distM) % lengthM, reversed: false }
  if (distM <= lengthM) return { positionM: Math.max(0, distM), reversed: false }
  const over = distM - lengthM
  const lap = Math.floor(over / lengthM)
  const into = over - lap * lengthM
  return lap % 2 === 0 ? { positionM: lengthM - into, reversed: true } : { positionM: into, reversed: false }
}

/** What the ride session needs from a journey: its say on top of the plan's tick. */
export interface PlanLayer {
  tick(input: PlanInput, base: PlanTick): PlanTick
}

export class JourneyLayer implements PlanLayer {
  private readonly bike: BikeParams
  private lastMovingS = 0
  private lastAdvanceAt = 0
  private rideM = 0
  private speedMps = 0
  /** When the last power reading came (null: none this ride, a bike that rides on its wheel). */
  private lastPowerAt: number | null = null
  private passed: number
  private readonly passedNames: string[] = []
  private readonly startedFinished: boolean
  /** A course ridden for laps: it never ends, and its milestones come round again. */
  private readonly loop: boolean
  /** On foot up a mountain: cost climbed a second for each W/kg. Null on a bike. */
  private readonly climb: number | null
  /** The moving time at the top and back at base camp, s, and what's left of the stop at the top. */
  private summitS: number | null = null
  private finishS: number | null = null
  private restS = 0
  /** The climber's W/kg of late, and for how long it's been kept. */
  private effort = { wkg: 0, s: 0 }
  /** The time to the top, worked out now and then. */
  private toTop: { at: number; s: number | null } = { at: -Infinity, s: null }
  /** Scenery: what the ride records is a flat road's. */
  private readonly flat: FlatRoadLayer | null

  constructor(readonly opts: JourneyLayerOptions) {
    const r = opts.rider
    this.bike = {
      ...DEFAULT_BIKE,
      riderKg: positiveOr(r.riderKg, DEFAULT_BIKE.riderKg),
      bikeKg: positiveOr(r.bikeKg, DEFAULT_BIKE.bikeKg),
      cda: positiveOr(r.cda, DEFAULT_BIKE.cda),
      crr: positiveOr(r.crr, DEFAULT_BIKE.crr),
    }
    this.flat = opts.scenery ? new FlatRoadLayer(r) : null
    this.climb = isExpedition(opts.course) ? climbRate(opts.course) : null
    // milestones behind the start were celebrated on an earlier ride
    this.passed = opts.course.milestones.filter((m) => m.atM <= opts.startM).length
    this.loop = isLoop(opts.course)
    this.startedFinished = !this.loop && opts.startM >= opts.course.lengthM
  }

  get course(): JourneyCourse {
    return this.opts.course
  }

  /** Ridden this ride, m. */
  get riddenM(): number {
    return this.rideM
  }

  /** The milestones passed so far this ride, in order. */
  get passedThisRide(): string[] {
    return this.passedNames.slice()
  }

  /** The `k`th milestone from the start, `atM` as far along as it's ridden: on a loop, the next lap's follow the last. */
  private milestoneAt(k: number): Milestone | undefined {
    const { milestones, lengthM } = this.opts.course
    if (!this.loop || milestones.length === 0) return milestones[k]
    const m = milestones[k % milestones.length]!
    return { ...m, atM: m.atM + Math.floor(k / milestones.length) * lengthM }
  }

  /** The top, which nobody walks straight over, and the end: back at base camp, not a metre more than the mountain has. */
  private onTheMountain(t: number): void {
    const { course, startM } = this.opts
    const top = course.summit?.atM ?? Infinity
    if (this.summitS === null && startM < top && startM + this.rideM >= top) {
      // on the very top, so the ride has all of its height
      this.rideM = top - startM
      this.speedMps = 0
      this.summitS = t
      this.restS = SUMMIT_REST_S
    }
    this.rideM = Math.min(this.rideM, Math.max(0, course.lengthM - startM))
    if (this.finishS === null && startM + this.rideM >= course.lengthM) this.finishS = t
  }

  /** How long to the top at the effort of late, worked out every few seconds and to the minute, so it doesn't flicker. */
  private timeToTop(t: number): number | null {
    if (this.climb === null || this.summitS !== null || this.effort.s < EFFORT_LEAST_S) return null
    if (t - this.toTop.at >= TO_TOP_EVERY_S) {
      const s = this.effort.wkg < EFFORT_LEAST_WKG ? null : timeToTopS(this.opts.course, this.climb, this.opts.startM + this.rideM, this.effort.wkg)
      this.toTop = { at: t, s: s === null ? null : Math.max(60, Math.round(s / 60) * 60) }
    }
    return this.toTop.s
  }

  /** A mark's height: the one on the way up again on the way down, where the same spot's height comes a metre apart. */
  private markHeight(m: { name: string; atM: number }): number {
    const ele = (atM: number) => Math.round(sampleAt(this.opts.course.route.profile, atM).ele)
    const here = ele(m.atM)
    const first = this.opts.course.milestones.find((o) => o.name === m.name)
    const there = first ? ele(first.atM) : here
    return Math.abs(there - here) <= SAME_SPOT_M ? there : here
  }

  tick(input: PlanInput, base: PlanTick): PlanTick {
    const { course, terrain } = this.opts
    const t = input.movingS
    const dt = Number.isFinite(t) ? Math.max(0, t - this.lastMovingS) : 0
    const power = input.power !== null && Number.isFinite(input.power) ? Math.max(0, input.power) : null
    const wheel = input.speed !== undefined && input.speed !== null && Number.isFinite(input.speed) ? Math.max(0, input.speed) : null
    // scenery: the ride's record is a flat road's, worked out whatever the dot does
    const flat = this.flat?.tick(input, base) ?? null
    if (power !== null) this.lastPowerAt = input.now
    // a bike with no power reading but a wheel speed rides at that speed, which the ride keeps; one that has had power
    // and lost it (pedals that sleep when the cranks stop) is coasting, whatever the trainer's flywheel says, until a
    // minute on with the wheel still turning says the meter is gone
    const powerGone = this.lastPowerAt === null || (input.now - this.lastPowerAt >= POWER_GONE_MS && wheel !== null && wheel >= WHEEL_TURNING_MPS)
    const wheelOnly = !flat && power === null && wheel !== null && powerGone
    const onWheel = wheelOnly && this.climb === null
    if (dt > 0) {
      this.lastMovingS = t
      this.lastAdvanceAt = input.now
      if (flat) {
        // the speed the ride records (the flat road's, or the wheel's without power); none at all is standing still
        this.speedMps = flat.speed ?? wheel ?? 0
      } else if (this.climb !== null) {
        const watts = power ?? (wheelOnly ? powerForSpeed(wheel, 0, this.bike) : 0)
        const at = this.opts.startM + this.rideM
        // a long look back once there is one: a quiet minute doesn't put the top hours away
        const over = Math.min(EFFORT_OVER_S, this.effort.s + dt)
        this.effort = { wkg: this.effort.wkg + (watts / this.bike.riderKg - this.effort.wkg) * Math.min(1, dt / over), s: over }
        this.restS = Math.max(0, this.restS - dt)
        const stop = at >= course.lengthM || this.restS > 0
        this.speedMps = stop ? 0 : stepClimb(this.speedMps, climbSpeed(course, this.climb, at, watts / this.bike.riderKg), Math.min(dt, 2))
      } else if (onWheel) {
        this.speedMps = wheel
      } else {
        const before = foldPosition(this.opts.startM + this.rideM, course.lengthM, this.loop)
        const grade = terrain === 'flat' ? 0 : sampleAt(course.route.profile, before.positionM).gradePct * (before.reversed ? -1 : 1)
        // zero watts (or no reading at all) is freewheeling: on the flat you roll to a stop, downhill you
        // pick up speed, uphill you stop, just as on the road. stepSpeed is stable for any dt,
        // but a long gap (a stall) shouldn't fling the rider forward
        this.speedMps = stepSpeed(this.speedMps, power ?? 0, grade, Math.min(dt, 2), this.bike)
      }
      this.rideM += this.speedMps * dt
      if (this.climb !== null) this.onTheMountain(t)
    } else if (input.now - this.lastAdvanceAt > STOPPED_AFTER_MS) {
      // moving time has stopped (paused): the dot is standing still
      this.speedMps = 0
    }

    const { positionM, reversed } = foldPosition(this.opts.startM + this.rideM, course.lengthM, this.loop)
    const here = sampleAt(course.route.profile, positionM)
    const gradePct = terrain === 'flat' ? 0 : Math.round(here.gradePct * (reversed ? -1 : 1) * 100) / 100
    // Road: the trainer gets the grade under the dot (scenery is only to look at, and never does)
    const onRoad = !this.flat && base.followsRoad === true
    const travelM = this.opts.startM + this.rideM
    // how far along: on a loop, round this lap
    const progressM = this.loop ? positionM : Math.min(course.lengthM, travelM)
    const reachedM = this.loop ? travelM : progressM
    const finished = !this.loop && (this.startedFinished || progressM >= course.lengthM)

    // one milestone per tick at most; a fast tick past two catches the second on the next
    let milestone: MilestoneEvent | null = null
    const nextMs = this.milestoneAt(this.passed)
    if (nextMs && reachedM >= nextMs.atM) {
      // on a loop, where it is on the lap
      const atM = course.milestones[this.passed % course.milestones.length]!.atM
      this.passed++
      const again = this.loop && (nextMs.kind === 'finish' || this.passedNames.includes(nextMs.name))
      if (nextMs.kind !== 'halfway' && !again) this.passedNames.push(nextMs.name)
      milestone = {
        name: nextMs.name,
        kind: nextMs.kind,
        atM,
        journeyName: course.name,
        kmDone: Math.round(atM / 1000),
        kmLeft: Math.max(0, Math.round((course.lengthM - atM) / 1000)),
        ...(this.loop ? { loop: true } : {}),
        ...(course.summit ? { climb: { ele: this.markHeight({ name: nextMs.name, atM }), down: atM > course.summit.atM } } : {}),
      }
    }
    const upcoming = this.milestoneAt(this.passed)
    const journey: JourneyTick = {
      courseId: course.id,
      journeyId: this.opts.journeyId,
      name: course.name,
      kind: course.kind,
      lengthM: course.lengthM,
      startM: this.opts.startM,
      rideM: this.rideM,
      positionM,
      progressM,
      reversed,
      lat: here.lat,
      lon: here.lon,
      // the line's points are a few centimetres either side of the very top
      ele: Math.round((this.restS > 0 ? course.summit!.ele : here.ele) * 10) / 10,
      gradePct,
      terrain,
      scenery: this.flat !== null,
      trainerOnRoad: onRoad,
      speedMps: this.speedMps,
      finished,
      next: upcoming && !reversed ? { name: upcoming.name, kind: upcoming.kind, inM: Math.max(0, upcoming.atM - reachedM) } : null,
      ...(this.climb === null ? {} : { climb: { trainerGradePct: trainerGrade(gradePct), summitS: this.summitS, toTopS: this.timeToTop(t), restS: this.restS, finishS: this.finishS } }),
    }

    const cue = base.cue ?? (milestone ? milestoneCue(milestone, this.opts.units) : null)
    // just for the view: the ride is the flat road's, with nothing of where in it
    if (flat) return { ...flat, cue, journey, milestone }
    const road: ErgOffDesired = { mode: 'sim', gradePct: journey.climb?.trainerGradePct ?? gradePct }
    return {
      ...base,
      // the rider rides the road: the trainer feels its grade (a workout's ERG-off step shows it as its road)
      ...(onRoad ? { desired: road, ...(base.road ? { road } : {}) } : {}),
      // the virtual road sets speed and distance, so the activity's numbers match its map
      // (on a wheel speed, the ride keeps the wheel's own)
      ...(onWheel ? {} : { speed: this.speedMps }),
      // a coast rolls on past auto-pause only while the trainer rides the real course's grade
      freewheels: onRoad && terrain === 'real' && this.climb === null,
      ...(base.altitude === undefined || base.altitude === null ? { altitude: journey.ele } : {}),
      ...(base.grade === undefined || base.grade === null ? { grade: gradePct } : {}),
      ...(this.opts.gps ? { lat: here.lat, lon: here.lon } : {}),
      cue,
      journey,
      milestone,
    }
  }
}

const KM_PER_MILE = 1.609344

export function milestoneCue(m: MilestoneEvent, units: UnitSystem = 'metric'): string {
  if (m.climb) {
    const high = `${Math.round(displayElevation(m.climb.ele, units)).toLocaleString('en-US')} ${elevationUnit(units)}`
    if (m.kind === 'summit') return `The top of ${m.journeyName}, ${high}. Halfway: now get back down.`
    if (m.kind === 'finish') return `${m.name}: up ${m.journeyName} and back down, in one ride.`
    return `${m.name} · ${high}${m.climb.down ? ', on the way down' : ''}.`
  }
  const far = (km: number) => `${Math.round(units === 'imperial' ? km / KM_PER_MILE : km)}`
  const unit = distanceUnit(units)
  const done = `${far(m.kmDone)} ${unit}`
  if (m.loop) return m.kind === 'finish' ? `Once round the ${m.journeyName}. The road goes on.` : `${m.kind === 'summit' ? `Top of ${m.name}` : m.name} · ${far(m.kmLeft)} ${unit} to the end of the lap.`
  switch (m.kind) {
    case 'finish':
      return `${m.name}: you made it. ${done} of ${m.journeyName}.`
    case 'halfway':
      return `Halfway: ${done} done, ${far(m.kmLeft)} to go.`
    case 'border':
      return `Welcome to ${m.name} · ${done} in.`
    case 'summit':
      return `Top of ${m.name} · ${done} in.`
    default:
      return `${m.name} · ${done} in, ${far(m.kmLeft)} to go.`
  }
}
