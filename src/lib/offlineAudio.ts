import type { Unit } from '@/content/types.ts'
import type { VoiceId } from '@/content/speakers.ts'
import { callVoices, dialogueVoices } from '@/content/speakers.ts'
import { sentenceVoice } from '@/content/sentenceSpeakers.ts'
import { clipUrlOf } from '@/lib/speech.ts'
import { isDesktopApp, isNative } from '@/lib/platform.ts'

/** Every text of a unit the lessons read aloud, with its voice (as in src/content/speech.ts). */
export function unitSpeech(u: Unit): { text: string; voice?: VoiceId }[] {
  const out: { text: string; voice?: VoiceId }[] = [{ text: u.fa }]
  for (const w of u.words) out.push({ text: w.fa })
  for (const s of u.sentences) {
    out.push({ text: s.fa, voice: sentenceVoice(s, u.id) })
    for (const tile of s.tiles) out.push({ text: tile })
  }
  for (const e of [...u.grammar.examples, ...(u.grammar2?.examples ?? [])]) out.push({ text: e.fa, voice: sentenceVoice(e, u.id) })
  for (const x of u.grammar.transforms ?? []) out.push({ text: x.from.fa }, { text: x.to.fa })
  const dv = dialogueVoices(u)
  for (const d of u.dialogue ?? []) out.push({ text: d.fa, voice: dv.get(d.who) })
  const cv = callVoices(u)
  for (const c of u.calls ?? []) {
    out.push({ text: c.call.fa, voice: cv.get(c.call.who) }, { text: c.reply.fa, voice: cv.get(c.reply.who) })
    for (const w of c.wrong) out.push({ text: w.fa, voice: cv.get(c.reply.who) })
  }
  for (const p of u.reading?.paragraphs ?? []) out.push({ text: p.fa })
  return out
}

/** The clip URLs a unit needs, without repeats. */
export const unitClipUrls = (u: Unit) => [...new Set(unitSpeech(u).map((x) => clipUrlOf(x.text.trim(), x.voice)).filter((x): x is string => !!x))]

const started = new Set<string>()

/**
 * Website only: download a unit's clips in the background when it is opened, so its lessons have sound offline.
 * Fetched through the service worker, which keeps every clip it serves (vite.config.ts, the audio cache).
 * The apps bundle their audio, so they skip this; so does a connection in data-saver mode.
 */
export async function saveUnitAudio(u: Unit): Promise<number> {
  if (isNative || isDesktopApp || started.has(u.id) || typeof navigator === 'undefined' || !navigator.onLine) return 0
  if (!navigator.serviceWorker?.controller || typeof caches === 'undefined') return 0
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return 0
  started.add(u.id)
  const todo: string[] = []
  for (const url of unitClipUrls(u)) if (!(await caches.match(url))) todo.push(url)
  let saved = 0
  const worker = async () => {
    for (let url = todo.shift(); url; url = todo.shift()) {
      try {
        const r = await fetch(url)
        if (r.ok) saved++
      } catch {
        return
      }
    }
  }
  await Promise.all([worker(), worker(), worker()])
  return saved
}
