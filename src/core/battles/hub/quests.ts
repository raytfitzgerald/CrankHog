// Side quests in the walking world (Ray, 25 December 2026: "some of the cities and towns should be much bigger, maybe
// have some side quests"). A quest grows out of the people of a town: someone asks for something, the rider walks about
// the place for it, and the last step is moved by real riding, as everything in Hoggeymon is. A quest never pays a
// charged move; it gives the town changed and something to find there, and once finished, Hogbucks, Hog balls and XP
// (quest-rewards.ts; Ray, 26 December 2026). Where each rider is in each quest is kept in kv `battles.quests` (synced). Quest and part ids are save
// keys: never rename one.

import type { Habitat } from '../habitats'

export interface QuestState {
  /** How far along: 0 is asked, and each quest says what its steps are. */
  readonly step: number
  /** When that step was reached (a ride must end after it to count). */
  readonly at: number
  /** The things picked up so far. */
  readonly got?: readonly string[]
  /** How many times its find has been put out (a find wanders off after a day; the giver can put it out again). */
  readonly finds?: number
  /** Its XP has been paid (quest-rewards.ts): once, whichever device finished it. */
  readonly paid?: true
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
  /**
   * Once it's done, what talking to `part` again says about its find: still waiting, caught (a Hoggeymon of `kind` in the
   * pen), or neither, when it's put out again for another look. Its finds are ids `quest:<id>:<n>`.
   */
  readonly again?: {
    readonly part: string
    readonly kind: string
    readonly talk: (qs: Quests, now: number, waiting: boolean, caught: boolean) => QuestTalk | null
  }
  /** Where its find is put out (water when not said). */
  readonly habitat?: Habitat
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
  again: { part: 'keeper', kind: LAMP_FIND.kind, talk: (qs, now, waiting, caught) => lampFindAgain(qs, now, waiting, caught) },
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

/* ---------- Millbrook: turn the old waterwheel ---------- */

export const WHEEL = 'quest.millbrook.wheel'
/** The three things the wheel needs, and who has them. */
export const WHEEL_PARTS = ['paddle', 'grease', 'pin'] as const
const WHEEL_WORDS: Readonly<Record<(typeof WHEEL_PARTS)[number], string>> = {
  paddle: 'a new paddle from the wheelwright',
  grease: 'a pot of grease from the ferryman',
  pin: 'a sluice pin from the smith',
}
/** Moving minutes of riding that turn the stuck wheel over until the river can take it. */
export const WHEEL_RIDE_MIN = 30
/** What comes up the millrace once the wheel turns, and at what level. */
export const WHEEL_FIND = { kind: 'pet.ferryheron', level: 12 } as const

/** The steps: asked, collecting, fitting, turning, turned. */
export const WHEEL_STEP = { collect: 1, fit: 2, turn: 3, turned: 4 } as const

const wheelMissing = (s: QuestState) => WHEEL_PARTS.filter((p) => !(s.got ?? []).includes(p))

const wheel: QuestDef = {
  id: WHEEL,
  name: 'Turn the old wheel',
  map: 'hub.millbrook',
  hint: (s) => {
    if (!s) return null
    if (s.step === WHEEL_STEP.collect) return `Find ${list(wheelMissing(s).map((p) => WHEEL_WORDS[p]))}.`
    if (s.step === WHEEL_STEP.fit) return 'Take the parts to the waterwheel by Otto’s mill.'
    if (s.step === WHEEL_STEP.turn) return `Ride ${WHEEL_RIDE_MIN} minutes, any real ride, to turn the wheel over. Then go back to the wheel.`
    return null
  },
  talk: (qs, part, w) => {
    const s = qs[WHEEL]
    if (part === 'widow') {
      if (!s)
        return {
          lines: [
            'My husband ground every loaf in Millbrook on that wheel. Then a paddle split, the sluice pin rusted through, and it stuck. Otto just lets it sit.',
            'The wheelwright up the north lane can cut a paddle, the ferryman keeps grease for his winch, and the smith on the south row makes pins.',
            'Fit them, then put your legs to it. It needs turning over by hand, well, by bike, before the river will take it again.',
          ],
          quests: set(qs, WHEEL, { step: WHEEL_STEP.collect, at: w.now, got: [] }),
        }
      if (s.step === WHEEL_STEP.collect && !wheelMissing(s).length)
        return { lines: ['That’s everything. Over the bridge to the wheel with it.'], quests: set(qs, WHEEL, { ...s, step: WHEEL_STEP.fit, at: w.now }) }
      if (s.step === WHEEL_STEP.collect) return { lines: [`Still need ${list(wheelMissing(s).map((p) => WHEEL_WORDS[p]))}.`], quests: qs }
      if (s.step === WHEEL_STEP.fit) return { lines: ['Over the bridge to the wheel with it. It’s on the far bank, under Otto’s mill.'], quests: qs }
      if (s.step === WHEEL_STEP.turn)
        return { lines: [`The wheel’s hitched to your bike now. ${WHEEL_RIDE_MIN} minutes of real riding, anywhere, and it’ll be turning free. Then go and pull the pin.`], quests: qs }
      return null
    }
    if (part === 'wheel') {
      if (!s || s.step < WHEEL_STEP.fit) return { lines: ['Otto’s old wheel, stuck fast. A paddle’s split, the axle’s dry and the sluice is jammed shut with a rusted pin.'], quests: qs }
      if (s.step === WHEEL_STEP.fit)
        return {
          lines: [
            'Out comes the split paddle, in goes the new one. Grease on the axle, the new pin in the sluice.',
            `It still won’t budge on its own. The widow’s rope runs from the axle to your bike: ride ${WHEEL_RIDE_MIN} minutes, any real ride, then come back and pull the pin.`,
          ],
          quests: set(qs, WHEEL, { ...s, step: WHEEL_STEP.turn, at: w.now }),
        }
      if (s.step === WHEEL_STEP.turn) {
        if (!w.rodeSince(s.at, WHEEL_RIDE_MIN))
          return { lines: [`The wheel creaks but won’t go round. ${WHEEL_RIDE_MIN} minutes of real riding, after you fitted the parts, and it’ll be free.`], quests: qs }
        return {
          lines: [
            'The wheel groans, then gives. You pull the pin, the sluice lifts, and the river takes it: round it goes, faster, splashing, and the old mill shudders awake.',
            'Down the millrace, where the water runs fast again, something tall and grey wades in to see what all the noise is.',
          ],
          quests: set(qs, WHEEL, { ...s, step: WHEEL_STEP.turned, at: w.now, finds: (s.finds ?? 0) + 1 }),
          find: { ...WHEEL_FIND, id: wheelFindId((s.finds ?? 0) + 1) },
        }
      }
      return { lines: ['Otto’s old wheel, turning again. The mill hums with it. Otto says he never noticed it had stopped.'], quests: qs }
    }
    if (s?.step !== WHEEL_STEP.collect || !(WHEEL_PARTS as readonly string[]).includes(part)) return null
    if ((s.got ?? []).includes(part)) return null
    const got = [...(s.got ?? []), part]
    const words: Record<string, string> = {
      paddle: 'For the old wheel? I cut its paddles when I was an apprentice. Same elm, same size. There. Tell it I said hello.',
      grease: 'Winch grease. Keeps the old ferry rope running, not that anyone uses the ferry. Take the pot, I’ve another.',
      pin: 'A sluice pin. Iron, not that soft stuff. It’ll outlast the mill. Mind, it’s still warm.',
    }
    const left = WHEEL_PARTS.filter((p) => !got.includes(p))
    return {
      lines: [words[part]!, left.length ? `Still to find: ${list(left.map((p) => WHEEL_WORDS[p]))}.` : 'That’s all three. Over the bridge to the wheel.'],
      quests: set(qs, WHEEL, { ...s, got, ...(left.length ? {} : { step: WHEEL_STEP.fit, at: w.now }) }),
    }
  },
  again: {
    part: 'widow',
    kind: WHEEL_FIND.kind,
    talk: (qs, now, waiting, caught) => {
      const s = qs[WHEEL]
      if (!s || s.step !== WHEEL_STEP.turned) return null
      if (waiting) return { lines: ['Hear that? The wheel. I sit by the window and listen. And the grey thing’s still down by the millrace. Go and look before it wanders off.'], quests: qs }
      if (caught) return { lines: ['Hear that? The wheel. I sit by the window and listen. The first loaf off the stones was the best I’ve had in years.'], quests: qs }
      const n = (s.finds ?? 0) + 1
      return {
        lines: ['The grey thing came back, you know. Stands in the millrace every morning, as if it’s waiting for the wheel. Go and have another look.'],
        quests: set(qs, WHEEL, { ...s, at: now, finds: n }),
        find: { ...WHEEL_FIND, id: wheelFindId(n) },
      }
    },
  },
}

/** The turned wheel's find, the nth time it's put out. */
export const wheelFindId = (n: number): string => `quest:${WHEEL}:${n}`

/** Whether Millbrook's wheel turns again. */
export const wheelTurning = (qs: Quests): boolean => (qs[WHEEL]?.step ?? 0) >= WHEEL_STEP.turned

/* ---------- Pen Town: round up Nell's geese ---------- */

export const GEESE = 'quest.town.geese'
export const GOOSE_PARTS = ['goose1', 'goose2', 'goose3'] as const
const GOOSE_WORDS: Readonly<Record<(typeof GOOSE_PARTS)[number], string>> = {
  goose1: 'the one by the fountain',
  goose2: 'the one in the long grass by the gardens',
  goose3: 'the one by the café',
}
/** Moving minutes of riding the geese follow you round for, before they'll go in. */
export const GEESE_RIDE_MIN = 15
/** What the geese flush out of the goose green's long grass as they go in, and at what level. */
export const GEESE_FIND = { kind: 'pet.hushhopper', level: 5 } as const

/** The steps: asked, shooing, herding, home. */
export const GEESE_STEP = { shoo: 1, herd: 2, home: 3 } as const

const geeseLeft = (s: QuestState) => GOOSE_PARTS.filter((p) => !(s.got ?? []).includes(p))

const geese: QuestDef = {
  id: GEESE,
  name: 'Round up Nell’s geese',
  map: 'hub.town',
  habitat: 'grass',
  hint: (s) => {
    if (!s) return null
    if (s.step === GEESE_STEP.shoo) return `Find Nell’s geese: ${list(geeseLeft(s).map((p) => GOOSE_WORDS[p]))}.`
    if (s.step === GEESE_STEP.herd)
      return `Ride ${GEESE_RIDE_MIN} minutes, any real ride, with the geese following. Then open the goose green’s gate.`
    return null
  },
  talk: (qs, part, w) => {
    const s = qs[GEESE]
    if (part === 'nell') {
      if (!s)
        return {
          lines: [
            'Nell’s geese are out. All three. One’s at the fountain, one’s in the long grass by the gardens and one’s outside the café, scaring the cake.',
            'Talk to each one. Firmly. Then they’ll want to follow something with wheels, and that’s you.',
          ],
          quests: set(qs, GEESE, { step: GEESE_STEP.shoo, at: w.now, got: [] }),
        }
      if (s.step === GEESE_STEP.shoo)
        return {
          lines: [`Still out: ${list(geeseLeft(s).map((p) => GOOSE_WORDS[p]))}.`],
          quests: qs,
        }
      if (s.step === GEESE_STEP.herd)
        return {
          lines: [
            `They’ll follow a bike anywhere. ${GEESE_RIDE_MIN} minutes of real riding and they’ll be tired enough to go in. Then open the gate on the goose green.`,
          ],
          quests: qs,
        }
      return null
    }
    if (part === 'gate') {
      if (!s || s.step < GEESE_STEP.herd)
        return {
          lines: ['The goose green’s gate, tied shut with string. Nobody’s inside. That’s the problem.'],
          quests: qs,
        }
      if (s.step === GEESE_STEP.herd) {
        if (!w.rodeSince(s.at, GEESE_RIDE_MIN))
          return {
            lines: [
              `The geese won’t go in yet. They want a ride first: ${GEESE_RIDE_MIN} minutes of real riding, after you rounded them up.`,
            ],
            quests: qs,
          }
        return {
          lines: [
            'You untie the string. The geese file in past you, one, two, three, and settle by the pond as if they’d never left.',
            'The last one stamps through the long grass on the way in, and something small and grey springs out of it, chirping, and goes very quiet when it sees you.',
          ],
          quests: set(qs, GEESE, {
            ...s,
            step: GEESE_STEP.home,
            at: w.now,
            finds: (s.finds ?? 0) + 1,
          }),
          find: { ...GEESE_FIND, id: geeseFindId((s.finds ?? 0) + 1) },
        }
      }
      return {
        lines: ['The goose green, all three geese on it. They watch you go by. They always will now.'],
        quests: qs,
      }
    }
    if (!(GOOSE_PARTS as readonly string[]).includes(part)) return null
    if (s?.step !== GEESE_STEP.shoo)
      return s && s.step >= GEESE_STEP.home
        ? {
            lines: ['Honk. It’s out again. Nell says they do that, and always go back by teatime.'],
            quests: qs,
          }
        : null
    if ((s.got ?? []).includes(part)) return { lines: ['Honk. It’s waiting for you to set off.'], quests: qs }
    const got = [...(s.got ?? []), part]
    const words: Record<string, string> = {
      goose1:
        'You tell the goose by the fountain it’s time to go home. It hisses, considers, and falls in behind your bike.',
      goose2:
        'The goose in the long grass stands up very tall. You stand up taller. It gives in, and waddles after you.',
      goose3:
        'The goose by the café lets go of a rider’s cake, and joins the others. The rider says thank you, then eats the cake anyway.',
    }
    const left = GOOSE_PARTS.filter((p) => !got.includes(p))
    return {
      lines: [
        words[part]!,
        left.length
          ? `Still out: ${list(left.map((p) => GOOSE_WORDS[p]))}.`
          : `That’s all three, in a line behind you. Ride ${GEESE_RIDE_MIN} minutes, any real ride, and they’ll be ready to go in. Then open the goose green’s gate.`,
      ],
      quests: set(qs, GEESE, {
        ...s,
        got,
        ...(left.length ? {} : { step: GEESE_STEP.herd, at: w.now }),
      }),
    }
  },
  again: {
    part: 'nell',
    kind: GEESE_FIND.kind,
    talk: (qs, now, waiting, caught) => {
      const s = qs[GEESE]
      if (!s || s.step !== GEESE_STEP.home) return null
      if (waiting)
        return {
          lines: [
            'Nell’s ever so pleased. And that little grey thing’s still in the long grass on the goose green. Go and look before it hops off.',
          ],
          quests: qs,
        }
      if (caught)
        return {
          lines: [
            'Nell’s ever so pleased. She says if they get out again, you’re her first call. That isn’t a reward.',
          ],
          quests: qs,
        }
      const n = (s.finds ?? 0) + 1
      return {
        lines: [
          'The geese keep turning up little grey things in the long grass on the green. There’s another one now. Go and have a look.',
        ],
        quests: set(qs, GEESE, { ...s, at: now, finds: n }),
        find: { ...GEESE_FIND, id: geeseFindId(n) },
      }
    },
  },
}

/** The geese's find, the nth time it's put out. */
export const geeseFindId = (n: number): string => `quest:${GEESE}:${n}`

/* ---------- Saltpan: the lost land yacht ---------- */

export const YACHT = 'quest.saltpan.yacht'
/** The three things the land yacht lost in the big blow, and where they went. */
export const YACHT_PARTS = ['sail', 'wheel', 'rope'] as const
const YACHT_WORDS: Readonly<Record<(typeof YACHT_PARTS)[number], string>> = {
  sail: 'her sail from the salt raker',
  wheel: 'her wheel from the hermit',
  rope: 'her mainsheet off the end of the boardwalk',
}
/** Moving minutes of riding that bring the wind back for her. */
export const YACHT_RIDE_MIN = 25
/** What stands up out of the dunes where she lay, and at what level. */
export const YACHT_FIND = { kind: 'pet.saltflamingo', level: 42 } as const

/** The steps: asked, collecting, rigging, waiting on the wind, home. */
export const YACHT_STEP = { collect: 1, rig: 2, wind: 3, home: 4 } as const

const yachtMissing = (s: QuestState) => YACHT_PARTS.filter((p) => !(s.got ?? []).includes(p))

const yacht: QuestDef = {
  id: YACHT,
  name: 'Find the lost land yacht',
  map: 'hub.saltpan',
  habitat: 'sand',
  hint: (s) => {
    if (!s) return null
    if (s.step === YACHT_STEP.collect) return `Find ${list(yachtMissing(s).map((p) => YACHT_WORDS[p]))}.`
    if (s.step === YACHT_STEP.rig) return 'Take them to the Salt Hog, on her side in the dunes.'
    if (s.step === YACHT_STEP.wind) return `Ride ${YACHT_RIDE_MIN} minutes, any real ride, to bring the wind. Then go back to the Salt Hog.`
    return null
  },
  talk: (qs, part, w) => {
    const s = qs[YACHT]
    if (part === 'commodore') {
      if (!s)
        return {
          lines: [
            'The club’s only land yacht, the Salt Hog, went over in the big blow and slid off into the dunes. Bits of her went everywhere.',
            'The salt raker picked up her sail, the hermit took a wheel, and her mainsheet washed up on the end of the boardwalk over the pans.',
            'Get them back on her. Then she needs wind, and there’s never any wind on the flats unless something fast makes some. That’s you.',
          ],
          quests: set(qs, YACHT, { step: YACHT_STEP.collect, at: w.now, got: [] }),
        }
      if (s.step === YACHT_STEP.collect) return { lines: [`Still need ${list(yachtMissing(s).map((p) => YACHT_WORDS[p]))}.`], quests: qs }
      if (s.step === YACHT_STEP.rig) return { lines: ['That’s all of her. She’s out in the dunes past the scrub, on her side, feeling sorry for herself.'], quests: qs }
      if (s.step === YACHT_STEP.wind)
        return { lines: [`No wind, no sailing. ${YACHT_RIDE_MIN} minutes of real riding, anywhere, and you’ll bring some back. Then go and let her go.`], quests: qs }
      return null
    }
    if (part === 'yacht') {
      if (!s || s.step < YACHT_STEP.rig)
        return { lines: ['A land yacht on her side in the dunes, SALT HOG on the hull. No sail, three wheels, and nothing to sheet in with.'], quests: qs }
      if (s.step === YACHT_STEP.rig)
        return {
          lines: [
            'You bolt the wheel back on, run the sail up the mast and reeve the mainsheet. She sits up on three wheels again, sail hanging slack.',
            `Not a breath of wind. Ride ${YACHT_RIDE_MIN} minutes, any real ride, and bring some back with you. Then come and let her go.`,
          ],
          quests: set(qs, YACHT, { ...s, step: YACHT_STEP.wind, at: w.now }),
        }
      if (s.step === YACHT_STEP.wind) {
        if (!w.rodeSince(s.at, YACHT_RIDE_MIN))
          return { lines: [`The sail flaps once and hangs. ${YACHT_RIDE_MIN} minutes of real riding, after you rigged her, and there’ll be wind enough.`], quests: qs }
        return {
          lines: [
            'The wind comes in behind you off the flats. The sail fills with a crack, the Salt Hog leans, and away she goes across the salt and back, the commodore whooping all the way.',
            'Where she lay, something pink and all legs steps out of the dunes, shakes the sand off one foot, and stands on the other.',
          ],
          quests: set(qs, YACHT, { ...s, step: YACHT_STEP.home, at: w.now, finds: (s.finds ?? 0) + 1 }),
          find: { ...YACHT_FIND, id: yachtFindId((s.finds ?? 0) + 1) },
        }
      }
      return { lines: ['The Salt Hog, up on her wheels, her pennant snapping. The commodore takes her out every evening, very fast, nowhere in particular.'], quests: qs }
    }
    if (s?.step !== YACHT_STEP.collect || !(YACHT_PARTS as readonly string[]).includes(part)) return null
    if ((s.got ?? []).includes(part)) return null
    const got = [...(s.got ?? []), part]
    const words: Record<string, string> = {
      sail: 'This? Best sunshade I ever had. Fine, take it, it’s the club’s. I’ll go back to squinting.',
      wheel: 'That wheel’s my table. Was my table. Take it, then. I’ll eat off my knees, as nature intended.',
      rope: 'A coil of rope, salt-white, tied in a knot nobody else uses. The tag on it says SALT HOG.',
    }
    const left = YACHT_PARTS.filter((p) => !got.includes(p))
    return {
      lines: [words[part]!, left.length ? `Still to find: ${list(left.map((p) => YACHT_WORDS[p]))}.` : 'That’s all three. Out to the Salt Hog in the dunes.'],
      quests: set(qs, YACHT, { ...s, got, ...(left.length ? {} : { step: YACHT_STEP.rig, at: w.now }) }),
    }
  },
  again: {
    part: 'commodore',
    kind: YACHT_FIND.kind,
    talk: (qs, now, waiting, caught) => {
      const s = qs[YACHT]
      if (!s || s.step !== YACHT_STEP.home) return null
      if (waiting) return { lines: ['She’s never sailed better. And that pink thing’s still standing in the dunes where she lay. Go and look before it wanders off.'], quests: qs }
      if (caught) return { lines: ['She’s never sailed better. Come out on her one evening. Bring a helmet. Bring two.'], quests: qs }
      const n = (s.finds ?? 0) + 1
      return {
        lines: ['Another pink one stood up out of the dunes this morning, on one leg, watching her go by. Go and have a look.'],
        quests: set(qs, YACHT, { ...s, at: now, finds: n }),
        find: { ...YACHT_FIND, id: yachtFindId(n) },
      }
    },
  },
}

/** The land yacht's find, the nth time it's put out. */
export const yachtFindId = (n: number): string => `quest:${YACHT}:${n}`

/** Whether Saltpan's land yacht is back on her wheels. */
export const yachtHome = (qs: Quests): boolean => (qs[YACHT]?.step ?? 0) >= YACHT_STEP.home

/* ---------- Crag End: light the quarry caves ---------- */

export const LAMPS = 'quest.crag.lamps'
/** What the cave lamps need before they'll light, and who has it. */
export const CAVE_PARTS = ['oil', 'mantles'] as const
const CAVE_PART_WORDS: Readonly<Record<(typeof CAVE_PARTS)[number], string>> = {
  oil: 'lamp oil from the smith at the forge',
  mantles: 'lamp mantles from the old climber',
}
/** The three lamps down in the caves. */
export const CAVE_LAMPS = ['lamp1', 'lamp2', 'lamp3'] as const
const CAVE_LAMP_WORDS: Readonly<Record<(typeof CAVE_LAMPS)[number], string>> = {
  lamp1: 'the lamp by the cave’s first bend',
  lamp2: 'the lamp by the underground pool',
  lamp3: 'the lamp in the far chamber',
}
/** Moving minutes of riding that spin the dynamo up. */
export const LAMPS_RIDE_MIN = 20
/** What flutters in to the light once the caves are lit, and at what level. */
export const LAMPS_FIND = { kind: 'pet.sootmoth', level: 34 } as const

/** The steps: asked, collecting, fitting the lamps, spinning the dynamo, lit. */
export const LAMPS_STEP = { collect: 1, fit: 2, spin: 3, lit: 4 } as const

const cavePartsMissing = (s: QuestState) => CAVE_PARTS.filter((p) => !(s.got ?? []).includes(p))
const caveLampsLeft = (s: QuestState) => CAVE_LAMPS.filter((p) => !(s.got ?? []).includes(p))

const lamps: QuestDef = {
  id: LAMPS,
  name: 'Light the quarry caves',
  map: 'hub.crag',
  habitat: 'cave',
  hint: (s) => {
    if (!s) return null
    if (s.step === LAMPS_STEP.collect) return `Find ${list(cavePartsMissing(s).map((p) => CAVE_PART_WORDS[p]))}.`
    if (s.step === LAMPS_STEP.fit) return `Fit ${list(caveLampsLeft(s).map((p) => CAVE_LAMP_WORDS[p]))}, in the quarry caves.`
    if (s.step === LAMPS_STEP.spin) return `Ride ${LAMPS_RIDE_MIN} minutes, any real ride, to spin up the dynamo. Then throw its switch by the cave mouth.`
    return null
  },
  talk: (qs, part, w) => {
    const s = qs[LAMPS]
    if (part === 'lampman') {
      if (!s)
        return {
          lines: [
            'Thirty years I lit those caves. Then the dynamo seized and the mantles burnt through, and now it’s dark down there and things live in it.',
            'The smith has oil. The old climber kept a box of mantles, I know he did. Fit the three lamps in the caves, then the dynamo wants spinning.',
            'Not by hand. By legs. It runs off a belt. Ride long enough and it’ll hold a charge for a week.',
          ],
          quests: set(qs, LAMPS, { step: LAMPS_STEP.collect, at: w.now, got: [] }),
        }
      if (s.step === LAMPS_STEP.collect) return { lines: [`Still need ${list(cavePartsMissing(s).map((p) => CAVE_PART_WORDS[p]))}.`], quests: qs }
      if (s.step === LAMPS_STEP.fit) return { lines: [`Down in the caves with it. Still dark: ${list(caveLampsLeft(s).map((p) => CAVE_LAMP_WORDS[p]))}.`], quests: qs }
      if (s.step === LAMPS_STEP.spin)
        return { lines: [`All three fitted. Now the dynamo: ${LAMPS_RIDE_MIN} minutes of real riding, anywhere, then throw the switch.`], quests: qs }
      return null
    }
    if (part === 'dynamo') {
      if (!s || s.step < LAMPS_STEP.spin)
        return { lines: ['An old dynamo bolted to the cliff by the cave mouth, a belt hanging off it. Cables run down into the dark. The switch is OFF.'], quests: qs }
      if (s.step === LAMPS_STEP.spin) {
        if (!w.rodeSince(s.at, LAMPS_RIDE_MIN))
          return { lines: [`The needle twitches and falls back. ${LAMPS_RIDE_MIN} minutes of real riding, after you fitted the lamps, and it’ll hold.`], quests: qs }
        return {
          lines: [
            'The needle swings over to FULL. You throw the switch, and down the cave mouth the lamps come on one by one, round every bend.',
            'Something dusty and grey comes fluttering up out of the dark to the first lamp, and bumps into it, and bumps into it again.',
          ],
          quests: set(qs, LAMPS, { ...s, step: LAMPS_STEP.lit, at: w.now, finds: (s.finds ?? 0) + 1 }),
          find: { ...LAMPS_FIND, id: lampsFindId((s.finds ?? 0) + 1) },
        }
      }
      return { lines: ['The dynamo hums. The switch is ON, and someone has scratched NO TOUCHING under it, in the lampman’s hand.'], quests: qs }
    }
    if ((CAVE_LAMPS as readonly string[]).includes(part)) {
      if (!s || s.step < LAMPS_STEP.fit) return { lines: ['A cave lamp, dark, its mantle burnt to nothing.'], quests: qs }
      if (s.step > LAMPS_STEP.fit) return { lines: ['A cave lamp, its new mantle fitted.' + (s.step >= LAMPS_STEP.lit ? ' It burns steady and white.' : ' It waits on the dynamo.')], quests: qs }
      if ((s.got ?? []).includes(part)) return { lines: ['You’ve fitted this one. It waits on the dynamo.'], quests: qs }
      const got = [...(s.got ?? []), part]
      const left = CAVE_LAMPS.filter((p) => !got.includes(p))
      return {
        lines: [
          'You fill the lamp with oil and tie on a new mantle.',
          left.length ? `Still to fit: ${list(left.map((p) => CAVE_LAMP_WORDS[p]))}.` : 'That’s all three. Back out to the dynamo by the cave mouth.',
        ],
        quests: set(qs, LAMPS, { ...s, got, ...(left.length ? {} : { step: LAMPS_STEP.spin, at: w.now }) }),
      }
    }
    if (s?.step !== LAMPS_STEP.collect || !(CAVE_PARTS as readonly string[]).includes(part)) return null
    if ((s.got ?? []).includes(part)) return null
    const got = [...(s.got ?? []), part]
    const words: Record<string, string> = {
      oil: 'Lamp oil? For the caves? About time. Here, a whole can. Don’t spill it near the forge.',
      mantles: 'My box of mantles. Kept it forty years in case. This is the case, I suppose. Take them.',
    }
    const left = CAVE_PARTS.filter((p) => !got.includes(p))
    return {
      lines: [words[part]!, left.length ? `Still to find: ${list(left.map((p) => CAVE_PART_WORDS[p]))}.` : 'That’s everything. Down into the quarry caves, and fit the three lamps.'],
      quests: set(qs, LAMPS, { ...s, got, ...(left.length ? {} : { step: LAMPS_STEP.fit, at: w.now }) }),
    }
  },
  again: {
    part: 'lampman',
    kind: LAMPS_FIND.kind,
    talk: (qs, now, waiting, caught) => {
      const s = qs[LAMPS]
      if (!s || s.step !== LAMPS_STEP.lit) return null
      if (waiting) return { lines: ['Lit, every bend of them. And that grey moth thing’s still down there round the lamps. Go and look before it flutters off.'], quests: qs }
      if (caught) return { lines: ['Lit, every bend of them. Thirty years, and it took a rider on a bike. I’m not bitter. I’m a bit bitter.'], quests: qs }
      const n = (s.finds ?? 0) + 1
      return {
        lines: ['Another of those grey moths came up to the lamps last night. They can’t keep away. Go and have a look.'],
        quests: set(qs, LAMPS, { ...s, at: now, finds: n }),
        find: { ...LAMPS_FIND, id: lampsFindId(n) },
      }
    },
  },
}

/** Whether Crag End's caves are lit. */
export const cavesLit = (qs: Quests): boolean => (qs[LAMPS]?.step ?? 0) >= LAMPS_STEP.lit

/** The lit caves' find, the nth time it's put out. */
export const lampsFindId = (n: number): string => `quest:${LAMPS}:${n}`

/* ---------- The Summit: light the bothy stove ---------- */

export const STOVE = 'quest.peak.stove'
/** What the bothy's stove needs before it'll run: the hiker's kettle and the coil from the old supply cache. */
export const STOVE_PARTS = ['kettle', 'coil'] as const
const STOVE_PART_WORDS: Readonly<Record<(typeof STOVE_PARTS)[number], string>> = {
  kettle: 'the kettle the summit hiker borrowed',
  coil: 'a heating coil from the old supply cache below the rock bands',
}
/** Moving minutes of riding that charge the stove's battery. */
export const STOVE_RIDE_MIN = 25
/** What comes in out of the snow once the stove is warm, and at what level. */
export const STOVE_FIND = { kind: 'pet.erminecount', level: 56 } as const

/** The steps: asked, collecting, charging the battery, warm. */
export const STOVE_STEP = { collect: 1, charge: 2, warm: 3 } as const

const stovePartsMissing = (s: QuestState) => STOVE_PARTS.filter((p) => !(s.got ?? []).includes(p))

const stove: QuestDef = {
  id: STOVE,
  name: 'Warm the bothy',
  map: 'hub.peak',
  habitat: 'snow',
  hint: (s) => {
    if (!s) return null
    if (s.step === STOVE_STEP.collect) return `Find ${list(stovePartsMissing(s).map((p) => STOVE_PART_WORDS[p]))}.`
    if (s.step === STOVE_STEP.charge) return `Ride ${STOVE_RIDE_MIN} minutes, any real ride, to charge the stove’s battery. Then light it in the bothy.`
    return null
  },
  talk: (qs, part, w) => {
    const s = qs[STOVE]
    if (part === 'keeper') {
      if (!s)
        return {
          lines: [
            'The bothy’s here for anyone caught out on the top. It’s no good to them cold, and the stove’s been out since the coil went.',
            'The hiker borrowed my kettle and never brought it back. There’s a spare coil in the old supply cache, below the rock bands.',
            'And the stove runs off a battery that wants charging. Pedal power. Ride a good while and it’ll keep the place warm a week.',
          ],
          quests: set(qs, STOVE, { step: STOVE_STEP.collect, at: w.now, got: [] }),
        }
      if (s.step === STOVE_STEP.collect) return { lines: [`Still need ${list(stovePartsMissing(s).map((p) => STOVE_PART_WORDS[p]))}.`], quests: qs }
      if (s.step === STOVE_STEP.charge)
        return { lines: [`Kettle on the hob, coil in. Now the battery: ${STOVE_RIDE_MIN} minutes of real riding, anywhere, then light it.`], quests: qs }
      return null
    }
    if (part === 'stove') {
      if (!s || s.step < STOVE_STEP.charge)
        return { lines: ['The bothy stove, stone cold, its coil burnt out. A battery box beside it, its lamp dark.'], quests: qs }
      if (s.step === STOVE_STEP.charge) {
        if (!w.rodeSince(s.at, STOVE_RIDE_MIN))
          return { lines: [`The battery lamp flickers and goes out. ${STOVE_RIDE_MIN} minutes of real riding, after you fitted the coil, and it’ll hold.`], quests: qs }
        return {
          lines: [
            'The battery lamp comes on green. You turn the knob and the coil ticks, then glows, and the kettle starts to sing.',
            'Something white scratches at the door, slips in out of the snow and curls up by the stove as if it owns the place.',
          ],
          quests: set(qs, STOVE, { ...s, step: STOVE_STEP.warm, at: w.now, finds: (s.finds ?? 0) + 1 }),
          find: { ...STOVE_FIND, id: stoveFindId((s.finds ?? 0) + 1) },
        }
      }
      return { lines: ['The stove glows, the kettle on the hob. Someone has left a pair of socks to dry on it. Several pairs.'], quests: qs }
    }
    if (s?.step !== STOVE_STEP.collect || !(STOVE_PARTS as readonly string[]).includes(part)) return null
    if ((s.got ?? []).includes(part)) return null
    const got = [...(s.got ?? []), part]
    const words: Record<string, string> = {
      kettle: 'The keeper’s kettle? I was going to give it back. I was going to give it back today, in fact. Here.',
      coil: 'You prise the cache open. Under the frozen tins, wrapped in a sock, a heating coil, good as new.',
    }
    const left = STOVE_PARTS.filter((p) => !got.includes(p))
    return {
      lines: [words[part]!, left.length ? `Still to find: ${list(left.map((p) => STOVE_PART_WORDS[p]))}.` : 'That’s everything. Back up to the bothy and fit them.'],
      quests: set(qs, STOVE, { ...s, got, ...(left.length ? {} : { step: STOVE_STEP.charge, at: w.now }) }),
    }
  },
  again: {
    part: 'keeper',
    kind: STOVE_FIND.kind,
    talk: (qs, now, waiting, caught) => {
      const s = qs[STOVE]
      if (!s || s.step !== STOVE_STEP.warm) return null
      if (waiting) return { lines: ['Warm as toast. And that white thing’s still curled up by the stove. Go and see it before it wanders back out.'], quests: qs }
      if (caught) return { lines: ['Warm as toast, and three riders sheltered here last night. All of them complaining about the wind. All of them alive.'], quests: qs }
      const n = (s.finds ?? 0) + 1
      return {
        lines: ['Another of those white ones came in out of the snow last night. They know where the warm is. Go and look.'],
        quests: set(qs, STOVE, { ...s, at: now, finds: n }),
        find: { ...STOVE_FIND, id: stoveFindId(n) },
      }
    },
  },
}

/** The warm bothy's find, the nth time it's put out. */
export const stoveFindId = (n: number): string => `quest:${STOVE}:${n}`

/** Whether the Summit's bothy is warm. */
export const bothyWarm = (qs: Quests): boolean => (qs[STOVE]?.step ?? 0) >= STOVE_STEP.warm

/* ---------- Fernhollow: wake the Glowcap Ring ---------- */

export const RING = 'quest.fern.ring'
/** What the herbalist wants for the ring: the forager's spores, dew from the spring, the tea-maker's moss. */
export const RING_PARTS = ['spores', 'dew', 'moss'] as const
const RING_PART_WORDS: Readonly<Record<(typeof RING_PARTS)[number], string>> = {
  spores: 'a pouch of spores from the forager',
  dew: 'dew from the spring in the north-east corner',
  moss: 'a wad of the teahouse’s moss',
}
/** Moving minutes of riding before the ring feels a strong rider walk into it. */
export const RING_RIDE_MIN = 20
/** What comes out of the ferns once the ring glows, and at what level. */
export const RING_FIND = { kind: 'pet.dewweaver', level: 22 } as const

/** The steps: asked, collecting, riding, glowing. */
export const RING_STEP = { collect: 1, ride: 2, glow: 3 } as const

const ringPartsMissing = (s: QuestState) => RING_PARTS.filter((p) => !(s.got ?? []).includes(p))

const ring: QuestDef = {
  id: RING,
  name: 'Wake the Glowcap Ring',
  map: 'hub.fern',
  habitat: 'wood',
  hint: (s) => {
    if (!s) return null
    if (s.step === RING_STEP.collect) return `Find ${list(ringPartsMissing(s).map((p) => RING_PART_WORDS[p]))}.`
    if (s.step === RING_STEP.ride) return `Ride ${RING_RIDE_MIN} minutes, any real ride, then walk into the Glowcap Ring.`
    return null
  },
  talk: (qs, part, w) => {
    const s = qs[RING]
    if (part === 'herbalist') {
      if (!s)
        return {
          lines: [
            'The Glowcap Ring’s gone dim. All of it, all at once. The hollow’s never been this dark.',
            'They want feeding. Spores, and the forager will have some. Dew from the spring, the cold kind. And moss, the good moss, which the tea-maker keeps for her tea and won’t admit to.',
            'Then they want to feel something strong walk past. That’s the part I can’t do. Ride, and come back with legs on you.',
          ],
          quests: set(qs, RING, { step: RING_STEP.collect, at: w.now, got: [] }),
        }
      if (s.step === RING_STEP.collect) return { lines: [`Still need ${list(ringPartsMissing(s).map((p) => RING_PART_WORDS[p]))}.`], quests: qs }
      if (s.step === RING_STEP.ride)
        return { lines: [`Spores, dew and moss, scattered round the caps. Now ${RING_RIDE_MIN} minutes of real riding, anywhere, and walk into the ring.`], quests: qs }
      return null
    }
    if (part === 'ring') {
      if (!s || s.step < RING_STEP.ride) return null
      if (s.step === RING_STEP.ride) {
        if (!w.rodeSince(s.at, RING_RIDE_MIN))
          return { lines: [`The caps stir as you walk in, then settle, dim. ${RING_RIDE_MIN} minutes of real riding first, and they’ll know you.`], quests: qs }
        return {
          lines: [
            'You walk into the ring and the nearest cap flickers, then the next, then all of them, round the circle, glowing green and gold.',
            'The ferns at the edge of the clearing shiver. Something hung with drops of dew climbs down out of them and stares at the light.',
          ],
          quests: set(qs, RING, { ...s, step: RING_STEP.glow, at: w.now, finds: (s.finds ?? 0) + 1 }),
          find: { ...RING_FIND, id: ringFindId((s.finds ?? 0) + 1) },
        }
      }
      return { lines: ['The Glowcap Ring, glowing. It brightens a little as you step in. It likes you now.'], quests: qs }
    }
    if (s?.step !== RING_STEP.collect || !(RING_PARTS as readonly string[]).includes(part)) return null
    if ((s.got ?? []).includes(part)) return null
    const got = [...(s.got ?? []), part]
    const words: Record<string, string> = {
      spores: 'Spores for the ring? Take the whole pouch. Don’t sneeze.',
      dew: 'You fill a bottle at the spring. It’s so cold your fingers ache.',
      moss: 'Moss. I don’t know what you mean. Fine. Take it. Don’t tell anyone what’s in the tea.',
    }
    const left = RING_PARTS.filter((p) => !got.includes(p))
    return {
      lines: [words[part]!, left.length ? `Still to find: ${list(left.map((p) => RING_PART_WORDS[p]))}.` : 'That’s everything. Take it to the herbalist on the bog.'],
      quests: set(qs, RING, { ...s, got, ...(left.length ? {} : { step: RING_STEP.ride, at: w.now }) }),
    }
  },
  again: {
    part: 'herbalist',
    kind: RING_FIND.kind,
    talk: (qs, now, waiting, caught) => {
      const s = qs[RING]
      if (!s || s.step !== RING_STEP.glow) return null
      if (waiting) return { lines: ['The ring’s glowing, and that dewy thing is still out by it. Go and see it before it climbs back up.'], quests: qs }
      if (caught) return { lines: ['The ring’s glowing. Half the hollow sits out by it in the evenings now. The other half says it keeps them up.'], quests: qs }
      const n = (s.finds ?? 0) + 1
      return {
        lines: ['Another of the dewy ones came down to the ring last night. They like the light. Go and look.'],
        quests: set(qs, RING, { ...s, at: now, finds: n }),
        find: { ...RING_FIND, id: ringFindId(n) },
      }
    },
  },
}

/** The glowing ring's find, the nth time it's put out. */
export const ringFindId = (n: number): string => `quest:${RING}:${n}`

/** Whether Fernhollow's Glowcap Ring is glowing. */
export const ringGlowing = (qs: Quests): boolean => (qs[RING]?.step ?? 0) >= RING_STEP.glow

/* ---------- Skyhold: ring the bell under the aurora arch ---------- */

export const BELL = 'quest.sky.bell'
/** What the bell needs: its clapper back from the grotto, and new rope from the hut keeper. */
export const BELL_PARTS = ['clapper', 'rope'] as const
const BELL_PART_WORDS: Readonly<Record<(typeof BELL_PARTS)[number], string>> = {
  clapper: 'the bell’s clapper, fallen somewhere on the low crag',
  rope: 'new rope from the hut keeper at the gate',
}
/** Moving minutes of riding before the windlass will swing the bell. */
export const BELL_RIDE_MIN = 30
/** What comes down with the lights once the bell rings, and at what level. */
export const BELL_FIND = { kind: 'pet.glaciersaint', level: 74 } as const

/** The steps: asked, collecting, riding, rung. */
export const BELL_STEP = { collect: 1, ride: 2, rung: 3 } as const

const bellPartsMissing = (s: QuestState) => BELL_PARTS.filter((p) => !(s.got ?? []).includes(p))

const bell: QuestDef = {
  id: BELL,
  name: 'Ring the sky bell',
  map: 'hub.sky',
  habitat: 'snow',
  hint: (s) => {
    if (!s) return null
    if (s.step === BELL_STEP.collect) return `Find ${list(bellPartsMissing(s).map((p) => BELL_PART_WORDS[p]))}.`
    if (s.step === BELL_STEP.ride) return `Ride ${BELL_RIDE_MIN} minutes, any real ride, then ring the bell under the arch.`
    return null
  },
  talk: (qs, part, w) => {
    const s = qs[BELL]
    if (part === 'keeper') {
      if (!s)
        return {
          lines: [
            'Every rider who got this far used to ring the bell, and the lights would come pouring through the arch.',
            'Then the clapper fell, and the rope rotted, and nobody’s rung it since. The clapper’s down on the low crag somewhere. The hut keeper at the gate has rope.',
            'It’s rung by a windlass, and the windlass is pedalled. It takes legs. Strong ones. Ride, then come and ring it.',
          ],
          quests: set(qs, BELL, { step: BELL_STEP.collect, at: w.now, got: [] }),
        }
      if (s.step === BELL_STEP.collect) return { lines: [`Still need ${list(bellPartsMissing(s).map((p) => BELL_PART_WORDS[p]))}.`], quests: qs }
      if (s.step === BELL_STEP.ride)
        return { lines: [`Clapper hung, rope on. Now ${BELL_RIDE_MIN} minutes of real riding, anywhere, and the windlass is yours.`], quests: qs }
      // once it's rung, the keeper's words are `again`'s, which put another find out when it's due
      return null
    }
    if (part === 'bell') {
      if (!s || s.step < BELL_STEP.ride) return null
      if (s.step === BELL_STEP.ride) {
        if (!w.rodeSince(s.at, BELL_RIDE_MIN))
          return { lines: [`You lean on the windlass pedals. The bell tips, and settles back. ${BELL_RIDE_MIN} minutes of real riding first.`], quests: qs }
        return {
          lines: [
            'You pedal the windlass and the bell swings, once, twice, and rings. The note goes out over the clouds and doesn’t stop.',
            'The lights come pouring down through the arch, green and violet. Something white and shining walks down out of them onto the crag.',
          ],
          quests: set(qs, BELL, { ...s, step: BELL_STEP.rung, at: w.now, finds: (s.finds ?? 0) + 1 }),
          find: { ...BELL_FIND, id: bellFindId((s.finds ?? 0) + 1) },
        }
      }
      return { lines: ['The bell hangs under the arch, the lights pouring round it. The windlass pedals are worn shiny.'], quests: qs }
    }
    if (s?.step !== BELL_STEP.collect || !(BELL_PARTS as readonly string[]).includes(part)) return null
    if ((s.got ?? []).includes(part)) return null
    const got = [...(s.got ?? []), part]
    const words: Record<string, string> = {
      clapper: 'You dig the clapper out of the drift. It weighs as much as a small bike. You carry it anyway.',
      rope: 'Rope for the bell? I’ve been saving this for thirty years. I was beginning to think nobody would ask.',
    }
    const left = BELL_PARTS.filter((p) => !got.includes(p))
    return {
      lines: [words[part]!, left.length ? `Still to find: ${list(left.map((p) => BELL_PART_WORDS[p]))}.` : 'That’s everything. Take it up to the bell keeper by the arch.'],
      quests: set(qs, BELL, { ...s, got, ...(left.length ? {} : { step: BELL_STEP.ride, at: w.now }) }),
    }
  },
  again: {
    part: 'keeper',
    kind: BELL_FIND.kind,
    talk: (qs, now, waiting, caught) => {
      const s = qs[BELL]
      if (!s || s.step !== BELL_STEP.rung) return null
      if (waiting) return { lines: ['The lights are still pouring down, and that shining one is still standing out on the crag. Go and see it.'], quests: qs }
      if (caught) return { lines: ['Riders come up just to ring it now. Most of them can’t turn the windlass. You make it look easy.'], quests: qs }
      const n = (s.finds ?? 0) + 1
      return {
        lines: ['The bell rang by itself in the wind last night, and another shining one walked down out of the lights. Go and look.'],
        quests: set(qs, BELL, { ...s, at: now, finds: n }),
        find: { ...BELL_FIND, id: bellFindId(n) },
      }
    },
  },
}

/** The rung bell's find, the nth time it's put out. */
export const bellFindId = (n: number): string => `quest:${BELL}:${n}`

/** Whether Skyhold's bell has been rung, the aurora pouring through the arch. */
export const bellRung = (qs: Quests): boolean => (qs[BELL]?.step ?? 0) >= BELL_STEP.rung

/** What side quests have changed about the towns' landmarks, for drawing them. */
export interface LandmarkState {
  /** The Quay's lighthouse lit. */
  readonly lit: boolean
  /** Millbrook's waterwheel turning. */
  readonly turning: boolean
  /** Saltpan's land yacht back on her wheels. */
  readonly yacht: boolean
  /** Crag End's caves lit, the dynamo running. */
  readonly caves: boolean
  /** The Summit's bothy warm, its stove lit. */
  readonly warm: boolean
  /** Fernhollow's Glowcap Ring glowing. */
  readonly glow: boolean
  /** Pen Town's geese back on their green. */
  readonly geese: boolean
  /** Skyhold's bell rung, the lights pouring through the arch. */
  readonly aurora: boolean
}
export const NO_LANDMARK_STATE: LandmarkState = { lit: false, turning: false, yacht: false, caves: false, warm: false, glow: false, aurora: false, geese: false }
export const landmarkState = (qs: Quests): LandmarkState => ({ lit: lampLit(qs), turning: wheelTurning(qs), yacht: yachtHome(qs), caves: cavesLit(qs), warm: bothyWarm(qs), glow: ringGlowing(qs), aurora: bellRung(qs), geese: (qs[GEESE]?.step ?? 0) >= GEESE_STEP.home })

export const QUESTS: readonly QuestDef[] = [lamp, wheel, geese, yacht, lamps, stove, ring, bell]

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
    out[id] = {
      step: Math.max(0, Math.floor(r.step)),
      at: r.at,
      ...(got ? { got } : {}),
      ...(finds !== undefined ? { finds } : {}),
      ...(r.paid === true ? { paid: true as const } : {}),
    }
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
    const paid = x.paid || y.paid
    out[id] = { ...ahead, ...(got.length ? { got } : {}), ...(finds ? { finds } : {}), ...(paid ? { paid: true as const } : {}) }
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
