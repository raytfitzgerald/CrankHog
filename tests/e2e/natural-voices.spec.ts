import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { launchApp, openFreeRide } from './launch'

// The natural coach voices (Kokoro). The voice process and its engine are
// checked on every run; making speech needs the downloaded voices (about
// 180 MB from Hugging Face), so that part runs only when they are handed in:
// CRANKHOG_KOKORO_FILES=<a folder holding what the download brings>.

/** A silent Mac voice, so a fallback to one would show (it never reports words). */
const muteMacVoice = (page: Page) =>
  page.evaluate(() => {
    ;(window as unknown as { macSpoke: string[] }).macSpoke = []
    speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
      ;(window as unknown as { macSpoke: string[] }).macSpoke.push(u.text)
      setTimeout(() => u.onend?.({} as SpeechSynthesisEvent), 50)
    }
    speechSynthesis.cancel = () => undefined
  })

test('the voice process loads its engine, and Settings offers the download', async () => {
  const ctx = await launchApp()
  try {
    const { page } = ctx
    expect(await page.evaluate(() => window.crankhog.invoke('voices.check', {}))).toEqual({ ok: true, runtime: '1.31.1', error: null })
    expect(await page.evaluate(() => window.crankhog.invoke('voices.status', {}))).toEqual({ state: 'absent', totalBytes: 179_179_843 })
    // not downloaded: the coach stays on a Mac voice, and says so
    await page.getByRole('link', { name: 'Settings', exact: true }).click()
    await page.getByRole('tab', { name: 'Coach' }).click()
    await page.getByRole('radio', { name: 'Natural voices' }).click()
    await expect(page.getByTestId('voices-download')).toHaveText(/Download natural voices \(179 MB\)/)
    await expect(page.getByText('Until they’re here, the coach uses a Mac voice.').or(page.getByText("Until they're here, the coach uses a Mac voice."))).toBeVisible()
  } finally {
    await ctx.close()
  }
})

test.describe('with the natural voices downloaded', () => {
  const files = process.env.CRANKHOG_KOKORO_FILES
  test.skip(!files, 'set CRANKHOG_KOKORO_FILES to a folder holding the downloaded voices')

  test('a line comes back as speech, and the coach says its lines with its natural voice, in Settings and on a ride', async () => {
    const userData = mkdtempSync(join(tmpdir(), 'crankhog-e2e-'))
    cpSync(files!, join(userData, 'voices', 'kokoro-1939ad2a'), { recursive: true })
    mkdirSync(userData, { recursive: true })
    // natural voices on, a coach with a caricature (Bibi), and quiet: the jaw follows the audio, not the volume
    const seed = { version: 1, units: 'metric', speedUnit: 'kmh', weightUnit: 'kg', journeys: { realMap: 'off' }, coach: { personaId: 'bibi', voiceEngine: 'natural', volume: 0 } }
    writeFileSync(join(userData, 'settings.json'), JSON.stringify(seed), 'utf8')
    const ctx = await launchApp({ userData })
    try {
      const { page } = ctx
      expect((await page.evaluate(() => window.crankhog.invoke('voices.status', {}))).state).toBe('ready')

      const said = await page.evaluate(async () => {
        const t0 = performance.now()
        const r = await window.crankhog.invoke('voices.say', { text: 'Interval: 250 watts for 30 seconds.', voice: 'am_fenrir', speed: 1 })
        return { ok: r.ok, seconds: (r.pcm?.length ?? 0) / (r.sampleRate ?? 1), ms: performance.now() - t0, error: r.error ?? null }
      })
      expect(said).toMatchObject({ ok: true, error: null })
      expect(said.seconds).toBeGreaterThan(2.5)
      expect(said.seconds).toBeLessThan(6)

      await muteMacVoice(page)
      await page.getByRole('link', { name: 'Settings', exact: true }).click()
      await page.getByRole('tab', { name: 'Coach' }).click()
      await expect(page.getByText('Voice: George')).toBeVisible()
      await expect(page.getByTestId('voices-remove')).toBeVisible()
      await page.getByTestId('coach-preview').click()
      // the jaw opens in time with the natural voice's audio
      await expect
        .poll(() => page.evaluate(() => Number(document.querySelector('[data-testid="coach-toon"] [data-part="jaw"]')?.getAttribute('y'))), { timeout: 8000, intervals: [30] })
        .toBeGreaterThan(-7.5)
      // and no Mac voice stood in for it
      expect(await page.evaluate(() => (window as unknown as { macSpoke: string[] }).macSpoke)).toEqual([])

      // on a ride, the coach's lines go the same way
      await openFreeRide(page)
      await page.getByTestId('start-ride').click()
      await expect(page.getByTestId('ride-along-bubble')).not.toHaveText(/^\s*$/, { timeout: 15_000 })
      await expect
        .poll(() => page.evaluate(() => Number(document.querySelector('[data-testid="ride-along-coach"] [data-testid="coach-toon"] [data-part="jaw"]')?.getAttribute('y'))), {
          timeout: 10_000,
          intervals: [30],
        })
        .toBeGreaterThan(-7.5)
      expect(await page.evaluate(() => (window as unknown as { macSpoke: string[] }).macSpoke)).toEqual([])
      await page.getByTestId('finish-ride').click()
      await page.getByRole('button', { name: 'Discard' }).click()
    } finally {
      await ctx.close()
      rmSync(userData, { recursive: true, force: true })
    }
  })
})
