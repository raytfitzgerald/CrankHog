import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { coachAvatar, COACH_AVATARS } from '@core/avatar/coaches'
import { packById, PACKS } from '@core/persona'
import { PersonaAvatar } from './PersonaAvatar'
import { toonFor } from './toon/heads'

afterEach(cleanup)

describe('PersonaAvatar', () => {
  it('draws every built-in coach without a photo caricature as a pixel portrait', () => {
    for (const id of Object.keys(COACH_AVATARS)) {
      const { container } = render(<PersonaAvatar persona={packById(id)!.meta} />)
      expect(container.querySelector(`[data-face="${id}"]`), id).not.toBeNull()
      cleanup()
    }
  })

  it('gives every built-in coach a face: a photo caricature or an avatar, never both', () => {
    for (const p of PACKS) expect(!!toonFor(p.meta.id) !== !!coachAvatar(p.meta.id), p.meta.id).toBe(true)
  })

  it('shows the portrait, when there is a canvas to draw it on', () => {
    const ctx = { putImageData: vi.fn() }
    const get = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
    const url = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAAA')
    vi.stubGlobal('ImageData', class {
      data: Uint8ClampedArray
      constructor(readonly width: number, readonly height: number) {
        this.data = new Uint8ClampedArray(width * height * 4)
      }
    })
    try {
      render(<PersonaAvatar persona={packById('shrek')!.meta} />)
      const img = screen.getByRole('img', { name: 'Shrek avatar' }).querySelector('img')
      expect(img?.getAttribute('src')).toBe('data:image/png;base64,AAAA')
      expect(ctx.putImageData).toHaveBeenCalledTimes(1)
    } finally {
      get.mockRestore()
      url.mockRestore()
      vi.unstubAllGlobals()
    }
  })

  it('draws a monogram for a made-up coach id, even one named like a built-in of every object', () => {
    for (const id of ['constructor', 'toString', '__proto__']) {
      render(<PersonaAvatar persona={{ id, name: 'Odd One' }} />)
      expect(screen.getByRole('img', { name: 'Odd One avatar' }).textContent, id).toBe('OO')
      cleanup()
    }
  })

  it('falls back to a monogram for a custom persona', () => {
    render(<PersonaAvatar persona={{ id: 'my-coach', name: 'Grumpy Uncle' }} />)
    expect(screen.getByRole('img', { name: 'Grumpy Uncle avatar' }).textContent).toBe('GU')
  })

  it('shows the Bibi photo head, credited', () => {
    const { container } = render(<PersonaAvatar persona={packById('bibi')!.meta} />)
    const avatar = screen.getByRole('img', { name: 'Bibi avatar' })
    expect(avatar.getAttribute('title')).toMatch(/public domain/i)
    const layers = [...container.querySelectorAll('img')].map((i) => i.getAttribute('src') ?? '')
    expect(layers).toHaveLength(2)
    expect(layers[0]).toMatch(/head\.webp$/)
    expect(layers[1]).toMatch(/jaw\.webp$/)
  })

  it('shows The Donald photo head too', () => {
    const { container } = render(<PersonaAvatar persona={packById('trump')!.meta} />)
    expect(screen.getByRole('img', { name: 'The Donald avatar' }).getAttribute('title')).toMatch(/public domain/i)
    expect([...container.querySelectorAll('img')].map((i) => i.getAttribute('src') ?? '')[0]).toMatch(/trump-.*-head\.webp$/)
  })
})
