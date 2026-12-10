import { afterEach, describe, expect, it } from 'vitest'
import { snapSelector } from './compose'

// What a ride moment is cut from: the ride screen's marked sections, or the full window's own while it's up.

afterEach(() => {
  document.body.innerHTML = ''
})

const picked = (toon = false) => [...document.querySelectorAll<HTMLElement>(snapSelector(toon))].map((el) => el.dataset.name)

describe('a ride moment’s sections', () => {
  it('are the ride screen’s, with a caricature coach’s banner when asked', () => {
    document.body.innerHTML = '<section data-snap data-name="road"></section><div data-snap-toon data-name="toon"></div><section data-snap data-name="tiles"></section>'
    expect(picked()).toEqual(['road', 'tiles'])
    expect(picked(true)).toEqual(['road', 'toon', 'tiles'])
  })

  it('are only the full window’s own while it’s up, never the ride screen’s under it', () => {
    document.body.innerHTML =
      '<section data-snap data-name="panel"></section><section data-snap data-name="tiles"></section>' +
      '<div data-testid="ride-expanded"><div data-snap-toon data-name="toon"></div><div data-snap data-name="scene"></div><div data-snap data-name="cockpit"></div></div>'
    expect(picked()).toEqual(['scene', 'cockpit'])
    expect(picked(true)).toEqual(['toon', 'scene', 'cockpit'])
  })

  it('are none in a full window that marks none, the map’s and 3D’s', () => {
    document.body.innerHTML = '<section data-snap data-name="panel"></section><div data-testid="ride-expanded"><div data-testid="tiles"></div></div>'
    expect(picked()).toEqual([])
  })
})
