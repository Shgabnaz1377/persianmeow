import { APP } from '@/app.ts'
import { isDesktopApp, isNative } from './platform.ts'

/**
 * Speech recognition for "Say this out loud" (the browser's Web Speech API): Persian (fa-IR) in PersianMeow,
 * Italian (it-IT, APP.ttsLang) in Bego Ciao. Only on the web build, where the browser has it; anywhere else
 * speaking items never appear.
 */
interface RecAlternative { transcript: string }
interface RecResultEvent { results: ArrayLike<ArrayLike<RecAlternative>> }
interface Rec {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  onresult: ((e: RecResultEvent) => void) | null
  onerror: ((e: { error?: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecCtor = new () => Rec

function ctor(): RecCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** Can this browser check speech in the language being learned? */
// Not in the desktop app: Electron has the API, but it needs Google's key to work, so it always fails there.
export const canRecognize = () => !isNative && !isDesktopApp && !!ctor()

export type HearResult = { ok: true; heard: string } | { ok: false; error: string }

let active: Rec | null = null

/**
 * Listen once and resolve with what was heard (all alternatives, one per line), or an error code
 * ('not-allowed', 'no-speech', 'unsupported', …). Never rejects.
 */
export function hearOnce(lang = APP.ttsLang): Promise<HearResult> {
  const C = ctor()
  if (!C) return Promise.resolve({ ok: false, error: 'unsupported' })
  stopHearing()
  return new Promise((resolve) => {
    let done = false
    const finish = (r: HearResult) => { if (!done) { done = true; active = null; resolve(r) } }
    try {
      const rec = new C()
      active = rec
      rec.lang = lang
      rec.interimResults = false
      rec.maxAlternatives = 5
      rec.continuous = false
      rec.onresult = (e) => {
        const first = e.results[0]
        const heard = first ? Array.from({ length: first.length }, (_, i) => first[i].transcript).filter(Boolean).join('\n') : ''
        finish(heard ? { ok: true, heard } : { ok: false, error: 'no-speech' })
      }
      rec.onerror = (e) => finish({ ok: false, error: e.error || 'error' })
      rec.onend = () => finish({ ok: false, error: 'no-speech' })
      rec.start()
    } catch {
      finish({ ok: false, error: 'error' })
    }
  })
}

export function stopHearing() {
  try {
    active?.abort()
  } catch {
    /* ignore */
  }
  active = null
}
