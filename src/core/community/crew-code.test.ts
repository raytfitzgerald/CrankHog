import { describe, expect, it } from 'vitest'
import { crewCodeFrom, crewJoinLink, formatCrewCode } from './crew-code'

describe('a crew’s code', () => {
  it('reads a code however it’s typed, or out of a link', () => {
    expect(crewCodeFrom('ABCD2345')).toBe('ABCD2345')
    expect(crewCodeFrom(' abcd-2345 ')).toBe('ABCD2345')
    expect(crewCodeFrom('abcd 2345')).toBe('ABCD2345')
    expect(crewCodeFrom('https://crankhog.app/join/?code=ABCD2345')).toBe('ABCD2345')
    expect(crewCodeFrom('https://crankhog.app/join/?code=abcd-2345&from=text')).toBe('ABCD2345')
    expect(crewCodeFrom('https://raytfitzgerald.github.io/CrankHog/#/community/join/ABCD2345')).toBe('ABCD2345')
    // any dash, any space: an en dash, a non-breaking hyphen, a thin space
    expect(crewCodeFrom('ABCD\u20132345')).toBe('ABCD2345')
    expect(crewCodeFrom('ABCD\u20112345')).toBe('ABCD2345')
    expect(crewCodeFrom('ABCD\u20092345')).toBe('ABCD2345')
  })

  it('finds the link in a whole message, the app’s own share text too', () => {
    expect(crewCodeFrom('Join Tuesday lot on CrankHog https://crankhog.app/join/?code=ABCD2345')).toBe('ABCD2345')
    expect(crewCodeFrom('crankhog.app/join/?code=abcd-2345')).toBe('ABCD2345')
    expect(crewCodeFrom('come ride: https://crankhog.app/join/?code=ABCD2345.')).toBe('ABCD2345')
    // someone else's link first, ours after it
    expect(crewCodeFrom('see https://example.com/x then https://crankhog.app/join/?code=ABCD2345')).toBe('ABCD2345')
    // the web app's link without its https://
    expect(crewCodeFrom('raytfitzgerald.github.io/CrankHog/#/community/join/ABCD2345')).toBe('ABCD2345')
  })

  it('takes a code only from our own links', () => {
    expect(crewCodeFrom('https://evil.example/#/community/join/ABCD2345')).toBeNull()
    // a name that only ends in ours isn't ours
    expect(crewCodeFrom('evilcrankhog.app/join/?code=ABCD2345')).toBeNull()
    expect(crewCodeFrom('https://evil.example/join/?code=ABCD2345')).toBeNull()
    expect(crewCodeFrom('https://crankhog.app/elsewhere?code=ABCD2345')).toBeNull()
    expect(crewCodeFrom('https://www.crankhog.app/join/?code=ABCD-2345')).toBe('ABCD2345')
  })

  it('refuses what can’t be a code', () => {
    // 0, O, 1, I and L are never in one
    for (const bad of ['ABCD234', 'ABCD23450', 'ABCD-0OIL', 'hello there', '', 'https://crankhog.app/join/']) expect([bad, crewCodeFrom(bad)]).toEqual([bad, null])
  })

  it('writes it for people, and as the link the crew passes on', () => {
    expect(formatCrewCode('ABCD2345')).toBe('ABCD-2345')
    expect(crewJoinLink('ABCD2345')).toBe('https://crankhog.app/join/?code=ABCD2345')
    expect(crewCodeFrom(crewJoinLink('ABCD2345'))).toBe('ABCD2345')
  })
})
