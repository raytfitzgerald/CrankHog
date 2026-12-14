// What the web and iPhone apps send CrankHog's `ai` Edge Function for one call:
// exactly what the Mac's main process sends its provider (src/main/ai/service.ts
// prepare(), src/main/ipc/ai-handlers.ts), built here because the prompts, the
// coach's tools and the answers' schemas are core's. A structured answer's
// schema goes as each provider takes it, made by the providers' own SDK
// helpers, the ones the Mac's providers call, so the server sends the very
// schema the Mac would (and one a helper can't make fails as it does there).
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { zodTextFormat } from 'openai/helpers/zod'
import type { z } from 'zod'
import { COACH_TOOLS, toolJsonSchema } from '@core/ai/coach-tools'
import { PURPOSE_SYSTEM } from '@core/ai/purposes'
import { AI_SCHEMAS, type AiSchemaId } from '@core/ai/schemas'
import { AiError, PURPOSE_DEFAULTS, type AiMessage, type AiPurpose } from '@core/ai/types'
import type { AiCall, KeyedProvider } from './ai'

type Format = NonNullable<AiCall['format']>
/** Each schema as the providers take it, and why one that can't be made couldn't. */
const formats = new Map<AiSchemaId, { format: Format; problems: { anthropic?: string; openai?: string } }>()

function made(id: AiSchemaId) {
  const known = formats.get(id)
  if (known) return known
  const schema = AI_SCHEMAS[id] as z.ZodType
  // the name the Mac gives it (service.ts: schemaId with underscores)
  const name = id.replace(/-/g, '_')
  // as JSON, which leaves out the helpers' own parse functions
  const plain = (v: unknown) => JSON.parse(JSON.stringify(v)) as Record<string, unknown>
  const why = (e: unknown) => (e instanceof Error ? e.message : String(e))
  const format: Format = { name }
  const problems: { anthropic?: string; openai?: string } = {}
  try {
    format.anthropic = plain(betaZodOutputFormat(schema))
  } catch (e) {
    problems.anthropic = why(e)
  }
  try {
    format.openai = plain(zodTextFormat(schema, name))
  } catch (e) {
    // OpenAI's strict mode refuses an optional field that isn't nullable too: the Mac's call fails the same way
    problems.openai = why(e)
  }
  const entry = { format, problems }
  formats.set(id, entry)
  return entry
}

/** The schema of a structured answer, as Anthropic's and OpenAI's (and xAI's) structured outputs each take it. */
export function outputFormat(id: AiSchemaId): Format {
  return made(id).format
}

let tools: AiCall['tools'] | null = null
/** The coach chat's tools (core/ai/coach-tools.ts), with their input schemas as JSON. */
export function coachTools(): NonNullable<AiCall['tools']> {
  tools ??= COACH_TOOLS.map((t) => ({ name: t.name, description: t.description, schema: toolJsonSchema(t) }))
  return tools
}

/**
 * One call for `purpose`: its system prompt and limits (core/ai/types.ts PURPOSE_DEFAULTS), the coach's tools for the
 * chat, and a structured answer's schema.
 */
export function callFor(provider: KeyedProvider, purpose: AiPurpose, messages: AiMessage[], opts: { stream?: boolean; schema?: AiSchemaId } = {}): AiCall {
  const d = PURPOSE_DEFAULTS[purpose]
  // a schema the provider's SDK can't make fails before anything goes, with the SDK's words, as on the Mac
  const problem = opts.schema ? made(opts.schema).problems[provider === 'anthropic' ? 'anthropic' : 'openai'] : undefined
  if (problem) throw new AiError(problem, 'provider')
  return {
    provider,
    purpose,
    stream: opts.stream === true,
    system: PURPOSE_SYSTEM[purpose],
    messages,
    maxTokens: d.maxTokens,
    effort: d.effort,
    timeoutMs: d.timeoutMs,
    // the coach chat may propose changes and plans; the app checks every call before showing it
    ...(purpose === 'chat' ? { tools: coachTools() } : {}),
    ...(opts.schema ? { format: outputFormat(opts.schema) } : {}),
  }
}
