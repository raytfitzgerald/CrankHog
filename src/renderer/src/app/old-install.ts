// A Home Screen icon added before 2.2.x's fix (#171) keeps the black-translucent
// status bar it was added with: iOS lays the page out under the status bar, and
// since iOS 26 it blurs and dims the top of the page, the top bar's piggy bank and
// device chips with it. No CSS takes that blur away (WebKit only replaces it with
// a solid fill when the shell reports the top as covered, which it doesn't for
// black-translucent), so the fix is to add the icon again, which picks up today's
// `default` status bar. Such an install is the only one with a top inset in a
// Home Screen app held upright: under the `default` style the page starts below
// the status bar and the inset is 0.

const DISMISSED = 'crankhog.web.reinstallNotice' // the install's, not a profile's: every profile shares the icon

export interface InstallFacts {
  /** iOS's own `navigator.standalone`: true only in a Home Screen web app (never Safari, the iPhone app's web view or the Mac) */
  standalone: boolean
  /** env(safe-area-inset-top) in CSS pixels */
  insetTop: number
  /** the page is taller than it is wide (the inset is 0 sideways whatever the style) */
  upright: boolean
}

export const addedUnderOldStatusBar = (f: InstallFacts): boolean => f.standalone && f.upright && f.insetTop > 0

export function readInstallFacts(): InstallFacts {
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (!standalone) return { standalone, insetTop: 0, upright: true }
  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top)'
  document.body.appendChild(probe)
  const insetTop = parseFloat(getComputedStyle(probe).paddingTop) || 0
  probe.remove()
  return { standalone, insetTop, upright: window.innerHeight >= window.innerWidth }
}

export const reinstallNoticeDismissed = (): boolean => {
  try {
    return localStorage.getItem(DISMISSED) === '1'
  } catch {
    return false
  }
}

export const dismissReinstallNotice = (): void => {
  try {
    localStorage.setItem(DISMISSED, '1')
  } catch {
    // private mode: it shows again next launch
  }
}
