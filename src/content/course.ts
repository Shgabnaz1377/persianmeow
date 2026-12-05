import type { Level, Unit, Word } from './types.ts'
import { A1 } from './a1.ts'
import { A2 } from './a2.ts'
import { B1 } from './b1.ts'
import { B2 } from './b2.ts'
import { A1 as IT_A1 } from '../courses/begociao/a1.ts'
import { A2 as IT_A2 } from '../courses/begociao/a2.ts'
import { B1 as IT_B1 } from '../courses/begociao/b1.ts'
import { B2 as IT_B2 } from '../courses/begociao/b2.ts'
import { C1 as IT_C1 } from '../courses/begociao/c1.ts'
import { C2 as IT_C2 } from '../courses/begociao/c2.ts'
import { APP_ID } from '../app.ts'
import { TRACK_UNITS } from './tracks/index.ts'

export interface LevelInfo {
  level: Level
  name: string
  fa: string
  tr: string
  blurb: string
  units: Unit[]
}

const PERSIAN_COURSE: LevelInfo[] = [
  { level: 'A1', name: 'Beginner', fa: 'مبتدی', tr: 'mobtadi', units: A1,
    blurb: 'Greet people, introduce yourself, count, tell the time, describe people, and talk about family, school, food, jobs and hobbies. Learn the key verbs and how spoken Persian differs from written.' },
  { level: 'A2', name: 'Elementary', fa: 'مقدماتی', tr: 'moghaddamâti', units: A2,
    blurb: 'Shop, eat out, travel, cook, make calls and invitations, talk about your day, feelings, the past and your plans, and celebrate Persian festivals.' },
  { level: 'B1', name: 'Intermediate', fa: 'متوسط', tr: 'motavasset', units: B1,
    blurb: 'Give opinions and advice, handle ta\'ârof, interviews, renting and services, tell stories, link ideas with the subjunctive, and speak like Iranians do.' },
  { level: 'B2', name: 'Upper intermediate', fa: 'فوق متوسط', tr: 'fogh-e motavasset', units: B2,
    blurb: 'Argue a point, read the news and formal letters, use idioms and slang, discuss science, money and history, and meet Persian poetry, cinema and dialects.' },
]

/** Bego Ciao: Italian for Persian speakers. `fa`/`tr` hold the Italian level name and its Persian-letter pronunciation. */
const ITALIAN_COURSE: LevelInfo[] = [
  { level: 'A1', name: 'مبتدی', fa: 'Principiante', tr: 'پرینچیپیانته', units: IT_A1,
    blurb: 'سلام و احوال‌پرسی، معرفی خودت، اعداد، خانواده، غذا و برنامهٔ روزانه.' },
  { level: 'A2', name: 'مقدماتی', fa: 'Elementare', tr: 'اِلِمِنتاره', units: IT_A2,
    blurb: 'خرید، پیدا کردن راه، خانه، گذشته، آب‌وهوا و سلامتی.' },
  { level: 'B1', name: 'متوسط', fa: 'Intermedio', tr: 'اینتِرمِدیو', units: IT_B1,
    blurb: 'سفر، کار و تحصیل، بیان نظر، فرهنگ ایتالیا و تعریف کردن ماجرا.' },
  { level: 'B2', name: 'فوق متوسط', fa: 'Intermedio superiore', tr: 'اینتِرمِدیو سوپِریوره', units: IT_B2,
    blurb: 'محیط زیست، زبان رسمی و محاوره، ادبیات، جمله‌های شرطی و خواندن اخبار.' },
  { level: 'C1', name: 'پیشرفته', fa: 'Avanzato', tr: 'آوانتساتو', units: IT_C1,
    blurb: 'نوشتن رسمی و دانشگاهی، مذاکره، حقوق و سیاست، ظرافت‌های نظر دادن و طنز ایتالیایی.' },
  { level: 'C2', name: 'تسلط کامل', fa: 'Padronanza', tr: 'پادرُنانتسا', units: IT_C2,
    blurb: 'دانته و لئوپاردی، زبان اداری و حقوقی، قانون اساسی، بازی با کلمه‌ها و ترجمه میان فارسی و ایتالیایی.' },
]

export const LEVELS: LevelInfo[] = APP_ID === 'begociao' ? ITALIAN_COURSE : PERSIAN_COURSE

// Level units plus the always-open Culture and For-couples tracks (src/content/tracks).
export const ALL_UNITS: Unit[] = [...LEVELS.flatMap((l) => l.units), ...TRACK_UNITS]
export const unitById = new Map(ALL_UNITS.map((u) => [u.id, u]))
export const levelOf = (u: Unit) => LEVELS.find((l) => l.level === u.level)!

export interface WordRef {
  key: string
  word: Word
  unit: Unit
}

/** Every word in the course with a stable key for spaced review: '<unit id>:<persian>'. */
export const ALL_WORDS: WordRef[] = ALL_UNITS.flatMap((unit) =>
  unit.words.map((word) => ({ key: `${unit.id}:${word.fa}`, word, unit })),
)
export const wordByKey = new Map(ALL_WORDS.map((w) => [w.key, w]))

/** 'roleplay' is optional practice after the dialogue: it is never in lessonsOf, so it never decides unit completion. */
export type LessonKind = 'words-1' | 'words-2' | 'grammar' | 'grammar-2' | 'sentences' | 'dialogue' | 'reading' | 'roleplay' | 'calls'

export interface LessonDef {
  kind: LessonKind
  name: string
  key: string
  /**
   * A lesson added after the unit was published (PersianMeow's A1 dialogues, ta'ârof call and response).
   * It is on the path and suggested next, but finishing the unit does not need it, so a unit someone already
   * finished stays finished and nothing after it locks again.
   */
  extra?: boolean
}

export const LESSON_NAMES: Record<LessonKind, string> = {
  'words-1': 'Words 1',
  'words-2': 'Words 2',
  grammar: 'Grammar',
  'grammar-2': 'More grammar',
  sentences: 'Sentences',
  dialogue: 'Dialogue',
  reading: 'Reading',
  calls: 'Call and response',
  roleplay: 'Role-play',
}

/** Bego Ciao units whose dialogue was written after they were published (the first five A1 units had none at launch). */
const BEGO_LATE_DIALOGUES: ReadonlySet<string> = new Set(['a1-greetings', 'a1-me-and-you', 'a1-numbers', 'a1-family', 'a1-daily-life'])

/** Lessons that came after the unit was published (see LessonDef.extra). */
const isExtra = (u: Unit, kind: LessonKind) => kind === 'calls' || kind === 'grammar-2' ||
  (kind === 'dialogue' && u.level === 'A1' && (APP_ID === 'persianmeow' || BEGO_LATE_DIALOGUES.has(u.id)))

export function lessonsOf(u: Unit): LessonDef[] {
  const kinds: LessonKind[] = ['words-1', 'words-2', 'grammar', 'sentences']
  if (u.grammar2) kinds.splice(3, 0, 'grammar-2')
  if (u.dialogue?.length) kinds.push('dialogue')
  if (u.reading) kinds.push('reading')
  if (u.calls?.length) kinds.push('calls')
  return kinds.map((kind) => ({ kind, name: LESSON_NAMES[kind], key: `${u.id}/${kind}`, ...(isExtra(u, kind) ? { extra: true } : {}) }))
}

/** The two halves of a unit's word list. */
export function wordsFor(u: Unit, kind: LessonKind): Word[] {
  const half = Math.ceil(u.words.length / 2)
  if (kind === 'words-1') return u.words.slice(0, half)
  if (kind === 'words-2') return u.words.slice(half)
  return u.words
}
