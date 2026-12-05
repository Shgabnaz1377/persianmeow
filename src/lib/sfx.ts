import { P } from './store.ts'

import { APP_ID } from '@/app.ts'

let ctx: AudioContext | null = null

/** The three little sounds of the mascot: a right answer, a matched pair, a wrong answer. */
export type MascotSound = 'happy' | 'mew' | 'sad'

function audio(): AudioContext {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/**
 * Pishi's voice (PersianMeow), synthesised (no audio files): a buzzy source shaped by two moving "mouth" filters,
 * with a pitch glide, so it sounds like m-e-o-w rather than a beep.
 * - happy: a bright meow for a right answer
 * - mew:   a short, high mew when a pair matches
 * - sad:   a soft falling mrrw for a wrong answer
 */
const SHAPES: Record<MascotSound, { dur: number; pitch: [number, number, number]; f1: [number, number, number]; f2: [number, number, number]; vol: number }> = {
  happy: { dur: 0.5, pitch: [560, 820, 520], f1: [650, 1150, 700], f2: [1700, 2600, 1500], vol: 0.16 },
  mew: { dur: 0.28, pitch: [780, 1050, 860], f1: [800, 1300, 900], f2: [2100, 3000, 2200], vol: 0.12 },
  sad: { dur: 0.55, pitch: [480, 430, 300], f1: [700, 800, 450], f2: [1600, 1700, 1200], vol: 0.13 },
}

function cat(kind: MascotSound) {
  const ctx = audio()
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
    const bp = ctx.createBiquadFilter()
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
}

/**
 * Pizzi's coo (Bego Ciao), also synthesised: he is half piazza pigeon. A soft, low sine "croo-oo" with a quick
 * throaty flutter, through a gentle low-pass, so it is warm and short, never a beep.
 * - happy: two rising coos for a right answer
 * - mew:   one short high "cu" when a pair matches
 * - sad:   one slow falling coo for a wrong answer
 */
const COOS: Record<MascotSound, { at: number; dur: number; from: number; to: number }[]> = {
  happy: [{ at: 0, dur: 0.16, from: 420, to: 520 }, { at: 0.18, dur: 0.24, from: 470, to: 600 }],
  mew: [{ at: 0, dur: 0.14, from: 560, to: 640 }],
  sad: [{ at: 0, dur: 0.5, from: 430, to: 290 }],
}

function coo(kind: MascotSound) {
  const ctx = audio()
  const t = ctx.currentTime + 0.01
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 1400
  lp.connect(ctx.destination)
  for (const c of COOS[kind]) {
    const t0 = t + c.at
    const end = t0 + c.dur
    const src = ctx.createOscillator()
    src.type = 'sine'
    src.frequency.setValueAtTime(c.from, t0)
    src.frequency.exponentialRampToValueAtTime(c.to, end)
    // The flutter: the volume trembles about 28 times a second, like a pigeon's throat.
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.0001, t0)
    amp.gain.exponentialRampToValueAtTime(0.18, t0 + 0.03)
    amp.gain.setValueAtTime(0.18, end - c.dur * 0.3)
    amp.gain.exponentialRampToValueAtTime(0.0001, end)
    const trem = ctx.createOscillator()
    const depth = ctx.createGain()
    trem.frequency.value = 28
    depth.gain.value = 0.06
    trem.connect(depth).connect(amp.gain)
    src.connect(amp).connect(lp)
    src.start(t0)
    trem.start(t0)
    src.stop(end + 0.05)
    trem.stop(end + 0.05)
  }
}

/** The mascot's little sound: Pishi meows in PersianMeow, Pizzi coos in Bego Ciao (each build carries only its own). */
export function mascotSound(kind: MascotSound = 'happy') {
  if (!P.settings.sfx) return
  try {
    if (APP_ID === 'begociao') coo(kind)
    else cat(kind)
  } catch {
    /* audio blocked */
  }
}

/** Right / wrong answer sound. */
/** Right or wrong: the mascot's sound, and on phones a short buzz (a tap for right, a double buzz for wrong). */
export function chime(ok: boolean) {
  mascotSound(ok ? 'happy' : 'sad')
  buzz(ok ? 12 : [40, 60, 40])
}

/** Vibrate where the phone supports it (Android browsers and the app), when sound effects are on. */
export function buzz(pattern: number | number[]) {
  if (!P.settings.sfx || typeof navigator === 'undefined' || !('vibrate' in navigator)) return
  try { navigator.vibrate(pattern) } catch { /* not allowed here: ignore */ }
}
