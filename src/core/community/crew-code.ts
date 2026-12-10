// A crew's invite code and link. Every crew has a code (supabase
// *_crew_captains.sql): eight letters and digits from an alphabet with nothing
// to misread (no 0, O, 1, I or L), shown as two fours, "ABCD-2345". Anyone in
// the crew passes on the link, a page on the site that shows the code and
// opens the web app's join screen; in the Mac and iPhone apps the code (or the
// whole link, pasted) goes in under Crews.

/** The site's page a crew's link opens (CrankHog-site, join/). */
export const CREW_JOIN_PAGE = 'https://crankhog.app/join/'

const CODE = /^[A-HJKMNP-Z2-9]{8}$/

/** A crew code as the database keeps it, from what someone typed or pasted (a code with or without its dash, or a whole link); null when there's none in it. */
export function crewCodeFrom(text: string): string | null {
  const t = text.trim()
  // a link: the code is its ?code= (the site's page) or the end of its path (the web app's join screen)
  const linked = /[?&]code=([A-Za-z0-9-]{8,9})\b/.exec(t)?.[1] ?? /\/join\/([A-Za-z0-9-]{8,9})\/?$/.exec(t)?.[1]
  const raw = (linked ?? t).replace(/[\s-]/g, '').toUpperCase()
  return CODE.test(raw) ? raw : null
}

/** A code as people read it: "ABCD-2345". */
export const formatCrewCode = (code: string): string => `${code.slice(0, 4)}-${code.slice(4)}`

/** The link that gets someone into the crew. */
export const crewJoinLink = (code: string): string => `${CREW_JOIN_PAGE}?code=${encodeURIComponent(code)}`
