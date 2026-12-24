// A move's ask, in the dex's words ("2 × 8 s at 150 %, 20 s easy between", "60 s at 95–100 rpm, power within 5 %"),
// read into the parts a bout judges. Words that only a real ride can show ("A week with no rest day", "Ride in the
// rain for 20:00") read as nothing: such a move charges from that feat on a ride, never from an effort in a bout.
// The reading follows the draft's move builder, which turned 1,707 of the asks into workouts.

import type { AskPart } from '../moves'

export interface ReadAsk {
  readonly parts: readonly AskPart[]
  /** What the words ask beyond the efforts (where, when, after what), kept as words. */
  readonly needs: string
}

const secs = (t: string): number | null => {
  const m = /^(\d+):(\d\d)$/.exec(t)
  if (m) return +m[1]! * 60 + +m[2]!
  const h = /^(\d+) hours?$/.exec(t)
  if (h) return +h[1]! * 3600
  const s = /^(\d+) s$/.exec(t)
  return s ? +s[1]! : null
}

/** Cues the rider can do in the effort itself; anything else in the tail is a need. */
const CUES = [
  /^cadence over (\d+)$/,
  /^under (\d+) rpm$/,
  /^standing.*$/,
  /^seated.*$/,
  /^tucked$/,
  /^smooth$/,
  /^steady$/,
  /^power within \d+ %$/,
  /^any cadence$/,
  /^light$/,
  /^wobbl.*$/,
  /^cadence (rough|never steady)$/,
  /^rough$/,
  /^very light$/,
  /^slow start$/,
  /^no stops.*$/,
  /^without stopping$/,
  /^without coasting$/,
  /^one leg$/,
  /^any order$/,
  /^random gaps$/,
  /^flying start$/,
  /^shifting$/,
  /^changing gear every \d+ s$/,
  /^rising$/,
  /^zigzagging$/,
  /^cadence exactly (\d+)$/,
  /^cadence under (\d+)$/,
  /^cadence held at \d+ rpm while power changes$/,
  /^changing cadence$/,
  /^power up and down$/,
  /^different power each$/,
  /^the whole time$/,
]

/** A single target: a band around it, or from it up for hard efforts, where more is never wrong. */
const around = (p: number): { lo: number; hi: number | null } => (p >= 120 ? { lo: p - 10, hi: null } : { lo: Math.max(0, p - 5), hi: p + 5 })

interface One {
  readonly part: AskPart
  readonly needs: string
}

function effort(txt: string): One | null {
  const m = /^(\d+:\d\d|\d+ s|\d+ hours?)\s*(.*)$/.exec(txt.trim())
  if (!m) return null
  const s = secs(m[1]!)
  if (!s) return null
  let rest = m[2]!.replace(/^standing at/, 'at').replace(/^at exactly (\d+) %/, 'at $1 %')
  let band: { lo: number; hi: number | null } | null
  let rpmMin: number | undefined
  let rpmMax: number | undefined
  let r: RegExpExecArray | null
  const take = (x: RegExpExecArray) => (rest = rest.slice(x[0].length))
  if ((r = /^stopped/.exec(rest))) {
    band = { lo: 0, hi: 10 }
    take(r)
  } else if ((r = /^at (\d+)–(\d+) rpm/.exec(rest))) {
    rpmMin = +r[1]!
    rpmMax = +r[2]!
    band = { lo: 55, hi: null }
    take(r)
  } else if ((r = /^never under (\d+) rpm/.exec(rest))) {
    rpmMin = +r[1]!
    band = { lo: 55, hi: null }
    take(r)
  } else if ((r = /^at (\d+)(?:–(\d+))? %( or more)?/.exec(rest))) {
    band = r[2] ? { lo: +r[1]!, hi: +r[2]! } : r[3] ? { lo: +r[1]!, hi: null } : around(+r[1]!)
    take(r)
  } else if ((r = /^at (?:exactly )?(\d+) rpm( or more)?(?:, (\d+)(?:–(\d+))? %)?/.exec(rest))) {
    rpmMin = +r[1]!
    if (!r[2]) rpmMax = +r[1]! + 5
    band = r[3] ? (r[4] ? { lo: +r[3]!, hi: +r[4]! } : around(+r[3]!)) : { lo: 55, hi: null }
    take(r)
  } else if ((r = /^up to (\d+) rpm/.exec(rest))) {
    rpmMin = +r[1]! - 10
    band = { lo: 55, hi: null }
    take(r)
  } else if ((r = /^rising from (\d+) % to (\d+) %/.exec(rest)) || (r = /^from (\d+) to (\d+) %/.exec(rest))) {
    band = { lo: Math.min(+r[1]!, +r[2]!), hi: Math.max(+r[1]!, +r[2]!) }
    take(r)
  } else if ((r = /^flat out/.exec(rest))) {
    band = { lo: s <= 30 ? 150 : 115, hi: null }
    take(r)
  } else if ((r = /^in zone 2/.exec(rest))) {
    band = { lo: 56, hi: 75 }
    take(r)
  } else if ((r = /^at any power/.exec(rest))) {
    band = { lo: 50, hi: null }
    take(r)
  } else if (/^(ride|indoors|in |under |after |before |between |on |by |to |with |behind |into |each way)/.test(rest) || rest === '') {
    band = { lo: 56, hi: 75 }
    rest = rest.replace(/^ride\b ?/, '')
  } else return null
  const needs: string[] = []
  for (const t of rest
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)) {
    let c: RegExpExecArray | null
    if ((c = /^cadence over (\d+)$/.exec(t))) rpmMin = +c[1]!
    else if ((c = /^under (\d+) rpm$/.exec(t)) || (c = /^cadence under (\d+)$/.exec(t))) rpmMax = +c[1]!
    else if ((c = /^cadence exactly (\d+)$/.exec(t))) {
      rpmMin = +c[1]! - 3
      rpmMax = +c[1]! + 3
    }
    if (!CUES.some((x) => x.test(t))) needs.push(t)
  }
  const part: AskPart = { s, ...band, ...(rpmMin !== undefined ? { rpmMin } : {}), ...(rpmMax !== undefined ? { rpmMax } : {}) }
  return { part, needs: needs.join(', ') }
}

const EASY: Omit<AskPart, 's'> = { lo: 0, hi: 70 }

/** The ask's parts, or null where only a ride can show it. */
export function readAsk(ask: string): ReadAsk | null {
  const parts: AskPart[] = []
  const needs: string[] = []
  const push = (o: One) => {
    parts.push(o.part)
    if (o.needs) needs.push(o.needs)
  }
  const easy = (s: number) => {
    // easy seconds between efforts go on the part before, as its rest
    const last = parts[parts.length - 1]
    if (last) parts[parts.length - 1] = { ...last, restS: (last.restS ?? 0) + s }
  }
  for (const piece of ask.split(/, then /)) {
    let s = piece.trim()
    let r: RegExpExecArray | null
    if ((r = /^(?:Stop|Coast) for (\d+:\d\d|\d+ s)$/.exec(s)) || (r = /^(?:Stop|Coast) (\d+:\d\d|\d+ s)$/.exec(s))) {
      parts.push({ s: secs(r[1]!) ?? 10, lo: 0, hi: 10 })
      continue
    }
    if (/^(stop|sit up)$/i.test(s)) {
      parts.push({ s: 10, lo: 0, hi: 10 })
      continue
    }
    if ((r = /^From a (?:dead )?stop, (.*)$/.exec(s))) {
      parts.push({ s: 5, lo: 0, hi: 10 })
      s = r[1]!
    }
    if ((r = /^(\d+) × \((.*)\)$/.exec(s))) {
      const inner = r[2]!.split(', ').map(effort)
      if (inner.some((x) => !x)) return null
      for (let i = 0; i < +r[1]!; i++) inner.forEach((e) => push(e!))
      continue
    }
    if ((r = /^(\d+) × (\d+:\d\d|\d+ s) alternating (\d+) % and (\d+) %$/.exec(s))) {
      for (let i = 0; i < +r[1]!; i++) parts.push({ s: secs(r[2]!)!, ...around(+(i % 2 ? r[4]! : r[3]!)) })
      continue
    }
    if ((r = /^(\d+) steps of (\d+:\d\d|\d+ s) from (\d+) % to (\d+) %$/.exec(s))) {
      const n = +r[1]!
      for (let i = 0; i < n; i++) parts.push({ s: secs(r[2]!)!, ...around(Math.round(+r[3]! + ((+r[4]! - +r[3]!) * i) / Math.max(1, n - 1))) })
      continue
    }
    if ((r = /^(\d+) × (\d+:\d\d|\d+ s) at ([\d, and]+) %$/.exec(s))) {
      for (const p of r[3]!.split(/, | and /).map(Number)) parts.push({ s: secs(r[2]!)!, ...around(p) })
      continue
    }
    if ((r = /^(\d+) × (.*?)(?:, (\d+) s easy between)?(?:, (.*))?$/.exec(s))) {
      const e = effort(r[2]! + (r[4] ? ', ' + r[4] : ''))
      if (!e) return null
      for (let i = 0; i < +r[1]!; i++) {
        push(e)
        if (i < +r[1]! - 1) easy(r[3] ? +r[3] : Math.max(10, e.part.s))
      }
      continue
    }
    const e = effort(s)
    if (!e) return null
    push(e)
  }
  void EASY
  return parts.length ? { parts, needs: [...new Set(needs)].join('; ') } : null
}
