import { P } from './store.ts'

let ctx: AudioContext | null = null

export type Meow = 'happy' | 'mew' | 'sad'

/**
 * Pishi's voice, synthesised (no audio files): a buzzy source shaped by two moving "mouth" filters,
 * with a pitch glide, so it sounds like m-e-o-w rather than a beep.
 * - happy: a bright meow for a right answer
 * - mew:   a short, high mew when a pair matches
 * - sad:   a soft falling mrrw for a wrong answer
 */
const SHAPES: Record<Meow, { dur: number; pitch: [number, number, number]; f1: [number, number, number]; f2: [number, number, number]; vol: number }> = {
  happy: { dur: 0.5, pitch: [560, 820, 520], f1: [650, 1150, 700], f2: [1700, 2600, 1500], vol: 0.16 },
  mew: { dur: 0.28, pitch: [780, 1050, 860], f1: [800, 1300, 900], f2: [2100, 3000, 2200], vol: 0.12 },
  sad: { dur: 0.55, pitch: [480, 430, 300], f1: [700, 800, 450], f2: [1600, 1700, 1200], vol: 0.13 },
}

export function meow(kind: Meow = 'happy') {
  if (!P.settings.sfx) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const s = SHAPES[kind]
    const t0 = ctx.currentTime + 0.01
    const mid = t0 + s.dur * 0.3
    const end = t0 + s.dur

    const src = ctx.createOscillator()
    src.type = 'sawtooth'
    src.frequency.setValueAtTime(s.pitch[0], t0)
    src.frequency.exponentialRampToValueAtTime(s.pitch[1], mid)
    src.frequency.exponentialRampToValueAtTime(s.pitch[2], end)

    // A little vibrato makes it sound alive.
    const vib = ctx.createOscillator()
    const vibDepth = ctx.createGain()
    vib.frequency.value = 7
    vibDepth.gain.value = 12
    vib.connect(vibDepth).connect(src.frequency)

    // Two formant filters move like a mouth opening (m → e/a) and closing (→ ow).
    const mouth = [s.f1, s.f2].map((f, i) => {
      const bp = ctx!.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = i === 0 ? 6 : 9
      bp.frequency.setValueAtTime(f[0], t0)
      bp.frequency.exponentialRampToValueAtTime(f[1], mid)
      bp.frequency.exponentialRampToValueAtTime(f[2], end)
      return bp
    })

    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.0001, t0)
    amp.gain.exponentialRampToValueAtTime(s.vol, t0 + 0.04)
    amp.gain.setValueAtTime(s.vol, end - s.dur * 0.35)
    amp.gain.exponentialRampToValueAtTime(0.0001, end)

    const mix = ctx.createGain()
    mix.gain.value = 1.6
    for (const f of mouth) src.connect(f).connect(mix)
    mix.connect(amp).connect(ctx.destination)

    src.start(t0)
    vib.start(t0)
    src.stop(end + 0.05)
    vib.stop(end + 0.05)
  } catch {
    /* audio blocked */
  }
}

/** Right / wrong answer sound. */
/** Right or wrong: a meow, and on phones a short buzz (a tap for right, a double buzz for wrong). */
export function chime(ok: boolean) {
  meow(ok ? 'happy' : 'sad')
  buzz(ok ? 12 : [40, 60, 40])
}

/** Vibrate where the phone supports it (Android browsers and the app), when sound effects are on. */
export function buzz(pattern: number | number[]) {
  if (!P.settings.sfx || typeof navigator === 'undefined' || !('vibrate' in navigator)) return
  try { navigator.vibrate(pattern) } catch { /* not allowed here: ignore */ }
}

/** The shared audio context, resumed if the browser suspended it; null when sounds are off or blocked. */
function audio(): AudioContext | null {
  if (!P.settings.sfx) return null
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** A soft sine note with a quick attack and a gentle decay. */
function note(a: AudioContext, freq: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, at)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(a.destination)
  o.start(at)
  o.stop(at + dur + 0.02)
}

let lastInk = 0
/**
 * The quiet scratch of ink while a stroke is traced (the letter tracing game): a very soft, short
 * filtered-noise brush, at most a few times a second, rising a little in pitch as the stroke fills.
 */
export function inkTick(progress = 0) {
  const a = audio()
  if (!a) return
  const now = a.currentTime
  if (now - lastInk < 0.09) return
  lastInk = now
  try {
    const len = Math.floor(a.sampleRate * 0.06)
    const buf = a.createBuffer(1, len, a.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = a.createBufferSource()
    src.buffer = buf
    const bp = a.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1800 + 1400 * Math.min(1, Math.max(0, progress))
    bp.Q.value = 1.4
    const g = a.createGain()
    g.gain.value = 0.035
    src.connect(bp).connect(g).connect(a.destination)
    src.start(now)
  } catch { /* audio blocked */ }
}

/** A round "pop", for a dot tapped into place or a stroke finished. */
export function pop(pitch = 1) {
  const a = audio()
  if (!a) return
  try {
    const t0 = a.currentTime + 0.005
    const o = a.createOscillator()
    const g = a.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(320 * pitch, t0)
    o.frequency.exponentialRampToValueAtTime(880 * pitch, t0 + 0.07)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16)
    o.connect(g).connect(a.destination)
    o.start(t0)
    o.stop(t0 + 0.2)
  } catch { /* audio blocked */ }
}

/** The end chime when a whole letter is written: a soft rising arpeggio with a bell on top. */
export function endChime() {
  const a = audio()
  if (!a) return
  try {
    const t0 = a.currentTime + 0.01
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(a, f, t0 + i * 0.09, 0.9 - i * 0.1, 0.09))
    note(a, 2093, t0 + 0.36, 1.2, 0.035, 'triangle')
  } catch { /* audio blocked */ }
}
