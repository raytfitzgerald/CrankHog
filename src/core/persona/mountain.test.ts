import { describe, expect, it } from 'vitest'
import { detectProfanity, guardrailMatch } from './guardrails'
import { MOUNTAIN } from './mountain'
import { bracesBalanced, placeholdersOf } from './template'
import { isDataKey } from './types'

// the mountain's lines aren't a coach of their own, so the checks on every coach's pack never see them
describe('what any coach says on a mountain', () => {
  const { lines } = MOUNTAIN

  it('passes the guardrails', () => {
    expect(lines.length).toBeGreaterThan(40)
    expect(lines.filter((l) => guardrailMatch(l.text) !== null).map((l) => l.text)).toEqual([])
  })

  it('never swears, as a coach of any kind may say it', () => {
    expect(lines.filter((l) => l.profanity === true || detectProfanity(l.text) !== null).map((l) => l.text)).toEqual([])
  })

  it('has an id for each line, and only placeholders and criteria there are', () => {
    expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length)
    const bad = lines.filter((l) => !bracesBalanced(l.text) || !placeholdersOf(l.text).every(isDataKey) || !(l.criteria ?? []).every((c) => isDataKey(c.key)))
    expect(bad.map((l) => l.text)).toEqual([])
  })

  it('is short enough to say mid-interval', () => {
    expect(lines.filter((l) => l.text.length > 160).map((l) => l.text)).toEqual([])
  })
})
