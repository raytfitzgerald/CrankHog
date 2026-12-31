import { expect, test, type Page } from '@playwright/test'
import { launchApp, type Launched } from './launch'

// Nature routes: a loop through a made-up country, picked on the Routes page, carried on from where the last ride of it
// stopped, and drawn in 3D from the app's own files with nothing downloaded, Real map off or not.
let ctx: Launched
const outside: string[] = []
const LAP_M = 46_633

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

/** A loop ridden before, as far as 20.5 km into its second lap: simulated rides never move one, so it's put there. */
async function ridden(page: Page) {
  await page.evaluate(async (lap) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('freegaz')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const at = Date.now() - 86_400_000
    const tx = db.transaction('journeys', 'readwrite')
    tx.objectStore('journeys').put({
      id: 'j-tuskhorn-loop-test', courseId: 'tuskhorn-loop', name: 'Tuskhorn Loop', kind: 'nature', lengthM: lap, progressM: 20_500, createdAt: at, updatedAt: at, finishedAt: null, loop: true,
      rides: [{ rideId: 'before', at, fromM: 0, toM: lap + 20_500 }],
    })
    await new Promise((resolve) => (tx.oncomplete = resolve))
    db.close()
  }, LAP_M)
  // the app doesn't hear of a row put in behind its back
  await page.reload()
}

test('the Tuskhorn Loop is ridden from the Routes page, on from where it stopped, in 3D, and downloads nothing', async () => {
  const { page } = ctx
  await ridden(page)
  await page.getByRole('link', { name: 'Routes', exact: true }).click()
  const card = page.getByTestId('nature-route-card').filter({ hasText: 'Tuskhorn Loop' })
  await expect(card).toContainText('46.6 km a lap')
  await expect(card).toContainText('Last ridden')
  await expect(page.getByTestId('nature-route-soon')).toHaveCount(3)
  await card.click()
  await expect(page.getByTestId('nature-route-progress')).toHaveText('You’ve ridden 1.4 laps. Your next ride carries on 20.5 km into the lap.')
  outside.length = 0
  await page.getByTestId('nature-route-free').click()
  await expect(page.getByRole('heading', { name: 'Just ride' })).toBeVisible()
  await page.getByTestId('start-ride').click()

  const views = page.getByRole('radiogroup', { name: 'Ride view' }).getByRole('radio')
  await expect(views.first()).toHaveText('3D')
  await expect(views.first()).toBeChecked() // it's made for 3D, so it opens there
  const drawn = async (where: string) => {
    const view = page.getByTestId(where)
    await expect(view.locator('canvas').first()).toBeVisible()
    await page.waitForTimeout(2000) // the cover says nothing for its first moment
    await expect(view.getByText(/Getting the 3D view ready|The 3D view is taking a while/)).toHaveCount(0, { timeout: 60_000 })
  }
  await drawn('journey-map')
  await page.getByTestId('ride-expand').click()
  await drawn('ride-expanded')
  await page.locator('body').press('Escape')
  await expect(page.getByTestId('ride-expanded')).toHaveCount(0)
  expect(outside).toEqual([])
  await page.getByTestId('finish-ride').click()
  await page.getByRole('button', { name: 'Discard' }).click()
})
