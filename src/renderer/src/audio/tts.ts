// The coach's voice: one line at a time, with a natural voice (Kokoro, made on
// this Mac by main's voice process; see ./natural-voices) when the rider has
// them, else a Mac voice through the Web Speech API. Nothing leaves the
// machine either way. The coach's SpeechQueue decides which line, and when.
import type { CoachPrefs } from '@shared/settings'
import { kokoroSpeed, resolveNaturalVoice } from '@core/voice/kokoro-voices'
import { naturalVoicesReady, sayNatural, type NaturalLine } from './natural-voices'

let voicesCache: SpeechSynthesisVoice[] = []
/** Chromium can garbage-collect a speaking utterance, and lose its end event, unless something holds it. */
let current: SpeechSynthesisUtterance | null = null
let currentNatural: NaturalLine | null = null

export function listVoices(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return []
  const v = speechSynthesis.getVoices()
  if (v.length) voicesCache = v
  return voicesCache.filter((x) => x.lang.startsWith('en'))
}

export function onVoicesChanged(cb: () => void): () => void {
  if (typeof speechSynthesis === 'undefined') return () => undefined
  speechSynthesis.addEventListener('voiceschanged', cb)
  return () => speechSynthesis.removeEventListener('voiceschanged', cb)
}

/** A persona's voice hint: preferred voice names, rate and pitch multipliers, and its natural voice. */
export interface VoiceHintLike {
  rate?: number
  pitch?: number
  preferVoices?: readonly string[]
  /** A Kokoro voice id; null keeps a Mac voice (a novelty voice). */
  naturalVoice?: string | null
}

/** The voice a line will use: the rider's pick, else the persona's preference, else the system default. */
export function resolveVoice(
  voices: readonly SpeechSynthesisVoice[],
  voiceName: string | null | undefined,
  hint?: VoiceHintLike,
): SpeechSynthesisVoice | undefined {
  const byName = (n: string | null | undefined) => (n ? (voices.find((v) => v.name === n) ?? voices.find((v) => v.name.startsWith(n))) : undefined)
  return byName(voiceName) ?? hint?.preferVoices?.map(byName).find(Boolean) ?? voices.find((v) => v.default) ?? voices[0]
}

type VoicePrefs = Pick<CoachPrefs, 'voiceName' | 'rate' | 'volume' | 'voiceEngine' | 'naturalVoice'>

/** The natural voice a line would use, or null for a Mac voice (natural voices off, not downloaded, or a novelty coach). */
export function naturalVoiceFor(prefs: VoicePrefs, hint?: VoiceHintLike): string | null {
  if (prefs.voiceEngine !== 'natural' || !naturalVoicesReady()) return null
  return resolveNaturalVoice(prefs.naturalVoice, hint)
}

export interface SpeakOpts {
  prefs: VoicePrefs
  hint?: VoiceHintLike
  /** Cut off whatever is being said first. */
  interrupt?: boolean
  /** Called once when the line ends, fails or is cancelled. */
  onEnd?: () => void
  /** Called at each word (Mac voices that report word boundaries) or each beat of a natural voice (the caricature's jaw keeps time). */
  onWord?: () => void
}

/** Speaks one line. Returns false when there is nothing to say or no way to say it. */
export function speak(text: string, opts: SpeakOpts): boolean {
  if (!text.trim()) return false
  if (opts.interrupt) stopSpeaking()
  const natural = naturalVoiceFor(opts.prefs, opts.hint)
  if (natural) {
    const line = sayNatural(text, {
      voice: natural,
      speed: kokoroSpeed(opts.prefs.rate, opts.hint),
      volume: opts.prefs.volume,
      onEnd: () => {
        if (currentNatural === line) currentNatural = null
        opts.onEnd?.()
      },
      // the voice process failed before a word came out: say it with a Mac voice instead
      onFail: () => {
        if (currentNatural === line) currentNatural = null
        if (!speakMac(text, opts)) opts.onEnd?.()
      },
      ...(opts.onWord ? { onWord: opts.onWord } : {}),
    })
    if (line) {
      currentNatural = line
      return true
    }
  }
  return speakMac(text, opts)
}

function speakMac(text: string, opts: SpeakOpts): boolean {
  if (typeof speechSynthesis === 'undefined') return false
  const u = new SpeechSynthesisUtterance(text)
  const voice = resolveVoice(listVoices(), opts.prefs.voiceName, opts.hint)
  if (voice) u.voice = voice
  u.rate = Math.max(0.5, Math.min(2, opts.prefs.rate * (opts.hint?.rate ?? 1)))
  u.pitch = Math.max(0.5, Math.min(2, opts.hint?.pitch ?? 1))
  u.volume = Math.max(0, Math.min(1, opts.prefs.volume))
  let ended = false
  const end = () => {
    if (ended) return
    ended = true
    if (current === u) current = null
    opts.onEnd?.()
  }
  u.onend = end
  u.onerror = end
  if (opts.onWord) {
    const onWord = opts.onWord
    u.onboundary = (e) => {
      if (e.name === 'word') onWord()
    }
  }
  current = u
  speechSynthesis.speak(u)
  return true
}

export function stopSpeaking(): void {
  const line = currentNatural
  currentNatural = null
  line?.cancel()
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
}
