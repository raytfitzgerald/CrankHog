// Keeping Community safe (supabase/migrations/*_community_safety.sql): the
// terms a rider agrees to before using it, reporting a ride, comment or rider,
// and blocking. What the database does with each is described there.
import { CONTACT_EMAIL } from '../support/contact'

export type ReportKind = 'ride' | 'comment' | 'rider'
export type ReportReason = 'offensive' | 'harassment' | 'sexual' | 'spam' | 'other'

/** Why a rider reports something, in the order the report form lists them. */
export const REPORT_REASONS: readonly { id: ReportReason; label: string }[] = [
  { id: 'offensive', label: 'Hateful or offensive' },
  { id: 'harassment', label: 'Bullying or harassment' },
  { id: 'sexual', label: 'Sexual content' },
  { id: 'spam', label: 'Spam or a fake account' },
  { id: 'other', label: 'Something else' },
]

export const REPORT_NOTE_MAX = 500

/** What the report form says happens next. */
export const REPORT_PROMISE = 'It disappears for you straight away. The developer reads every report and acts on it within 24 hours.'

/**
 * The terms a rider agrees to. Bump the version when they change enough that
 * riders must agree again, and change the site's terms page (crankhog.app/terms)
 * to match.
 */
export const COMMUNITY_TERMS_VERSION = '2026-12-02'

export const COMMUNITY_TERMS: readonly string[] = [
  'No hate, harassment, threats, bullying, sexual content or spam: not in comments, names, photos, ride titles or notes. CrankHog has zero tolerance for objectionable content and abusive riders.',
  'Report anything that breaks these rules. It disappears for you at once, and the developer acts on every report within 24 hours: content that breaks them is removed, and so is the rider who posted it.',
  'Block anyone, any time. You stop seeing each other’s rides and comments, and they can’t find or add you again.',
  `Questions or problems: ${CONTACT_EMAIL}.`,
]

/** Whether a rider has agreed to the terms as they are now. */
export function agreedToTerms(version: string | null | undefined): boolean {
  return version === COMMUNITY_TERMS_VERSION
}
