import { describe, expect, it } from 'vitest'
import { toonFor } from '../../coach/toon/heads'
import { coachBody, standsPx } from './infield-coach'

describe('the body a coach stands in on the infield', () => {
  it('stands a pixel coach as themselves', () => {
    const body = coachBody('drill-sergeant', { name: 'Drill Sergeant' })
    expect(body.kind).toBe('pixel')
  })

  it('puts a famous face’s photo head and jaw on a suit, with their tie', () => {
    const toon = toonFor('dj-khaled')!
    const body = coachBody('dj-khaled', { toon, name: 'DJ Khaled' })
    expect(body).toMatchObject({ kind: 'bobble', head: { kind: 'toon', head: toon.heads[0]!.head, jaw: toon.heads[0]!.jaw } })
    expect(body.kind === 'bobble' && body.bobble.tie?.colour).toBe(toon.tie.color)
  })

  it('keeps a long caricature tie short enough to stand in', () => {
    const body = coachBody('trump', { toon: toonFor('trump'), name: 'Trump' })
    expect(body.kind === 'bobble' && body.bobble.tie!.length).toBeLessThanOrEqual(1.2)
  })

  it('puts a custom coach’s own photo on the suit, or their initials without one', () => {
    const photo = 'data:image/png;base64,AAAA'
    expect(coachBody('custom-abc123', { photo, name: 'Coach Dee' })).toMatchObject({ kind: 'bobble', head: { kind: 'photo', src: photo } })
    expect(coachBody('custom-abc123', { photo: null, name: 'Big Kev' })).toMatchObject({ kind: 'bobble', head: { kind: 'monogram', text: 'BK' } })
  })

  it('picks the custom photo first, as the round heads do', () => {
    // a rider's own photo on a coach id that also has a caricature or a pixel figure wins
    expect(coachBody('drill-sergeant', { photo: 'data:image/png;base64,AAAA', name: 'Drill Sergeant' }).kind).toBe('bobble')
  })

  it('stands a bobblehead taller than a pixel coach', () => {
    expect(standsPx(coachBody('custom-x12345', { name: 'Big Kev' }))).toBeGreaterThan(standsPx(coachBody('drill-sergeant', { name: 'Drill Sergeant' })))
  })
})
