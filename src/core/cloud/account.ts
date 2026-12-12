// Which account a device's data belongs to. Everything a device holds goes up
// to the first account that signs in on it, which is right for a rider's own
// Mac or phone. A device that already synced with one account and then signs
// in as another (a friend on someone else's Mac) must never do that: the last
// rider's rides, settings, keys and files would land in the friend's account.
// Signing in as another account starts the device fresh instead (Settings →
// Account), and the sync engine refuses to send one account's data to another.

/** The same account, as far as an address can tell: Supabase keeps addresses in lower case, and a rider may not type it so. */
export const sameEmail = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * Whether signing in as `email` means another account than the one this
 * device last synced with (`last`, null when it never has). A device that
 * never synced takes its data to whichever account signs in first.
 */
export function switchesAccount(last: string | null | undefined, email: string): boolean {
  return !!last?.trim() && !sameEmail(last, email)
}

/** What sync says when it finds another account's data here, which it never sends. */
export const otherAccountsData = (last: string): string =>
  `This device holds ${last}'s data, which never goes to another account. Sign out, then sign in again and choose Start fresh.`
