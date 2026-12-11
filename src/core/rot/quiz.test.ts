import { describe, expect, it } from 'vitest'
import { auraFor, nextQuestion, quizDelay, type RotQuestion } from './quiz'
import { QUIZ } from './quiz-data'

describe('the pop quiz', () => {
  it('has well-formed questions', () => {
    expect(QUIZ.length).toBeGreaterThan(100)
    for (const q of QUIZ) {
      expect(q.options.length).toBeGreaterThanOrEqual(2)
      expect(q.answer).toBeLessThan(q.options.length)
      expect(q.answer).toBeGreaterThanOrEqual(-1)
    }
  })

  it('asks every question before asking one again', () => {
    const asked = new Set<number>()
    for (let i = 0; i < QUIZ.length; i++) {
      const n = nextQuestion(QUIZ, asked)
      expect(asked.has(n)).toBe(false)
      asked.add(n)
    }
    expect(nextQuestion(QUIZ, asked)).toBeLessThan(QUIZ.length)
  })

  it('scores right, wrong and free answers', () => {
    const q: RotQuestion = { q: '?', options: ['a', 'b'], answer: 1, right: 'r', wrong: 'w', tag: 'slang' }
    expect(auraFor(q, 1)).toEqual({ right: true, aura: 1000 })
    expect(auraFor(q, 0, () => 0)).toEqual({ right: false, aura: -67 })
    expect(auraFor({ ...q, answer: -1 }, 0)).toEqual({ right: true, aura: 67 })
  })

  it('waits a while between questions', () => {
    expect(quizDelay(true, () => 0)).toBe(20_000)
    expect(quizDelay(false, () => 1)).toBe(140_000)
  })
})
