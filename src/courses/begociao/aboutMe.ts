/**
 * "Talk about yourself" for Bego Ciao: the learner's own short paragraph in Italian, built from their choices.
 * Same slots and saved choices as PersianMeow's (src/lib/aboutMe.ts), with Bego's meanings: a Line's `fa` is the
 * Italian, `tr` the Italian in Persian letters, `en` (and `it`) the Persian meaning. Italian has one form, so the
 * spoken form is the written one.
 *
 * Italian adjectives and some nouns agree with the speaker (sposato / sposata), so there is one more choice,
 * `gender`. Until it is made, those words show both endings (sposato/a) and either is accepted (`alts`).
 * Words in `keys` are course words (ALL_WORDS keys) the learner can play one by one; tests check they exist.
 */
import type { AboutMe, Line, Option, Slot } from '../../lib/aboutMe.ts'

/** An Italian form: the text and how it sounds in Persian letters. */
interface Form { it: string; tr: string }
/** A choice: Persian label, the Italian (masculine, and feminine when it differs), the Persian meaning in a sentence. */
interface Pick { id: string; label: string; m: Form; f?: Form; fa: string; keys?: string[]; verb?: boolean }

const p = (id: string, label: string, it: string, tr: string, fa: string, keys: string[] = [], f?: [string, string], verb?: boolean): Pick =>
  ({ id, label, m: { it, tr }, ...(f ? { f: { it: f[0], tr: f[1] } } : {}), fa, keys, ...(verb ? { verb } : {}) })

/* ---------- Choices ---------- */

interface Country { id: string; fa: string; from: Form; in: Form }
const C = (id: string, fa: string, from: [string, string], inn: [string, string]): Country =>
  ({ id, fa, from: { it: from[0], tr: from[1] }, in: { it: inn[0], tr: inn[1] } })
export const BEGO_COUNTRIES: Country[] = [
  C('iran', 'ایران', ['dall\'Iran', 'دالّیران'], ['in Iran', 'این ایران']),
  C('afghanistan', 'افغانستان', ['dall\'Afghanistan', 'دالّافگانیستان'], ['in Afghanistan', 'این آفگانیستان']),
  C('tajikistan', 'تاجیکستان', ['dal Tagikistan', 'دال تاجیکیستان'], ['in Tagikistan', 'این تاجیکیستان']),
  C('italy', 'ایتالیا', ['dall\'Italia', 'دالّیتالیا'], ['in Italia', 'این ایتالیا']),
  C('germany', 'آلمان', ['dalla Germania', 'دالّا جِرمانیا'], ['in Germania', 'این جِرمانیا']),
  C('france', 'فرانسه', ['dalla Francia', 'دالّا فرانچا'], ['in Francia', 'این فرانچا']),
  C('england', 'انگلستان', ['dall\'Inghilterra', 'دالّینگیلتِرّا'], ['in Inghilterra', 'این اینگیلتِرّا']),
  C('turkey', 'ترکیه', ['dalla Turchia', 'دالّا تورکیا'], ['in Turchia', 'این تورکیا']),
  C('sweden', 'سوئد', ['dalla Svezia', 'دالّا سوِتسیا'], ['in Svezia', 'این سوِتسیا']),
  C('usa', 'آمریکا', ['dagli Stati Uniti', 'دالی ستاتی اونیتی'], ['negli Stati Uniti', 'نِلی ستاتی اونیتی']),
  C('canada', 'کانادا', ['dal Canada', 'دال کانادا'], ['in Canada', 'این کانادا']),
]

const GENDER: Pick[] = [
  p('m', 'مرد', 'uomo', 'اوُمو', 'مرد'),
  p('f', 'زن', 'donna', 'دُنّا', 'زن'),
]

/** Whole sentences: "Sono insegnante." and its meaning. */
const JOBS: Pick[] = [
  p('teacher', 'معلم', 'Sono insegnante.', 'سُنو اینسِنیانته.', 'معلم هستم.'),
  p('doctor', 'پزشک', 'Sono medico.', 'سُنو مِدیکو.', 'پزشک هستم.'),
  p('nurse', 'پرستار', 'Sono infermiere.', 'سُنو اینفِرمیِره.', 'پرستار هستم.', [], ['Sono infermiera.', 'سُنو اینفِرمیِرا.']),
  p('engineer', 'مهندس', 'Sono ingegnere.', 'سُنو اینجِنیِره.', 'مهندس هستم.'),
  p('driver', 'راننده', 'Faccio l\'autista.', 'فاچّو لائوتیستا.', 'راننده هستم.'),
  p('cook', 'آشپز', 'Sono cuoco.', 'سُنو کوُکو.', 'آشپز هستم.', [], ['Sono cuoca.', 'سُنو کوُکا.']),
  p('shop', 'فروشنده', 'Sono commesso.', 'سُنو کُمّسّو.', 'فروشنده هستم.', [], ['Sono commessa.', 'سُنو کُمّسّا.']),
  p('office', 'کارمند', 'Sono impiegato.', 'سُنو ایمپیِگاتو.', 'کارمند هستم.', [], ['Sono impiegata.', 'سُنو ایمپیِگاتا.']),
  p('student', 'دانشجو', 'Studio all\'università.', 'ستودیو آلّونیوِرسیتا.', 'در دانشگاه درس می‌خوانم.', ['b1-work-study:l\'università']),
  p('pupil', 'دانش‌آموز', 'Vado a scuola.', 'وادو آ سکوُلا.', 'به مدرسه می‌روم.'),
  p('home', 'خانه‌دار', 'Mi occupo della casa.', 'می اُکّوپو دِلّا کازا.', 'خانه‌دار هستم.'),
]

const MARRIED: Pick[] = [
  p('yes', 'متأهل', 'Sono sposato.', 'سُنو سپوزاتو.', 'ازدواج کرده‌ام.', [], ['Sono sposata.', 'سُنو سپوزاتا.']),
  p('no', 'مجرد', 'Non sono ancora sposato.', 'نُن سُنو آنکُرا سپوزاتو.', 'هنوز ازدواج نکرده‌ام.', [], ['Non sono ancora sposata.', 'نُن سُنو آنکُرا سپوزاتا.']),
]

/** Languages, joined into "Parlo persiano e inglese." */
const LANGUAGES: Pick[] = [
  p('persian', 'فارسی', 'persiano', 'پِرسیانو', 'فارسی'),
  p('english', 'انگلیسی', 'inglese', 'اینگلِزه', 'انگلیسی'),
  p('arabic', 'عربی', 'arabo', 'آرابو', 'عربی'),
  p('turkish', 'ترکی', 'turco', 'تورکو', 'ترکی'),
  p('kurdish', 'کردی', 'curdo', 'کوردو', 'کردی'),
  p('french', 'فرانسوی', 'francese', 'فرانچِزه', 'فرانسوی'),
  p('german', 'آلمانی', 'tedesco', 'تِدِسکو', 'آلمانی'),
]

/** What the learner likes: a noun with its article, or an infinitive (`verb`), which keeps "mi piace" singular. */
const HOBBIES: Pick[] = [
  p('football', 'فوتبال', 'il calcio', 'ایل کالچو', 'فوتبال'),
  p('music', 'موسیقی', 'la musica', 'لا موزیکا', 'موسیقی'),
  p('cinema', 'سینما', 'il cinema', 'ایل چینِما', 'سینما', ['a2-past:il cinema']),
  p('sport', 'ورزش', 'lo sport', 'لُ سپُرت', 'ورزش'),
  p('reading', 'کتاب خواندن', 'leggere', 'لِجّره', 'کتاب خواندن', [], undefined, true),
  p('swimming', 'شنا', 'nuotare', 'نوُتاره', 'شنا', [], undefined, true),
  p('cooking', 'آشپزی', 'cucinare', 'کوچیناره', 'آشپزی', [], undefined, true),
  p('travel', 'سفر', 'viaggiare', 'ویاجّاره', 'سفر', [], undefined, true),
  p('walking', 'پیاده‌روی', 'camminare', 'کامّیناره', 'پیاده‌روی', [], undefined, true),
  p('painting', 'نقاشی', 'dipingere', 'دیپینجِره', 'نقاشی', [], undefined, true),
  p('dancing', 'رقص', 'ballare', 'بالّاره', 'رقص', [], undefined, true),
]

/** Yesterday, in the passato prossimo ("Ieri ho visto un film."). */
const YESTERDAY: Pick[] = [
  p('film', 'فیلم دیدم', 'ho visto un film', 'اُ ویستو اون فیلم', 'یک فیلم دیدم', ['a2-past:visto']),
  p('dinner', 'با دوستانم شام خوردم', 'ho cenato con gli amici', 'اُ چِناتو کُن لی آمیچی', 'با دوستانم شام خوردم'),
  p('football', 'فوتبال بازی کردم', 'ho giocato a calcio', 'اُ جُکاتو آ کالچو', 'فوتبال بازی کردم'),
  p('reading', 'کتاب خواندم', 'ho letto un libro', 'اُ لِتّو اون لیبرو', 'کتاب خواندم'),
  p('grandma', 'پیش مادربزرگم رفتم', 'sono andato dalla nonna', 'سُنو آنداتو دالّا نُنّا', 'پیش مادربزرگم رفتم', ['a2-past:andato', 'a1-family:nonna'], ['sono andata dalla nonna', 'سُنو آنداتا دالّا نُنّا']),
  p('work', 'کار کردم', 'ho lavorato', 'اُ لاوُراتو', 'کار کردم'),
  p('sleep', 'خیلی خوابیدم', 'ho dormito tanto', 'اُ دُرمیتو تانتو', 'خیلی خوابیدم', ['a2-past:dormito']),
  p('shopping', 'خرید کردم', 'ho fatto la spesa', 'اُ فاتّو لا سپِزا', 'خرید کردم', ['a2-past:fatto']),
  p('study', 'ایتالیایی خواندم', 'ho studiato l\'italiano', 'اُ ستودیاتو لیتالیانو', 'ایتالیایی خواندم'),
]

/** The weekend plan, after "voglio" ("Nel fine settimana voglio fare un viaggio."). */
const WEEKEND: Pick[] = [
  p('mountains', 'به کوه بروم', 'andare in montagna', 'آنداره این مُنتانیا', 'به کوه بروم'),
  p('film', 'فیلم ببینم', 'guardare un film', 'گوارداره اون فیلم', 'فیلم ببینم'),
  p('family', 'با خانواده‌ام باشم', 'stare con la mia famiglia', 'ستاره کُن لا میا فامیلیا', 'با خانواده‌ام وقت بگذرانم', ['a1-family:famiglia']),
  p('football', 'فوتبال بازی کنم', 'giocare a calcio', 'جُکاره آ کالچو', 'فوتبال بازی کنم'),
  p('grandma', 'پیش مادربزرگم بروم', 'andare dalla nonna', 'آنداره دالّا نُنّا', 'پیش مادربزرگم بروم', ['a1-family:nonna']),
  p('trip', 'سفر کنم', 'fare un viaggio', 'فاره اون ویاجّو', 'سفر کنم', ['b1-travel:il viaggio']),
  p('study', 'ایتالیایی بخوانم', 'studiare l\'italiano', 'ستودیاره لیتالیانو', 'ایتالیایی بخوانم', ['b1-work-study:studiare']),
  p('rest', 'استراحت کنم', 'riposare', 'ریپُزاره', 'استراحت کنم'),
  p('friends', 'با دوستانم بیرون بروم', 'uscire con gli amici', 'اوشیره کُن لی آمیچی', 'با دوستانم بیرون بروم'),
]

/** Why Italian, after "perché". */
const WHY: Pick[] = [
  p('study', 'برای درس خواندن در ایتالیا', 'voglio studiare in Italia', 'وُلیو ستودیاره این ایتالیا', 'می‌خواهم در ایتالیا درس بخوانم', ['b1-work-study:studiare']),
  p('work', 'برای کارم', 'mi serve per il lavoro', 'می سِروه پِر ایل لاوُرو', 'برای کارم لازم است', ['b1-work-study:il lavoro']),
  p('live', 'در ایتالیا زندگی می‌کنم', 'vivo in Italia', 'ویوو این ایتالیا', 'در ایتالیا زندگی می‌کنم'),
  p('travel', 'برای سفر به ایتالیا', 'voglio viaggiare in Italia', 'وُلیو ویاجّاره این ایتالیا', 'می‌خواهم به ایتالیا سفر کنم'),
  p('husband', 'شوهرم ایتالیایی است', 'mio marito è italiano', 'میو ماریتو اِ ایتالیانو', 'شوهرم ایتالیایی است', ['a1-family:marito', 'a1-me-and-you:italiano']),
  p('wife', 'همسرم ایتالیایی است', 'mia moglie è italiana', 'میا مُلیه اِ ایتالیانا', 'همسرم ایتالیایی است', ['a1-family:moglie']),
  p('friends', 'دوستان ایتالیایی دارم', 'ho degli amici italiani', 'اُ دِلی آمیچی ایتالیانی', 'چند دوست ایتالیایی دارم'),
  p('food', 'عاشق آشپزی ایتالیایی‌ام', 'amo la cucina italiana', 'آمو لا کوچینا ایتالیانا', 'عاشق آشپزی ایتالیایی هستم'),
  p('music', 'عاشق اپرا و موسیقی ایتالیایی‌ام', 'amo l\'opera e la musica italiana', 'آمو لُپِرا اِ لا موزیکا ایتالیانا', 'عاشق اپرا و موسیقی ایتالیایی هستم'),
  p('art', 'عاشق هنر ایتالیایی‌ام', 'amo l\'arte italiana', 'آمو لارته ایتالیانا', 'عاشق هنر ایتالیایی هستم'),
]

/** An opinion, after "Secondo me,". */
const OPINIONS: Pick[] = [
  p('beautiful', 'ایتالیایی زبان قشنگی است', 'l\'italiano è una lingua bellissima', 'لیتالیانو اِ اونا لینگوا بِلّیسّیما', 'ایتالیایی زبان خیلی قشنگی است'),
  p('not-hard', 'ایتالیایی آن‌قدرها سخت نیست', 'l\'italiano non è poi così difficile', 'لیتالیانو نُن اِ پُی کُزی دیفّیچیله', 'ایتالیایی آن‌قدرها هم سخت نیست'),
  p('food', 'غذای ایتالیایی خوشمزه است', 'la cucina italiana è buonissima', 'لا کوچینا ایتالیانا اِ بوُنیسّیما', 'غذای ایتالیایی خیلی خوشمزه است'),
  p('sport', 'ورزش برای سلامتی مهم است', 'lo sport è molto importante per la salute', 'لُ سپُرت اِ مُلتو ایمپُرتانته پِر لا سالوته', 'ورزش برای سلامتی خیلی مهم است'),
  p('films', 'فیلم بهترین راه یادگیری زبان است', 'guardare film è il modo migliore per imparare una lingua', 'گوارداره فیلم اِ ایل مُدو میلیُره پِر ایمپاراره اونا لینگوا', 'فیلم دیدن بهترین راه برای یاد گرفتن زبان است'),
]

/** "Se avessi più tempo, …": the congiuntivo imperfetto, then the condizionale. */
const IF_COND: Pick[] = [
  p('time', 'وقت بیشتری داشتم', 'avessi più tempo', 'آوِسّی پیو تِمپو', 'وقت بیشتری داشتم', ['b2-conditionals:se']),
  p('money', 'پول زیادی داشتم', 'avessi tanti soldi', 'آوِسّی تانتی سُلدی', 'پول زیادی داشتم'),
  p('italy', 'در ایتالیا زندگی می‌کردم', 'vivessi in Italia', 'ویوِسّی این ایتالیا', 'در ایتالیا زندگی می‌کردم'),
  p('fluent', 'ایتالیایی را خوب بلد بودم', 'sapessi bene l\'italiano', 'ساپِسّی بِنه لیتالیانو', 'ایتالیایی را خوب بلد بودم', ['a1-greetings:bene']),
]
const IF_RESULT: Pick[] = [
  p('talk', 'هر روز ایتالیایی حرف می‌زدم', 'parlerei italiano ogni giorno', 'پارلِرِی ایتالیانو اُنی جُرنو', 'هر روز ایتالیایی حرف می‌زدم', ['a1-me-and-you:italiano']),
  p('travel', 'به همه‌ی شهرهای ایتالیا سفر می‌کردم', 'viaggerei in tutte le città italiane', 'ویاجِّرِی این توتّه له چیتّا ایتالیانه', 'به همه‌ی شهرهای ایتالیا سفر می‌کردم'),
  p('house', 'یک خانه‌ی کوچک کنار دریا می‌خریدم', 'comprerei una casetta al mare', 'کُمپرِرِی اونا کازِتّا آل ماره', 'یک خانه‌ی کوچک کنار دریا می‌خریدم'),
  p('dante', 'همه‌ی کمدی الهی را می‌خواندم', 'leggerei tutta la Divina Commedia', 'لِجِّرِی توتّا لا دیوینا کُمّدیا', 'همه‌ی کمدی الهی دانته را می‌خواندم'),
  p('family', 'بیشتر با خانواده‌ام وقت می‌گذراندم', 'passerei più tempo con la mia famiglia', 'پاسِّرِی پیو تِمپو کُن لا میا فامیلیا', 'بیشتر با خانواده‌ام وقت می‌گذراندم', ['a1-family:famiglia']),
]

/* ---------- Slots ---------- */

const opt = (x: Pick): Option => ({ id: x.id, fa: x.m.it, tr: x.m.tr, en: x.label, it: x.label, keys: x.keys ?? [] })
const countryOptions = (): Option[] => BEGO_COUNTRIES.map((c) => ({ id: c.id, fa: c.in.it.replace(/^in /, ''), tr: c.in.tr.replace(/^این /, ''), en: c.fa, it: c.fa, keys: [] }))
const countOptions = (max: number): Option[] => ['0', '1', '2', '3', '4'].slice(0, max + 1).map((n) => ({ id: n, fa: n, tr: n, en: n, it: n, keys: [] }))

export const BEGO_SLOTS: Slot[] = [
  { id: 'gender', level: 'A1', kind: 'one', options: GENDER.map(opt) },
  { id: 'from', level: 'A1', kind: 'one', options: countryOptions() },
  { id: 'live', level: 'A1', kind: 'one', options: countryOptions() },
  { id: 'job', level: 'A1', kind: 'one', options: JOBS.map(opt) },
  { id: 'married', level: 'A1', kind: 'one', options: MARRIED.map(opt) },
  { id: 'kids', level: 'A1', kind: 'count', options: countOptions(4) },
  { id: 'brothers', level: 'A1', kind: 'count', options: countOptions(3) },
  { id: 'sisters', level: 'A1', kind: 'count', options: countOptions(3) },
  { id: 'languages', level: 'A1', kind: 'many', options: LANGUAGES.map(opt) },
  { id: 'hobbies', level: 'A1', kind: 'many', options: HOBBIES.map(opt) },
  { id: 'yesterday', level: 'A2', kind: 'many', options: YESTERDAY.map(opt) },
  { id: 'weekend', level: 'A2', kind: 'many', options: WEEKEND.map(opt) },
  { id: 'why', level: 'B1', kind: 'one', options: WHY.map(opt) },
  { id: 'opinion', level: 'B1', kind: 'one', options: OPINIONS.map(opt) },
  { id: 'ifCond', level: 'B2', kind: 'one', options: IF_COND.map(opt) },
  { id: 'ifResult', level: 'B2', kind: 'one', options: IF_RESULT.map(opt) },
]

/** Every Italian choice, for the tests (each must have Italian, pronunciation and meaning). */
export const BEGO_PICKS: Record<string, Pick[]> = {
  gender: GENDER, job: JOBS, married: MARRIED, languages: LANGUAGES, hobbies: HOBBIES, yesterday: YESTERDAY,
  weekend: WEEKEND, why: WHY, opinion: OPINIONS, ifCond: IF_COND, ifResult: IF_RESULT,
}

/* ---------- Building the paragraph ---------- */

type G = 'm' | 'f' | undefined

/**
 * A pick in the learner's gender. Without one, a word that changes shows both endings (sposato/a, and the
 * pronunciation of both); `both` holds the two full forms for grading.
 */
function inGender(x: Pick, g: G): Form & { both?: [string, string] } {
  if (!x.f || g === 'm') return x.m
  if (g === 'f') return x.f
  const a = x.m.it.split(' ')
  const b = x.f.it.split(' ')
  const it = a.map((w, i) => {
    const v = b[i]
    if (v === undefined || v === w) return w
    let k = 0
    while (k < w.length && w[k] === v[k]) k++
    const tail = (s: string) => s.slice(k).replace(/[.,!?]+$/, '')
    return `${w.slice(0, k)}${tail(w)}/${tail(v)}${w.match(/[.,!?]+$/)?.[0] ?? ''}`
  }).join(' ')
  const ta = x.m.tr.split(' ')
  const tb = x.f.tr.split(' ')
  const tr = ta.map((w, i) => (tb[i] === undefined || tb[i] === w ? w : `${w.replace(/[.،!؟]+$/, '')} / ${tb[i]}`)).join(' ')
  return { it, tr, both: [x.m.it, x.f.it] }
}

const pickOf = (list: Pick[], me: AboutMe, slot: string) => (me.picks[slot] ?? []).map((id) => list.find((x) => x.id === id)).filter((x): x is Pick => !!x)
const countOf = (me: AboutMe, slot: string) => {
  const v = me.picks[slot]?.[0]
  return v === undefined ? null : Number(v)
}
const IT_NUM = ['', '', 'due', 'tre', 'quattro']
const TR_NUM = ['', '', 'دوئه', 'ترِه', 'کواتّرو']
const FA_NUM = ['', 'یک', 'دو', 'سه', 'چهار']
const NUM_KEY = ['', 'a1-numbers:uno', 'a1-numbers:due', 'a1-numbers:tre', 'a1-numbers:quattro']
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** One line in every form (the spoken form is the written one in Italian). */
function line(id: string, level: Line['level'], it: string, tr: string, fa: string, keys: string[], extra: Partial<Line> = {}): Line {
  return { id, level, fa: it, tr, en: fa, it: fa, sfa: it, str: tr, keys, ...extra }
}
/** A list of one or two: Italian "e", Persian "و". */
const and = (xs: string[], word: string) => xs.join(` ${word} `)

/** Every sentence the choices make, in paragraph order (locked levels included). */
export function buildBegoLines(me: AboutMe): Line[] {
  const out: Line[] = []
  const add = (l: Line | null) => { if (l) out.push(l) }
  const g = (me.picks.gender?.[0] as G) ?? undefined

  if (me.name || me.nameFa) {
    const latin = me.name || me.nameFa
    const shown = me.nameFa || me.name
    add(line('name', 'A1', `Ciao! Mi chiamo ${latin}.`, `چائو! می کیامو ${shown}.`, `سلام! اسم من ${shown} است.`,
      ['a1-greetings:ciao', 'a1-me-and-you:mi chiamo'], { name: { fa: me.nameFa, latin } }))
  }
  const from = BEGO_COUNTRIES.find((c) => c.id === me.picks.from?.[0])
  if (from) add(line('from', 'A1', `Vengo ${from.from.it}.`, `وِنگو ${from.from.tr}.`, `اهل ${from.fa} هستم.`, []))
  const live = BEGO_COUNTRIES.find((c) => c.id === me.picks.live?.[0])
  if (live) add(line('live', 'A1', `Vivo ${live.in.it}.`, `ویوو ${live.in.tr}.`, `در ${live.fa} زندگی می‌کنم.`, []))

  for (const [slot, list] of [['job', JOBS], ['married', MARRIED]] as const) {
    const x = pickOf(list, me, slot)[0]
    if (!x) continue
    const f = inGender(x, g)
    add(line(slot, 'A1', f.it, f.tr, x.fa, x.keys ?? [], f.both ? { alts: f.both } : {}))
  }

  const kids = countOf(me, 'kids')
  if (kids === 0) add(line('kids', 'A1', 'Non ho figli.', 'نُن اُ فیلی.', 'بچه ندارم.', []))
  else if (kids === 1) add(line('kids', 'A1', 'Ho un figlio / una figlia.', 'اُ اون فیلیو / اونا فیلیا.', 'یک بچه دارم.', ['a1-family:figlio', 'a1-family:figlia'], { alts: ['Ho un figlio.', 'Ho una figlia.'] }))
  else if (kids) add(line('kids', 'A1', `Ho ${IT_NUM[kids]} figli.`, `اُ ${TR_NUM[kids]} فیلی.`, `${FA_NUM[kids]} بچه دارم.`, [NUM_KEY[kids], 'a1-family:figlio']))

  const b = countOf(me, 'brothers')
  const s = countOf(me, 'sisters')
  if (b === 0 && s === 0) {
    add(line('siblings', 'A1', 'Non ho fratelli né sorelle.', 'نُن اُ فراتِلّی نه سُرِلّه.', 'خواهر و برادر ندارم.', ['a1-family:fratello', 'a1-family:sorella']))
  } else if (b || s) {
    const parts: { it: string; tr: string; fa: string; keys: string[] }[] = []
    if (b) parts.push(b === 1
      ? { it: 'un fratello', tr: 'اون فراتِلّو', fa: 'یک برادر', keys: ['a1-family:fratello'] }
      : { it: `${IT_NUM[b]} fratelli`, tr: `${TR_NUM[b]} فراتِلّی`, fa: `${FA_NUM[b]} برادر`, keys: [NUM_KEY[b], 'a1-family:fratello'] })
    if (s) parts.push(s === 1
      ? { it: 'una sorella', tr: 'اونا سُرِلّا', fa: 'یک خواهر', keys: ['a1-family:sorella'] }
      : { it: `${IT_NUM[s]} sorelle`, tr: `${TR_NUM[s]} سُرِلّه`, fa: `${FA_NUM[s]} خواهر`, keys: [NUM_KEY[s], 'a1-family:sorella'] })
    add(line('siblings', 'A1', `Ho ${and(parts.map((x) => x.it), 'e')}.`, `اُ ${and(parts.map((x) => x.tr), 'اِ')}.`, `${and(parts.map((x) => x.fa), 'و')} دارم.`, parts.flatMap((x) => x.keys)))
  }

  const langs = pickOf(LANGUAGES, me, 'languages')
  if (langs.length) {
    add(line('languages', 'A1', `Parlo ${and(langs.map((x) => x.m.it), 'e')}.`, `پارلو ${and(langs.map((x) => x.m.tr), 'اِ')}.`,
      `${and(langs.map((x) => x.fa), 'و')} حرف می‌زنم.`, ['a1-daily-life:parlare']))
  }
  // Always there once the paragraph has begun, like PersianMeow's "I know a little Persian".
  if (out.length) add(line('italian', 'A1', 'Parlo un po\' di italiano.', 'پارلو اون پُ دی ایتالیانو.', 'کمی ایتالیایی بلدم.', ['a1-me-and-you:italiano']))

  const hobbies = pickOf(HOBBIES, me, 'hobbies')
  if (hobbies.length) {
    const plural = hobbies.length > 1 && !hobbies.some((h) => h.verb)
    add(line('hobbies', 'A1', `${plural ? 'Mi piacciono' : 'Mi piace'} ${and(hobbies.map((x) => x.m.it), 'e')}.`,
      `${plural ? 'می پیاچّونو' : 'می پیاچه'} ${and(hobbies.map((x) => x.m.tr), 'اِ')}.`,
      `${and(hobbies.map((x) => x.fa), 'و')} را دوست دارم.`, hobbies.flatMap((x) => x.keys ?? [])))
  }

  const yesterday = pickOf(YESTERDAY, me, 'yesterday')
  if (yesterday.length) {
    const forms = yesterday.map((x) => inGender(x, g))
    const alts = forms.some((f) => f.both)
      ? (['m', 'f'] as const).map((gg) => `Ieri ${and(yesterday.map((x) => inGender(x, gg).it), 'e')}.`)
      : undefined
    add(line('yesterday', 'A2', `Ieri ${and(forms.map((f) => f.it), 'e')}.`, `ایِری ${and(forms.map((f) => f.tr), 'اِ')}.`,
      `دیروز ${and(yesterday.map((x) => x.fa), 'و')}.`, ['a2-past:ieri', ...yesterday.flatMap((x) => x.keys ?? [])], alts ? { alts } : {}))
  }
  const weekend = pickOf(WEEKEND, me, 'weekend')
  if (weekend.length) {
    add(line('weekend', 'A2', `Nel fine settimana voglio ${and(weekend.map((x) => x.m.it), 'e')}.`,
      `نِل فینه سِتّیمانا وُلیو ${and(weekend.map((x) => x.m.tr), 'اِ')}.`,
      `آخر هفته می‌خواهم ${and(weekend.map((x) => x.fa), 'و')}.`, ['a2-past:il fine settimana', ...weekend.flatMap((x) => x.keys ?? [])]))
  }

  const why = pickOf(WHY, me, 'why')[0]
  if (why) add(line('why', 'B1', `Studio l'italiano perché ${why.m.it}.`, `ستودیو لیتالیانو پِرکه ${why.m.tr}.`, `ایتالیایی یاد می‌گیرم، چون ${why.fa}.`, why.keys ?? []))
  const opinion = pickOf(OPINIONS, me, 'opinion')[0]
  if (opinion) add(line('opinion', 'B1', `Secondo me, ${opinion.m.it}.`, `سِکُندو مه، ${opinion.m.tr}.`, `به نظر من، ${opinion.fa}.`, ['b1-opinions:secondo me', ...(opinion.keys ?? [])]))
  const cond = pickOf(IF_COND, me, 'ifCond')[0]
  const result = pickOf(IF_RESULT, me, 'ifResult')[0]
  if (cond && result) {
    add(line('if', 'B2', `Se ${cond.m.it}, ${result.m.it}.`, `سه ${cond.m.tr}، ${result.m.tr}.`, `اگر ${cond.fa}، ${result.fa}.`,
      ['b2-conditionals:se', ...(cond.keys ?? []), ...(result.keys ?? [])]))
  }
  return out.map((l) => ({ ...l, fa: cap(l.fa), sfa: cap(l.sfa) }))
}
