// pokeHog: Hogfather's Debt, the campaign (December 2026, Ray's story; 18+,
// never in the iPhone build, nothing from it in the rest of the app). Six acts,
// 27 chapters. Pets fight beasts off the bike on banked charges; Loin fights
// men live on the bike and has no levels. Each act caps the team's level, the
// way ranked bouts play everyone at 50, so a strong Pen can't walk through it.

export type ActId = 1 | 2 | 3 | 4 | 5 | 6

export interface Act {
  readonly id: ActId
  readonly name: string
  readonly chapters: readonly [number, number]
  /** Pets above this fight at it. Null: no team at all (Act IV, the Pen out of reach). */
  readonly teamCap: number | null
}

export const ACTS: readonly Act[] = [
  { id: 1, name: 'Lowfield', chapters: [1, 4], teamCap: 12 },
  { id: 2, name: 'The hunter', chapters: [5, 9], teamCap: 21 },
  { id: 3, name: 'Sir Loin', chapters: [10, 14], teamCap: 26 },
  { id: 4, name: 'No one', chapters: [15, 17], teamCap: null },
  { id: 5, name: 'The one who came back', chapters: [18, 22], teamCap: 33 },
  { id: 6, name: 'What it costs', chapters: [23, 27], teamCap: 35 },
]

export const LAST_CHAPTER = 27

/** The act a chapter is in. */
export function actOf(chapter: number): Act {
  const act = ACTS.find((a) => chapter >= a.chapters[0] && chapter <= a.chapters[1])
  if (!act) throw new Error(`No chapter ${chapter}`)
  return act
}

/** Whether pets can fight in a chapter (not in Act IV). */
export const teamAllowed = (chapter: number): boolean => actOf(chapter).teamCap !== null
