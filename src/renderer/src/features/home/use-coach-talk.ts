// The coach's talk on Home (what they say, and when) and the body they're
// drawn in, for HomeHero to hand to the bubble and the velodrome.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useCustomCoach } from '../../coach/custom'
import { toonFor } from '../../coach/toon/heads'
import { useReducedMotion } from '../../ui/use-reduced-motion'
import { coachBody, CoachTalk, type CoachBody } from './infield-coach'

/** The first line once they've had a moment on the infield, then a new one every so often. */
const FIRST_MS = 800
const EVERY_MS = 20_000
const EVERY_SPREAD_MS = 10_000

/**
 * The coach's talk for the page: a line on arrival, a new one every 20 to 30 seconds (and one on a click), each from
 * `next`. Under Reduce Motion the first line stays up; a click still brings another.
 */
export function useCoachTalk(seed: string, next: (() => string | null) | null): CoachTalk | null {
  const reduced = useReducedMotion()
  const nextRef = useRef(next)
  useEffect(() => {
    nextRef.current = next
  }, [next])
  const on = next !== null
  const [talk] = useState(() => new CoachTalk(seedOf(seed), performance.now()))
  useEffect(() => {
    if (!on) return
    const say = () => talk.say(nextRef.current?.() ?? null, performance.now())
    if (reduced) {
      if (!talk.text) say()
      return
    }
    let timer = setTimeout(function again() {
      say()
      timer = setTimeout(again, EVERY_MS + Math.random() * EVERY_SPREAD_MS)
    }, FIRST_MS)
    return () => clearTimeout(timer)
  }, [talk, on, reduced])
  return on ? talk : null
}

/** Another line now (a click on the coach). */
export function sayAgain(talk: CoachTalk, next: () => string | null): void {
  talk.say(next(), performance.now())
}

function seedOf(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Which body a coach gets: their custom photo, their caricature, their pixel figure, or their initials. */
export function useCoachBody(personaId: string, name: string): CoachBody {
  const photo = useCustomCoach(personaId)?.photo ?? null
  return useMemo(() => coachBody(personaId, { photo, toon: toonFor(personaId), name }), [personaId, photo, name])
}
