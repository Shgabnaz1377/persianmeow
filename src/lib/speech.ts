import { ref } from 'vue'
import { TextToSpeech } from '@capacitor-community/text-to-speech'
import FA_INDEX from '@/content/audio-index.json'
import IT_INDEX from '@/courses/begociao/audio-index.json'
import { APP, APP_ID } from '@/app.ts'
import { audioKey } from './audioKey.ts'
import { NARRATOR, clipKey } from '@/content/voices.ts'
import { genderOfVoice, type VoiceId } from '@/content/speakers.ts'
import { isNative } from './platform.ts'
import { P } from './store.ts'

/**
 * Persian pronunciation.
 * 1. Recorded clips (public/audio/<key>.mp3): every word, sentence, dialogue line and reading in the course.
 *    They play on every browser and phone, and inside the apps they are bundled, so they work offline.
 * 2. Fallback for anything without a clip: the browser's Persian voice (web) or the phone's speech engine (apps).
 */
const CLIPS = new Set<string>((APP_ID === 'begociao' ? IT_INDEX : FA_INDEX) as string[])
/** Fallback voices must speak the language being learned (Persian or Italian). */
const VOICE_LANG = APP.ttsLang.split('-')[0]
const VOICE_RE = new RegExp(`^${VOICE_LANG}([-_]|$)`, 'i')
const clipUrl = (key: string) => `${import.meta.env.BASE_URL}audio/${key}.mp3`

/** The fallback voice in use, if any (shown in Settings). */
export const faVoice = ref<{ name: string } | null>(null)

const synth: SpeechSynthesis | null = !isNative && typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let webVoice: SpeechSynthesisVoice | null = null

function loadWebVoices() {
  try {
    const voices = synth?.getVoices() ?? []
    webVoice =
      voices.find((v) => VOICE_RE.test(v.lang) && /natural|online/i.test(v.name)) ??
      voices.find((v) => VOICE_RE.test(v.lang)) ??
      null
  } catch {
    webVoice = null
  }
  faVoice.value = webVoice ? { name: webVoice.name } : null
}

async function loadNativeVoice() {
  try {
    const { languages } = await TextToSpeech.getSupportedLanguages()
    if (languages.some((l) => VOICE_RE.test(l))) faVoice.value = { name: APP.ttsLang }
  } catch {
    faVoice.value = null
  }
}

if (isNative) void loadNativeVoice()
else if (synth) {
  loadWebVoices()
  synth.addEventListener?.('voiceschanged', loadWebVoices)
}

/** Number of recorded clips in this build. */
export const clipCount = CLIPS.size
/** The clip for a text in a voice: the speaker's own recording, else the narrator's while it is being recorded. */
// Only when the narrator has the speaker's gender: a woman never speaks with a man's clip (without her own
// clip, the device's voice reads her line).
// With no speaker given, the learner's choice of voice for words (Settings) wins when that clip exists.
function clipFor(text: string, voice?: VoiceId): string | null {
  if (!voice && APP_ID === 'persianmeow' && P.settings.wordVoice === 'f') {
    const female = clipKey(text, 'f')
    if (CLIPS.has(female)) return female
  }
  const own = clipKey(text, voice)
  if (CLIPS.has(own)) return own
  if (voice && genderOfVoice(voice) !== genderOfVoice(NARRATOR)) return null
  const narrator = audioKey(text)
  return CLIPS.has(narrator) ? narrator : null
}
export const hasClip = (text: string, voice?: VoiceId) => clipFor(text, voice) !== null
/** The URL of the clip that would play for this text, or null (used to save a unit's audio for offline). */
export const clipUrlOf = (text: string, voice?: VoiceId) => { const k = clipFor(text, voice); return k ? clipUrl(k) : null }
/** Can this exact text be read aloud? */
export const canSpeak = (text: string, voice?: VoiceId) => !!text && (hasClip(text, voice) || !!faVoice.value)
/** Can the app read Persian aloud at all (used to include listening exercises)? */
export const hasVoice = () => CLIPS.size > 0 || !!faVoice.value

let current: HTMLAudioElement | null = null

/**
 * What is being said right now (text and voice), or null. The cast's faces watch it to move their mouths
 * while their line plays (src/components/CastFace.vue).
 */
export const nowSpeaking = ref<{ text: string; voice?: VoiceId } | null>(null)
/** The last thing read aloud, and whether it was a recorded clip (for the "sounds wrong?" bar). */
export const lastHeard = ref<{ text: string; voice?: VoiceId; clip: string | null; at: number } | null>(null)
let speakingToken = 0
/** Marks the start of a line; returns the function that marks its end (ignored if another line started since). */
function started(text: string, voice?: VoiceId): () => void {
  const token = ++speakingToken
  nowSpeaking.value = { text, voice }
  return () => {
    if (token === speakingToken) nowSpeaking.value = null
  }
}
/** Is this text (in this voice, when given) being said right now? */
export const isSpeaking = (text: string, voice?: VoiceId) =>
  !!nowSpeaking.value && nowSpeaking.value.text === text && (voice === undefined || nowSpeaking.value.voice === voice)

/** Playback rate: `slow` is the slow button (0.7×); a number is a rate of its own (shadowing plays at 1.1×). */
const rateOf = (slow: boolean | number) => (typeof slow === 'number' ? slow : slow ? 0.7 : 1)

function playClip(key: string, slow: boolean | number): Promise<void> {
  return new Promise((resolve) => {
    try {
      current?.pause()
      const a = new Audio(clipUrl(key))
      current = a
      a.playbackRate = rateOf(slow)
      a.preservesPitch = true
      a.onended = () => resolve()
      a.onerror = () => resolve()
      a.play().catch(() => resolve())
    } catch {
      resolve()
    }
  })
}

/** Speak Persian text. Resolves when it finishes (or straight away if nothing can say it). */
/** Speak text: in a dialogue speaker's voice when given, otherwise the narrator's. */
export function speak(text: string, slow: boolean | number = false, voice?: VoiceId): Promise<void> {
  if (!text) return Promise.resolve()
  const key = clipFor(text, voice)
  lastHeard.value = { text, voice, clip: key, at: Date.now() }
  if (key) {
    stopSpeech()
    const done = started(text, voice)
    return playClip(key, slow).finally(done)
  }
  if (!faVoice.value) return Promise.resolve()
  if (isNative) {
    return TextToSpeech.stop()
      .catch(() => undefined)
      .then(() => {
        const done = started(text, voice)
        return TextToSpeech.speak({ text, lang: APP.ttsLang, rate: slow === true ? 0.6 : 0.9 * (typeof slow === 'number' ? slow : 1), category: 'playback' }).finally(done)
      })
      .catch(() => undefined)
  }
  return new Promise<void>((resolve) => {
    try {
      synth!.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.voice = webVoice
      u.lang = webVoice!.lang
      u.rate = slow === true ? 0.55 : 0.85 * (typeof slow === 'number' ? slow : 1)
      const done = started(text, voice)
      u.onend = () => { done(); resolve() }
      u.onerror = () => { done(); resolve() }
      synth!.speak(u)
    } catch {
      resolve()
    }
  })
}

export function stopSpeech() {
  speakingToken++
  nowSpeaking.value = null
  try {
    current?.pause()
    current = null
    if (isNative) void TextToSpeech.stop()
    else synth?.cancel()
  } catch {
    /* ignore */
  }
}
