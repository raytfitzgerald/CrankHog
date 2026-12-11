// The secret mode's sounds, synthesized with Web Audio (no recordings): the boom, a dropped pipe, an air horn, the
// cowbell, a log knock, a record scratch, a hitmarker, a bong and a drift phonk loop. Everything goes through one
// gain that follows the coach's volume, and nothing plays while the context is still asleep.

let ctx: AudioContext | null = null
let master: GainNode | null = null
let level = 0.6

function ac(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  if (!ctx || ctx.state === 'closed') {
    ctx = new AudioContext()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 6
    master = ctx.createGain()
    master.gain.value = level
    comp.connect(master).connect(ctx.destination)
    out = comp
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  return ctx
}
let out: AudioNode | null = null

/** 0 to 1: the coach's volume. */
export function setLevel(v: number): void {
  level = Math.max(0, Math.min(1, v)) * 0.7
  if (master) master.gain.value = level
}

const noiseCache = new Map<number, AudioBuffer>()
function noise(c: AudioContext, secs: number): AudioBuffer {
  const key = Math.round(secs * 1000)
  let b = noiseCache.get(key)
  if (!b) {
    b = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * secs)), c.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    noiseCache.set(key, b)
  }
  return b
}
const verbCache = new Map<string, AudioBuffer>()
function verb(c: AudioContext, secs: number, decay: number): ConvolverNode {
  const key = `${secs}:${decay}`
  let b = verbCache.get(key)
  if (!b) {
    const len = Math.floor(c.sampleRate * secs)
    b = c.createBuffer(2, len, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
    }
    verbCache.set(key, b)
  }
  const v = c.createConvolver()
  v.buffer = b
  return v
}
function env(g: GainNode, t: number, peak: number, attack: number, release: number): void {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release)
}
function shaper(c: AudioContext, drive: number): WaveShaperNode {
  const s = c.createWaveShaper()
  const curve = new Float32Array(2048)
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(drive * ((i / (curve.length - 1)) * 2 - 1))
  s.curve = curve
  return s
}
function burst(c: AudioContext, t: number, secs: number, type: BiquadFilterType, hz: number, peak: number, q = 1): void {
  const n = c.createBufferSource()
  const f = c.createBiquadFilter()
  const g = c.createGain()
  n.buffer = noise(c, secs)
  f.type = type
  f.frequency.value = hz
  f.Q.value = q
  env(g, t, peak, 0.001, secs)
  n.connect(f).connect(g).connect(out!)
  n.start(t)
}

/** The thud: a sine dropping from 120 to 36 Hz, driven hard, in a room. */
export function boom(): void {
  const c = ac()
  if (!c || !out) return
  const t = c.currentTime
  const o = c.createOscillator()
  const g = c.createGain()
  const drive = shaper(c, 3.5)
  o.frequency.setValueAtTime(120, t)
  o.frequency.exponentialRampToValueAtTime(36, t + 0.7)
  env(g, t, 1, 0.006, 1.5)
  const room = verb(c, 2.4, 2.6)
  const wet = c.createGain()
  wet.gain.value = 0.4
  o.connect(g).connect(drive)
  drive.connect(out)
  drive.connect(room).connect(wet).connect(out)
  burst(c, t, 0.05, 'lowpass', 1100, 0.7)
  o.start(t)
  o.stop(t + 1.8)
}

/** A dropped length of steel: a free bar's inharmonic modes, then two smaller bounces. */
export function pipe(): void {
  const c = ac()
  if (!c || !out) return
  const room = verb(c, 3.2, 1.8)
  const wet = c.createGain()
  wet.gain.value = 0.55
  room.connect(wet).connect(out)
  const partials = [1, 2.756, 5.404, 8.933, 4.1, 11.7].map((k) => 620 * k)
  ;[0, 0.19, 0.31].forEach((d, hit) => {
    const t = c.currentTime + d
    const lv = [1, 0.35, 0.15][hit]!
    partials.forEach((f, i) => {
      const o = c.createOscillator()
      const g = c.createGain()
      o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004)
      env(g, t, (0.42 * lv) / Math.sqrt(i + 1), 0.002, (hit ? 0.5 : 2.6) / (1 + i * 0.3))
      o.connect(g)
      g.connect(out!)
      g.connect(room)
      o.start(t)
      o.stop(t + 3)
    })
    burst(c, t, 0.035, 'highpass', 3000, 0.5 * lv)
  })
}

/** Three stacked-saw blasts, the last one long. */
export function horn(): void {
  const c = ac()
  if (!c || !out) return
  ;[0, 0.26, 0.52].forEach((d, k) => {
    const t = c.currentTime + d
    const len = k === 2 ? 0.95 : 0.2
    for (const f of [415, 523, 622, 830]) {
      const o = c.createOscillator()
      const g = c.createGain()
      const bp = c.createBiquadFilter()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(f * 0.94, t)
      o.frequency.linearRampToValueAtTime(f, t + 0.04)
      bp.type = 'bandpass'
      bp.frequency.value = 1700
      bp.Q.value = 0.8
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.015)
      g.gain.setValueAtTime(0.22, t + len - 0.04)
      g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      o.connect(bp).connect(g).connect(out!)
      o.start(t)
      o.stop(t + len + 0.05)
    }
  })
}

/** The 808 cowbell: square waves at 587 and 845 Hz through a band-pass. */
export function cowbell(at?: number, freq = 587, lv = 0.5): void {
  const c = ac()
  if (!c || !out) return
  const t = at ?? c.currentTime
  const bp = c.createBiquadFilter()
  const g = c.createGain()
  bp.type = 'bandpass'
  bp.frequency.value = freq * 1.4
  bp.Q.value = 2.2
  for (const f of [freq, freq * (845 / 587)]) {
    const o = c.createOscillator()
    o.type = 'square'
    o.frequency.value = f
    o.connect(bp)
    o.start(t)
    o.stop(t + 0.5)
  }
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(lv, t + 0.003)
  g.gain.exponentialRampToValueAtTime(lv * 0.25, t + 0.06)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
  bp.connect(g).connect(out)
}

/** A hollow log, knocked `times` times at 90 rpm. */
export function knock(times = 3): void {
  const c = ac()
  if (!c || !out) return
  for (let i = 0; i < times; i++) {
    const t = c.currentTime + i * (60 / 90) * 0.5
    const o = c.createOscillator()
    const g = c.createGain()
    const bp = c.createBiquadFilter()
    o.type = 'triangle'
    o.frequency.setValueAtTime(330, t)
    o.frequency.exponentialRampToValueAtTime(180, t + 0.12)
    env(g, t, 0.9, 0.002, 0.16)
    bp.type = 'bandpass'
    bp.frequency.value = 600
    bp.Q.value = 3
    o.connect(bp).connect(g).connect(out)
    o.start(t)
    o.stop(t + 0.25)
    burst(c, t, 0.025, 'bandpass', 1800, 0.35)
  }
}

/** A record scratch: band-passed noise with the needle dragged back and forth. */
export function scratch(): void {
  const c = ac()
  if (!c || !out) return
  const t = c.currentTime
  const n = c.createBufferSource()
  const bp = c.createBiquadFilter()
  const g = c.createGain()
  n.buffer = noise(c, 0.6)
  bp.type = 'bandpass'
  bp.Q.value = 6
  bp.frequency.setValueAtTime(300, t)
  bp.frequency.exponentialRampToValueAtTime(2400, t + 0.12)
  bp.frequency.exponentialRampToValueAtTime(500, t + 0.26)
  bp.frequency.exponentialRampToValueAtTime(3200, t + 0.36)
  bp.frequency.exponentialRampToValueAtTime(200, t + 0.55)
  env(g, t, 0.9, 0.01, 0.55)
  n.connect(bp).connect(g).connect(out)
  n.start(t)
}

/** A hitmarker tick: two very short clicks high up. */
export function hit(): void {
  const c = ac()
  if (!c || !out) return
  const t = c.currentTime
  burst(c, t, 0.018, 'bandpass', 5200, 0.9, 4)
  burst(c, t + 0.012, 0.012, 'bandpass', 7400, 0.6, 4)
}

/** A big low bell, two notes falling a third. */
export function bong(): void {
  const c = ac()
  if (!c || !out) return
  ;[0, 0.16].forEach((d, k) => {
    const t = c.currentTime + d
    const base = k ? 196 : 247
    for (const [m, a] of [[1, 0.5], [2.01, 0.22], [2.98, 0.12], [4.2, 0.06]] as const) {
      const o = c.createOscillator()
      const g = c.createGain()
      o.frequency.value = base * m
      env(g, t, a, 0.004, 1.6)
      o.connect(g).connect(out!)
      o.start(t)
      o.stop(t + 1.8)
    }
  })
}

/** A cartoon fart, for the 18+ bits: a buzzing square bent down through a low-pass. */
export function toot(): void {
  const c = ac()
  if (!c || !out) return
  const t = c.currentTime
  const o = c.createOscillator()
  const lp = c.createBiquadFilter()
  const g = c.createGain()
  const lfo = c.createOscillator()
  const depth = c.createGain()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(95, t)
  o.frequency.exponentialRampToValueAtTime(55, t + 0.7)
  lfo.frequency.value = 23
  depth.gain.value = 18
  lfo.connect(depth).connect(o.frequency)
  lp.type = 'lowpass'
  lp.frequency.value = 520
  lp.Q.value = 4
  env(g, t, 0.8, 0.02, 0.7)
  o.connect(lp).connect(g).connect(out)
  o.start(t)
  lfo.start(t)
  o.stop(t + 0.8)
  lfo.stop(t + 0.8)
}

let phonkUntil = 0
let phonkTimer: ReturnType<typeof setTimeout> | null = null

/** Eight bars of drift phonk at 140 BPM: cowbell riff, a driven 808, hats, claps. */
function phonkBars(t0: number): number {
  const c = ctx!
  const beat = 60 / 140
  const riff = [0, 0, 3, 0, 5, 3, 0, -2, 0, 0, 3, 0, 7, 5, 3, 2]
  for (let i = 0; i < 64; i++) {
    const t = t0 + i * (beat / 2)
    const step = riff[i % 16]!
    if (i % 16 !== 7 && i % 16 !== 15) cowbell(t, 587 * Math.pow(2, step / 12) * 0.5, 0.32)
    burst(c, t, 0.04, 'highpass', 7000, i % 2 ? 0.16 : 0.08)
  }
  for (let bar = 0; bar < 8; bar++) {
    const tb = t0 + bar * beat * 4
    ;[0, 1.5, 2.5].forEach((b, j) => {
      const t = tb + b * beat
      const o = c.createOscillator()
      const g = c.createGain()
      const d = shaper(c, 4)
      const f = [73.4, 73.4, 87.3][j]! * (bar % 4 === 3 && j === 2 ? 0.89 : 1)
      o.frequency.setValueAtTime(f * 2, t)
      o.frequency.exponentialRampToValueAtTime(f, t + 0.05)
      env(g, t, 0.55, 0.005, j === 0 ? beat * 1.3 : beat * 0.8)
      o.connect(g).connect(d).connect(out!)
      o.start(t)
      o.stop(t + beat * 1.6)
    })
    for (const b of [1, 3]) burst(c, tb + b * beat, 0.18, 'bandpass', 1400, 0.5, 0.9)
  }
  return t0 + beat * 32
}

/** Starts or stops the phonk, looping eight bars at a time. */
export function phonk(on: boolean): void {
  if (phonkTimer) clearTimeout(phonkTimer)
  phonkTimer = null
  if (!on) {
    phonkUntil = 0
    return
  }
  const c = ac()
  if (!c || !out) return
  const loop = () => {
    const start = Math.max(c.currentTime + 0.05, phonkUntil)
    phonkUntil = phonkBars(start)
    phonkTimer = setTimeout(loop, Math.max(200, (phonkUntil - c.currentTime - 1.5) * 1000))
  }
  loop()
}

/** Says a line in the system's voice; `lang` 'it' looks for an Italian one. */
export function say(text: string, lang?: string): void {
  if (typeof speechSynthesis === 'undefined' || level <= 0) return
  try {
    const u = new SpeechSynthesisUtterance(text)
    const v = lang ? speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(lang)) : undefined
    if (v) u.voice = v
    u.rate = 1.08
    u.pitch = 1.15
    u.volume = Math.min(1, level / 0.7)
    speechSynthesis.speak(u)
  } catch {
    // no voice, no chant
  }
}

/** Stops everything (the way out). */
export function hush(): void {
  phonk(false)
  try {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
  } catch {
    // nothing speaking
  }
}
