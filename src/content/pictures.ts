/**
 * Pictures for concrete words (picture exercises in lib/exercises.ts): one emoji per meaning.
 *
 * Words are matched by the word being learned, exactly as the course writes it: the Persian word in
 * PersianMeow (`fa`), the Italian word in Bego Ciao (`it`). Meanings are not used, because they change with
 * the interface language. Only A1–A2 words that a picture shows without doubt are here: no abstract words,
 * no family members (👩 could be mother, woman or wife), no plurals, no words with two concrete meanings
 * (شیر is milk and lion), and no emoji that looks like another one (notebook and book; there is no table).
 */
/** PersianMeow: [emoji, Persian word]. */
const FA: [string, string][] = [
  // Animals
  ['🐈', 'گربه'], ['🐕', 'سگ'], ['🐦', 'پرنده'], ['🐟', 'ماهی'], ['🐎', 'اسب'], ['🐄', 'گاو'], ['🐑', 'گوسفند'], ['🐔', 'مرغ'], ['🐁', 'موش'], ['🐇', 'خرگوش'],
  // Food and drink
  ['🍵', 'چای'], ['☕', 'قهوه'], ['💧', 'آب'], ['🍞', 'نان'], ['🍚', 'برنج'], ['🧃', 'آب‌میوه'], ['🥗', 'سالاد'], ['🥤', 'نوشابه'], ['🧅', 'پیاز'], ['🍅', 'گوجه‌فرنگی'], ['🥔', 'سیب‌زمینی'], ['🥩', 'گوشت'], ['🧂', 'نمک'], ['🍉', 'هندوانه'],
  // Things
  ['📕', 'کتاب'], ['🪑', 'صندلی'], ['🚪', 'در'], ['🪟', 'پنجره'], ['👜', 'کیف'], ['📱', 'گوشی'], ['📱', 'تلفن'], ['🔑', 'کلید'], ['💵', 'پول'], ['✏️', 'مداد'], ['🖊️', 'خودکار'], ['🛋️', 'مبل'], ['🥄', 'قاشق'], ['👛', 'کیف پول'], ['🪞', 'آینه'], ['🎁', 'کادو'], ['🎁', 'هدیه'], ['🎫', 'بلیت'], ['💊', 'دارو'], ['🎸', 'گیتار'],
  // Places and nature
  ['🏠', 'خانه'], ['🏫', 'مدرسه'], ['🌳', 'درخت'], ['🌸', 'گل'], ['🔥', 'آتش'], ['🌙', 'شب'],
  // Colours
  ['🟥', 'قرمز'], ['🟦', 'آبی'], ['🟩', 'سبز'], ['🟨', 'زرد'], ['⬜', 'سفید'], ['⬛', 'سیاه'], ['🟫', 'قهوه‌ای'], ['🟧', 'نارنجی'], ['🟪', 'بنفش'],
  // The body
  ['✋', 'دست'], ['🦶', 'پا'], ['👁️', 'چشم'], ['👂', 'گوش'], ['👄', 'دهان'], ['👃', 'بینی'], ['🦷', 'دندان'], ['❤️', 'دل'], ['🤒', 'تب'],
  // Clothes
  ['👕', 'پیراهن'], ['👖', 'شلوار'], ['👟', 'کفش'], ['🧦', 'جوراب'], ['🧥', 'کت'], ['🧢', 'کلاه'], ['👓', 'عینک'],
  // Weather and seasons
  ['❄️', 'برف'], ['🌧️', 'باران'], ['🍂', 'پاییز'], ['☃️', 'زمستان'],
  // Transport
  ['🚗', 'ماشین'], ['🚲', 'دوچرخه'], ['🚌', 'اتوبوس'], ['🚕', 'تاکسی'], ['🚇', 'مترو'], ['🚆', 'قطار'], ['✈️', 'هواپیما'],
  // People, jobs and events
  ['👨', 'مرد'], ['🧒', 'بچه'], ['🧑‍🏫', 'معلم'], ['🧑‍⚕️', 'دکتر'], ['🧑‍🍳', 'آشپز'], ['👮', 'پلیس'], ['👰', 'عروس'], ['💒', 'عروسی'], ['🎂', 'تولد'],
  // Games, sport and hobbies
  ['⚽', 'فوتبال'], ['🏐', 'والیبال'], ['🤼', 'کشتی'], ['🏊', 'شنا'], ['🏊', 'شنا کردن'], ['🎨', 'نقاشی'], ['🎵', 'موسیقی'], ['🎬', 'فیلم'],
]

/** Bego Ciao: [emoji, Italian word]. */
const IT: [string, string][] = [
  ['☕', 'caffè'], ['💧', 'acqua'], ['🍞', 'pane'], ['🥛', 'latte'], ['🍕', 'pizza'], ['🍝', 'pasta'], ['🍦', 'gelato'], ['🥐', 'cornetto'], ['🪑', 'la sedia'], ['🪟', 'la finestra'], ['🛋️', 'il divano'], ['🛏️', 'il letto'], ['🎫', 'il biglietto'], ['💊', 'la medicina'], ['🚦', 'il semaforo'], ['🎄', 'Natale'], ['🟥', 'rosso'], ['🟩', 'verde'], ['⬜', 'bianco'], ['⬛', 'nero'], ['🦵', 'la gamba'], ['🦷', 'il dente'], ['💪', 'il braccio'], ['🤒', 'la febbre'], ['👕', 'la camicia'], ['👟', 'le scarpe'], ['❄️', 'la neve'], ['🌧️', 'la pioggia'], ['🍂', "l'autunno"], ['☃️', "l'inverno"], ['☀️', 'il sole'], ['🚌', "l'autobus"], ['🚇', 'la metropolitana'], ['🧑‍⚕️', 'il medico'], ['🎬', 'il cinema'],
]

const BY_FA = new Map(FA.map(([e, w]) => [w, e]))
const BY_IT = new Map(IT.map(([e, w]) => [w, e]))

/** How many words have a picture in each app (for tests and the report). */
export const PICTURE_COUNT = { fa: BY_FA.size, it: BY_IT.size }

/** The picture for a course word (its `fa` field: Persian in PersianMeow, Italian in Bego Ciao), if it has one. */
export const pictureFor = (word: string, target: 'fa' | 'it'): string | undefined =>
  (target === 'it' ? BY_IT : BY_FA).get(word)
