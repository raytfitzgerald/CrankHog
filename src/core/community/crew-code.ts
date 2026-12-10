// A crew's invite code and link. Every crew has a code (supabase
// *_crew_captains.sql): eight letters and digits from an alphabet with nothing
// to misread (no 0, O, 1, I or L), shown as two fours, "ABCD-2345". Anyone in
// the crew passes on the link, a page on the site that shows the code and
// opens the web app's join screen; in the Mac and iPhone apps the code (or the
// whole link, pasted) goes in under Crews.

/** The site's page a crew's link opens (CrankHog-site, join/). */
export const CREW_JOIN_PAGE = 'https://crankhog.app/join/'

const CODE = /^[A-HJKMNP-Z2-9]{8}$/

/** Where the web app lives: its join screen's links come from here (and nowhere else). */
const WEB_APP_HOST = /^raytfitzgerald\.github\.io$/i

/** The code in one of our own links: the site's join page (?code=), or the web app's join screen (#/community/join/…). */
function linkedCode(t: string): string | null {
  let u: URL
  try {
    u = new URL(t)
  } catch {
    return null
  }
  if (/^(www\.)?crankhog\.app$/i.test(u.hostname) && u.pathname.startsWith('/join')) return /[?&]code=([^&#]*)/.exec(u.search)?.[1] ?? ''
  if (WEB_APP_HOST.test(u.hostname)) return /^#\/community\/join\/([^/?#]*)/.exec(u.hash)?.[1] ?? ''
  return ''
}

/** Links somewhere in what was pasted: web addresses, and our own pages written without their https://. */
const LINKS_IN = /https?:\/\/\S+|\b(?:www\.)?crankhog\.app\/join\/\S*|\braytfitzgerald\.github\.io\/\S*/gi

/**
 * A crew code as the database keeps it, from what someone typed or pasted: a code with or without its dash (any dash,
 * any spaces), a link of ours, or a whole message with one in it (the app's own "Join … on CrankHog https://…", or one
 * with someone else's link before ours); null when there's none (a link to anywhere else has none).
 */
export function crewCodeFrom(text: string): string | null {
  const t = text.trim()
  const links = t.match(LINKS_IN)
  if (!links) return codeIn(t)
  for (const link of links) {
    const code = codeIn(linkedCode(/^https?:\/\//i.test(link) ? link : `https://${link}`))
    if (code) return code
  }
  return null
}

/** The code in what a link or a person gave, as the database keeps it, or null. */
function codeIn(raw: string | null): string | null {
  if (raw === null) return null
  let decoded = raw
  try {
    decoded = decodeURIComponent(raw)
  } catch {
    // as it came
  }
  const code = decoded.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  return CODE.test(code) ? code : null
}

/** A code as people read it: "ABCD-2345". */
export const formatCrewCode = (code: string): string => `${code.slice(0, 4)}-${code.slice(4)}`

/** The link that gets someone into the crew. */
export const crewJoinLink = (code: string): string => `${CREW_JOIN_PAGE}?code=${encodeURIComponent(code)}`
