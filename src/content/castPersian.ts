/**
 * The PersianMeow cast: the 26 people who speak the dialogues and the lesson sentences.
 * Generated from the designer's characters.json (name, id, gender, role); the Persian spelling and
 * Finglish follow the course's own conventions (Leylâ, Ârash, Bâbak, Sârâ, Kurosh…).
 * Their drawings are static files in public/characters/ (URLs: src/content/cast.ts):
 *   <id>_<mood>.svg and <id>_<mood>_talk.svg (mouth open), moods idle | happy | sad | confused | shock,
 *   plus <id>_happy_wave.svg, <id>_happy_scratch.svg and the round <id>_avatar.png.
 * Pishi stays the mascot and is not part of the cast.
 * scripts/check-voices.ts fails if a dialogue speaker is not in this list or gets a voice of the other gender.
 */
import type { CastMember } from './cast.ts'

export const PERSIAN_CAST: readonly CastMember[] = [
  { name: 'Sara', id: 'sara', gender: 'f', fa: 'سارا', tr: 'Sârâ', role: 'young Persian woman (bun, teal top)' },
  { name: 'Artemis', id: 'artemis', gender: 'f', fa: 'آرتمیس', tr: 'Ârtemis', role: 'young Persian woman (long brown wavy hair, saffron top)' },
  { name: 'Hasti', id: 'hasti', gender: 'f', fa: 'هستی', tr: 'Hasti', role: 'trendy Tehrani (pink scarf pushed back, sunglasses, hoops, beige blazer)' },
  { name: 'Aseman', id: 'aseman', gender: 'f', fa: 'آسمان', tr: 'Âsemân', role: 'metalhead (black tee, purple streak, dark lipstick, piercings)' },
  { name: 'Khorshid', id: 'khorshid', gender: 'f', fa: 'خورشید', tr: 'Khorshid', role: 'glam / elegant (red lipstick, gold necklace)' },
  { name: 'Roya', id: 'roya', gender: 'f', fa: 'رویا', tr: 'Royâ', role: 'Shomali (Gilan): side braid with flowers, embroidered red vest, no headscarf' },
  { name: 'Saba', id: 'saba', gender: 'f', fa: 'صبا', tr: 'Sabâ', role: 'Shomali (Mazandaran): red flowered headband, green embroidered vest, no headscarf' },
  { name: 'Darya', id: 'darya', gender: 'f', fa: 'دریا', tr: 'Daryâ', role: 'from Rasht in Gilan (braids, gold coin headband, red top)' },
  { name: 'Sahel', id: 'sahel', gender: 'f', fa: 'ساحل', tr: 'Sâhel', role: 'from Rasht in Gilan (burgundy kelaghayi silk headscarf, teal top)' },
  { name: 'Fara', id: 'fara', gender: 'f', fa: 'فرا', tr: 'Farâ', role: 'Bandari (Persian Gulf): colourful light scarf, bright dress, gold nose ring' },
  { name: 'Nika', id: 'nika', gender: 'f', fa: 'نیکا', tr: 'Nikâ', role: 'metal guitarist (long black hair, red streak, studded choker, black jacket)' },
  { name: 'Tara', id: 'tara', gender: 'f', fa: 'تارا', tr: 'Târâ', role: 'drummer and design student (short pink pixie cut, nose ring, white hoodie)' },
  { name: 'Yasi', id: 'yasi', gender: 'f', fa: 'یاسی', tr: 'Yâsi', role: 'street dancer and rapper (black high ponytail, red bandana, grey hoodie)' },
  { name: 'Sheyda', id: 'sheyda', gender: 'f', fa: 'شیدا', tr: 'Sheydâ', role: 'illustrator with a café gallery (burgundy bob with bangs, round glasses, mustard top)' },
  { name: 'Bahar', id: 'bahar', gender: 'f', fa: 'بهار', tr: 'Bahâr', role: 'photographer and skater (big dark curly hair, nose piercing, green top)' },
  { name: 'Venus', id: 'venus', gender: 'f', fa: 'ونوس', tr: 'Venus', role: 'Italian learner (blonde, red top)' },
  { name: 'Leila', id: 'leila', gender: 'f', fa: 'لیلا', tr: 'Leylâ', role: 'Persian mother / host / shopkeeper / doctor (cute bob haircut)' },
  { name: 'Ziba', id: 'ziba', gender: 'f', fa: 'زیبا', tr: 'Zibâ', role: 'grandmother (grey hair, glasses, teal scarf)' },
  { name: 'Babak', id: 'babak', gender: 'm', fa: 'بابک', tr: 'Bâbak', role: 'Persian dad (grey hair, moustache, glasses)' },
  { name: 'Sasan', id: 'sasan', gender: 'm', fa: 'ساسان', tr: 'Sâsân', role: 'works in the bazaar (spiky black hair, stubble, black jacket, white tee, gold chain)' },
  { name: 'Arash', id: 'arash', gender: 'm', fa: 'آرش', tr: 'Ârash', role: 'young Persian man (dark hair, glasses, purple jumper)' },
  { name: 'Arshia', id: 'arshia', gender: 'm', fa: 'آرشیا', tr: 'Ârshiyâ', role: 'trendy Tehrani (fade haircut, hoodie, gold chain)' },
  { name: 'Dariush', id: 'dariush', gender: 'm', fa: 'داریوش', tr: 'Dâriush', role: 'metalhead (long hair, leather jacket, goatee)' },
  { name: 'Ali', id: 'ali', gender: 'm', fa: 'علی', tr: 'Ali', role: 'Kurdish (black-and-white fringed head wrap, sash, moustache)' },
  { name: 'Kourosh', id: 'kourosh', gender: 'm', fa: 'کوروش', tr: 'Kurosh', role: 'inspired by Kourosh the Great / Cyrus: Achaemenid crown, curled beard, royal purple (history & culture lessons)' },
  { name: 'Aria', id: 'aria', gender: 'm', fa: 'آریا', tr: 'Âriyâ', role: 'foreign learner / partner (blond, blue jumper)' },
]

export const PERSIAN_CAST_BY_NAME: ReadonlyMap<string, CastMember> = new Map(PERSIAN_CAST.map((c) => [c.name, c]))

/** Who each character is: their family, their friends and what they teach (the character bible, as on Instagram). */
export const PERSIAN_ABOUT: Record<string, { en: string; it: string }> = {
  kourosh: { en: 'The grandpa and storyteller, named after Cyrus the Great. Married to Ziba for fifty years; father of Babak and Khorshid. He teaches culture: Hafez, Yalda night, Nowruz and the old stories.', it: 'Il nonno che racconta storie, come Ciro il Grande. Sposato con Ziba da cinquant’anni, padre di Babak e Khorshid. Insegna la cultura: Hafez, la notte di Yalda, il Nowruz e le storie antiche.' },
  ziba: { en: 'Everyone’s Maman Ziba: Kourosh’s wife, mother of Babak and Khorshid. The grandchildren eat at her house every Friday. She teaches food and Persian hospitality.', it: 'La Maman Ziba di tutti: moglie di Kourosh, madre di Babak e Khorshid. I nipoti pranzano da lei ogni venerdì. Insegna la cucina e l’ospitalità persiana.' },
  babak: { en: 'The dad: Sara and Aria’s father, Khorshid’s big brother. Loves tea, backgammon and very long stories. He teaches daily life: the bazaar, the taxi, the tea house.', it: 'Il papà di Sara e Aria, fratello maggiore di Khorshid. Ama il tè, il backgammon e le storie lunghissime. Insegna la vita di tutti i giorni: il bazar, il taxi, la sala da tè.' },
  khorshid: { en: 'Your Persian coach. Kourosh and Ziba’s daughter, Dariush’s wife, mum of Hasti and Arshia, aunt of Sara and Aria. Her name means “sun”.', it: 'La tua coach di persiano. Figlia di Kourosh e Ziba, moglie di Dariush, mamma di Hasti e Arshia, zia di Sara e Aria. Il suo nome significa “sole”.' },
  dariush: { en: 'The rock ’n’ roll dad: Khorshid’s husband, father of Hasti and Arshia, and he still thinks he’s twenty. He teaches the words you hear in songs and films.', it: 'Il papà rock: marito di Khorshid, padre di Hasti e Arshia, e pensa ancora di avere vent’anni. Insegna le parole delle canzoni e dei film.' },
  sara: { en: 'Babak’s daughter and Aria’s big sister. She studies in Tehran and lives with Roya and Saba. She teaches how real Iranians talk. Her name means “pure”.', it: 'Figlia di Babak e sorella maggiore di Aria. Studia a Teheran e vive con Roya e Saba. Insegna come parlano davvero gli iraniani. Il suo nome significa “pura”.' },
  aria: { en: 'Babak’s son, who grew up in Italy: a beginner, like you. Venus’s boyfriend. He makes the mistakes first, so you don’t have to.', it: 'Figlio di Babak, cresciuto in Italia: un principiante, come te. Fidanzato di Venus. Fa gli errori per primo, così tu non devi farli.' },
  venus: { en: 'An Italian learning Persian, like you, and Aria’s girlfriend. Grandma Ziba only speaks Persian with her.', it: 'Un’italiana che impara il persiano, come te, fidanzata di Aria. Nonna Ziba le parla solo in persiano.' },
  hasti: { en: 'Khorshid’s daughter, Sara’s cousin and bestie, Fara’s best friend. She teaches slang, texting and how to sound cool. Her name means “existence”.', it: 'Figlia di Khorshid, cugina e migliore amica di Sara, amica del cuore di Fara. Insegna lo slang, i messaggi e come sembrare cool. Il suo nome significa “esistenza”.' },
  arshia: { en: 'Hasti’s little brother and Aseman’s boyfriend. Loves football, video games and Persian rap: he teaches the Persian young people really speak.', it: 'Fratello minore di Hasti e fidanzato di Aseman. Ama il calcio, i videogiochi e il rap persiano: insegna il persiano che parlano davvero i giovani.' },
  aseman: { en: 'A singer, Arshia’s girlfriend, leader of a band with Nika and Tara. She teaches Persian with songs. Her name means “sky”.', it: 'Cantante, fidanzata di Arshia, guida una band con Nika e Tara. Insegna il persiano con le canzoni. Il suo nome significa “cielo”.' },
  nika: { en: 'The metal girl of Tehran: electric guitar in Aseman’s band. Black clothes, black coffee, loud music. She teaches the words you need at a concert.', it: 'La metallara di Teheran: chitarra elettrica nella band di Aseman. Vestiti neri, caffè nero, musica a tutto volume. Insegna le parole per un concerto.' },
  tara: { en: 'Drummer in Aseman’s band and a graphic-design student, with pink hair. She teaches style, colours and hair.', it: 'Batterista nella band di Aseman e studentessa di grafica, con i capelli rosa. Insegna lo stile, i colori e i capelli.' },
  arash: { en: 'Named after the archer of the Persian myths. Leila’s fiancé and Ali’s best friend since school. He teaches you to survive Tehran: food, directions, traffic.', it: 'Ha il nome dell’arciere dei miti persiani. Fidanzato di Leila e migliore amico di Ali dai tempi della scuola. Ti insegna a sopravvivere a Teheran: cibo, indicazioni, traffico.' },
  leila: { en: 'A teacher, engaged to Arash (the wedding is next spring). She teaches grammar the fun way, and yes, she checks your homework. Her name means “night”.', it: 'Insegnante, fidanzata di Arash (le nozze sono la prossima primavera). Insegna la grammatica in modo divertente, e sì, corregge i compiti. Il suo nome significa “notte”.' },
  sasan: { en: 'Artemis’s husband: they just got married. He works in the bazaar and knows every trick to get a discount: shopping, bargaining and ta’ârof.', it: 'Marito di Artemis: si sono appena sposati. Lavora al bazar e conosce ogni trucco per lo sconto: acquisti, contrattazione e ta’ârof.' },
  artemis: { en: 'Sasan’s wife, named after a brave Persian queen and admiral, and the one who really bargains in the family. She teaches colours, clothes and feelings.', it: 'Moglie di Sasan, con il nome di una coraggiosa regina e ammiraglia persiana: è lei che contratta davvero in famiglia. Insegna i colori, i vestiti e le emozioni.' },
  ali: { en: 'From Sanandaj in Kurdistan. Arash’s best friend and Darya’s boyfriend, and the best Kurdish dancer. He shows you the accents and cultures of Iran.', it: 'Di Sanandaj, nel Kurdistan. Migliore amico di Arash e fidanzato di Darya, e il miglior ballerino curdo. Ti mostra gli accenti e le culture dell’Iran.' },
  darya: { en: 'From Rasht in the green north, Sahel’s big sister and Ali’s girlfriend. She teaches nature, weather and northern food. Her name means “sea”.', it: 'Di Rasht, nel nord verde, sorella maggiore di Sahel e fidanzata di Ali. Insegna la natura, il tempo e la cucina del nord. Il suo nome significa “mare”.' },
  sahel: { en: 'From Rasht, Darya’s little sister: together they are the sea and the shore. She loves trains and road trips, and teaches travel Persian.', it: 'Di Rasht, sorella minore di Darya: insieme sono il mare e la riva. Ama i treni e i viaggi in auto, e insegna il persiano per viaggiare.' },
  fara: { en: 'From Bandar Abbas on the Persian Gulf, Hasti’s best friend from university. She shows you the warm south of Iran.', it: 'Di Bandar Abbas, sul Golfo Persico, migliore amica di Hasti all’università. Ti mostra il caldo sud dell’Iran.' },
  roya: { en: 'Sara and Saba’s roommate in Tehran; they go hiking at weekends. She teaches everyday conversations with friends. Her name means “dream”.', it: 'Coinquilina di Sara e Saba a Teheran; nel fine settimana vanno in montagna. Insegna le conversazioni di tutti i giorni tra amici. Il suo nome significa “sogno”.' },
  saba: { en: 'Sara and Roya’s roommate, who always makes tea at midnight. She teaches words for home, school and everyday life. Her name means “morning breeze”.', it: 'Coinquilina di Sara e Roya, che fa sempre il tè a mezzanotte. Insegna le parole di casa, scuola e vita quotidiana. Il suo nome significa “brezza del mattino”.' },
  yasi: { en: 'Yasaman, but nobody calls her that: a street dancer and rapper from south Tehran, and Arshia’s friend (dance battle every Friday). She teaches real street slang.', it: 'Yasaman, ma nessuno la chiama così: ballerina di strada e rapper del sud di Teheran, amica di Arshia (sfida di ballo ogni venerdì). Insegna il vero slang di strada.' },
  sheyda: { en: 'An illustrator with a tiny café gallery in Tehran, Bahar’s roommate. She teaches art, books and café Persian. Her name means “madly in love”.', it: 'Illustratrice con una piccola galleria-caffè a Teheran, coinquilina di Bahar. Insegna l’arte, i libri e il persiano del caffè. Il suo nome significa “perdutamente innamorata”.' },
  bahar: { en: 'A photographer who skates around Tehran with her camera, Sheyda’s roommate. She shows you modern Tehran: cafés, streets and mountains. Her name means “spring”.', it: 'Fotografa che gira Teheran sullo skate con la macchina fotografica, coinquilina di Sheyda. Ti mostra la Teheran moderna: caffè, strade e montagne. Il suo nome significa “primavera”.' },
}
