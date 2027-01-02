import { describe, expect, it } from 'vitest'
import { CREVASSES, STEP_M } from '../nature/everest/sites'
import { climbMomentAt } from './climb-moments'

describe('the climb’s own ride moments', () => {
  it('is over a ladder, on the step, and at the top once the camera is round', () => {
    for (const c of CREVASSES) expect(climbMomentAt(c.m, null, 0, 24)).toBe('ladder')
    expect(climbMomentAt(CREVASSES[0]!.m + 20, null, 0, 24)).toBeNull()
    expect(climbMomentAt(STEP_M + 4, null, 0, 24)).toBe('step')
    expect(climbMomentAt(12_700, 10_000, 23, 24)).toBeNull()
    expect(climbMomentAt(12_700, 10_000, 15, 24)).toBe('summit')
  })

  it('takes none on the way down', () => {
    expect(climbMomentAt(STEP_M, 10_000, 0, 24)).toBeNull()
    expect(climbMomentAt(25_400.87 - CREVASSES[0]!.m, 10_000, 0, 24)).toBeNull()
  })
})
