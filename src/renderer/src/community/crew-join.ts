// A crew code waiting for the rider to sign in: kept by the join page
// (features/community/JoinCrewPage.tsx) and offered by the Crews tab's "Join
// with a code". A convenience: a private window, or storage that's blocked,
// just forgets it.
const KEY = 'freegaz.web.crew.joinCode'

export function keepJoinCode(code: string): void {
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // the code is still on the page to type in
  }
}

export function pendingJoinCode(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function forgetJoinCode(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // nothing kept
  }
}
