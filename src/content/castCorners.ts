/**
 * The cast's corners, promised in their Instagram intros (see the character bible):
 * - Aria makes the common mistakes first, so you don't have to (ARIA_MISTAKES).
 * - Venus keeps a learner's diary: mistakes, wins and funny moments (VENUS_DIARY).
 * - Aseman teaches Persian with songs (ASEMAN_SONGS): a short list of well-known songs and the word in each title.
 * Only the right forms are recorded and played: a wrong form is shown crossed out, never said aloud.
 * Songs are listed by artist and title only (no lyrics); the link searches YouTube for them.
 */
export interface Words { fa: string; tr: string }
export interface Local { en: string; it: string }

export interface Mistake {
  id: string
  title: Local
  /** What Aria said (shown crossed out, not played). */
  wrong: Words
  /** What to say instead, and what it means. */
  right: Words & { meaning: Local }
  why: Local
}

export const ARIA_MISTAKES: Mistake[] = [
  {
    id: 'verb-last',
    title: { en: 'The verb goes last', it: 'Il verbo va alla fine' },
    wrong: { fa: 'من می‌خورم سیب.', tr: 'man mikhoram sib.' },
    right: { fa: 'من سیب می‌خورم.', tr: 'man sib mikhoram.', meaning: { en: 'I eat an apple.', it: 'Mangio una mela.' } },
    why: { en: 'I put the words in English (and Italian) order. In Persian the verb waits until the end of the sentence.', it: 'Ho messo le parole in ordine italiano. In persiano il verbo aspetta la fine della frase.' },
  },
  {
    id: 'khubam',
    title: { en: '“I am fine” is one word', it: '“Sto bene” è una parola sola' },
    wrong: { fa: 'من هستم خوب.', tr: 'man hastam khub.' },
    right: { fa: 'خوبم.', tr: 'khubam.', meaning: { en: 'I’m fine.', it: 'Sto bene.' } },
    why: { en: 'I translated “I am” word for word. Persian sticks “am” to the end of the word: khub + -am = khubam. Man is not even needed.', it: 'Ho tradotto “io sono” parola per parola. Il persiano attacca “sono” alla fine: khub + -am = khubam. Man non serve nemmeno.' },
  },
  {
    id: 'ezafe',
    title: { en: 'The invisible -e', it: 'La -e invisibile' },
    wrong: { fa: 'کتاب من', tr: 'ketâb man' },
    right: { fa: 'کتاب من', tr: 'ketâb-e man', meaning: { en: 'my book', it: 'il mio libro' } },
    why: { en: 'It looks the same written down! But you must say the little -e (the ezâfe) that links the two words: ketâb-e man.', it: 'Scritto è uguale! Ma bisogna dire la piccola -e (l’ezâfe) che unisce le due parole: ketâb-e man.' },
  },
  {
    id: 'number-plural',
    title: { en: 'No plural after a number', it: 'Niente plurale dopo un numero' },
    wrong: { fa: 'دو کتاب‌ها', tr: 'do ketâbhâ' },
    right: { fa: 'دو کتاب', tr: 'do ketâb', meaning: { en: 'two books', it: 'due libri' } },
    why: { en: 'After a number the noun stays singular: “two book”. The number already says there are more.', it: 'Dopo un numero il nome resta al singolare: “due libro”. Il numero dice già che sono di più.' },
  },
  {
    id: 'negation',
    title: { en: '“No” goes inside the verb', it: 'Il “no” va dentro il verbo' },
    wrong: { fa: 'نه می‌خوام.', tr: 'na mikhâm.' },
    right: { fa: 'نمی‌خوام.', tr: 'nemikhâm.', meaning: { en: 'I don’t want it.', it: 'Non lo voglio.' } },
    why: { en: 'Na alone means “no”. To say “don’t”, put ne- at the front of the verb: mikhâm → nemikhâm.', it: 'Na da solo vuol dire “no”. Per dire “non”, metti ne- davanti al verbo: mikhâm → nemikhâm.' },
  },
  {
    id: 'subjunctive',
    title: { en: '“I want to go”', it: '“Voglio andare”' },
    wrong: { fa: 'می‌خوام می‌رم.', tr: 'mikhâm miram.' },
    right: { fa: 'می‌خوام برم.', tr: 'mikhâm beram.', meaning: { en: 'I want to go.', it: 'Voglio andare.' } },
    why: { en: 'I said “I want, I go”. After “want” the second verb takes be- instead of mi-: beram.', it: 'Ho detto “voglio, vado”. Dopo “volere” il secondo verbo prende be- invece di mi-: beram.' },
  },
  {
    id: 'ro',
    title: { en: '“The” film needs -o', it: '“Il” film vuole la -o' },
    wrong: { fa: 'فیلم دیدم.', tr: 'film didam.' },
    right: { fa: 'فیلم رو دیدم.', tr: 'film-o didam.', meaning: { en: 'I saw the film.', it: 'Ho visto il film.' } },
    why: { en: 'Film didam means “I watched a film”, any film. When it is THE film you both know, add râ (spoken -o or ro).', it: 'Film didam vuol dire “ho visto un film”, uno qualsiasi. Se è IL film che conoscete, aggiungi râ (a voce -o o ro).' },
  },
  {
    id: 'shoma',
    title: { en: 'Polite “you”', it: 'Il “lei” di cortesia' },
    wrong: { fa: 'تو خوبی؟', tr: 'to khubi?' },
    right: { fa: 'شما خوبید؟', tr: 'shomâ khubid?', meaning: { en: 'Are you well?', it: 'Come sta?' } },
    why: { en: 'I said it to an older man I had just met. To strangers and older people, use shomâ, like Italian “lei”. To is for friends.', it: 'L’ho detto a un signore anziano appena conosciuto. Con sconosciuti e persone più grandi si usa shomâ, come il “lei”. To è per gli amici.' },
  },
  {
    id: 'khaste-nabashid',
    title: { en: '“Don’t be tired!”', it: '“Non essere stanco!”' },
    wrong: { fa: 'نه، خسته نیستم!', tr: 'na, khaste nistam!' },
    right: { fa: 'سلامت باشید.', tr: 'salâmat bâshid.', meaning: { en: 'Thank you (literally: be healthy).', it: 'Grazie (letteralmente: stia in salute).' } },
    why: { en: 'Someone said khaste nabâshid to me and I told them I was not tired. It is a thank-you for your work, and you answer salâmat bâshid.', it: 'Mi hanno detto khaste nabâshid e ho risposto che non ero stanco. È un grazie per il lavoro, e si risponde salâmat bâshid.' },
  },
  {
    id: 'taarof-taxi',
    title: { en: 'The taxi that was “free”', it: 'Il taxi “gratis”' },
    wrong: { fa: 'قابل نداره؟ مرسی!', tr: 'ghâbel nadâre? mersi!' },
    right: { fa: 'خواهش می‌کنم، بفرمایید.', tr: 'khâhesh mikonam, befarmâyid.', meaning: { en: 'Please, here you are.', it: 'La prego, ecco a lei.' } },
    why: { en: 'The driver said ghâbel nadâre, “it’s nothing”, and I got out without paying! It is ta’ârof, politeness. Insist and pay.', it: 'Il tassista ha detto ghâbel nadâre, “non è niente”, e io sono sceso senza pagare! È ta’ârof, cortesia. Insisti e paga.' },
  },
  {
    id: 'amme',
    title: { en: 'Which aunt?', it: 'Quale zia?' },
    wrong: { fa: 'خاله خورشید', tr: 'khâle Khorshid' },
    right: { fa: 'عمه خورشید', tr: 'amme Khorshid', meaning: { en: 'Aunt Khorshid (dad’s sister)', it: 'zia Khorshid (sorella del papà)' } },
    why: { en: 'Persian has two words for aunt. Khorshid is my dad’s sister, so she is amme. Khâle is your mum’s sister.', it: 'Il persiano ha due parole per zia. Khorshid è la sorella di mio padre, quindi è amme. Khâle è la sorella della mamma.' },
  },
  {
    id: 'bookish',
    title: { en: 'Talking like a book', it: 'Parlare come un libro' },
    wrong: { fa: 'من یک نان می‌خواهم.', tr: 'man yek nân mikhâham.' },
    right: { fa: 'یه نون می‌خوام.', tr: 'ye nun mikhâm.', meaning: { en: 'I’d like a bread.', it: 'Vorrei un pane.' } },
    why: { en: 'That is correct written Persian, but at the bakery it sounds like a newsreader. People say ye, nun, mikhâm.', it: 'È persiano scritto corretto, ma dal fornaio sembri un giornalista del telegiornale. Si dice ye, nun, mikhâm.' },
  },
]

export interface DiaryEntry {
  id: string
  title: Local
  text: Local
  word: Words & { meaning: Local }
}

export const VENUS_DIARY: DiaryEntry[] = [
  {
    id: 'day-one',
    title: { en: 'Day 1: the letters hold hands', it: 'Giorno 1: le lettere si tengono per mano' },
    text: { en: 'Aria showed me the alphabet. It goes from right to left and the letters join up like they are holding hands. My very first word:', it: 'Aria mi ha mostrato l’alfabeto. Va da destra a sinistra e le lettere si uniscono come se si tenessero per mano. La mia primissima parola:' },
    word: { fa: 'سلام', tr: 'salâm', meaning: { en: 'hello', it: 'ciao' } },
  },
  {
    id: 'shir',
    title: { en: 'Milk or lion?', it: 'Latte o leone?' },
    text: { en: 'I told Maman Ziba I saw a shir at the zoo. She asked if it was in a bottle. Shir means milk AND lion. I laughed for ten minutes.', it: 'Ho detto a Maman Ziba che allo zoo avevo visto uno shir. Mi ha chiesto se era in bottiglia. Shir vuol dire latte E leone. Ho riso per dieci minuti.' },
    word: { fa: 'شیر', tr: 'shir', meaning: { en: 'milk; lion', it: 'latte; leone' } },
  },
  {
    id: 'mersi',
    title: { en: 'A word I already knew', it: 'Una parola che sapevo già' },
    text: { en: 'Iranians say mersi to say thank you, like the French! My first Persian word that I did not have to study.', it: 'Gli iraniani dicono mersi per ringraziare, come i francesi! La mia prima parola persiana che non ho dovuto studiare.' },
    word: { fa: 'مرسی', tr: 'mersi', meaning: { en: 'thanks', it: 'grazie' } },
  },
  {
    id: 'jan',
    title: { en: 'Now I am Venus-jân', it: 'Ora sono Venus-jân' },
    text: { en: 'Aria’s family puts jân after everyone’s name: Sara-jân, Aria-jân. It means dear (literally: soul). Today Ziba called me Venus-jân!', it: 'La famiglia di Aria mette jân dopo il nome di tutti: Sara-jân, Aria-jân. Vuol dire caro (letteralmente: anima). Oggi Ziba mi ha chiamata Venus-jân!' },
    word: { fa: 'جان', tr: 'jân', meaning: { en: 'dear (soul)', it: 'caro, cara (anima)' } },
  },
  {
    id: 'taarof',
    title: { en: 'Ta’ârof, round one', it: 'Ta’ârof, primo round' },
    text: { en: 'Babak offered me more rice. I said no, to be polite. He offered again. I said no again… and he took the plate away! Next time I say yes the third time.', it: 'Babak mi ha offerto altro riso. Ho detto di no, per educazione. Me l’ha offerto di nuovo. Ho detto ancora no… e ha portato via il piatto! La prossima volta dico sì alla terza.' },
    word: { fa: 'تعارف', tr: "ta'ârof", meaning: { en: 'polite insisting and refusing', it: 'la cortesia di insistere e rifiutare' } },
  },
  {
    id: 'digits',
    title: { en: 'The five is a heart', it: 'Il cinque è un cuore' },
    text: { en: 'Persian has its own digits. ۵ (five) looks like a little heart and ۰ (zero) is just a dot. So 50 is a heart and a dot. Cute and confusing.', it: 'Il persiano ha le sue cifre. ۵ (cinque) sembra un cuoricino e ۰ (zero) è solo un puntino. Quindi 50 è un cuore e un punto. Carino e confuso.' },
    word: { fa: 'پنج', tr: 'panj', meaning: { en: 'five', it: 'cinque' } },
  },
  {
    id: 'win-taxi',
    title: { en: 'A win!', it: 'Una vittoria!' },
    text: { en: 'I took a taxi on my own and, at the corner, I said it. The driver stopped right there. No English, no hands. I almost cried.', it: 'Ho preso un taxi da sola e all’angolo l’ho detto. Il tassista si è fermato proprio lì. Niente inglese, niente gesti. Quasi piangevo.' },
    word: { fa: 'همین‌جا پیاده می‌شم.', tr: 'hamin-jâ piyâde misham.', meaning: { en: 'I’ll get out right here.', it: 'Scendo proprio qui.' } },
  },
  {
    id: 'yalda',
    title: { en: 'The longest night', it: 'La notte più lunga' },
    text: { en: 'Yaldâ night: the longest night of the year. We stayed up eating watermelon and pomegranate, and Kourosh opened Hafez for each of us. My poem was about love. Aria’s was about patience. Fair.', it: 'La notte di Yaldâ, la più lunga dell’anno. Siamo rimasti svegli a mangiare anguria e melagrana, e Kourosh ha aperto Hafez per ognuno di noi. La mia poesia parlava d’amore. Quella di Aria, di pazienza. Giusto.' },
    word: { fa: 'یلدا', tr: 'yaldâ', meaning: { en: 'Yalda, the longest night', it: 'Yalda, la notte più lunga' } },
  },
  {
    id: 'khane-tekani',
    title: { en: 'Shaking the house', it: 'Scuotere la casa' },
    text: { en: 'Before Nowruz everyone cleans the whole house from top to bottom. They call it “shaking the house”. I shook. I am tired. I am proud.', it: 'Prima di Nowruz tutti puliscono la casa da cima a fondo. Lo chiamano “scuotere la casa”. Ho scosso. Sono stanca. Sono fiera.' },
    word: { fa: 'خانه‌تکانی', tr: 'khâne-tekâni', meaning: { en: 'spring cleaning before Nowruz', it: 'le pulizie di primavera prima di Nowruz' } },
  },
  {
    id: 'ghorbunet',
    title: { en: 'The sweetest goodbye', it: 'Il saluto più dolce' },
    text: { en: 'Khorshid ended the phone call with ghorbunet beram. Literally “may I be sacrificed for you”! It just means: love you, dear. I say it to everyone now.', it: 'Khorshid ha chiuso la telefonata con ghorbunet beram. Letteralmente “che io sia sacrificata per te”! Vuol dire solo: ti voglio bene, cara. Ora lo dico a tutti.' },
    word: { fa: 'قربونت برم', tr: 'ghorbunet beram', meaning: { en: 'love you, dear', it: 'ti voglio bene, caro' } },
  },
]

export interface Song {
  id: string
  artist: string
  /** The song title in Persian, and the word or words in it to learn. */
  title: Words & { meaning: Local }
  note: Local
}

export const ASEMAN_SONGS: Song[] = [
  {
    id: 'pol', artist: 'Googoosh',
    title: { fa: 'پل', tr: 'pol', meaning: { en: 'bridge', it: 'ponte' } },
    note: { en: 'Googoosh is the queen of Persian pop. A one-word title to start with.', it: 'Googoosh è la regina del pop persiano. Un titolo di una parola per cominciare.' },
  },
  {
    id: 'do-panjere', artist: 'Googoosh',
    title: { fa: 'دو پنجره', tr: 'do panjare', meaning: { en: 'two windows', it: 'due finestre' } },
    note: { en: 'Do (two) + panjare (window). Remember: no plural after a number!', it: 'Do (due) + panjare (finestra). Ricorda: niente plurale dopo un numero!' },
  },
  {
    id: 'morgh-e-sahar', artist: 'Mohammad-Reza Shajarian',
    title: { fa: 'مرغ سحر', tr: 'morgh-e sahar', meaning: { en: 'bird of dawn', it: 'uccello dell’alba' } },
    note: { en: 'A classic of Persian traditional singing. Listen for the ezâfe: morgh-e sahar.', it: 'Un classico del canto tradizionale persiano. Ascolta l’ezâfe: morgh-e sahar.' },
  },
  {
    id: 'khalij-e-fars', artist: 'Ebi',
    title: { fa: 'خلیج فارس', tr: 'khalij-e fârs', meaning: { en: 'the Persian Gulf', it: 'il Golfo Persico' } },
    note: { en: 'Fara’s favourite: it is about her sea in the south.', it: 'La preferita di Fara: parla del suo mare, al sud.' },
  },
  {
    id: 'mara-bebus', artist: 'Viguen',
    title: { fa: 'مرا ببوس', tr: 'marâ bebus', meaning: { en: 'kiss me', it: 'baciami' } },
    note: { en: 'An old love song. Bebus is “kiss!”, with the be- that commands take.', it: 'Una vecchia canzone d’amore. Bebus è “bacia!”, con il be- dell’imperativo.' },
  },
  {
    id: 'gol-e-yakh', artist: 'Kourosh Yaghmaei',
    title: { fa: 'گل یخ', tr: 'gol-e yakh', meaning: { en: 'ice flower (a winter flower)', it: 'fiore di ghiaccio (un fiore d’inverno)' } },
    note: { en: 'Persian rock from long ago. Gol (flower) + yakh (ice).', it: 'Rock persiano di tanti anni fa. Gol (fiore) + yakh (ghiaccio).' },
  },
  {
    id: 'soghati', artist: 'Hayedeh',
    title: { fa: 'سوغاتی', tr: 'soghâti', meaning: { en: 'a gift you bring back from a trip', it: 'un regalo portato da un viaggio' } },
    note: { en: 'Hayedeh had one of the most powerful voices in Persian music. Soghâti has no one-word English translation.', it: 'Hayedeh aveva una delle voci più potenti della musica persiana. Soghâti non ha una traduzione di una parola.' },
  },
  {
    id: 'chera-rafti', artist: 'Homayoun Shajarian',
    title: { fa: 'چرا رفتی', tr: 'cherâ rafti', meaning: { en: 'why did you leave?', it: 'perché te ne sei andato?' } },
    note: { en: 'Cherâ (why) + rafti (you went). A question you can use every day, hopefully not for sad reasons.', it: 'Cherâ (perché) + rafti (sei andato). Una domanda da tutti i giorni, speriamo non per motivi tristi.' },
  },
  {
    id: 'behet-ghol-midam', artist: 'Mohsen Yeganeh',
    title: { fa: 'بهت قول میدم', tr: 'behet ghowl midam', meaning: { en: 'I promise you', it: 'te lo prometto' } },
    note: { en: 'Modern pop and pure spoken Persian: behet (to you) + ghowl (promise) + midam (I give).', it: 'Pop moderno e persiano parlato puro: behet (a te) + ghowl (promessa) + midam (do).' },
  },
  {
    id: 'saat-e-9', artist: 'Sirvan Khosravi',
    title: { fa: 'ساعت ۹', tr: "sâ'at-e noh", meaning: { en: 'nine o’clock', it: 'le nove' } },
    note: { en: 'Great for practising time: sâ’at-e + a number.', it: 'Perfetta per ripassare l’ora: sâ’at-e + un numero.' },
  },
  {
    id: 'toranj', artist: 'Mohsen Namjoo',
    title: { fa: 'ترنج', tr: 'toranj', meaning: { en: 'citron (also a carpet pattern)', it: 'cedro (anche un motivo dei tappeti)' } },
    note: { en: 'Namjoo mixes old poems with rock. Toranj is a fruit and the medallion in the middle of a Persian carpet.', it: 'Namjoo mescola poesie antiche e rock. Toranj è un frutto e il medaglione al centro del tappeto persiano.' },
  },
]

/** YouTube search for a song (no tracking, nothing personal in the query). */
export const songSearchUrl = (s: Song) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.artist} ${s.title.fa}`)}`
