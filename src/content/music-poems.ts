/**
 * More sung poems for Learn with music (src/content/music.ts). Persian text as on ganjoor.net (the standard
 * online edition), vowel marks left out; all poets died long ago, so the poems are free to use.
 * "Sung by" notes name singers known to have set the poem to music.
 */
import type { Poem } from './music.ts'

type L4 = [string, string, string, string]
/* @__NO_SIDE_EFFECTS__ */
const x = (en: string, it: string) => ({ en, it })
const POETS = {
  hafez: { poet: { fa: 'حافظ', name: 'Hafez' }, when: x('14th century', 'XIV secolo') },
  rumi: { poet: { fa: 'مولوی', name: 'Rumi' }, when: x('13th century', 'XIII secolo') },
  saadi: { poet: { fa: 'سعدی', name: 'Saadi' }, when: x('13th century', 'XIII secolo') },
  khayyam: { poet: { fa: 'خیام', name: 'Omar Khayyam' }, when: x('11th–12th century', 'XI–XII secolo') },
  babataher: { poet: { fa: 'باباطاهر', name: 'Baba Taher' }, when: x('11th century', 'XI secolo') },
  ferdowsi: { poet: { fa: 'فردوسی', name: 'Ferdowsi' }, when: x('10th–11th century', 'X–XI secolo') },
  bahar: { poet: { fa: 'ملک‌الشعرا بهار', name: 'Malek-o-Sho’arâ Bahâr' }, when: x('1886–1951', '1886–1951') },
  parvin: { poet: { fa: 'پروین اعتصامی', name: 'Parvin E’tesâmi' }, when: x('1907–1941', '1907–1941') },
}
/* @__NO_SIDE_EFFECTS__ */
const p = (id: string, who: keyof typeof POETS, title: { en: string; it: string }, lines: L4[], note: { en: string; it: string }): Poem =>
  ({ id, ...POETS[who], title, lines: lines.map(([fa, tr, en, it]) => ({ fa, tr, en, it })), note })

export const MORE_POEMS: Poem[] = [
  // Hafez
  p('hafez-gol-bar-afshanim', 'hafez', x('Let’s make a new world', 'Facciamo un mondo nuovo'), [
    ['بیا تا گل برافشانیم و می در ساغر اندازیم', 'biyâ tâ gol bar afshânim o mey dar sâghar andâzim', 'Come, let us scatter flowers and pour wine into the cup;', 'Vieni, spargiamo fiori e versiamo vino nella coppa;'],
    ['فلک را سقف بشکافیم و طرحی نو دراندازیم', 'falak râ saghf beshkâfim o tarhi now darandâzim', 'let us split the roof of the sky and lay out a new design.', 'squarciamo il tetto del cielo e tracciamo un disegno nuovo.'],
    ['اگر غم لشکر انگیزد که خون عاشقان ریزد', 'agar gham lashkar angizad ke khun-e âsheghân rizad', 'If sorrow raises an army to spill the blood of lovers,', 'Se il dolore raduna un esercito per versare il sangue degli amanti,'],
    ['من و ساقی به هم تازیم و بنیادش براندازیم', 'man o sâghi be ham tâzim o bonyâdash barandâzim', 'the cupbearer and I will charge together and tear it down.', 'io e il coppiere caricheremo insieme e lo abbatteremo.'],
  ], x('Sung by Shajarian and many others. tarhi now “a new design” is still quoted for any fresh start.', 'Cantata da Shajarian e da molti altri. tarhi now “un disegno nuovo” si cita ancora per ogni nuovo inizio.')),
  p('hafez-del-miravad', 'hafez', x('My heart is slipping away', 'Il cuore mi sfugge'), [
    ['دل می‌رود ز دستم صاحب‌دلان خدا را', 'del miravad ze dastam sâheb-delân khodâ râ', 'My heart is slipping from my hands: you who have hearts, for God’s sake!', 'Il cuore mi sfugge di mano: voi che avete un cuore, per l’amor di Dio!'],
    ['دردا که راز پنهان خواهد شد آشکارا', 'dardâ ke râz-e penhân khâhad shod âshkârâ', 'Alas, the hidden secret will come out into the open.', 'Ahimè, il segreto nascosto verrà alla luce.'],
    ['کشتی‌شکستگانیم ای باد شرطه برخیز', 'kashti-shekastegânim ey bâd-e shorte barkhiz', 'We are shipwrecked: O fair wind, rise up,', 'Siamo naufraghi: o vento favorevole, alzati,'],
    ['باشد که باز بینم دیدار آشنا را', 'bâshad ke bâz binam didâr-e âshnâ râ', 'so that I may see the face of the one I love again.', 'perché io possa rivedere il volto dell’amato.'],
  ], x('Sung by Shajarian and Shahram Nazeri. del az dast raftan “the heart slipping from the hand” means falling in love.', 'Cantata da Shajarian e Shahram Nazeri. del az dast raftan “il cuore che sfugge di mano” vuol dire innamorarsi.')),
  p('hafez-padeshah-e-khuban', 'hafez', x('Come back', 'Torna'), [
    ['ای پادشه خوبان داد از غم تنهایی', 'ey pâdshah-e khubân dâd az gham-e tanhâyi', 'O king of the beautiful, I cry out at the pain of loneliness!', 'O re dei belli, grido per il dolore della solitudine!'],
    ['دل بی تو به جان آمد وقت است که بازآیی', 'del bi to be jân âmad vaght ast ke bâz âyi', 'Without you my heart can bear no more: it is time you came back.', 'Senza di te il cuore non ce la fa più: è ora che torni.'],
    ['دائم گل این بستان شاداب نمی‌ماند', 'dâem gol-e in bostân shâdâb nemimânad', 'The flower of this garden does not stay fresh forever:', 'Il fiore di questo giardino non resta fresco per sempre:'],
    ['دریاب ضعیفان را در وقت توانایی', 'daryâb za’ifân râ dar vaght-e tavânâyi', 'help the weak while you still have the strength.', 'aiuta i deboli finché ne hai la forza.'],
  ], x('Sung by Shajarian, and by Hayedeh. bi to “without you” is the same as in Andy’s song.', 'Cantata da Shajarian, e da Hayedeh. bi to “senza di te” è lo stesso della canzone di Andy.')),
  p('hafez-saba', 'hafez', x('A message on the breeze', 'Un messaggio nella brezza'), [
    ['صبا به لطف بگو آن غزال رعنا را', 'sabâ be lotf begu ân ghazâl-e ra’nâ râ', 'Morning breeze, kindly tell that graceful gazelle', 'Brezza del mattino, di’ con garbo a quella gazzella aggraziata'],
    ['که سر به کوه و بیابان تو داده‌ای ما را', 'ke sar be kuh o biyâbân to dâde-i mâ râ', 'that it is you who sent us wandering over mountains and deserts.', 'che sei tu ad averci mandato a vagare per monti e deserti.'],
    ['شکرفروش که عمرش دراز باد چرا', 'shekar-forush ke omrash derâz bâd cherâ', 'Why does the sugar seller, may he live long,', 'Perché il venditore di zucchero, che viva a lungo,'],
    ['تفقدی نکند طوطی شکرخا را', 'tafaghghodi nakonad tuti-ye shekarkhâ râ', 'never ask after the sugar-loving parrot?', 'non chiede mai del pappagallo goloso di zucchero?'],
  ], x('Sung by Shajarian. In Persian poetry the breeze (sabâ) carries messages between lovers.', 'Cantata da Shajarian. Nella poesia persiana la brezza (sabâ) porta i messaggi tra gli amanti.')),
  p('hafez-dar-azal', 'hafez', x('How love began', 'Come nacque l’amore'), [
    ['در ازل پرتو حسنت ز تجلی دم زد', 'dar azal partov-e hosnat ze tajalli dam zad', 'At the beginning of time the ray of your beauty shone out;', 'All’inizio dei tempi il raggio della tua bellezza si rivelò;'],
    ['عشق پیدا شد و آتش به همه عالم زد', 'eshgh peydâ shod o âtash be hame âlam zad', 'love appeared and set the whole world on fire.', 'nacque l’amore e diede fuoco al mondo intero.'],
    ['جلوه‌ای کرد رخت دید ملک عشق نداشت', 'jelve-i kard rokhat did malak eshgh nadâsht', 'Your face showed itself and saw that the angel had no love;', 'Il tuo volto si mostrò e vide che l’angelo non conosceva l’amore;'],
    ['عین آتش شد از این غیرت و بر آدم زد', 'eyn-e âtash shod az in gheyrat o bar âdam zad', 'burning with this jealousy, it turned to fire and fell upon mankind.', 'ardendo di gelosia, divenne fuoco e si gettò sull’uomo.'],
  ], x('Sung by Shajarian and Salar Aghili. âtash zadan “to set on fire” is everyday Persian too.', 'Cantata da Shajarian e Salar Aghili. âtash zadan “dare fuoco” si usa anche tutti i giorni.')),
  p('hafez-hargez-namirad', 'hafez', x('Love never dies', 'L’amore non muore'), [
    ['هرگز نمیرد آن که دلش زنده شد به عشق', 'hargez namirad ân ke delash zende shod be eshgh', 'Whoever’s heart is brought to life by love never dies:', 'Non muore mai chi ha il cuore reso vivo dall’amore:'],
    ['ثبت است بر جریدهٔ عالم دوام ما', 'sabt ast bar jaride-ye âlam davâm-e mâ', 'our lasting is written in the record of the world.', 'la nostra eternità è scritta nel registro del mondo.'],
  ], x('Sung by Banan. One of the most quoted lines of Hafez, often written on graves and wedding cards.', 'Cantata da Banan. Uno dei versi di Hafez più citati, spesso scritto su tombe e partecipazioni di nozze.')),
  // Rumi
  p('rumi-benamay-rokh', 'rumi', x('Show your face', 'Mostra il tuo volto'), [
    ['بنمای رخ که باغ و گلستانم آرزوست', 'benamây rokh ke bâgh o golestânam ârezust', 'Show your face: I long for the garden and the rose garden.', 'Mostra il volto: desidero il giardino e il roseto.'],
    ['بگشای لب که قند فراوانم آرزوست', 'bogshây lab ke ghand-e farâvânam ârezust', 'Open your lips: I long for sugar in plenty.', 'Apri le labbra: desidero zucchero in abbondanza.'],
    ['ای آفتاب حسن برون آ دمی ز ابر', 'ey âftâb-e hosn borun â dami ze abr', 'O sun of beauty, come out from the cloud for a moment:', 'O sole di bellezza, esci un momento dalla nuvola:'],
    ['کآن چهرهٔ مشعشع تابانم آرزوست', 'kân chehre-ye mosha’sha’-e tâbânam ârezust', 'I long for that radiant, shining face.', 'desidero quel volto radioso e splendente.'],
  ], x('Sung by Shahram Nazeri. ârezust “is my wish” comes from ârezu “wish”, a word you use every day.', 'Cantata da Shahram Nazeri. ârezust “è il mio desiderio” viene da ârezu “desiderio”, parola di tutti i giorni.')),
  p('rumi-morde-bodam', 'rumi', x('I was dead, I came alive', 'Ero morto, sono rinato'), [
    ['مرده بدم زنده شدم گریه بدم خنده شدم', 'morde bodam zende shodam gerye bodam khande shodam', 'I was dead, I came alive; I was tears, I became laughter.', 'Ero morto e sono tornato vivo; ero pianto e sono diventato riso.'],
    ['دولت عشق آمد و من دولت پاینده شدم', 'dowlat-e eshgh âmad o man dowlat-e pâyande shodam', 'The good fortune of love came, and I became lasting fortune.', 'È arrivata la fortuna dell’amore, e sono diventato fortuna eterna.'],
    ['دیدهٔ سیر است مرا جان دلیر است مرا', 'dide-ye sir ast marâ jân-e dalir ast marâ', 'My eyes are content, my soul is brave,', 'Ho occhi sazi, ho un’anima coraggiosa,'],
    ['زهرهٔ شیر است مرا زهرهٔ تابنده شدم', 'zahre-ye shir ast marâ zohre-ye tâbande shodam', 'I have a lion’s courage: I became shining Venus.', 'ho il coraggio di un leone: sono diventato la splendente Venere.'],
  ], x('Sung by Shahram Nazeri and Alireza Ghorbani. gerye “tears, crying” and khande “laughter” are everyday words.', 'Cantata da Shahram Nazeri e Alireza Ghorbani. gerye “pianto” e khande “risata” sono parole di tutti i giorni.')),
  p('rumi-gholam-e-ghamar', 'rumi', x('Speak only of the moon', 'Parla solo della luna'), [
    ['من غلام قمرم غیر قمر هیچ مگو', 'man gholâm-e ghamaram gheyr-e ghamar hich magu', 'I am the servant of the moon: speak of nothing but the moon.', 'Sono servo della luna: non parlare d’altro che della luna.'],
    ['پیش من جز سخن شمع و شکر هیچ مگو', 'pish-e man joz sokhan-e sham’ o shekar hich magu', 'In front of me speak only of the candle and of sugar.', 'Davanti a me parla solo della candela e dello zucchero.'],
    ['سخن رنج مگو جز سخن گنج مگو', 'sokhan-e ranj magu joz sokhan-e ganj magu', 'Don’t talk of pain; talk only of treasure.', 'Non parlare di dolore; parla solo di tesori.'],
    ['ور از این بی‌خبری رنج مبر هیچ مگو', 'var az in bi-khabari ranj mabar hich magu', 'And if you know nothing of this, don’t worry: say nothing.', 'E se di questo non sai nulla, non affliggerti: non dire niente.'],
  ], x('Sung by Alireza Ghorbani and Dariush. hich magu “say nothing” uses the old command ma- (today: na-).', 'Cantata da Alireza Ghorbani e Dariush. hich magu “non dire nulla” usa il vecchio imperativo ma- (oggi: na-).')),
  p('rumi-dela-nazd-e-kasi', 'rumi', x('Sit with those who understand', 'Siediti con chi capisce'), [
    ['دلا نزد کسی بنشین که او از دل خبر دارد', 'delâ nazd-e kasi beneshin ke u az del khabar dârad', 'O heart, sit with someone who knows what a heart is;', 'O cuore, siediti accanto a chi sa cos’è un cuore;'],
    ['به زیر آن درختی رو که او گل‌های تر دارد', 'be zir-e ân derakhti ro ke u golhâ-ye tar dârad', 'go under the tree that has fresh flowers.', 'va’ sotto l’albero che ha fiori freschi.'],
    ['در این بازار عطاران مرو هر سو چو بی‌کاران', 'dar in bâzâr-e attârân maro har su cho bikârân', 'In this bazaar of perfume sellers, don’t wander about like the idle;', 'In questo bazar dei profumieri non girare di qua e di là come i perdigiorno;'],
    ['به دکان کسی بنشین که در دکان شکر دارد', 'be dokkân-e kasi beneshin ke dar dokkân shekar dârad', 'sit in the shop of someone who has sugar in his shop.', 'siediti nella bottega di chi ha zucchero in bottega.'],
  ], x('Sung by Shahram Nazeri. beneshin “sit down!” is exactly what you say today.', 'Cantata da Shahram Nazeri. beneshin “siediti!” è esattamente quello che si dice oggi.')),
  p('rumi-ey-ghowm', 'rumi', x('The beloved is right here', 'L’amato è proprio qui'), [
    ['ای قوم به حج رفته کجایید کجایید', 'ey ghowm-e be hajj rafte kojâyid kojâyid', 'O you who went on pilgrimage, where are you, where are you?', 'O voi partiti in pellegrinaggio, dove siete, dove siete?'],
    ['معشوق همین جاست بیایید بیایید', 'ma’shugh hamin jâst biyâyid biyâyid', 'The beloved is right here: come, come!', 'L’amato è proprio qui: venite, venite!'],
    ['معشوق تو همسایه و دیوار به دیوار', 'ma’shugh-e to hamsâye o divâr be divâr', 'Your beloved is your neighbour, wall to wall with you:', 'Il tuo amato è il tuo vicino, muro a muro:'],
    ['در بادیه سرگشته شما در چه هوایید', 'dar bâdiye sargashte shomâ dar che havâyid', 'what are you looking for, lost in the desert?', 'che cosa cercate, smarriti nel deserto?'],
  ], x('Sung by Shakila and Mohsen Chavoshi. kojâyid? “where are you?” and biyâyid “come!” are everyday Persian.', 'Cantata da Shakila e Mohsen Chavoshi. kojâyid? “dove siete?” e biyâyid “venite!” sono persiano di tutti i giorni.')),
  // Saadi
  p('saadi-sarban', 'saadi', x('Camel driver, go slowly', 'Cammelliere, va’ piano'), [
    ['ای ساربان آهسته رو کآرام جانم می‌رود', 'ey sârbân âheste ro kârâm-e jânam miravad', 'Camel driver, go slowly: the peace of my soul is leaving,', 'Cammelliere, va’ piano: se ne va la pace della mia anima,'],
    ['وآن دل که با خود داشتم با دلستانم می‌رود', 'vân del ke bâ khod dâshtam bâ delsetânam miravad', 'and the heart I had is leaving with the one who stole it.', 'e il cuore che avevo se ne va con chi me l’ha rubato.'],
    ['من مانده‌ام مهجور از او بیچاره و رنجور از او', 'man mânde-am mahjur az u bichâre o ranjur az u', 'I am left behind, far from him, helpless and in pain,', 'Sono rimasto lontano da lui, smarrito e sofferente,'],
    ['گویی که نیشی دور از او در استخوانم می‌رود', 'guyi ke nishi dur az u dar ostokhânam miravad', 'as if, far from him, a needle were going into my bones.', 'come se, lontano da lui, un ago mi entrasse nelle ossa.'],
  ], x('Sung by Shajarian and Shahram Nazeri. âheste “slowly” is everyday Persian: âheste boro! “go slowly!”', 'Cantata da Shajarian e Shahram Nazeri. âheste “piano” è di tutti i giorni: âheste boro! “va’ piano!”')),
  p('saadi-man-nadanestam', 'saadi', x('Better no promise than a broken one', 'Meglio nessuna promessa che una tradita'), [
    ['من ندانستم از اول که تو بی مهر و وفایی', 'man nadânestam az avval ke to bi mehr o vafâyi', 'I didn’t know at first that you had no kindness or faithfulness.', 'Non sapevo all’inizio che eri senza affetto né fedeltà.'],
    ['عهد نابستن از آن به که ببندی و نپایی', 'ahd nâbastan az ân beh ke bebandi o napâyi', 'Better not to make a promise than to make it and not keep it.', 'Meglio non promettere che promettere e non mantenere.'],
    ['دوستان عیب کنندم که چرا دل به تو دادم', 'dustân eyb konandam ke cherâ del be to dâdam', 'Friends blame me: “why did you give your heart to that one?”', 'Gli amici mi rimproverano: “perché gli hai dato il cuore?”'],
    ['باید اول به تو گفتن که چنین خوب چرایی', 'bâyad avval be to goftan ke chenin khub cherâyi', 'First they should ask you: “why are you so lovely?”', 'Prima dovrebbero chiedere a te: “perché sei così bello?”'],
  ], x('Sung by Shahram Nazeri and Mohsen Chavoshi. del dâdan “to give your heart” = to fall in love.', 'Cantata da Shahram Nazeri e Mohsen Chavoshi. del dâdan “dare il cuore” = innamorarsi.')),
  p('saadi-delaram', 'saadi', x('No escape from love', 'Non si sfugge all’amore'), [
    ['هر که دلارام دید از دلش آرام رفت', 'har ke delârâm did az delash ârâm raft', 'Whoever saw the beloved lost the peace of their heart;', 'Chi ha visto l’amata ha perso la pace del cuore;'],
    ['چشم ندارد خلاص هر که در این دام رفت', 'cheshm nadârad khalâs har ke dar in dâm raft', 'whoever falls into this trap cannot hope to escape.', 'chi cade in questa trappola non può sperare di uscirne.'],
    ['یاد تو می‌رفت و ما عاشق و بیدل بدیم', 'yâd-e to miraft o mâ âshegh o bidel bodim', 'Your memory came and went, and we were in love and heartless;', 'Il tuo ricordo andava e veniva, e noi eravamo innamorati e senza cuore;'],
    ['پرده برانداختی کار به اتمام رفت', 'parde barandâkhti kâr be etmâm raft', 'you lifted the veil, and it was all over.', 'hai sollevato il velo, ed è stata la fine.'],
  ], x('Sung by Shajarian. delârâm “the one who calms the heart” is a poetic word for the beloved.', 'Cantata da Shajarian. delârâm “colui che calma il cuore” è una parola poetica per l’amato.')),
  p('saadi-begzar', 'saadi', x('Just let us pass by you', 'Lasciaci solo passare'), [
    ['بگذار تا مقابل روی تو بگذریم', 'begozâr tâ moghâbel-e ru-ye to begzarim', 'Let us just pass in front of your face,', 'Lasciaci passare davanti al tuo volto,'],
    ['دزدیده در شمایل خوب تو بنگریم', 'dozdide dar shamâyel-e khub-e to bengarim', 'and steal a glance at your lovely features.', 'e guardare di nascosto i tuoi bei lineamenti.'],
    ['شوق است در جدایی و جور است در نظر', 'showgh ast dar jodâyi o jowr ast dar nazar', 'Apart there is longing; in your sight there is torment.', 'Lontano c’è il desiderio; davanti a te, il tormento.'],
    ['هم جور به که طاقت شوقت نیاوریم', 'ham jowr beh ke tâghat-e showghat nayâvarim', 'Torment is better, for we cannot bear the longing for you.', 'Meglio il tormento, perché non reggiamo il desiderio di te.'],
  ], x('Sung by Shajarian and Delkash. begozâr “let…!” is also today’s word: bezâr beram “let me go”.', 'Cantata da Shajarian e Delkash. begozâr “lascia…!” si usa anche oggi: bezâr beram “lasciami andare”.')),
  p('saadi-shab-e-feragh', 'saadi', x('The night of separation', 'La notte della separazione'), [
    ['شب فراق که داند که تا سحر چندست', 'shab-e ferâgh ke dânad ke tâ sahar chandast', 'On the night of separation, who knows how long it is until dawn,', 'Nella notte della separazione, chi sa quanto manca all’alba,'],
    ['مگر کسی که به زندان عشق در بندست', 'magar kasi ke be zendân-e eshgh dar bandast', 'except someone chained in the prison of love?', 'se non chi è incatenato nella prigione dell’amore?'],
    ['گرفتم از غم دل راه بوستان گیرم', 'gereftam az gham-e del râh-e bustân giram', 'Suppose that, sad at heart, I take the road to the garden:', 'Mettiamo che, triste nel cuore, io prenda la via del giardino:'],
    ['کدام سرو به بالای دوست مانندست', 'kodâm sarv be bâlâ-ye dust mânandast', 'which cypress is as tall and graceful as my beloved?', 'quale cipresso somiglia alla figura dell’amato?'],
  ], x('Sung by Shahram Nazeri and Homayoun Shajarian. In Persian poetry a tall cypress (sarv) is the beloved’s figure.', 'Cantata da Shahram Nazeri e Homayoun Shajarian. Nella poesia persiana l’alto cipresso (sarv) è la figura dell’amato.')),
  // Khayyam
  p('khayyam-gham-e-farda', 'khayyam', x('Don’t worry about tomorrow', 'Non preoccuparti del domani'), [
    ['ای دوست بیا تا غم فردا نخوریم', 'ey dust biyâ tâ gham-e fardâ nakhorim', 'Come, my friend, let’s not worry about tomorrow,', 'Vieni, amico, non preoccupiamoci del domani,'],
    ['وین یک دم عمر را غنیمت شمریم', 'vin yek dam-e omr râ ghanimat shomarim', 'and treasure this one moment of life.', 'e godiamoci questo unico istante di vita.'],
    ['فردا که ازین دیر فنا درگذریم', 'fardâ ke azin deyr-e fanâ dargozarim', 'Tomorrow, when we leave this house of passing things,', 'Domani, quando lasceremo questa dimora effimera,'],
    ['با هفت‌هزارسالگان سربه‌سریم', 'bâ haft-hezâr-sâlegân sar-be-sarim', 'we’ll be equal with those who died seven thousand years ago.', 'saremo pari a chi è morto settemila anni fa.'],
  ], x('gham khordan, literally “to eat sorrow”, still means “to worry”: gham nakhor! “don’t worry!”', 'gham khordan, letteralmente “mangiare dolore”, vuol dire ancora “preoccuparsi”: gham nakhor! “non preoccuparti!”')),
  p('khayyam-az-amadanam', 'khayyam', x('Why did I come?', 'Perché sono venuto?'), [
    ['از آمدنم نبود گردون را سود', 'az âmadanam nabud gardun râ sud', 'My coming brought the heavens no gain,', 'Il mio arrivo non ha portato alcun guadagno al cielo,'],
    ['وز رفتن من جلال و جاهش نفزود', 'vaz raftan-e man jalâl o jâhash nafzud', 'nor will my going add to their glory;', 'né la mia partenza ne accrescerà la gloria;'],
    ['وز هیچ کسی نیز دو گوشم نشنود', 'vaz hich kasi niz do gusham nashnud', 'and my two ears never heard from anyone', 'e le mie orecchie non hanno mai sentito da nessuno'],
    ['کین آمدن و رفتنم از بهر چه بود', 'kin âmadan o raftanam az bahr-e che bud', 'what this coming and going of mine was for.', 'a che cosa servissero questo mio venire e andare.'],
  ], x('âmadan “to come” and raftan “to go” are among the first verbs you learn; here they mean being born and dying.', 'âmadan “venire” e raftan “andare” sono tra i primi verbi che si imparano; qui vogliono dire nascere e morire.')),
  p('khayyam-kuze', 'khayyam', x('This jug was once a lover', 'Questa brocca era un amante'), [
    ['این کوزه چو من عاشق زاری بوده‌ست', 'in kuze cho man âshegh-e zâri budast', 'This jug, like me, was once a weeping lover,', 'Questa brocca, come me, fu un amante in lacrime,'],
    ['در بند سر زلف نگاری بوده‌ست', 'dar band-e sar-e zolf-e negâri budast', 'caught in the curls of a beautiful one.', 'prigioniero dei riccioli di una bella.'],
    ['این دسته که بر گردن او می‌بینی', 'in daste ke bar gardan-e u mibini', 'This handle you see on its neck', 'Questo manico che vedi sul suo collo'],
    ['دستی‌ست که بر گردن یاری بوده‌ست', 'dastist ke bar gardan-e yâri budast', 'is an arm that was once around a lover’s neck.', 'è un braccio che un tempo cingeva il collo di un’amata.'],
  ], x('Sung by Kourosh Yaghmaei. Khayyam’s jugs are made of the earth of people who lived before us.', 'Cantata da Kourosh Yaghmaei. Le brocche di Khayyam sono fatte con la terra di chi è vissuto prima di noi.')),
  p('khayyam-barkhiz', 'khayyam', x('Enjoy the passing moment', 'Goditi l’attimo che passa'), [
    ['برخیز و مخور غم جهان گذران', 'barkhiz o makhor gham-e jahân-e gozarân', 'Get up, and don’t grieve over this passing world;', 'Alzati, e non affliggerti per questo mondo che passa;'],
    ['بنشین و دمی به شادمانی گذران', 'beneshin o dami be shâdmâni gozarân', 'sit down and spend a moment in joy.', 'siediti e passa un momento nella gioia.'],
    ['در طبع جهان اگر وفایی بودی', 'dar tab’-e jahân agar vafâyi budi', 'If the world had any faithfulness in its nature,', 'Se il mondo avesse un po’ di fedeltà nella sua natura,'],
    ['نوبت به تو خود نیامدی از دگران', 'nowbat be to khod nayâmadi az degarân', 'your turn would never have come after the others.', 'il tuo turno non sarebbe mai arrivato dopo gli altri.'],
  ], x('Sung by Banan and Salar Aghili. nowbat “turn” is everyday: nowbat-e shomâst “it’s your turn”.', 'Cantata da Banan e Salar Aghili. nowbat “turno” è di tutti i giorni: nowbat-e shomâst “tocca a lei”.')),
  p('khayyam-ey-kash', 'khayyam', x('If only', 'Se solo'), [
    ['ای کاش که جای آرمیدن بودی', 'ey kâsh ke jâ-ye ârmidan budi', 'If only there were a place to rest,', 'Se solo ci fosse un luogo per riposare,'],
    ['یا این ره دور را رسیدن بودی', 'yâ in rah-e dur râ residan budi', 'or this long road had an end;', 'o se questa lunga strada avesse una fine;'],
    ['کاش از پی صد هزار سال از دل خاک', 'kâsh az pey-e sad hezâr sâl az del-e khâk', 'if only, after a hundred thousand years, from the heart of the earth', 'se solo, dopo centomila anni, dal cuore della terra'],
    ['چون سبزه امید بر دمیدن بودی', 'chon sabze omid-e bar damidan budi', 'we could hope to sprout again like grass.', 'potessimo sperare di rispuntare come l’erba.'],
  ], x('Sung by Shajarian. kâsh “if only” is how you make a wish today too: kâsh inja budi “I wish you were here”.', 'Cantata da Shajarian. kâsh “magari” si usa anche oggi: kâsh inja budi “vorrei che fossi qui”.')),
  // Baba Taher (Lori-flavoured Persian: te = you, vinam = I see, diram = I have)
  p('babataher-sahra', 'babataher', x('I see you everywhere', 'Ti vedo ovunque'), [
    ['به صحرا بنگرم صحرا ته وینم', 'be sahrâ bengaram sahrâ te vinam', 'If I look at the plain, I see you in the plain;', 'Se guardo la pianura, vedo te nella pianura;'],
    ['به دریا بنگرم دریا ته وینم', 'be daryâ bengaram daryâ te vinam', 'if I look at the sea, I see you in the sea;', 'se guardo il mare, vedo te nel mare;'],
    ['به هر جا بنگرم کوه و در و دشت', 'be har jâ bengaram kuh o dar o dasht', 'wherever I look, at mountain, valley and plain,', 'ovunque guardi, monti, valli e pianure,'],
    ['نشان روی زیبای ته وینم', 'neshân-e ru-ye zibâ-ye te vinam', 'I see a sign of your beautiful face.', 'vedo un segno del tuo bel volto.'],
  ], x('Sung by Shajarian and Vigen. Baba Taher wrote in a local dialect: te = to “you”, vinam = mibinam “I see”.', 'Cantata da Shajarian e Vigen. Baba Taher scriveva in un dialetto locale: te = to “tu”, vinam = mibinam “vedo”.')),
  p('babataher-deli-diram', 'babataher', x('A heart that buys love', 'Un cuore che compra amore'), [
    ['دلی دیرم خریدار محبت', 'deli diram kharidâr-e mohabbat', 'I have a heart that buys love,', 'Ho un cuore che compra amore,'],
    ['کز او گرم است بازار محبت', 'kaz u garm ast bâzâr-e mohabbat', 'that keeps love’s market busy.', 'che tiene vivo il mercato dell’amore.'],
    ['لباسی دوختم بر قامت دل', 'lebâsi dukhtam bar ghâmat-e del', 'I sewed a garment to fit my heart,', 'Ho cucito un abito su misura per il cuore,'],
    ['ز پود محنت و تار محبت', 'ze pud-e mehnat o târ-e mohabbat', 'woven from a weft of hardship and a warp of love.', 'tessuto con la trama della fatica e l’ordito dell’amore.'],
  ], x('Sung by Shajarian and Sima Bina. diram = dâram “I have”; bâzâr garm ast “the market is warm” means business is lively.', 'Cantata da Shajarian e Sima Bina. diram = dâram “ho”; bâzâr garm ast “il mercato è caldo” vuol dire che gli affari vanno bene.')),
  p('babataher-khosha', 'babataher', x('Happy are those who love you', 'Beati quelli che ti amano'), [
    ['خوشا آنان که سودای ته دیرند', 'khoshâ ânân ke sowdâ-ye te dirand', 'Happy are those who are crazy about you,', 'Beati quelli che sono pazzi di te,'],
    ['که سر پیوسته در پای ته دیرند', 'ke sar peyvaste dar pâ-ye te dirand', 'who always lay their head at your feet.', 'che posano sempre il capo ai tuoi piedi.'],
    ['به دل دیرم تمنای کسانی', 'be del diram tamannâ-ye kasâni', 'In my heart I long for those', 'Nel cuore desidero coloro'],
    ['که اندر دل تمنای ته دیرند', 'ke andar del tamannâ-ye te dirand', 'who long for you in their hearts.', 'che nel cuore desiderano te.'],
  ], x('Sung by Shajarian. khoshâ … “happy are …” starts many proverbs.', 'Cantata da Shajarian. khoshâ … “beati …” apre molti proverbi.')),
  p('babataher-del-delbar', 'babataher', x('Heart and beloved are one', 'Cuore e amato sono uno'), [
    ['اگر دل دلبر و دلبر کدام است', 'agar del delbar o delbar kodâm ast', 'If the heart is the beloved, then which is the beloved?', 'Se il cuore è l’amato, allora chi è l’amato?'],
    ['وگر دلبر دل و دل را چه نام است', 'vagar delbar del o del râ che nâm ast', 'And if the beloved is the heart, what is the heart called?', 'E se l’amato è il cuore, come si chiama il cuore?'],
    ['دل و دلبر به هم آمیته وینم', 'del o delbar be ham âmite vinam', 'I see heart and beloved mixed together;', 'Vedo cuore e amato mescolati insieme;'],
    ['ندونم دل که و دلبر کدام است', 'nadunam del ke o delbar kodâm ast', 'I don’t know which is the heart and which the beloved.', 'non so quale sia il cuore e quale l’amato.'],
  ], x('A word game on del “heart” and delbar “heart-taker, beloved”. nadunam = nemidânam “I don’t know”.', 'Un gioco di parole su del “cuore” e delbar “ruba-cuori, amato”. nadunam = nemidânam “non so”.')),
  // Ferdowsi
  p('ferdowsi-be-nam', 'ferdowsi', x('The first line of the Shâhnâme', 'Il primo verso dello Shâhnâme'), [
    ['به نام خداوند جان و خرد', 'be nâm-e khodâvand-e jân o kherad', 'In the name of the Lord of soul and wisdom,', 'Nel nome del Signore dell’anima e della saggezza,'],
    ['کز این برتر اندیشه برنگذرد', 'kaz in bartar andishe bar nagozarad', 'beyond whom no thought can rise.', 'oltre il quale nessun pensiero può salire.'],
  ], x('The opening of the Shâhnâme, the Book of Kings. be nâm-e … “in the name of …” still opens speeches and books.', 'L’inizio dello Shâhnâme, il Libro dei Re. be nâm-e … “nel nome di …” apre ancora discorsi e libri.')),
  p('ferdowsi-tavana', 'ferdowsi', x('Knowledge is power', 'Il sapere è potere'), [
    ['توانا بود هر که دانا بود', 'tavânâ bovad har ke dânâ bovad', 'Whoever is wise is strong;', 'Chi è saggio è forte;'],
    ['ز دانش دل پیر برنا بود', 'ze dânesh del-e pir bornâ bovad', 'through knowledge an old heart stays young.', 'con il sapere un cuore vecchio resta giovane.'],
  ], x('Every Iranian knows the first line: it is written on schools and school books.', 'Ogni iraniano conosce il primo verso: è scritto su scuole e libri scolastici.')),
  // Bahar
  p('bahar-morgh-e-sahar', 'bahar', x('Bird of dawn', 'Uccello dell’alba'), [
    ['مرغ سحر ناله سر کن', 'morgh-e sahar nâle sar kon', 'Bird of dawn, begin your lament,', 'Uccello dell’alba, intona il tuo lamento,'],
    ['داغ مرا تازه‌تر کن', 'dâgh-e marâ tâzetar kon', 'make my wound fresh again.', 'riapri la mia ferita.'],
    ['زآه شرربار این قفس را', 'zâh-e shararbâr in ghafas râ', 'With your fiery sigh, this cage:', 'Con il tuo sospiro infuocato, questa gabbia:'],
    ['برشکن و زیر و زبر کن', 'bar shekan o zir o zebar kon', 'break it open and turn it upside down.', 'spezzala e mettila sottosopra.'],
  ], x('The song Shajarian, Googoosh and Homayoun Shajarian sang (see Songs). zir o zebar kardan “to turn upside down” is everyday Persian.', 'La canzone cantata da Shajarian, Googoosh e Homayoun Shajarian (vedi Canzoni). zir o zebar kardan “mettere sottosopra” è di tutti i giorni.')),
  // Parvin E'tesami
  p('parvin-mohtaseb', 'parvin', x('The drunk and the morals officer', 'L’ubriaco e il guardiano dei costumi'), [
    ['محتسب مستی به ره دید و گریبانش گرفت', 'mohtaseb masti be rah did o garibânash gereft', 'A morals officer saw a drunk on the road and grabbed him by the collar.', 'Un guardiano dei costumi vide un ubriaco per strada e lo afferrò per il bavero.'],
    ['مست گفت ای دوست این پیراهن است افسار نیست', 'mast goft ey dust in pirâhan ast afsâr nist', 'The drunk said: “Friend, this is a shirt, not a halter.”', 'L’ubriaco disse: “Amico, questa è una camicia, non una cavezza.”'],
    ['گفت مستی زان سبب افتان و خیزان می‌روی', 'goft masti zân sabab oftân o khizân miravi', 'He said: “You’re drunk, that’s why you stagger as you walk.”', 'Disse: “Sei ubriaco, per questo cammini barcollando.”'],
    ['گفت جرم راه رفتن نیست ره هموار نیست', 'goft jorm-e râh raftan nist rah hamvâr nist', 'He said: “The fault isn’t my walking: the road is not level.”', 'Disse: “La colpa non è del mio camminare: è la strada che non è piana.”'],
  ], x('Sung by Alireza Assar. A sharp poem about who is really to blame. pirâhan “shirt” is everyday Persian.', 'Cantata da Alireza Assar. Una poesia pungente su chi abbia davvero la colpa. pirâhan “camicia” è di tutti i giorni.')),
  p('parvin-ey-del', 'parvin', x('Don’t grieve over the world', 'Non affliggerti per il mondo'), [
    ['ای دل عبث مخور غم دنیا را', 'ey del abas makhor gham-e donyâ râ', 'O heart, don’t grieve in vain over the world;', 'O cuore, non affliggerti invano per il mondo;'],
    ['فکرت مکن نیامده فردا را', 'fekrat makon nayâmade fardâ râ', 'don’t worry about a tomorrow that hasn’t come.', 'non pensare a un domani che non è ancora arrivato.'],
    ['کنج قفس چو نیک بیندیشی', 'konj-e ghafas cho nik biyandishi', 'If you think about it well, the corner of a cage', 'Se ci pensi bene, l’angolo di una gabbia'],
    ['چون گلشن است مرغ شکیبا را', 'chon golshan ast morgh-e shakibâ râ', 'is like a rose garden to a patient bird.', 'è come un roseto per un uccello paziente.'],
  ], x('Parvin E’tesâmi (1907–1941) is the best-loved woman poet of classical style. donyâ “world” is an everyday word.', 'Parvin E’tesâmi (1907–1941) è la poetessa di stile classico più amata. donyâ “mondo” è una parola di tutti i giorni.')),
]
