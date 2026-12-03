import { LEVELS } from './course.ts'
import { LETTERS } from './alphabet.ts'
import { VOWELS, VOWEL_PAIRS } from './vowels.ts'
import { HOMOGRAPHS } from './homographs.ts'
import { COGNATES, EXTRA_LETTERS, LOANWORDS, NO_GENDER } from './notArabic.ts'
import { FACTS } from './facts.ts'
import { IDIOMS } from './idioms.ts'
import { POEMS, SONGS } from './music.ts'
import { APP } from '../app.ts'
import { callVoices, dialogueVoices, type VoiceId } from './speakers.ts'
import { LISTENING_RATE, NARRATOR, clipKey, listeningKey } from './voices.ts'
import { LISTENING, listeningVoices } from './listening/index.ts'
import { TRACKS } from './tracks/index.ts'
import { sentenceSpeaker, sentenceVoice } from './sentenceSpeakers.ts'
import { DICTIONARY } from './dictionary/index.ts'
import { ARIA_MISTAKES, VENUS_DIARY } from './castCorners.ts'

/**
 * Dictionary words and their examples (src/content/dictionary/) are recorded too. Turning this off
 * drops them from the recording list; SpeakButton then reads them with the device's Persian voice.
 */
export const INCLUDE_DICTIONARY_AUDIO = true

/**
 * Every word (unit words, sentence tiles, dictionary words) is also recorded in the female voice, so a woman
 * from the cast can teach a sentence word by word ("Repeat after me") and learners can choose the voice that
 * reads single words (Settings). Persian only.
 */
export const INCLUDE_FEMALE_WORDS = APP.id === 'persianmeow'

/** A voice id: the narrator, or a dialogue speaker's voice (see speakers.ts and voices.ts). */
export type Voice = VoiceId

export interface SpeechItem {
  text: string
  voice: Voice
  /** The audio file name: public/audio/<key>.mp3 (see clipKey). */
  key: string
  /** Where it comes from, for the recording page. */
  where: string
  tr?: string
  en?: string
  /** SSML prosody rate when it is not the normal one: real-speed listening lines (LISTENING_RATE). */
  rate?: string
}

/** Short lines Pishi says on screen, in the language being learned. */
export const PISHI_LINES = Object.values(APP.pishi).map((l) => ({ text: l.fa, tr: l.tr, en: '' }))

/**
 * Every text the app can read aloud, once per voice.
 * Words and readings use the narrator; each lesson sentence and grammar example is said by a cast member
 * in a voice of their gender (sentenceSpeakers.ts), and each dialogue line uses its speaker's voice
 * (the right gender, from speakers.ts), so the same sentence said by a woman and a man are two clips.
 */
export function allSpeech(): SpeechItem[] {
  const out = new Map<string, SpeechItem>()
  const add = (text: string, where: string, extra: Partial<SpeechItem> = {}) => {
    const t = text.trim()
    const voice = extra.voice ?? NARRATOR
    const key = extra.key ?? clipKey(t, voice)
    if (!t || out.has(key)) return
    out.set(key, { text: t, where, ...extra, voice, key })
  }

  if (APP.alphabet) for (const l of LETTERS) {
    add(l.fa, 'Alphabet', { tr: l.name })
    add(l.example.fa, 'Alphabet', { tr: l.example.tr, en: l.example.en })
  }
  if (APP.alphabet) for (const v of VOWELS) {
    if (!v.long) add(v.fa, 'Vowels', { tr: `b${v.tr}` })
    for (const e of v.examples) add(e.fa, 'Vowels', { tr: e.tr, en: e.en })
  }
  if (APP.alphabet) for (const pair of VOWEL_PAIRS) for (const e of pair) add(e.fa, 'Vowels', { tr: e.tr, en: e.en })
  // The homograph game: each vowelled reading and its context sentence.
  if (APP.alphabet) for (const h of HOMOGRAPHS) for (const f of h.forms) {
    add(f.fa, 'Vowels · homographs', { tr: f.tr, en: f.en })
    add(f.context.fa, 'Vowels · homographs', { tr: f.context.tr, en: f.context.en })
  }
  // The "Persian is not Arabic" page.
  if (APP.alphabet) for (const w of [...COGNATES, ...EXTRA_LETTERS.map((l) => l.word), ...NO_GENDER, ...LOANWORDS]) add(w.fa, 'Persian is not Arabic', { tr: w.tr, en: w.en })
  // "Did you know?" words.
  if (APP.alphabet) for (const f of FACTS) add(f.word.fa, 'Did you know?', { tr: f.word.tr, en: f.word.en })
  if (APP.alphabet) for (const i of IDIOMS) {
    add(i.fa, 'Idioms', { tr: i.tr, en: i.meaning.en })
    add(i.example.fa, 'Idioms', { tr: i.example.tr, en: i.example.en })
  }
  // Learn with music: song titles (Aseman's picks in her voice) and their words, and every line of the sung poems.
  if (APP.alphabet) for (const sg of SONGS) {
    add(sg.fa, 'Music · songs', { tr: sg.tr, en: sg.meaning.en, voice: sg.voice })
    for (const w of sg.words ?? []) if (!w.fa.startsWith('-')) add(w.fa, 'Music · songs', { tr: w.tr, en: w.en })
  }
  if (APP.alphabet) for (const pm of POEMS) for (const l of pm.lines) add(l.fa, `Music · ${pm.poet.name}`, { tr: l.tr, en: l.en })
  for (const p of PISHI_LINES) add(p.text, 'Pishi', { tr: p.tr, en: p.en })
  // The cast's corners: Aria's fixes (male voice) and Venus' diary words (female voice).
  if (APP.id === 'persianmeow') {
    for (const m of ARIA_MISTAKES) add(m.right.fa, 'Aria’s mistakes', { tr: m.right.tr, en: m.right.meaning.en, voice: 'm' })
    for (const d of VENUS_DIARY) add(d.word.fa, 'Venus’ diary', { tr: d.word.tr, en: d.word.meaning.en, voice: 'f' })
  }

  const groups = [...LEVELS.map((lv) => ({ label: lv.level, units: lv.units })), ...TRACKS.map((t) => ({ label: t.name, units: t.units }))]
  for (const g of groups) {
    for (const u of g.units) {
      const at = `${g.label} · ${u.title}`
      const by = (p: { fa: string; tr: string }) => { const c = sentenceSpeaker(p, u.id); return c ? ` · ${c.name}` : '' }
      add(u.fa, at, { tr: u.tr })
      for (const w of u.words) add(w.fa, `${at} · words`, { tr: w.tr, en: w.en })
      for (const s of u.sentences) {
        add(s.fa, `${at} · sentences${by(s)}`, { tr: s.tr, en: s.en, voice: sentenceVoice(s, u.id) })
        s.tiles.forEach((t, i) => add(t, `${at} · sentence tiles`, { tr: s.trTiles[i] }))
      }
      for (const e of [...u.grammar.examples, ...(u.grammar2?.examples ?? [])]) add(e.fa, `${at} · grammar${by(e)}`, { tr: e.tr, en: e.en, voice: sentenceVoice(e, u.id) })
      // "Change it" drills: the given sentence and the model answer, in the narrator's voice.
      for (const x of u.grammar.transforms ?? []) for (const p of [x.from, x.to]) add(p.fa, `${at} · change it`, { tr: p.tr, en: p.en })
      const voices = dialogueVoices(u)
      for (const d of u.dialogue ?? []) {
        add(d.fa, `${at} · dialogue · ${d.who}`, { tr: d.tr, en: d.en, voice: voices.get(d.who) })
      }
      // Ta'ârof call and response: each line in its speaker's voice; a wrong reply in the voice of whoever would answer.
      const cv = callVoices(u)
      for (const c of u.calls ?? []) {
        for (const l of [c.call, c.reply]) add(l.fa, `${at} · call and response · ${l.who}`, { tr: l.tr, en: l.en, voice: cv.get(l.who) })
        for (const w of c.wrong) add(w.fa, `${at} · call and response · wrong reply`, { tr: w.tr, en: w.en, voice: cv.get(c.reply.who) })
      }
      for (const p of u.reading?.paragraphs ?? []) add(p.fa, `${at} · reading`, { tr: p.tr, en: p.en })
    }
  }
  // Real-speed listening: every line in its speaker's voice, recorded faster, under its own key (listeningKey),
  // and the key phrases in the narrator's ordinary voice.
  for (const p of LISTENING) {
    const at = `Listening · ${p.level} · ${p.title}`
    const voices = listeningVoices(p)
    for (const l of p.lines) {
      const voice = voices.get(l.who)!
      add(l.fa, `${at} · ${l.who}`, { tr: l.tr, en: l.en, voice, key: listeningKey(l.fa.trim(), voice), rate: LISTENING_RATE })
    }
    for (const ph of p.phrases) add(ph.fa, `${at} · key phrases`, { tr: ph.tr, en: ph.en })
  }
  if (INCLUDE_DICTIONARY_AUDIO && APP.id === 'persianmeow') {
    for (const e of DICTIONARY) {
      add(e.fa, 'Dictionary', { tr: e.tr, en: e.en })
      if (e.ex) add(e.ex.fa, 'Dictionary · examples', { tr: e.ex.tr, en: e.ex.en })
    }
  }
  if (INCLUDE_FEMALE_WORDS) {
    // The female clip reads a word exactly as the narrator's clip does (same Finglish, so the same vowels).
    const female = (text: string, where: string, tr?: string, en?: string) =>
      add(text, `${where} (female voice)`, { tr: out.get(clipKey(text.trim(), NARRATOR))?.tr ?? tr, en, voice: 'f' })
    for (const g of groups) for (const u of g.units) {
      for (const w of u.words) female(w.fa, `${g.label} · ${u.title} · words`, w.tr, w.en)
      for (const s of u.sentences) s.tiles.forEach((t, i) => female(t, `${g.label} · ${u.title} · sentence tiles`, s.trTiles[i]))
    }
    if (INCLUDE_DICTIONARY_AUDIO) for (const e of DICTIONARY) female(e.fa, 'Dictionary', e.tr, e.en)
  }
  return [...out.values()]
}
