// Reading a race's facts for its crew: the owner pastes the race page's text
// or drops in the athlete guide (a PDF or Word file, read here on their
// computer by plan import's readers), and their AI pulls out the facts
// (core/ai/prompts.ts RACE_INFO_SYSTEM). The owner checks them before they go
// up. Only the facts are kept, never the page or the file.
import { RaceInfoAiSchema } from '@core/ai/schemas'
import { readInfo, type RaceInfo } from '@core/crew-race/info'
import { RACE_KINDS, type RaceKind } from '@core/crew-race/types'
import { dateKey } from '@core/workout/schedule'
import { aiReady } from '../coach/quips'
import { extractDocument } from '../plan/doc-extract'
import { bridge } from '../platform/bridge'

/** What goes to the AI at most: the facts are near the top of any race page. */
const INPUT_MAX = 36_000

export interface ReadRace {
  name: string | null
  raceOn: string | null
  kind: RaceKind | null
  info: RaceInfo
}

/** The text of an athlete guide or race page saved as a file. */
export async function textOfFile(file: File): Promise<string> {
  return (await extractDocument(file)).text
}

/** The race's facts from its page's or guide's text. Throws with a reason in words when it can't. */
export async function readRaceFacts(text: string, now = Date.now()): Promise<ReadRace> {
  const trimmed = text.trim()
  if (trimmed.length < 40) throw new Error('Paste more of the race’s page: the part with the swim, bike and run, and the weather.')
  if (!(await aiReady())) throw new Error('Reading a race page needs AI. Set it up in Settings → Coach, or fill the facts in yourself.')
  const input = `Today's date: ${dateKey(now)}\n\n<race>\n${trimmed.slice(0, INPUT_MAX)}\n</race>`
  const r = await bridge().invoke('ai.structured', { purpose: 'race-info', input })
  if (!r.ok) throw new Error(r.error ?? 'The AI couldn’t read that page.')
  const parsed = RaceInfoAiSchema.safeParse(r.value)
  if (!parsed.success) throw new Error('The AI’s answer didn’t come back in a shape CrankHog can use. Try again.')
  const v = parsed.data
  return {
    name: v.name?.trim().slice(0, 80) || null,
    raceOn: v.date && /^\d{4}-\d{2}-\d{2}$/.test(v.date) ? v.date : null,
    kind: v.kind && (RACE_KINDS as readonly string[]).includes(v.kind) ? (v.kind as RaceKind) : null,
    info: readInfo({ ...v }),
  }
}
