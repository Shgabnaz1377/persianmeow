/**
 * Learn Persian with music (MusicView).
 *
 * Songs: famous Persian pop songs, taught through their TITLES only. Song lyrics are under copyright, so the
 * app never shows them: each card explains the words of the title, a grammar point they show, and links to
 * the song so the learner can listen and spot those words.
 *
 * Sung poems: classical verses (Rumi, Saadi, Khayyam, Hafez, Baba Taher), centuries old and free to use,
 * that Iranian singers still perform. These are given in full, line by line.
 *
 * Aseman (one of the cast) hosts the page. A few songs came from her old playlist page; their titles are read in
 * her voice (`voice: 'f'`), the recording she already made, and their words only where a recording exists.
 */
import type { VoiceId } from './speakers.ts'

type Txt = { en: string; it: string }
export interface Word { fa: string; tr: string; en: string; it: string }

export interface Artist {
  id: string
  name: string
  fa: string
  emoji: string
  about: Txt
}

export interface Song {
  /** Stable id. */
  id: string
  artist: string
  fa: string
  tr: string
  /** The title as fans spell it in Latin letters, for the listen link. */
  q: string
  meaning: Txt
  /** Who reads the title aloud: Aseman ('f') for her picks; the narrator otherwise. */
  voice?: VoiceId
  /** The words of the title, when it has more than one or a form worth explaining. */
  words?: Word[]
  tip?: Txt
}

export interface Poem {
  id: string
  poet: { fa: string; name: string }
  /** When the poet lived. */
  when: Txt
  title: Txt
  lines: Word[]
  note: Txt
}

import { MORE_ARTISTS, MORE_SONGS } from './music-more.ts'
import { MORE_POEMS } from './music-poems.ts'

const FIRST_ARTISTS: Artist[] = [
  {
    id: 'hayedeh', name: 'Hayedeh', fa: 'هایده', emoji: '🎙️',
    about: { en: 'One of the great voices of Persian music (1942–1990), loved for her deep, powerful singing.', it: 'Una delle grandi voci della musica persiana (1942–1990), amata per il suo canto profondo e potente.' },
  },
  {
    id: 'mansour', name: 'Mansour', fa: 'منصور', emoji: '🎤',
    about: { en: 'Persian pop star since the 1990s; his love songs are played at countless weddings.', it: 'Star del pop persiano dagli anni ’90; le sue canzoni d’amore si sentono a tantissimi matrimoni.' },
  },
  {
    id: 'shadmehr', name: 'Shadmehr Aghili', fa: 'شادمهر عقیلی', emoji: '🎹',
    about: { en: 'Singer, composer and violinist whose 1990s albums changed Iranian pop.', it: 'Cantante, compositore e violinista: i suoi album degli anni ’90 hanno cambiato il pop iraniano.' },
  },
  {
    id: 'arash', name: 'Arash', fa: 'آرش', emoji: '🕺',
    about: { en: 'Iranian-Swedish pop star who mixes Persian and English; “Boro Boro” was a hit across Europe.', it: 'Popstar irano-svedese che mescola persiano e inglese; “Boro Boro” è stato un successo in tutta Europa.' },
  },
]

/** Singers from Aseman's playlist who were not on the page yet. */
const ASEMAN_ARTISTS: Artist[] = [
  {
    id: 'golnaraghi', name: 'Hassan Golnaraghi', fa: 'حسن گلنراقی', emoji: '📻',
    about: { en: 'Sang “Marâ Bebus” in 1957, one of the best-known Persian love songs ever since.', it: 'Ha cantato “Marâ Bebus” nel 1957, da allora una delle canzoni d’amore persiane più conosciute.' },
  },
  {
    id: 'yaghmaei', name: 'Kourosh Yaghmaei', fa: 'کوروش یغمایی', emoji: '🎸',
    about: { en: 'A pioneer of Persian rock in the 1970s.', it: 'Un pioniere del rock persiano negli anni ’70.' },
  },
  {
    id: 'namjoo', name: 'Mohsen Namjoo', fa: 'محسن نامجو', emoji: '🪕',
    about: { en: 'Singer-songwriter who mixes classical Persian poetry with rock and blues.', it: 'Cantautore che mescola la poesia classica persiana con il rock e il blues.' },
  },
]

/** Aseman's picks: titles read in her voice. */
const ASEMAN_SONGS: Song[] = [
  {
    id: 'mara-bebus', artist: 'golnaraghi', fa: 'مرا ببوس', tr: 'marâ bebus', q: 'Mara Bebus', voice: 'f',
    meaning: { en: 'Kiss me', it: 'Baciami' },
    words: [
      { fa: 'مرا', tr: 'marâ', en: 'me (as object; spoken mano)', it: 'mi, me (complemento; parlato mano)' },
      { fa: 'بوسیدن', tr: 'busidan', en: 'to kiss', it: 'baciare' },
    ],
    tip: { en: 'An old love song. Bebus is “kiss!”, with the be- that commands take: busidan → bebus.', it: 'Una vecchia canzone d’amore. Bebus è “bacia!”, con il be- dell’imperativo: busidan → bebus.' },
  },
  {
    id: 'gol-e-yakh', artist: 'yaghmaei', fa: 'گل یخ', tr: 'gol-e yakh', q: 'Gole Yakh', voice: 'f',
    meaning: { en: 'Ice flower (a flower that blooms in winter)', it: 'Fiore di ghiaccio (un fiore che sboccia d’inverno)' },
    words: [
      { fa: 'گل', tr: 'gol', en: 'flower', it: 'fiore' },
      { fa: 'یخ', tr: 'yakh', en: 'ice', it: 'ghiaccio' },
    ],
    tip: { en: 'Persian rock from long ago. Gol (flower) + -e + yakh (ice): the ezâfe links them.', it: 'Rock persiano di tanti anni fa. Gol (fiore) + -e + yakh (ghiaccio): l’ezâfe li unisce.' },
  },
  {
    id: 'chera-rafti', artist: 'homayoun', fa: 'چرا رفتی', tr: 'cherâ rafti', q: 'Chera Rafti', voice: 'f',
    meaning: { en: 'Why did you leave?', it: 'Perché te ne sei andato?' },
    words: [
      { fa: 'چرا', tr: 'cherâ', en: 'why', it: 'perché' },
      { fa: 'رفتن', tr: 'raftan', en: 'to go, to leave', it: 'andare, andarsene' },
    ],
    tip: { en: 'rafti is raft (went) + -i (you): you went. A question you can use every day, hopefully not for sad reasons.', it: 'rafti è raft (andato) + -i (tu): sei andato. Una domanda da tutti i giorni, speriamo non per motivi tristi.' },
  },
  {
    id: 'toranj', artist: 'namjoo', fa: 'ترنج', tr: 'toranj', q: 'Toranj', voice: 'f',
    meaning: { en: 'Citron (also the medallion of a Persian carpet)', it: 'Cedro (anche il medaglione del tappeto persiano)' },
    tip: { en: 'Namjoo mixes old poems with rock. Toranj is a fruit and the medallion in the middle of a Persian carpet.', it: 'Namjoo mescola poesie antiche e rock. Toranj è un frutto e il medaglione al centro del tappeto persiano.' },
  },
]

const FIRST_SONGS: Song[] = [
  // Hayedeh
  {
    id: 'soghati', artist: 'hayedeh', fa: 'سوغاتی', tr: 'soghâti', q: 'Soghati',
    meaning: { en: 'A souvenir (a present brought back from a trip)', it: 'Un regalo portato da un viaggio' },
    words: [
      { fa: 'سوغات', tr: 'soghât', en: 'souvenir, gift from a trip', it: 'souvenir, regalo da un viaggio' },
      { fa: 'سفر', tr: 'safar', en: 'trip, journey', it: 'viaggio' },
    ],
    tip: { en: 'Coming home from a trip without soghâti for family is almost rude in Iran: pistachios, sweets or saffron are classics.', it: 'In Iran tornare da un viaggio senza soghâti per la famiglia è quasi scortese: pistacchi, dolci o zafferano sono un classico.' },
  },
  {
    id: 'bezan-tar', artist: 'hayedeh', fa: 'بزن تار', tr: 'bezan târ', q: 'Bezan Tar',
    meaning: { en: 'Play the tar!', it: 'Suona il tar!' },
    words: [
      { fa: 'بزن', tr: 'bezan', en: 'hit! / play! (from zadan)', it: 'colpisci! / suona! (da zadan)' },
      { fa: 'تار', tr: 'târ', en: 'tar, a Persian long-necked lute', it: 'tar, liuto persiano a manico lungo' },
    ],
    tip: { en: 'zadan means “to hit”, but Persian also uses it to play an instrument: piyâno zadan, gitâr zadan. Here the order is verb first, for a poetic command.', it: 'zadan vuol dire “colpire”, ma in persiano si usa anche per suonare uno strumento: piyâno zadan, gitâr zadan. Qui il verbo viene prima, come ordine poetico.' },
  },
  {
    id: 'gol-e-sang', artist: 'hayedeh', fa: 'گل سنگ', tr: 'gol-e sang', q: 'Gole Sang',
    meaning: { en: 'Flower of stone (a flower that grows on rock)', it: 'Fiore di pietra (un fiore che cresce sulla roccia)' },
    words: [
      { fa: 'گل', tr: 'gol', en: 'flower', it: 'fiore' },
      { fa: 'سنگ', tr: 'sang', en: 'stone', it: 'pietra' },
    ],
    tip: { en: 'The little -e between two nouns (ezâfe) links them: gol-e sang “flower of stone”, ketâb-e man “my book”. It is heard but not written.', it: 'La piccola -e tra due nomi (ezâfe) li unisce: gol-e sang “fiore di pietra”, ketâb-e man “il mio libro”. Si sente ma non si scrive.' },
  },
  // Mansour
  {
    id: 'faghat-be-khatere-to', artist: 'mansour', fa: 'فقط به خاطر تو', tr: 'faghat be khâter-e to', q: 'Faghat Be Khatere To',
    meaning: { en: 'Only for you', it: 'Solo per te' },
    words: [
      { fa: 'فقط', tr: 'faghat', en: 'only', it: 'solo' },
      { fa: 'به خاطرِ', tr: 'be khâter-e', en: 'for the sake of, because of', it: 'per, a causa di' },
      { fa: 'تو', tr: 'to', en: 'you (one friend)', it: 'tu, te' },
    ],
    tip: { en: 'be khâter-e … is everywhere: be khâter-e bârun “because of the rain”, be khâter-e to “for you”.', it: 'be khâter-e … si usa ovunque: be khâter-e bârun “per la pioggia”, be khâter-e to “per te”.' },
  },
  {
    id: 'vaghti-nisti', artist: 'mansour', fa: 'وقتی نیستی', tr: 'vaghti nisti', q: 'Vaghti Nisti',
    meaning: { en: 'When you are not here', it: 'Quando non ci sei' },
    words: [
      { fa: 'وقتی', tr: 'vaghti', en: 'when', it: 'quando' },
      { fa: 'نیستی', tr: 'nisti', en: 'you are not (here)', it: 'non sei, non ci sei' },
    ],
    tip: { en: 'nist is the “is not” of budan: nistam, nisti, nist. Without a place it means “not here, gone”.', it: 'nist è il “non è” di budan: nistam, nisti, nist. Senza un luogo vuol dire “non c’è, è via”.' },
  },
  {
    id: 'eshgh-e-atashi', artist: 'mansour', fa: 'عشق آتشی', tr: 'eshgh-e âtashi', q: 'Eshghe Atashi',
    meaning: { en: 'Fiery love', it: 'Amore di fuoco' },
    words: [
      { fa: 'عشق', tr: 'eshgh', en: 'love', it: 'amore' },
      { fa: 'آتش', tr: 'âtash', en: 'fire', it: 'fuoco' },
      { fa: 'آتشی', tr: 'âtashi', en: 'fiery, like fire', it: 'focoso, di fuoco' },
    ],
    tip: { en: 'Add -i to a noun to make an adjective: âtash → âtashi “fiery”, Irân → Irâni “Iranian”.', it: 'Aggiungi -i a un nome per farne un aggettivo: âtash → âtashi “di fuoco”, Irân → Irâni “iraniano”.' },
  },
  // Shadmehr Aghili
  {
    id: 'taghdir', artist: 'shadmehr', fa: 'تقدیر', tr: 'taghdir', q: 'Taghdir',
    meaning: { en: 'Fate, destiny', it: 'Il destino' },
    words: [
      { fa: 'تقدیر', tr: 'taghdir', en: 'fate, destiny', it: 'destino' },
      { fa: 'قسمت', tr: 'ghesmat', en: 'fate, “meant to be” (everyday word)', it: 'destino, “era destino” (parola di tutti i giorni)' },
    ],
    tip: { en: 'In daily talk people say ghesmat: ghesmat nabud “it wasn’t meant to be”.', it: 'Nel parlato si dice ghesmat: ghesmat nabud “non era destino”.' },
  },
  {
    id: 'bi-ehsas', artist: 'shadmehr', fa: 'بی‌احساس', tr: 'bi-ehsâs', q: 'Bi Ehsas',
    meaning: { en: 'Heartless (without feeling)', it: 'Senza cuore (senza sentimenti)' },
    words: [
      { fa: 'بی', tr: 'bi', en: 'without, -less', it: 'senza' },
      { fa: 'احساس', tr: 'ehsâs', en: 'feeling', it: 'sentimento' },
    ],
    tip: { en: 'bi- makes “-less” words: bi-kâr “jobless”, bi-pul “broke”, bi-adab “rude”.', it: 'bi- forma parole “senza”: bi-kâr “disoccupato”, bi-pul “al verde”, bi-adab “maleducato”.' },
  },
  {
    id: 'ruz-e-sard', artist: 'shadmehr', fa: 'روز سرد', tr: 'ruz-e sard', q: 'Rooze Sard',
    meaning: { en: 'A cold day', it: 'Un giorno freddo' },
    words: [
      { fa: 'روز', tr: 'ruz', en: 'day', it: 'giorno' },
      { fa: 'سرد', tr: 'sard', en: 'cold', it: 'freddo' },
    ],
    tip: { en: 'Adjectives come after the noun, joined by -e: ruz-e sard “cold day”, châyi-ye dâgh “hot tea”.', it: 'L’aggettivo va dopo il nome, unito da -e: ruz-e sard “giorno freddo”, châyi-ye dâgh “tè caldo”.' },
  },
  // Arash
  {
    id: 'boro-boro', artist: 'arash', fa: 'برو برو', tr: 'boro boro', q: 'Boro Boro',
    meaning: { en: 'Go, go! (leave!)', it: 'Vai, vai! (vattene!)' },
    words: [
      { fa: 'برو', tr: 'boro', en: 'go! (from raftan)', it: 'vai! (da raftan)' },
      { fa: 'نرو', tr: 'naro', en: 'don’t go!', it: 'non andare!' },
    ],
    tip: { en: 'Commands start with be-/bo- and lose it in the negative: boro “go!”, naro “don’t go!”, bekhor “eat!”, nakhor “don’t eat!”.', it: 'L’imperativo inizia con be-/bo- e lo perde al negativo: boro “vai!”, naro “non andare!”, bekhor “mangia!”, nakhor “non mangiare!”.' },
  },
  {
    id: 'tike-tike-kardi', artist: 'arash', fa: 'تیکه تیکه کردی', tr: 'tike tike kardi', q: 'Tike Tike Kardi',
    meaning: { en: 'You tore (it) to pieces', it: 'L’hai fatto a pezzi' },
    words: [
      { fa: 'تیکه', tr: 'tike', en: 'piece (spoken; written tekke)', it: 'pezzo (parlato; scritto tekke)' },
      { fa: 'کردی', tr: 'kardi', en: 'you did / you made', it: 'hai fatto' },
    ],
    tip: { en: 'Saying a word twice spreads it out: tike tike “piece by piece”, kam kam “little by little”, yavâsh yavâsh “slowly, slowly”.', it: 'Ripetere una parola la “distribuisce”: tike tike “a pezzi”, kam kam “a poco a poco”, yavâsh yavâsh “piano piano”.' },
  },
  {
    id: 'dooset-daram', artist: 'arash', fa: 'دوستت دارم', tr: 'dustet dâram', q: 'Dooset Daram',
    meaning: { en: 'I love you', it: 'Ti amo / ti voglio bene' },
    words: [
      { fa: 'دوست داشتن', tr: 'dust dâshtan', en: 'to love, to like', it: 'amare, voler bene' },
      { fa: '-ت', tr: '-et', en: 'you (as object, spoken)', it: 'ti (complemento, parlato)' },
      { fa: 'دارم', tr: 'dâram', en: 'I have / (here) I …', it: 'ho / (qui) io …' },
    ],
    tip: { en: 'Word for word “I have you as a friend”. The same words say “I like it”: dustesh dâram. Written Persian: dustat dâram.', it: 'Parola per parola “ti ho come amico”. Le stesse parole dicono “mi piace”: dustesh dâram. Nel persiano scritto: dustat dâram.' },
  },
]

const FIRST_POEMS: Poem[] = [
  {
    id: 'rumi-ney', poet: { fa: 'مولوی', name: 'Rumi' },
    when: { en: '13th century', it: 'XIII secolo' },
    title: { en: 'The song of the reed flute (opening of the Masnavi)', it: 'Il canto del flauto di canna (inizio del Masnavi)' },
    lines: [
      { fa: 'بشنو این نی چون شکایت می‌کند', tr: 'beshnow in ney chon shekâyat mikonad', en: 'Listen to this reed, how it complains,', it: 'Ascolta questo flauto di canna, come si lamenta,' },
      { fa: 'از جدایی‌ها حکایت می‌کند', tr: 'az jodâyi-hâ hekâyat mikonad', en: 'how it tells the tale of separations:', it: 'come racconta le separazioni:' },
      { fa: 'کز نیستان تا مرا ببریده‌اند', tr: 'kaz neyestân tâ marâ bobride-and', en: '“Ever since they cut me from the reed bed,', it: '“Da quando mi hanno tagliato dal canneto,' },
      { fa: 'در نفیرم مرد و زن نالیده‌اند', tr: 'dar nafiram mard o zan nâlide-and', en: 'men and women have wept at my cry.”', it: 'uomini e donne hanno pianto al mio lamento.”' },
    ],
    note: { en: 'The ney (reed flute) misses the reed bed it was cut from, as the soul misses where it came from. Many people know the first line as “beshnow az ney chon hekâyat mikonad”; this is the wording of the oldest manuscripts. Many singers have set these lines to music.', it: 'Il ney (flauto di canna) rimpiange il canneto da cui è stato tagliato, come l’anima rimpiange la sua origine. Molti conoscono il primo verso come “beshnow az ney chon hekâyat mikonad”; questa è la versione dei manoscritti più antichi. Molti cantanti hanno messo in musica questi versi.' },
  },
  {
    id: 'saadi-bani-adam', poet: { fa: 'سعدی', name: 'Saadi' },
    when: { en: '13th century', it: 'XIII secolo' },
    title: { en: 'All people are one body', it: 'Tutti gli esseri umani sono un solo corpo' },
    lines: [
      { fa: 'بنی‌آدم اعضای یک پیکرند', tr: 'bani âdam a’zâ-ye yek peykarand', en: 'The children of Adam are limbs of one body,', it: 'I figli di Adamo sono membra di un solo corpo,' },
      { fa: 'که در آفرینش ز یک گوهرند', tr: 'ke dar âfarinesh ze yek goharand', en: 'for they were made from one essence.', it: 'perché nella creazione vengono da una sola essenza.' },
      { fa: 'چو عضوی به درد آورد روزگار', tr: 'cho ozvi be dard âvarad ruzegâr', en: 'When life brings pain to one limb,', it: 'Quando la vita fa soffrire un membro,' },
      { fa: 'دگر عضوها را نماند قرار', tr: 'degar ozv-hâ râ namânad gharâr', en: 'the other limbs cannot rest.', it: 'le altre membra non trovano pace.' },
    ],
    note: { en: 'From the Golestân. Every Iranian child learns it at school, and it is often sung and quoted as a message of shared humanity.', it: 'Dal Golestân. Ogni bambino iraniano lo impara a scuola, e viene spesso cantato e citato come messaggio di umanità comune.' },
  },
  {
    id: 'khayyam-ghafele', poet: { fa: 'خیام', name: 'Omar Khayyam' },
    when: { en: '11th–12th century', it: 'XI–XII secolo' },
    title: { en: 'The caravan of life', it: 'La carovana della vita' },
    lines: [
      { fa: 'این قافلهٔ عمر عجب می‌گذرد', tr: 'in ghâfele-ye omr ajab migozarad', en: 'How strangely this caravan of life goes by:', it: 'Com’è strano il passare di questa carovana della vita:' },
      { fa: 'دریاب دمی که با طرب می‌گذرد', tr: 'daryâb dami ke bâ tarab migozarad', en: 'seize the moment that passes in joy.', it: 'cogli l’attimo che passa nella gioia.' },
      { fa: 'ساقی غم فردای حریفان چه خوری', tr: 'sâghi gham-e fardâ-ye harifân che khori', en: 'Cupbearer, why worry about tomorrow for your friends?', it: 'Coppiere, perché ti preoccupi del domani per gli amici?' },
      { fa: 'پیش آر پیاله را که شب می‌گذرد', tr: 'pish âr piyâle râ ke shab migozarad', en: 'Bring the cup, for the night is passing.', it: 'Porta la coppa, ché la notte sta passando.' },
    ],
    note: { en: 'A robâ’i (quatrain), Khayyam’s form: four lines, the 1st, 2nd and 4th rhyme. migozarad “passes” is the same verb you use for time today: zamân migozare.', it: 'Una robâ’i (quartina), la forma di Khayyam: quattro versi, rimano il 1°, il 2° e il 4°. migozarad “passa” è lo stesso verbo che si usa oggi per il tempo: zamân migozare.' },
  },
  {
    id: 'hafez-yusof', poet: { fa: 'حافظ', name: 'Hafez' },
    when: { en: '14th century', it: 'XIV secolo' },
    title: { en: 'Do not grieve', it: 'Non essere triste' },
    lines: [
      { fa: 'یوسف گم‌گشته بازآید به کنعان غم مخور', tr: 'yusof-e gomgashte bâz âyad be kan’ân gham makhor', en: 'Lost Joseph will come back to Canaan: do not grieve.', it: 'Giuseppe perduto tornerà a Canaan: non essere triste.' },
      { fa: 'کلبهٔ احزان شود روزی گلستان غم مخور', tr: 'kolbe-ye ahzân shavad ruzi golestân gham makhor', en: 'The house of sorrows will one day be a rose garden: do not grieve.', it: 'La casa del dolore un giorno sarà un giardino di rose: non essere triste.' },
      { fa: 'ای دل غمدیده حالت به شود دل بد مکن', tr: 'ey del-e ghamdide hâlat beh shavad del bad makon', en: 'O sad heart, you will feel better: do not lose hope,', it: 'O cuore afflitto, starai meglio: non perdere la speranza,' },
      { fa: 'وین سر شوریده بازآید به سامان غم مخور', tr: 'vin sar-e shuride bâz âyad be sâmân gham makhor', en: 'and this troubled mind will find its peace again: do not grieve.', it: 'e questa mente agitata ritroverà la pace: non essere triste.' },
    ],
    note: { en: 'gham makhor, literally “don’t eat sorrow”, is still how Iranians say “don’t worry”. Persians open Hafez’s book at random for advice (fâl-e Hâfez).', it: 'gham makhor, letteralmente “non mangiare il dolore”, è ancora il modo in cui gli iraniani dicono “non preoccuparti”. I persiani aprono il libro di Hafez a caso per un consiglio (fâl-e Hâfez).' },
  },
  {
    id: 'babataher-dide-del', poet: { fa: 'باباطاهر', name: 'Baba Taher' },
    when: { en: '11th century', it: 'XI secolo' },
    title: { en: 'The eye and the heart', it: 'L’occhio e il cuore' },
    lines: [
      { fa: 'ز دست دیده و دل هر دو فریاد', tr: 'ze dast-e dide o del har do faryâd', en: 'I cry out against both the eye and the heart,', it: 'Grido contro entrambi, l’occhio e il cuore,' },
      { fa: 'که هر چه دیده بیند دل کند یاد', tr: 'ke har che dide binad del konad yâd', en: 'for whatever the eye sees, the heart remembers.', it: 'perché tutto ciò che l’occhio vede, il cuore lo ricorda.' },
      { fa: 'بسازم خنجری نیشش ز فولاد', tr: 'besâzam khanjari nishash ze fulâd', en: 'I will make a dagger with a tip of steel,', it: 'Farò un pugnale con la punta d’acciaio,' },
      { fa: 'زنم بر دیده تا دل گردد آزاد', tr: 'zanam bar dide tâ del gardad âzâd', en: 'and strike the eye, so the heart is set free.', it: 'e colpirò l’occhio, perché il cuore sia libero.' },
    ],
    note: { en: 'A dobeyti (two-couplet song) in the style of folk music; singers from villages to concert halls still sing Baba Taher.', it: 'Un dobeyti (canto di due distici) nello stile della musica popolare; da villaggi a sale da concerto, i cantanti cantano ancora Baba Taher.' },
  },
]

export const ARTISTS: Artist[] = [...FIRST_ARTISTS, ...MORE_ARTISTS, ...ASEMAN_ARTISTS]
export const SONGS: Song[] = [...FIRST_SONGS, ...MORE_SONGS, ...ASEMAN_SONGS]
export const POEMS: Poem[] = [...FIRST_POEMS, ...MORE_POEMS]

/** A link that searches for the song, so the learner can hear it where they like to listen. */
export const listenUrl = (artist: Artist, song: Song) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist.name} ${song.q}`)}`

/** A YouTube search for real readings of a poem (by poet and first line, in Persian). */
export const poemListenUrl = (poem: Poem) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${poem.poet.fa} ${poem.lines[0].fa}`)}`
