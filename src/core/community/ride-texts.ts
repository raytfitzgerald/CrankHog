// Texts when friends ride (December 2026, migration *_friend_ride_texts.sql,
// supabase/functions/texts/): a rider gives a mobile number, proves it with a
// code texted to it, and gets a text when a friend starts riding. The number
// lives only in the database and Twilio; the app only ever sees its last four
// digits.

/** What the rider's app knows of their texts (ride_texts_me). */
export interface RideTexts {
  /** The proven number's last four digits, or null. */
  phoneEnd: string | null
  verified: boolean
  on: boolean
  /** Friends get a text when this rider starts (on unless they say not). */
  tellFriends: boolean
  /** A code went out in the last 10 minutes and hasn't been typed. */
  codeWaiting: boolean
  /** The number replied STOP to CrankHog. */
  stopped: boolean
}

export const NO_RIDE_TEXTS: RideTexts = { phoneEnd: null, verified: false, on: false, tellFriends: true, codeWaiting: false, stopped: false }

/** The database's row, read with care. */
export function readRideTexts(rows: unknown): RideTexts {
  const r = (Array.isArray(rows) ? rows[0] : null) as Record<string, unknown> | null | undefined
  if (!r) return NO_RIDE_TEXTS
  const end = typeof r.phone_end === 'string' && /^[0-9]{4}$/.test(r.phone_end) ? r.phone_end : null
  return {
    phoneEnd: end,
    verified: r.verified === true && end !== null,
    on: r.texts_on === true,
    tellFriends: r.tell_friends !== false,
    codeWaiting: r.code_waiting === true,
    stopped: r.stopped === true,
  }
}

/**
 * A number as typed, written in full (E.164: +15551234567), or null when it can't be one. Without a country code
 * it's read as a US or Canadian number, the only ones CrankHog's toll-free number texts for now.
 */
export function phoneE164(typed: string): string | null {
  const t = typed.trim()
  if (!t || /[^0-9+()\-.\s]/.test(t)) return null
  const plus = t.startsWith('+') || t.startsWith('00')
  let digits = t.replace(/[^0-9]/g, '')
  if (t.startsWith('00')) digits = digits.slice(2)
  if (!plus) {
    if (digits.length === 10) digits = `1${digits}`
    else if (!(digits.length === 11 && digits.startsWith('1'))) return null
  }
  // North American numbers: area code and exchange never start with 0 or 1
  if (digits.startsWith('1') && !/^1[2-9][0-9]{2}[2-9][0-9]{6}$/.test(digits)) return null
  return /^[1-9][0-9]{7,14}$/.test(digits) ? `+${digits}` : null
}

/** "the number ending 4567" */
export const numberWords = (end: string): string => `the number ending ${end}`
