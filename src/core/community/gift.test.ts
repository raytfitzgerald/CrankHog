import { describe, expect, it } from 'vitest'
import { BUILTIN_WORKOUTS as BUILTINS } from '../workout/builtins'
import { compileWorkout } from '../workout/compile'
import { giftMinutes, giftPayload, workoutFromGift } from './gift'

describe('gifted workouts', () => {
  const w = BUILTINS.find((b) => !b.ftpTest && b.segments.length > 2)!

  it('travel as .zwo and come back as an imported workout tagged as a gift', () => {
    const payload = giftPayload(w, compileWorkout(w).durationS)
    const back = workoutFromGift(JSON.parse(JSON.stringify(payload)), 'From Bo', 'Bo', 1)!
    expect(back.name).toBe('From Bo')
    expect(back.source).toBe('import')
    expect(back.tags).toContain('gift')
    expect(back.author).toBe('Bo')
    expect(back.id).not.toBe(w.id)
    expect(compileWorkout(back).durationS).toBe(compileWorkout(w).durationS)
    expect(giftMinutes(payload)).toBe(Math.round(compileWorkout(w).durationS / 60))
  })

  it('refuses anything that isn’t a workout', () => {
    expect(workoutFromGift(null, 'x', 'Bo', 1)).toBeNull()
    expect(workoutFromGift({ v: 1, format: 'zwo', zwo: '<nope' }, 'x', 'Bo', 1)).toBeNull()
    expect(workoutFromGift({ v: 1, format: 'zwo', zwo: '<workout_file><workout></workout></workout_file>' }, 'x', 'Bo', 1)).toBeNull()
    expect(workoutFromGift({ v: 2, format: 'zwo', zwo: '' }, 'x', 'Bo', 1)).toBeNull()
    expect(giftMinutes({})).toBeNull()
  })
})
