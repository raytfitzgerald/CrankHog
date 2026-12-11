// The pop quiz that turns up while the secret mode is on: a question at random every minute or two, the aura it
// wins or loses, and never the same question twice until they've all been asked.

export type QuizTag = 'italian' | 'slang' | 'mog' | 'cycling' | 'nonsense' | 'dirty'

export interface RotQuestion {
  q: string
  options: string[]
  /** The right option's index, or -1 when every option counts. */
  answer: number
  right: string
  wrong: string
  tag: QuizTag
}

/** The first question comes this soon after the mode turns on, then one every so often. */
export const FIRST_QUIZ_MS: readonly [number, number] = [20_000, 35_000]
export const NEXT_QUIZ_MS: readonly [number, number] = [55_000, 140_000]
/** Unanswered, a question goes away on its own after this. */
export const QUIZ_TIMEOUT_MS = 20_000

export function quizDelay(first: boolean, rnd: () => number = Math.random): number {
  const [lo, hi] = first ? FIRST_QUIZ_MS : NEXT_QUIZ_MS
  return Math.round(lo + rnd() * (hi - lo))
}

/** The next question: one not asked yet (all of them again once every one has been). */
export function nextQuestion(all: readonly RotQuestion[], asked: ReadonlySet<number>, rnd: () => number = Math.random): number {
  const open = all.map((_, i) => i).filter((i) => !asked.has(i))
  const pool = open.length ? open : all.map((_, i) => i)
  return pool[Math.floor(rnd() * pool.length) % pool.length]!
}

/** What an answer is worth: a right one +1000 (or 67 on a free one), a wrong one −67 × something silly. */
export function auraFor(question: RotQuestion, choice: number, rnd: () => number = Math.random): { right: boolean; aura: number } {
  if (question.answer < 0) return { right: true, aura: 67 }
  const right = choice === question.answer
  return { right, aura: right ? 1000 : -67 * (1 + Math.floor(rnd() * 10)) }
}
