// Side quests in the walking world (Ray, 25 December 2026: "some of the cities and towns should be much bigger, maybe
// have some side quests"). A quest grows out of the people of a town: someone asks for something, the rider walks about
// the place for it, and the last step is moved by real riding, as everything in Hoggeymon is. A quest never pays XP or
// a charged move (those come only from riding with your Hoggeymon); what it gives is the town changed and something to
// find there. Where each rider is in each quest is kept in kv `battles.quests` (synced). Quest and part ids are save
// keys: never rename one.

export interface QuestState {
  /** How far along: 0 is asked, and each quest says what its steps are. */
  readonly step: number
  /** When that step was reached (a ride must end after it to count). */
  readonly at: number
  /** The things picked up so far. */
  readonly got?: readonly string[]
  /** How many times its find has been put out (a find wanders off after a day; the giver can put it out again). */
  readonly finds?: number
}

export type Quests = Readonly<Record<string, QuestState>>

export const NO_QUESTS: Quests = {}

/** What the quest needs to know about the rider to move on. */
export interface QuestWorld {
  readonly now: number
  /** Whether a real ride of at least `minutes` moving minutes ended after `after`. */
  readonly rodeSince: (after: number, minutes: number) => boolean
}

/** What a talk with a quest's person or thing comes to. */
export interface QuestTalk {
  readonly lines: readonly string[]
  readonly quests: Quests
  /** A Hoggeymon to put out where the quest says, to fight and catch as any find. */
  readonly find?: { readonly kind: string; readonly level: number; readonly id: string }
}

export interface QuestDef {
  readonly id: string
  readonly name: string
  /** Its town's map. */
  readonly map: string
  /** What to do next, for the rider's list. Null once it's done. */
  readonly hint: (s: QuestState | undefined) => string | null
  readonly talk: (qs: Quests, part: string, w: QuestWorld) => QuestTalk | null
}

/* ---------- Saltmarsh Quay: light the old lighthouse ---------- */

export const LAMP = 'quest.quay.lamp'
/** The three things the lamp needs, and who has them. */
export const LAMP_PARTS = ['bulb', 'belt', 'cloth'] as const
const PART_WORDS: Readonly<Record<(typeof LAMP_PARTS)[number], string>> = {
  bulb: 'a bulb from the chandler',
  belt: 'a dynamo belt from the shipwright',
  cloth: 'a lens cloth from the net mender',
}
/** Moving minutes of riding that charge the lamp's dynamo. */
export const LAMP_RIDE_MIN = 20
/** What the lit lamp draws in to the shallows by the spit, and at what level. */
export const LAMP_FIND = { kind: 'pet.echeloneel', level: 9 } as const

/** The steps: asked, collecting, fitting, charging, lit. */
export const LAMP_STEP = { collect: 1, fit: 2, charge: 3, lit: 4 } as const

const set = (qs: Quests, id: string, s: QuestState): Quests => ({ ...qs, [id]: s })
const missing = (s: QuestState) => LAMP_PARTS.filter((p) => !(s.got ?? []).includes(p))
const list = (words: readonly string[]) => (words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`)

const lamp: QuestDef = {
  id: LAMP,
  name: 'Light the Quay light',
  map: 'hub.quay',
  hint: (s) => {
    if (!s) return null
    if (s.step === LAMP_STEP.collect) return `Find ${list(missing(s).map((p) => PART_WORDS[p]))}.`
    if (s.step === LAMP_STEP.fit) return 'Take the parts out to the lighthouse on the spit.'
    if (s.step === LAMP_STEP.charge) return `Ride ${LAMP_RIDE_MIN} minutes, any real ride, to charge the dynamo. Then go back to the lighthouse.`
    return null
  },
  talk: (qs, part, w) => {
    const s = qs[LAMP]
    if (part === 'keeper') {
      if (!s)
        return {
          lines: [
            'We don’t have a lighthouse any more. Well, we do. It just doesn’t light.',
            'The bulb’s gone, the dynamo belt snapped and the lens is caked in salt. The chandler has bulbs, the shipwright makes belts, and the net mender has cloth so soft you’d cry.',
            'Bring them out to the tower on the spit, fit them, and give the dynamo some legs. Mine retired before I did.',
          ],
          quests: set(qs, LAMP, { step: LAMP_STEP.collect, at: w.now, got: [] }),
        }
      if (s.step === LAMP_STEP.collect && !missing(s).length)
        return { lines: ['That’s everything. Out to the tower with it.'], quests: set(qs, LAMP, { ...s, step: LAMP_STEP.fit, at: w.now }) }
      if (s.step === LAMP_STEP.collect) return { lines: [`Still need ${list(missing(s).map((p) => PART_WORDS[p]))}.`], quests: qs }
      if (s.step === LAMP_STEP.fit) return { lines: ['That’s everything. Out to the tower with it. Mind the gulls, they go for the shiny bits.'], quests: qs }
      if (s.step === LAMP_STEP.charge)
        return { lines: [`The dynamo’s hooked to your bike now. ${LAMP_RIDE_MIN} minutes of real riding, anywhere, and it’s charged. Then go and throw the switch.`], quests: qs }
      return null
    }
    if (part === 'tower') {
      if (!s || s.step < LAMP_STEP.fit) return { lines: ['The old Quay light. The lamp at the top is dark and caked in salt. The door at its foot is locked.'], quests: qs }
      if (s.step === LAMP_STEP.fit)
        return {
          lines: [
            'The keeper’s key turns. Up the stairs, in goes the bulb, on goes the belt, and the lens comes up like new under the net mender’s cloth.',
            `The dynamo needs charging. It’s wired to your bike: ride ${LAMP_RIDE_MIN} minutes, any real ride, then come back and throw the switch.`,
          ],
          quests: set(qs, LAMP, { ...s, step: LAMP_STEP.charge, at: w.now }),
        }
      if (s.step === LAMP_STEP.charge) {
        if (!w.rodeSince(s.at, LAMP_RIDE_MIN))
          return { lines: [`The dynamo’s needle hasn’t moved. ${LAMP_RIDE_MIN} minutes of real riding, after you fitted the parts, and it’ll be charged.`], quests: qs }
        return {
          lines: [
            'The needle’s in the green. You throw the switch.',
            'The lamp hums, then blazes, and the beam swings out over the harbour for the first time in years. Down in the shallows by the spit, something long and silver turns towards the light.',
          ],
          quests: set(qs, LAMP, { ...s, step: LAMP_STEP.lit, at: w.now, finds: (s.finds ?? 0) + 1 }),
          find: { ...LAMP_FIND, id: lampFindId((s.finds ?? 0) + 1) },
        }
      }
      return { lines: ['The Quay light, lit again. The beam swings round to look at every rider who comes in.'], quests: qs }
    }
    if (s?.step !== LAMP_STEP.collect || !(LAMP_PARTS as readonly string[]).includes(part)) return null
    if ((s.got ?? []).includes(part)) return null
    const got = [...(s.got ?? []), part]
    const words: Record<string, string> = {
      bulb: 'For the old light? The keeper’s asked me for one every year for ten years and never come to fetch it. Here. It’s been in the window so long it’s a landmark.',
      belt: 'A dynamo belt. I make them for the boats’ lights, same thing really. There. If it snaps again, it wasn’t mine.',
      cloth: 'For the lens? Take this. Finest net silk. I was saving it for my bike, but a lighthouse matters more. Slightly.',
    }
    const left = LAMP_PARTS.filter((p) => !got.includes(p))
    return {
      lines: [words[part]!, left.length ? `Still to find: ${list(left.map((p) => PART_WORDS[p]))}.` : 'That’s all three. Out to the lighthouse on the spit.'],
      quests: set(qs, LAMP, { ...s, got, ...(left.length ? {} : { step: LAMP_STEP.fit, at: w.now }) }),
    }
  },
}

/** The lit lamp's find, the nth time it's put out. */
export const lampFindId = (n: number): string => `quest:${LAMP}:${n}`

/** The keeper once the light's lit: the find still waiting, caught, or (neither) put out again for another look. */
export function lampFindAgain(qs: Quests, now: number, waiting: boolean, caught: boolean): QuestTalk | null {
  const s = qs[LAMP]
  if (!s || s.step !== LAMP_STEP.lit) return null
  if (waiting) return { lines: ['The light’s on every night now, thanks to you. And the silver thing’s still down in the shallows by the spit. Go and have a look before it swims off.'], quests: qs }
  if (caught) return { lines: ['The light’s on every night now, thanks to you. I go up and wind it myself. Best job on the Quay.'], quests: qs }
  const n = (s.finds ?? 0) + 1
  return {
    lines: ['It’s back, you know. The silver thing. Comes in to the light every night. Go and have another look down by the spit.'],
    quests: set(qs, LAMP, { ...s, at: now, finds: n }),
    find: { ...LAMP_FIND, id: lampFindId(n) },
  }
}

export const QUESTS: readonly QuestDef[] = [lamp]

export const questById = (id: string): QuestDef | undefined => QUESTS.find((q) => q.id === id)

/** Whether the Quay's lighthouse is lit. */
export const lampLit = (qs: Quests): boolean => (qs[LAMP]?.step ?? 0) >= LAMP_STEP.lit

/** The rider's quests, cleaned. */
export function readQuests(v: unknown): Quests {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return NO_QUESTS
  const out: Record<string, QuestState> = {}
  for (const [id, raw] of Object.entries(v as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object') continue
    const r = raw as Record<string, unknown>
    if (typeof r.step !== 'number' || !Number.isFinite(r.step) || typeof r.at !== 'number' || !Number.isFinite(r.at)) continue
    const got = Array.isArray(r.got) ? [...new Set(r.got.filter((g): g is string => typeof g === 'string'))] : undefined
    const finds = typeof r.finds === 'number' && Number.isFinite(r.finds) ? Math.max(0, Math.floor(r.finds)) : undefined
    out[id] = { step: Math.max(0, Math.floor(r.step)), at: r.at, ...(got ? { got } : {}), ...(finds !== undefined ? { finds } : {}) }
  }
  return out
}

/** Two devices' quests together: each quest as far along as either got it, with everything either picked up. */
export function mergeQuests(a: Quests, b: Quests): Quests {
  const out: Record<string, QuestState> = { ...a }
  for (const [id, y] of Object.entries(b)) {
    const x = out[id]
    if (!x) {
      out[id] = y
      continue
    }
    const ahead = y.step > x.step || (y.step === x.step && y.at > x.at) ? y : x
    const got = [...new Set([...(x.got ?? []), ...(y.got ?? [])])]
    const finds = Math.max(x.finds ?? 0, y.finds ?? 0)
    out[id] = { ...ahead, ...(got.length ? { got } : {}), ...(finds ? { finds } : {}) }
  }
  return out
}

/** QuestWorld's rodeSince from the pen's ride spans (a span is a real ride: its start and moving seconds). */
export const rodeSinceIn =
  (spans: readonly { readonly at: number; readonly s: number }[] | undefined) =>
  (after: number, minutes: number): boolean =>
    (spans ?? []).some((x) => x.s >= minutes * 60 && x.at + x.s * 1000 > after)

/** The hints for the rider's quests under way, by quest name. */
export function questHints(qs: Quests): readonly { readonly name: string; readonly hint: string }[] {
  return QUESTS.flatMap((q) => {
    const hint = q.hint(qs[q.id])
    return hint ? [{ name: q.name, hint }] : []
  })
}
