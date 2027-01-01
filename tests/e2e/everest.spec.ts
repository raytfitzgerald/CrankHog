import { expect, test, type Page } from '@playwright/test'
import { launchApp, type Launched } from './launch'

// Everest: shut until the mountaineer's outfit is earned, climbed only with all of it on, and then from Base Camp in 3D,
// with the altitude on the screen and nothing downloaded.
let ctx: Launched
const outside: string[] = []

test.beforeAll(async () => {
  ctx = await launchApp({ sim: true, webgl: true })
  ctx.page.on('request', (r) => {
    if (/^(https?|wss?):/.test(r.url())) outside.push(r.url())
  })
  // the 3D view rests while its window is out of sight, as test windows are
  await ctx.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((w) => !w.webContents.getURL().includes('minihud'))!.show())
  await ctx.page.getByRole('link', { name: 'Devices', exact: true }).click()
  await expect(ctx.page.getByTestId('device-trainer-name')).toHaveText('SIM KICKR 0001')
})
test.afterAll(async () => {
  await ctx?.close()
})

/** A real ride of 101 km on the Tuskhorn Loop: what earns the mountaineer's outfit. */
async function rodeTuskhorn(page: Page) {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('freegaz')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const at = Date.now() - 86_400_000
    const movingS = 4 * 3600
    const tx = db.transaction('rides', 'readwrite')
    tx.objectStore('rides').put({
      id: 'everest-before', name: 'Tuskhorn', kind: 'free', simulated: false, startedAt: at, endedAt: at + movingS * 1000, movingS, elapsedS: movingS, distanceM: 101_000, elevationGainM: 2000,
      kj: 2600, tss: 200, intensityFactor: 0.7, np: 190, avgPower: 180, mmp: [], laps: [], powerZonesS: [], hrZonesS: [], athlete: { ftpW: 250, weightKg: 75 }, createdAt: at, updatedAt: at,
      extras: { journey: { courseId: 'tuskhorn-loop', name: 'Tuskhorn Loop', fromM: 0, toM: 101_000 } },
    })
    await new Promise((resolve) => (tx.oncomplete = resolve))
    db.close()
  })
  // the wardrobe reads the rides when the app starts
  await page.reload()
}

test('Everest opens with the mountaineer’s outfit, and is climbed in it from Base Camp', async () => {
  const { page } = ctx
  const card = page.getByTestId('nature-route-card').filter({ hasText: 'Everest' })
  await page.getByRole('link', { name: 'Routes', exact: true }).click()
  await card.click()
  await expect(page.getByTestId('everest-locked')).toContainText('Earn the mountaineer’s outfit first')
  await expect(page.getByTestId('everest-climb')).toHaveCount(0)

  await rodeTuskhorn(page)
  await page.getByRole('link', { name: 'Routes', exact: true }).click()
  await card.click()
  await expect(page.getByTestId('everest-kit').getByRole('listitem')).toHaveCount(5)
  await page.getByTestId('everest-wear').click()
  outside.length = 0
  await page.getByTestId('everest-climb').click()
  await expect(page.getByRole('heading', { name: 'Just ride' })).toBeVisible()
  await page.getByTestId('start-ride').click()

  const views = page.getByRole('radiogroup', { name: 'Ride view' }).getByRole('radio')
  await expect(views).toHaveCount(0) // there's no road up there, so 3D is the only view
  const drawn = async (where: string) => {
    const view = page.getByTestId(where)
    await expect(view.locator('canvas').first()).toBeVisible()
    await page.waitForTimeout(2000) // the cover says nothing for its first moment
    await expect(view.getByText(/Getting the 3D view ready|The 3D view is taking a while/)).toHaveCount(0, { timeout: 60_000 })
  }
  await drawn('journey-map')
  await page.getByTestId('ride-expand').click()
  await drawn('ride-expanded')
  await expect(page.getByTestId('climb-altitude')).toContainText('5,36')
  await expect(page.getByTestId('climb-next')).toContainText('Khumbu Icefall')
  if (process.env['EVEREST_SHOT']) await page.screenshot({ path: process.env['EVEREST_SHOT'] })
  await page.locator('body').press('Escape')
  await expect(page.getByTestId('ride-expanded')).toHaveCount(0)
  expect(outside).toEqual([])
  await page.getByTestId('finish-ride').click()
  await page.getByRole('button', { name: 'Discard' }).click()
})
