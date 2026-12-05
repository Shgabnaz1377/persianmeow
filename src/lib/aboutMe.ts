import type { Level } from '@/content/types.ts'
import { APP_ID } from '@/app.ts'
import { BEGO_SLOTS, buildBegoLines } from '@/courses/begociao/aboutMe.ts'
import { gradeDictation, lev, normFa, normFinglish, squashLatin } from './grade.ts'

/**
 * "Talk about yourself": the learner picks their own facts (country, job, family, hobbies…) from words the
 * course teaches, and gets their own short paragraph in written Persian, Finglish, the meaning (English or
 * Italian), and the everyday spoken form. Later levels add sentences: the past and plans at A2, reasons with
 * chon and an opinion at B1, an agar… hypothetical at B2.
 *
 * Sentences are built from templates, so whole lines are not recorded: only the words in them have clips
 * (each piece names its course words by ALL_WORDS key, tests/aboutMe.test.ts checks they exist).
 * Every Persian template and piece is listed for review in the owner's review file.
 *
 * Bego Ciao builds the same kind of paragraph in Italian (src/courses/begociao/aboutMe.ts): there a Line's `fa` is
 * the Italian, `tr` its pronunciation in Persian letters and `en` the Persian meaning. SLOTS and buildLines pick
 * the app's own.
 */

/** A bit of text in every form the builder shows. `sfa`/`str` (spoken) default to the written ones. */
export interface Piece {
  fa: string
  tr: string
  en: string
  it: string
  sfa?: string
  str?: string
  /** Course words (ALL_WORDS keys) in this piece, playable one by one. */
  keys: string[]
}
export interface Option extends Piece {
  id: string
  /** Italian: an infinitive ("leggere"), which takes "mi piace" even in a list. */
  itVerb?: boolean
}

/** One built sentence of the paragraph, in every form. */
export interface Line {
  id: string
  level: Level
  fa: string
  tr: string
  en: string
  it: string
  sfa: string
  str: string
  keys: string[]
  /** The learner's own name is in it (graded around the name). */
  name?: { fa: string; latin: string }
  /** Other written forms accepted when practising (Italian: both genders, until the learner picks one). */
  alts?: string[]
}

/* ---------- Choices (from words the course teaches) ---------- */

interface Country { id: string; fa: string; tr: string; en: string; itFrom: string; itIn: string; key: string }
const C = (id: string, fa: string, tr: string, en: string, itFrom: string, itIn: string): Country =>
  ({ id, fa, tr, en, itFrom, itIn, key: `a1-countries-languages:${fa}` })
export const COUNTRIES: Country[] = [
  C('iran', 'ایران', 'Irân', 'Iran', 'dall’Iran', 'in Iran'),
  C('germany', 'آلمان', 'Âlmân', 'Germany', 'dalla Germania', 'in Germania'),
  C('france', 'فرانسه', 'Farânse', 'France', 'dalla Francia', 'in Francia'),
  C('italy', 'ایتالیا', 'Itâliyâ', 'Italy', 'dall’Italia', 'in Italia'),
  C('england', 'انگلستان', 'Engelestân', 'England', 'dall’Inghilterra', 'in Inghilterra'),
  C('turkey', 'ترکیه', 'Torkiye', 'Turkey', 'dalla Turchia', 'in Turchia'),
  C('america', 'آمریکا', 'Âmrikâ', 'America', 'dall’America', 'in America'),
]
const country = (id: string) => COUNTRIES.find((c) => c.id === id)

const o = (id: string, fa: string, tr: string, en: string, it: string, keys: string[], spoken?: [string, string], itVerb?: boolean): Option =>
  ({ id, fa, tr, en, it, keys, ...(spoken ? { sfa: spoken[0], str: spoken[1] } : {}), ...(itVerb ? { itVerb } : {}) })

export const JOBS: Option[] = [
  o('teacher', 'معلم', 'mo\'allem', 'a teacher', 'sono insegnante', ['a1-jobs:معلم']),
  o('doctor', 'دکتر', 'doktor', 'a doctor', 'sono medico', ['a1-jobs:دکتر']),
  o('nurse', 'پرستار', 'parastâr', 'a nurse', 'faccio l’infermiere/a', ['a1-jobs:پرستار']),
  o('engineer', 'مهندس', 'mohandes', 'an engineer', 'sono ingegnere', ['a1-jobs:مهندس']),
  o('driver', 'راننده', 'rânande', 'a driver', 'faccio l’autista', ['a1-jobs:راننده']),
  o('cook', 'آشپز', 'âshpaz', 'a cook', 'faccio il cuoco / la cuoca', ['a1-jobs:آشپز']),
  o('shop', 'فروشنده', 'forushande', 'a shop assistant', 'faccio il commesso / la commessa', ['a1-jobs:فروشنده']),
  o('office', 'کارمند', 'kârmand', 'an office worker', 'sono impiegato/a', ['a1-jobs:کارمند']),
  o('police', 'پلیس', 'polis', 'a police officer', 'sono poliziotto/a', ['a1-jobs:پلیس']),
  o('student', 'دانشجو', 'dâneshju', 'a university student', 'studio all’università', ['a1-jobs:دانشجو']),
  o('pupil', 'دانش‌آموز', 'dâneshâmuz', 'a pupil', 'vado a scuola', ['a1-school:دانش‌آموز']),
]

export const LANGUAGES: Option[] = [
  o('english', 'انگلیسی', 'engelisi', 'English', 'inglese', ['a1-me-and-you:انگلیسی']),
  o('german', 'آلمانی', 'âlmâni', 'German', 'tedesco', ['a1-countries-languages:آلمانی']),
  o('french', 'فرانسوی', 'farânsavi', 'French', 'francese', ['a1-countries-languages:فرانسوی']),
  // The course teaches Italy (ایتالیا); the language adds the usual -yi.
  o('italian', 'ایتالیایی', 'itâliyâyi', 'Italian', 'italiano', ['a1-countries-languages:ایتالیا']),
  o('turkish', 'ترکی', 'torki', 'Turkish', 'turco', ['b2-regions-dialects:ترکی']),
  o('kurdish', 'کردی', 'kordi', 'Kurdish', 'curdo', ['b2-regions-dialects:کردی']),
]

export const HOBBIES: Option[] = [
  o('football', 'فوتبال', 'futbâl', 'football', 'il calcio', ['a1-games-hobbies:فوتبال']),
  o('swimming', 'شنا', 'shenâ', 'swimming', 'nuotare', ['a2-free-time:شنا'], undefined, true),
  o('reading', 'کتاب خواندن', 'ketâb khândan', 'reading', 'leggere', ['a2-free-time:کتاب خواندن'], ['کتاب خوندن', 'ketâb khundan'], true),
  o('music', 'موسیقی', 'musighi', 'music', 'la musica', ['a1-games-hobbies:موسیقی']),
  o('hiking', 'کوه‌نوردی', 'kuhnavardi', 'hiking', 'fare escursioni in montagna', ['a2-free-time:کوه‌نوردی'], undefined, true),
  o('painting', 'نقاشی', 'naghghâshi', 'painting', 'dipingere', ['a1-games-hobbies:نقاشی'], undefined, true),
  o('sport', 'ورزش', 'varzesh', 'sport', 'lo sport', ['a1-games-hobbies:ورزش']),
  o('films', 'فیلم دیدن', 'film didan', 'watching films', 'guardare film', ['a1-games-hobbies:فیلم', 'a1-verb-conjugation:دیدن'], undefined, true),
  o('guitar', 'گیتار زدن', 'gitâr zadan', 'playing the guitar', 'suonare la chitarra', ['a1-games-hobbies:گیتار'], undefined, true),
  o('backgammon', 'تخته‌نرد', 'takhte-nard', 'backgammon', 'il backgammon', ['a1-games-hobbies:تخته‌نرد']),
  o('walking', 'پیاده‌روی', 'piâderavi', 'walking', 'camminare', ['b1-advice-health:پیاده‌روی'], undefined, true),
]

export const MARRIED: Option[] = [
  o('yes', 'من ازدواج کرده‌ام.', 'man ezdevâj karde-am.', 'I\'m married.', 'Sono sposato/a.', ['b1-relationships:ازدواج کردن'], ['من ازدواج کردم.', 'man ezdevâj kardam.']),
  o('no', 'من هنوز ازدواج نکرده‌ام.', 'man hanuz ezdevâj nakarde-am.', 'I\'m not married yet.', 'Non sono ancora sposato/a.', ['b1-relationships:ازدواج کردن'], ['من هنوز ازدواج نکردم.', 'man hanuz ezdevâj nakardam.']),
]

/** Numbers 1–4 for children, brothers and sisters. */
const NUM: Record<number, { fa: string; tr: string; en: string; key: string }> = {
  1: { fa: 'یک', tr: 'yek', en: 'one', key: 'a1-numbers:یک' },
  2: { fa: 'دو', tr: 'do', en: 'two', key: 'a1-numbers:دو' },
  3: { fa: 'سه', tr: 'se', en: 'three', key: 'a1-numbers:سه' },
  4: { fa: 'چهار', tr: 'chahâr', en: 'four', key: 'a1-numbers:چهار' },
}
const IT_NUM: Record<number, string> = { 2: 'due', 3: 'tre', 4: 'quattro' }
export const COUNTS = ['0', '1', '2', '3', '4']

export const YESTERDAY: Option[] = [
  o('film', 'یک فیلم دیدم', 'yek film didam', 'watched a film', 'ho visto un film', ['a2-past:فیلم', 'a2-past:دیدن'], ['یه فیلم دیدم', 'ye film didam']),
  o('dinner', 'با دوستانم شام خوردم', 'bâ dustânam shâm khordam', 'had dinner with friends', 'ho cenato con gli amici', ['a1-plurals:دوستان', 'a2-connectors:شام', 'a2-past:خوردن'], ['با دوستام شام خوردم', 'bâ dustâm shâm khordam']),
  o('football', 'فوتبال بازی کردم', 'futbâl bâzi kardam', 'played football', 'ho giocato a calcio', ['a1-games-hobbies:فوتبال', 'a1-games-hobbies:بازی کردن']),
  o('reading', 'کتاب خواندم', 'ketâb khândam', 'read a book', 'ho letto un libro', ['a2-free-time:کتاب خواندن'], ['کتاب خوندم', 'ketâb khundam']),
  o('grandma', 'به خانه‌ی مادربزرگم رفتم', 'be khâne-ye mâdarbozorgam raftam', 'went to my grandmother\'s', 'sono andato/a da mia nonna', ['a1-family:مادربزرگ', 'a2-past:رفتن', 'a2-home:خانه'], ['رفتم خونه‌ی مادربزرگم', 'raftam khune-ye mâdarbozorgam']),
  o('swim', 'شنا کردم', 'shenâ kardam', 'went swimming', 'ho nuotato', ['a2-free-time:شنا']),
  o('work', 'کار کردم', 'kâr kardam', 'worked', 'ho lavorato', ['a1-daily-life:کار']),
  o('sleep', 'خیلی خوابیدم', 'kheyli khâbidam', 'slept a lot', 'ho dormito tanto', ['a1-greetings:خیلی', 'a2-past:خوابیدن']),
  o('shopping', 'خرید کردم', 'kharid kardam', 'went shopping', 'ho fatto acquisti', ['a2-past:خریدن']),
  o('practise', 'فارسی تمرین کردم', 'fârsi tamrin kardam', 'practised Persian', 'ho fatto pratica di persiano', ['a1-countries-languages:فارسی', 'b1-purpose:تمرین کردن']),
]

export const WEEKEND: Option[] = [
  o('hike', 'به کوه‌نوردی بروم', 'be kuhnavardi beravam', 'go hiking', 'fare un’escursione in montagna', ['a2-free-time:کوه‌نوردی'], ['برم کوه‌نوردی', 'beram kuhnavardi']),
  o('film', 'فیلم ببینم', 'film bebinam', 'watch a film', 'guardare un film', ['a2-past:فیلم', 'a2-past:دیدن']),
  o('family', 'با خانواده‌ام وقت بگذرانم', 'bâ khânevâde-am vaght begozarânam', 'spend time with my family', 'passare del tempo con la mia famiglia', ['a1-family:خانواده', 'a2-invitations:وقت'], ['با خانواده‌م وقت بگذرونم', 'bâ khânevâdam vaght begzarunam']),
  o('football', 'فوتبال بازی کنم', 'futbâl bâzi konam', 'play football', 'giocare a calcio', ['a1-games-hobbies:فوتبال', 'a1-games-hobbies:بازی کردن']),
  o('grandma', 'به خانه‌ی مادربزرگم بروم', 'be khâne-ye mâdarbozorgam beravam', 'go to my grandmother\'s', 'andare da mia nonna', ['a1-family:مادربزرگ', 'a2-past:رفتن', 'a2-home:خانه'], ['برم خونه‌ی مادربزرگم', 'beram khune-ye mâdarbozorgam']),
  o('trip', 'سفر کنم', 'safar konam', 'go on a trip', 'fare un viaggio', ['a2-future:سفر'], ['برم سفر', 'beram safar']),
  o('practise', 'فارسی تمرین کنم', 'fârsi tamrin konam', 'practise Persian', 'fare pratica di persiano', ['a1-countries-languages:فارسی', 'b1-purpose:تمرین کردن']),
  o('swim', 'شنا کنم', 'shenâ konam', 'go swimming', 'andare a nuotare', ['a2-free-time:شنا'], ['برم شنا', 'beram shenâ']),
  o('sleep', 'خیلی بخوابم', 'kheyli bekhâbam', 'sleep a lot', 'dormire tanto', ['a1-greetings:خیلی', 'a2-past:خوابیدن']),
  o('dinner', 'با دوستانم شام بخورم', 'bâ dustânam shâm bokhoram', 'have dinner with friends', 'cenare con gli amici', ['a1-plurals:دوستان', 'a2-connectors:شام', 'a2-past:خوردن'], ['با دوستام شام بخورم', 'bâ dustâm shâm bokhoram']),
]

export const WHY: Option[] = [
  o('family', 'خانواده‌ام ایرانی هستند', 'khânevâde-am irâni hastand', 'my family is Iranian', 'la mia famiglia è iraniana', ['a1-family:خانواده', 'a1-me-and-you:ایرانی'], ['خانواده‌م ایرانی‌ان', 'khânevâdam irâni-an']),
  o('husband', 'شوهرم ایرانی است', 'showharam irâni ast', 'my husband is Iranian', 'mio marito è iraniano', ['a1-family:شوهر', 'a1-me-and-you:ایرانی'], ['شوهرم ایرانیه', 'showharam irâniye']),
  o('wife', 'زنم ایرانی است', 'zanam irâni ast', 'my wife is Iranian', 'mia moglie è iraniana', ['a1-family:زن', 'a1-me-and-you:ایرانی'], ['زنم ایرانیه', 'zanam irâniye']),
  o('friends', 'چند دوست ایرانی دارم', 'chand dust-e irâni dâram', 'I have some Iranian friends', 'ho degli amici iraniani', ['a1-plurals:دوست', 'a1-me-and-you:ایرانی'], ['چند تا دوست ایرانی دارم', 'chand tâ dust-e irâni dâram']),
  o('travel', 'می‌خواهم به ایران سفر کنم', 'mikhâham be Irân safar konam', 'I want to travel to Iran', 'voglio fare un viaggio in Iran', ['a1-countries-languages:ایران', 'a2-future:سفر'], ['می‌خوام برم ایران', 'mikhâm beram Irân']),
  o('poetry', 'شعر فارسی را دوست دارم', 'she\'r-e fârsi râ dust dâram', 'I love Persian poetry', 'amo la poesia persiana', ['b2-literature:شعر', 'a1-countries-languages:فارسی'], ['شعر فارسی رو دوست دارم', 'she\'r-e fârsi ro dust dâram']),
  o('music', 'موسیقی ایرانی را دوست دارم', 'musighi-ye irâni râ dust dâram', 'I love Iranian music', 'amo la musica iraniana', ['a1-games-hobbies:موسیقی', 'a1-me-and-you:ایرانی'], ['موسیقی ایرانی رو دوست دارم', 'musighi-ye irâni ro dust dâram']),
  o('food', 'غذای ایرانی را دوست دارم', 'ghazâ-ye irâni râ dust dâram', 'I love Iranian food', 'amo la cucina iraniana', ['a1-food:غذا', 'a1-me-and-you:ایرانی'], ['غذای ایرانی رو دوست دارم', 'ghazâ-ye irâni ro dust dâram']),
  o('work', 'برای کارم لازم است', 'barâ-ye kâram lâzem ast', 'I need it for my work', 'mi serve per il lavoro', ['a1-daily-life:کار', 'b2-modal-nuance:لازم'], ['برای کارم لازمه', 'barâ-ye kâram lâzeme']),
  o('hafez', 'می‌خواهم حافظ را بخوانم', 'mikhâham Hâfez râ bekhânam', 'I want to read Hafez', 'voglio leggere Hafez', ['culture-yalda:حافظ'], ['می‌خوام حافظو بخونم', 'mikhâm Hâfezo bekhunam']),
]

export const OPINIONS: Option[] = [
  o('beautiful', 'فارسی زبان قشنگی است', 'fârsi zabân-e ghashangi ast', 'Persian is a beautiful language', 'il persiano è una lingua bellissima', ['a1-countries-languages:فارسی', 'a1-countries-languages:زبان'], ['فارسی زبون قشنگیه', 'fârsi zabun-e ghashangiye']),
  o('not-hard', 'یاد گرفتن فارسی آن‌قدرها هم سخت نیست', 'yâd gereftan-e fârsi ânghadrhâ ham sakht nist', 'learning Persian isn\'t that hard', 'imparare il persiano non è poi così difficile', ['a2-school-memories:یاد گرفتن', 'a1-countries-languages:فارسی'], ['یاد گرفتن فارسی اون‌قدرا هم سخت نیست', 'yâd gereftan-e fârsi unghadrâ ham sakht nist']),
  o('food', 'غذای ایرانی خیلی خوشمزه است', 'ghazâ-ye irâni kheyli khoshmaze ast', 'Iranian food is really delicious', 'la cucina iraniana è buonissima', ['a1-food:غذا', 'a2-restaurant:خوشمزه'], ['غذای ایرانی خیلی خوشمزه‌ست', 'ghazâ-ye irâni kheyli khoshmazast']),
  o('sport', 'ورزش برای سلامتی خیلی مهم است', 'varzesh barâ-ye salâmati kheyli mohem ast', 'exercise is very important for your health', 'lo sport è molto importante per la salute', ['b1-advice-health:ورزش'], ['ورزش برای سلامتی خیلی مهمه', 'varzesh barâ-ye salâmati kheyli mohemme']),
  o('films', 'فیلم دیدن بهترین راه برای یاد گرفتن زبان است', 'film didan behtarin râh barâ-ye yâd gereftan-e zabân ast', 'watching films is the best way to learn a language', 'guardare film è il modo migliore per imparare una lingua', ['a1-games-hobbies:فیلم', 'a2-school-memories:یاد گرفتن', 'a1-countries-languages:زبان'], ['فیلم دیدن بهترین راه برای یاد گرفتن زبونه', 'film didan behtarin râh barâ-ye yâd gereftan-e zabune']),
]

export const IF_COND: Option[] = [
  o('time', 'وقت بیشتری داشتم', 'vaght-e bishtari dâshtam', 'had more time', 'avessi più tempo', ['a2-invitations:وقت']),
  o('money', 'پول زیادی داشتم', 'pul-e ziyâdi dâshtam', 'had a lot of money', 'avessi tanti soldi', ['a1-pronouns-possessive:پول'], ['کلی پول داشتم', 'kolli pul dâshtam']),
  o('iran', 'در ایران زندگی می‌کردم', 'dar Irân zendegi mikardam', 'lived in Iran', 'vivessi in Iran', ['a1-countries-languages:ایران'], ['تو ایران زندگی می‌کردم', 'tu Irân zendegi mikardam']),
  o('fluent', 'فارسی را خوب بلد بودم', 'fârsi râ khub balad budam', 'knew Persian well', 'sapessi bene il persiano', ['a1-countries-languages:فارسی', 'a2-adverbs:خوب'], ['فارسی رو خوب بلد بودم', 'fârsi ro khub balad budam']),
]

export const IF_RESULT: Option[] = [
  o('talk', 'هر روز با ایرانی‌ها فارسی حرف می‌زدم', 'har ruz bâ irânihâ fârsi harf mizadam', 'speak Persian with Iranians every day', 'parlerei persiano con gli iraniani ogni giorno', ['a1-me-and-you:ایرانی', 'a2-adverbs:حرف زدن'], ['هر روز با ایرانیا فارسی حرف می‌زدم', 'har ruz bâ irâniyâ fârsi harf mizadam']),
  o('travel', 'به همه‌ی شهرهای ایران سفر می‌کردم', 'be hame-ye shahrhâ-ye Irân safar mikardam', 'travel to every city in Iran', 'viaggerei in tutte le città dell’Iran', ['a2-future:سفر', 'a1-countries-languages:ایران'], ['به همه‌ی شهرای ایران سفر می‌کردم', 'be hame-ye shahrâ-ye Irân safar mikardam']),
  o('house', 'یک خانه‌ی کوچک کنار دریا می‌خریدم', 'yek khâne-ye kuchak kenâr-e daryâ mikharidam', 'buy a little house by the sea', 'comprerei una casetta al mare', ['a2-home:خانه', 'a2-past:خریدن'], ['یه خونه‌ی کوچیک کنار دریا می‌خریدم', 'ye khune-ye kuchik kenâr-e daryâ mikharidam']),
  o('hafez', 'دیوان حافظ را از اول تا آخر می‌خواندم', 'divân-e Hâfez râ az avval tâ âkhar mikhândam', 'read all of Hafez from start to finish', 'leggerei tutto Hafez dall’inizio alla fine', ['b2-literature:دیوان', 'culture-yalda:حافظ'], ['دیوان حافظو از اول تا آخر می‌خوندم', 'divân-e Hâfezo az avval tâ âkhar mikhundam']),
  o('family', 'بیشتر با خانواده‌ام وقت می‌گذراندم', 'bishtar bâ khânevâde-am vaght migozarândam', 'spend more time with my family', 'passerei più tempo con la mia famiglia', ['a1-family:خانواده', 'a2-invitations:وقت'], ['بیشتر با خانواده‌م وقت می‌گذروندم', 'bishtar bâ khânevâdam vaght migzarundam']),
]

/* ---------- Slots: what the learner chooses ---------- */

export type SlotKind = 'one' | 'many' | 'count'
export interface Slot {
  id: string
  level: Level
  kind: SlotKind
  options: Option[]
}
const countryOptions = (en: 'from' | 'in'): Option[] =>
  COUNTRIES.map((c) => ({ id: c.id, fa: c.fa, tr: c.tr, en: c.en, it: en === 'from' ? c.itFrom : c.itIn, keys: [c.key] }))
const countOptions = (): Option[] => COUNTS.map((n) => ({ id: n, fa: n, tr: n, en: n, it: n, keys: [] }))

/** Most a "many" slot takes (two keeps every sentence short). */
export const MAX_MANY = 2

const PERSIAN_SLOTS: Slot[] = [
  { id: 'from', level: 'A1', kind: 'one', options: countryOptions('from') },
  { id: 'live', level: 'A1', kind: 'one', options: countryOptions('in') },
  { id: 'job', level: 'A1', kind: 'one', options: JOBS },
  { id: 'married', level: 'A1', kind: 'one', options: MARRIED },
  { id: 'kids', level: 'A1', kind: 'count', options: countOptions() },
  { id: 'brothers', level: 'A1', kind: 'count', options: countOptions().slice(0, 4) },
  { id: 'sisters', level: 'A1', kind: 'count', options: countOptions().slice(0, 4) },
  { id: 'languages', level: 'A1', kind: 'many', options: LANGUAGES },
  { id: 'hobbies', level: 'A1', kind: 'many', options: HOBBIES },
  { id: 'yesterday', level: 'A2', kind: 'many', options: YESTERDAY },
  { id: 'weekend', level: 'A2', kind: 'many', options: WEEKEND },
  { id: 'why', level: 'B1', kind: 'one', options: WHY },
  { id: 'opinion', level: 'B1', kind: 'one', options: OPINIONS },
  { id: 'ifCond', level: 'B2', kind: 'one', options: IF_COND },
  { id: 'ifResult', level: 'B2', kind: 'one', options: IF_RESULT },
]
/** What this app's learner chooses: PersianMeow's slots, or Bego Ciao's (the same ids, plus `gender`). */
export const SLOTS: Slot[] = APP_ID === 'begociao' ? BEGO_SLOTS : PERSIAN_SLOTS
export const slotById = new Map(SLOTS.map((s) => [s.id, s]))

/* ---------- Saved choices ---------- */

export interface AboutMe {
  /** When the choices last changed (ms), so the newer copy wins when two devices sync. 0 = never. */
  at: number
  /** The learner's name as they write it, and optionally in Persian letters. */
  name: string
  nameFa: string
  /** Chosen option ids per slot. */
  picks: Record<string, string[]>
}
export const NAME_MAX = 30
export const freshAboutMe = (): AboutMe => ({ at: 0, name: '', nameFa: '', picks: {} })

const str = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : '')

/** Saved choices made safe: unknown slots and options dropped, lists trimmed to what the slot takes. */
export function cleanAboutMe(raw: unknown): AboutMe {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return freshAboutMe()
  const r = raw as Record<string, unknown>
  const picks: Record<string, string[]> = {}
  if (r.picks && typeof r.picks === 'object' && !Array.isArray(r.picks)) {
    for (const [id, v] of Object.entries(r.picks as Record<string, unknown>)) {
      const slot = slotById.get(id)
      if (!slot || !Array.isArray(v)) continue
      const ok = [...new Set(v.filter((x): x is string => typeof x === 'string' && slot.options.some((op) => op.id === x)))]
      const kept = ok.slice(0, slot.kind === 'many' ? MAX_MANY : 1)
      if (kept.length) picks[id] = kept
    }
  }
  const at = typeof r.at === 'number' && Number.isFinite(r.at) && r.at > 0 ? Math.floor(r.at) : 0
  return { at, name: str(r.name, NAME_MAX), nameFa: str(r.nameFa, NAME_MAX), picks }
}

/** Two devices' choices: the copy changed last wins as a whole (they belong together). */
export function mergeAboutMe(a: unknown, b: unknown): AboutMe {
  const x = cleanAboutMe(a)
  const y = cleanAboutMe(b)
  return y.at > x.at ? y : x
}

/* ---------- Building the paragraph ---------- */

const LEVEL_ORDER: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export const levelIndex = (l: Level) => LEVEL_ORDER.indexOf(l)
/** Is a sentence of this level open to a learner who has reached `reached`? */
export const lineOpen = (level: Level, reached: Level) => levelIndex(level) <= levelIndex(reached)

const lastChar = (s: string) => s.trim().slice(-1)
/**
 * "I am" as the spoken ending -am on a word: آلمانم, ایتالیام, دانشجوام, راننده‌ام, ایرانی‌ام.
 * Returns the Persian and the Finglish.
 */
export function withAm(fa: string, tr: string): [string, string] {
  const c = lastChar(fa)
  const vowelTr = /[aâeiou]$/i.test(tr)
  if (c === 'ا') return [fa + 'م', tr + 'm']
  if (c === 'و') return [fa + 'ام', tr + '-am']
  if (c === 'ه' || c === 'ی') return [fa + '‌ام', tr + '-am']
  return [fa + 'م', vowelTr ? tr + '-am' : tr + 'am']
}
/** "is" as the spoken ending on a name: ساراست, علیه, فاطمه‌ست, مریمه. */
export function withIs(fa: string, latin: string): [string, string] {
  const c = lastChar(fa)
  if (c === 'ا' || c === 'و') return [fa + 'ست', latin + '-st']
  if (c === 'ه') return [fa + '‌ست', latin + '-st']
  if (c === 'ی') return [fa + 'ه', latin + '-ye']
  return [fa + 'ه', latin + '-e']
}

const sp = (p: Piece): [string, string] => [p.sfa ?? p.fa, p.str ?? p.tr]
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
/** A list of one or two pieces joined with "and" in every form (written Finglish va, spoken o). */
function joined(ps: Piece[]): Required<Omit<Piece, 'keys'>> & { keys: string[] } {
  const j = (f: (p: Piece) => string, and: string) => ps.map(f).join(and)
  return {
    fa: j((p) => p.fa, ' و '), tr: j((p) => p.tr, ' va '), en: j((p) => p.en, ' and '), it: j((p) => p.it, ' e '),
    sfa: j((p) => sp(p)[0], ' و '), str: j((p) => sp(p)[1], ' o '), keys: ps.flatMap((p) => p.keys),
  }
}
function picked(me: AboutMe, slot: string): Option[] {
  const s = slotById.get(slot)
  if (!s) return []
  return (me.picks[slot] ?? []).map((id) => s.options.find((op) => op.id === id)).filter((x): x is Option => !!x)
}
const one = (me: AboutMe, slot: string) => picked(me, slot)[0]
const countOf = (me: AboutMe, slot: string) => {
  const v = me.picks[slot]?.[0]
  return v === undefined ? null : Number(v)
}

function nameLine(me: AboutMe): Line | null {
  const latin = me.name
  if (!latin && !me.nameFa) return null
  const shown = me.nameFa || latin
  const roman = latin || me.nameFa
  const [isFa, isTr] = withIs(me.nameFa, roman)
  return {
    id: 'name', level: 'A1',
    fa: `سلام! اسم من ${shown} است.`, tr: `salâm! esm-e man ${roman} ast.`,
    en: `Hi! My name is ${roman}.`, it: `Ciao! Mi chiamo ${roman}.`,
    // The spoken "esmam Sârâ-st" needs the name in Persian letters to add the ending; without them, "I'm …".
    sfa: me.nameFa ? `سلام! اسمم ${isFa}.` : `سلام! من ${latin} هستم.`,
    str: me.nameFa ? `salâm! esmam ${isTr}.` : `salâm! man ${latin} hastam.`,
    keys: ['a1-greetings:سلام', 'a1-me-and-you:اسم'],
    name: { fa: me.nameFa, latin },
  }
}

function familyCount(n: number, noun: { fa: string; tr: string; en: [string, string]; it: [string, string]; key: string }) {
  const num = NUM[n]
  return {
    fa: `${num.fa} ${noun.fa}`, tr: `${num.tr} ${noun.tr}`,
    en: `${num.en} ${n === 1 ? noun.en[0] : noun.en[1]}`,
    it: n === 1 ? noun.it[0] : `${IT_NUM[n]} ${noun.it[1]}`,
    sfa: n === 1 ? `یه ${noun.fa}` : `${num.fa} تا ${noun.fa}`,
    str: n === 1 ? `ye ${noun.tr}` : `${num.tr} tâ ${noun.tr}`,
    keys: [num.key, noun.key],
  }
}
const BROTHER = { fa: 'برادر', tr: 'barâdar', en: ['brother', 'brothers'] as [string, string], it: ['un fratello', 'fratelli'] as [string, string], key: 'a1-family:برادر' }
const SISTER = { fa: 'خواهر', tr: 'khâhar', en: ['sister', 'sisters'] as [string, string], it: ['una sorella', 'sorelle'] as [string, string], key: 'a1-family:خواهر' }

/** Every sentence the choices make, in paragraph order (locked levels included; see lineOpen). */
export const buildLines = (me: AboutMe): Line[] => (APP_ID === 'begociao' ? buildBegoLines(me) : buildPersianLines(me))

function buildPersianLines(me: AboutMe): Line[] {
  const out: Line[] = []
  const add = (l: Line | null | undefined) => { if (l) out.push(l) }
  add(nameLine(me))

  const from = country(me.picks.from?.[0] ?? '')
  if (from) {
    const [aFa, aTr] = withAm(from.fa, from.tr)
    add({
      id: 'from', level: 'A1', fa: `من اهل ${from.fa} هستم.`, tr: `man ahl-e ${from.tr} hastam.`, en: `I'm from ${from.en}.`, it: `Vengo ${from.itFrom}.`,
      sfa: `من اهل ${aFa}.`, str: `man ahl-e ${aTr}.`, keys: ['a1-me-and-you:اهل', from.key],
    })
  }
  const live = country(me.picks.live?.[0] ?? '')
  if (live) {
    add({
      id: 'live', level: 'A1', fa: `من در ${live.fa} زندگی می‌کنم.`, tr: `man dar ${live.tr} zendegi mikonam.`, en: `I live in ${live.en}.`, it: `Vivo ${live.itIn}.`,
      sfa: `من تو ${live.fa} زندگی می‌کنم.`, str: `man tu ${live.tr} zendegi mikonam.`, keys: [live.key],
    })
  }
  const job = one(me, 'job')
  if (job) {
    const [aFa, aTr] = withAm(job.fa, job.tr)
    add({
      id: 'job', level: 'A1', fa: `من ${job.fa} هستم.`, tr: `man ${job.tr} hastam.`, en: `I'm ${job.en}.`, it: `${cap(job.it)}.`,
      sfa: `من ${aFa}.`, str: `man ${aTr}.`, keys: job.keys,
    })
  }
  const married = one(me, 'married')
  if (married) add({ id: 'married', level: 'A1', fa: married.fa, tr: married.tr, en: married.en, it: married.it, sfa: sp(married)[0], str: sp(married)[1], keys: married.keys })

  const kids = countOf(me, 'kids')
  if (kids === 0) {
    add({ id: 'kids', level: 'A1', fa: 'من بچه ندارم.', tr: 'man bachche nadâram.', en: 'I don\'t have children.', it: 'Non ho figli.', sfa: 'بچه ندارم.', str: 'bachche nadâram.', keys: ['a1-family:بچه'] })
  } else if (kids) {
    const k = familyCount(kids, { fa: 'بچه', tr: 'bachche', en: ['child', 'children'], it: ['un figlio / una figlia', 'figli'], key: 'a1-family:بچه' })
    add({ id: 'kids', level: 'A1', fa: `من ${k.fa} دارم.`, tr: `man ${k.tr} dâram.`, en: `I have ${k.en}.`, it: `Ho ${k.it}.`, sfa: `${k.sfa} دارم.`, str: `${k.str} dâram.`, keys: k.keys })
  }

  const b = countOf(me, 'brothers')
  const s = countOf(me, 'sisters')
  if (b === 0 && s === 0) {
    add({
      id: 'siblings', level: 'A1', fa: 'من خواهر و برادر ندارم.', tr: 'man khâhar va barâdar nadâram.', en: 'I don\'t have any brothers or sisters.', it: 'Non ho fratelli né sorelle.',
      sfa: 'خواهر و برادر ندارم.', str: 'khâhar o barâdar nadâram.', keys: ['a1-family:خواهر', 'a1-family:برادر'],
    })
  } else if (b || s) {
    const parts = [b ? familyCount(b, BROTHER) : null, s ? familyCount(s, SISTER) : null].filter((x) => !!x)
    const j = joined(parts)
    add({ id: 'siblings', level: 'A1', fa: `من ${j.fa} دارم.`, tr: `man ${j.tr} dâram.`, en: `I have ${j.en}.`, it: `Ho ${j.it}.`, sfa: `${j.sfa} دارم.`, str: `${j.str} dâram.`, keys: j.keys })
  }

  const langs = picked(me, 'languages')
  if (langs.length) {
    const j = joined(langs)
    add({ id: 'languages', level: 'A1', fa: `من ${j.fa} حرف می‌زنم.`, tr: `man ${j.tr} harf mizanam.`, en: `I speak ${j.en}.`, it: `Parlo ${j.it}.`, sfa: `من ${j.sfa} حرف می‌زنم.`, str: `man ${j.str} harf mizanam.`, keys: [...j.keys, 'a2-adverbs:حرف زدن'] })
  }
  // Always there once the paragraph has begun: the spoken form is a course sentence with its own recording.
  if (out.length) {
    add({
      id: 'persian', level: 'A1', fa: 'کمی فارسی می‌دانم.', tr: 'kami fârsi midânam.', en: 'I know a little Persian.', it: 'So un po’ di persiano.',
      sfa: 'یه کم فارسی بلدم.', str: 'ye kam fârsi baladam.', keys: ['a1-countries-languages:فارسی'],
    })
  }

  const hobbies = picked(me, 'hobbies')
  if (hobbies.length) {
    const j = joined(hobbies)
    const plural = hobbies.length > 1 && !hobbies.some((h) => h.itVerb)
    add({
      id: 'hobbies', level: 'A1', fa: `من ${j.fa} را دوست دارم.`, tr: `man ${j.tr} râ dust dâram.`, en: `I like ${j.en}.`, it: `${plural ? 'Mi piacciono' : 'Mi piace'} ${j.it}.`,
      sfa: `من ${j.sfa} رو دوست دارم.`, str: `man ${j.str} ro dust dâram.`, keys: [...j.keys, 'a1-games-hobbies:دوست داشتن'],
    })
  }

  const yesterday = picked(me, 'yesterday')
  if (yesterday.length) {
    const j = joined(yesterday)
    add({ id: 'yesterday', level: 'A2', fa: `دیروز ${j.fa}.`, tr: `diruz ${j.tr}.`, en: `Yesterday I ${j.en}.`, it: `Ieri ${j.it}.`, sfa: `دیروز ${j.sfa}.`, str: `diruz ${j.str}.`, keys: ['a2-past:دیروز', ...j.keys] })
  }
  const weekend = picked(me, 'weekend')
  if (weekend.length) {
    const j = joined(weekend)
    add({
      id: 'weekend', level: 'A2', fa: `آخر هفته می‌خواهم ${j.fa}.`, tr: `âkhar-e hafte mikhâham ${j.tr}.`, en: `At the weekend I want to ${j.en}.`, it: `Nel fine settimana voglio ${j.it}.`,
      sfa: `آخر هفته می‌خوام ${j.sfa}.`, str: `âkhar-e hafte mikhâm ${j.str}.`, keys: ['a2-past:آخر هفته', ...j.keys],
    })
  }

  const why = one(me, 'why')
  if (why) {
    const [wFa, wTr] = sp(why)
    add({
      id: 'why', level: 'B1', fa: `فارسی یاد می‌گیرم چون ${why.fa}.`, tr: `fârsi yâd migiram chon ${why.tr}.`, en: `I'm learning Persian because ${why.en}.`, it: `Studio persiano perché ${why.it}.`,
      sfa: `فارسی یاد می‌گیرم چون ${wFa}.`, str: `fârsi yâd migiram chon ${wTr}.`, keys: ['a2-school-memories:یاد گرفتن', 'a2-feelings:چون', ...why.keys],
    })
  }
  const opinion = one(me, 'opinion')
  if (opinion) {
    const [oFa, oTr] = sp(opinion)
    add({
      id: 'opinion', level: 'B1', fa: `به نظر من، ${opinion.fa}.`, tr: `be nazar-e man, ${opinion.tr}.`, en: `In my opinion, ${opinion.en}.`, it: `Secondo me, ${opinion.it}.`,
      sfa: `به نظرم ${oFa}.`, str: `be nazaram ${oTr}.`, keys: ['b1-opinions:نظر', ...opinion.keys],
    })
  }
  const cond = one(me, 'ifCond')
  const result = one(me, 'ifResult')
  if (cond && result) {
    const [cFa, cTr] = sp(cond)
    const [rFa, rTr] = sp(result)
    add({
      id: 'if', level: 'B2', fa: `اگر ${cond.fa}، ${result.fa}.`, tr: `agar ${cond.tr}, ${result.tr}.`, en: `If I ${cond.en}, I would ${result.en}.`, it: `Se ${cond.it}, ${result.it}.`,
      sfa: `اگه ${cFa}، ${rFa}.`, str: `age ${cTr}, ${rTr}.`, keys: ['b2-conditionals:اگر', ...cond.keys, ...result.keys],
    })
  }
  return out
}

/** The sentences a learner who has reached `reached` can see and practise. */
export const openLines = (me: AboutMe, reached: Level) => buildLines(me).filter((l) => lineOpen(l.level, reached))

/** The meaning of a line in the learner's language. */
export const meaningOf = (l: Line, lang: string) => (lang === 'it' ? l.it : l.en)

/* ---------- Saying it back ---------- */

const ARABIC = /\p{Script=Arabic}/u
const squash = (s: string) => normFa(s).replace(/\s+/g, '')
const slack = (n: number) => (n >= 12 ? Math.max(2, Math.floor(n / 6)) : n >= 4 ? 1 : 0)
const near = (a: string, b: string) => a === b || lev(a, b) <= slack(b.length)

/**
 * Around the learner's name the answer may hold any spelling of it (Latin, Persian letters, as the speech
 * recogniser wrote it): compare the parts before and after the name, and accept anything in between.
 */
function aroundName(answer: string, target: string, name: string, norm: (s: string) => string): boolean {
  const i = target.indexOf(name)
  if (!name || i < 0) return near(norm(answer), norm(target))
  const pre = norm(target.slice(0, i))
  const post = norm(target.slice(i + name.length))
  const a = norm(answer)
  if (a.length < pre.length + post.length) return false
  return near(a.slice(0, pre.length), pre) && near(a.slice(a.length - post.length), post)
}

/** Italian (Bego Ciao): the written line or one of its other forms, case, accents and punctuation ignored. */
function gradeItalian(answer: string, l: Line): boolean {
  const tries = String(answer ?? '').split('\n').filter((a) => a.trim())
  return tries.some((a) => [l.fa, ...(l.alts ?? [])].some((target) => (l.name
    ? aroundName(a, target, l.name.latin || l.name.fa, squashLatin)
    : near(squashLatin(a), squashLatin(target)))))
}

/** A typed answer: Persian script or Finglish, written or spoken form (in Bego Ciao: the Italian). */
export function gradeTypedLine(answer: string, l: Line): boolean {
  if (!String(answer ?? '').trim()) return false
  if (APP_ID === 'begociao') return gradeItalian(answer, l)
  if (l.name) {
    const script = ARABIC.test(answer.replace(l.name.latin, ''))
    const pairs: [string, string][] = script
      ? [[l.fa, l.name.fa || l.name.latin], [l.sfa, l.name.fa || l.name.latin]]
      : [[l.tr, l.name.latin || l.name.fa], [l.str, l.name.latin || l.name.fa]]
    const norm = script ? squash : normFinglish
    return pairs.some(([target, nm]) => aroundName(answer, target, nm, norm))
  }
  return gradeDictation(answer, l.fa, l.tr).ok || gradeDictation(answer, l.sfa, l.str).ok
}

/** What speech recognition heard (alternatives one per line) against the written and spoken forms. */
export function gradeHeardLine(heard: string, l: Line): boolean {
  if (APP_ID === 'begociao') return gradeItalian(heard, l)
  const alts = String(heard ?? '').split('\n').filter((h) => h.trim())
  const targets = [l.fa, l.sfa]
  return alts.some((h) => targets.some((target) => (l.name
    ? aroundName(h, target, l.name.fa || l.name.latin, squash)
    : near(squash(h), squash(target)))))
}
