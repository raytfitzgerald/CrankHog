import { BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import type { AppSettings } from '@shared/settings'
import { env } from '../env'
import { emit } from '../ipc/register'
import { APP_ORIGIN, isAllowedNavigation } from './navigation'
import { followTheme, windowBackground } from './theme'

export function createMainWindow(appearance: () => AppSettings['appearance']): BrowserWindow {
  const win = new BrowserWindow({
    title: 'CrankHog',
    width: 1480,
    height: 920,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    backgroundColor: windowBackground(appearance()),
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 14 },
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      // A ride keeps running while you watch something else: never throttle.
      backgroundThrottling: false,
      spellcheck: false,
    },
  })

  const stopFollowing = followTheme(win, appearance)
  win.on('closed', stopFollowing)

  // the page always counts as visible (backgroundThrottling), so it's told when nobody can see it: the 3D view rests
  // (minimizing hides the window too: each change is sent once)
  let wasShown: boolean | null = null
  const shown = () => {
    if (win.isDestroyed()) return
    const now = win.isVisible() && !win.isMinimized()
    if (now !== wasShown) emit(win.webContents, 'window.shown', { shown: now })
    wasShown = now
  }
  win.on('minimize', shown)
  win.on('restore', shown)
  win.on('hide', shown)
  win.on('show', shown)

  win.once('ready-to-show', () => {
    if (!env.isTest || process.env.CRANKHOG_SHOW === '1') win.show()
  })

  // No in-app navigation away from the app; external links open in the browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedNavigation(url)) event.preventDefault()
  })

  // The ride engine and Bluetooth live in the renderer: if it dies, bring it
  // straight back so the journal can be recovered and devices reconnect.
  // At most three reloads a minute, so a crash loop can't spin forever.
  const reloads: number[] = []
  win.webContents.on('render-process-gone', (_event, details) => {
    if (details.reason === 'clean-exit' || win.isDestroyed()) return
    const now = Date.now()
    while (reloads.length > 0 && now - reloads[0]! > 60_000) reloads.shift()
    if (reloads.length >= 3) return
    reloads.push(now)
    console.error(`[crankhog] renderer gone (${details.reason}); reloading`)
    setTimeout(() => {
      if (!win.isDestroyed()) win.webContents.reload()
    }, 300)
  })

  if (env.devServerUrl) {
    void win.loadURL(env.devServerUrl)
  } else {
    void win.loadURL(`${APP_ORIGIN}/index.html`)
  }
  return win
}
