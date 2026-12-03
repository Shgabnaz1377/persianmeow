import type { WritingTask } from '../types.ts'

export const DRAFT: Record<string, { writing: WritingTask; it: { prompt: string; model: string } }> = {
  'a2-home': {
    writing: {
      prompt: 'Describe your home in 4–5 sentences: how many rooms it has, what is in them, and where things are.',
      minWords: 25,
      mustUse: [
        { fa: 'اتاق', tr: 'otâgh' },
        { fa: 'هست', tr: 'hast' },
        { fa: 'روی', tr: 'ru-ye', also: ['ru'] },
        { fa: 'کنار', tr: 'kenâr-e', also: ['kenâr'] },
      ],
      model: {
        fa: 'خانه‌ی من کوچک است و دو اتاق دارد. در پذیرایی یک مبل بزرگ و یک فرش قرمز هست. فرش روی زمین است و مبل کنار پنجره است. آشپزخانه کوچک است، ولی یک یخچال نو دارد. کتاب‌های من روی میز اتاق خواب است.',
        tr: 'khâne-ye man kuchak ast va do otâgh dârad. dar pazirâyi yek mobl-e bozorg va yek farsh-e ghermez hast. farsh ru-ye zamin ast va mobl kenâr-e panjare ast. âshpazkhâne kuchak ast, vali yek yakhchâl-e now dârad. ketâbhâ-ye man ru-ye miz-e otâgh-e khâb ast.',
        en: 'My home is small and has two rooms. In the living room there is a big sofa and a red carpet. The carpet is on the floor and the sofa is next to the window. The kitchen is small, but it has a new fridge. My books are on the table in the bedroom.',
      },
    },
    it: {
      prompt: 'Descrivi casa tua in 4–5 frasi: quante stanze ha, cosa c\'è dentro e dove si trovano le cose.',
      model: 'Casa mia è piccola e ha due stanze. Nel soggiorno c\'è un grande divano e un tappeto rosso. Il tappeto è sul pavimento e il divano è vicino alla finestra. La cucina è piccola, ma ha un frigorifero nuovo. I miei libri sono sul tavolo della camera da letto.',
    },
  },

  'a2-shopping': {
    writing: {
      prompt: 'Write 4–5 sentences about something you want to buy in a shop: what it is, its colour and size, and what you think of the price.',
      minWords: 30,
      mustUse: [
        { fa: 'قیمت', tr: 'gheymat' },
        { fa: 'اندازه', tr: 'andâze' },
        { fa: 'گران', tr: 'gerân', also: ['گرون', 'gerun'] },
        { fa: 'تخفیف', tr: 'takhfif' },
        { fa: 'را', tr: 'râ', also: ['رو', 'ro'] },
      ],
      model: {
        fa: 'امروز به یک مغازه می‌روم، چون یک پیراهن نو می‌خواهم. پیراهن آبی را در اندازه‌ی بزرگ می‌خواهم. این مغازه پیراهن‌های قرمز هم دارد، ولی رنگ آبی را بیشتر دوست دارم. قیمت این پیراهن هشتصد هزار تومان است. خیلی گران است، پس کمی تخفیف می‌خواهم.',
        tr: 'emruz be yek maghâze miravam, chon yek pirâhan-e now mikhâham. pirâhan-e âbi râ dar andâze-ye bozorg mikhâham. in maghâze pirâhanhâ-ye ghermez ham dârad, vali rang-e âbi râ bishtar dust dâram. gheymat-e in pirâhan hashtsad hezâr tomân ast. kheyli gerân ast, pas kami takhfif mikhâham.',
        en: 'Today I\'m going to a shop, because I want a new shirt. I want the blue shirt in a large size. This shop also has red shirts, but I like blue more. The price of this shirt is eight hundred thousand tomans. It\'s very expensive, so I\'d like a small discount.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi su qualcosa che vuoi comprare in un negozio: che cos\'è, il colore e la taglia, e cosa pensi del prezzo.',
      model: 'Oggi vado in un negozio, perché voglio una camicia nuova. Voglio la camicia blu in taglia grande. Questo negozio ha anche camicie rosse, ma il blu mi piace di più. Il prezzo di questa camicia è ottocentomila toman. È molto cara, quindi vorrei un piccolo sconto.',
    },
  },

  'a2-restaurant': {
    writing: {
      prompt: 'Write 4–5 sentences about a meal in a restaurant with a friend: what you order for each of you, how the food is, and who pays.',
      minWords: 30,
      mustUse: [
        { fa: 'برای', tr: 'barâ-ye', also: ['barâye'] },
        { fa: 'سفارش', tr: 'sefâresh' },
        { fa: 'خوشمزه', tr: 'khoshmaze' },
        { fa: 'صورت‌حساب', tr: 'surathesâb' },
      ],
      model: {
        fa: 'امشب با دوستم به یک رستوران ایرانی می‌روم. گارسون منو را می‌آورد و ما سفارش می‌دهیم. برای من یک چلوکباب و برای دوستم خورشت قیمه، با دو تا دوغ. غذای این رستوران خیلی خوشمزه است. بعد از غذا صورت‌حساب را می‌خواهم و خودم حساب می‌کنم.',
        tr: "emshab bâ dustam be yek restorân-e irâni miravam. gârson menu râ miâvarad va mâ sefâresh midahim. barâ-ye man yek chelokabâb va barâ-ye dustam khoresht-e gheyme, bâ do tâ dugh. ghazâ-ye in restorân kheyli khoshmaze ast. ba'd az ghazâ surathesâb râ mikhâham va khodam hesâb mikonam.",
        en: 'Tonight I\'m going to a Persian restaurant with my friend. The waiter brings the menu and we order. A chelo kebab for me and gheyme stew for my friend, with two dooghs. The food in this restaurant is very tasty. After the meal I ask for the bill and I pay myself.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi su un pasto al ristorante con un amico: cosa ordinate tu e lui, com\'è il cibo e chi paga.',
      model: 'Stasera vado in un ristorante persiano con il mio amico. Il cameriere porta il menù e noi ordiniamo. Per me un chelo kebab e per il mio amico lo stufato gheyme, con due doogh. Il cibo di questo ristorante è buonissimo. Dopo il pasto chiedo il conto e pago io.',
    },
  },

  'a2-routine': {
    writing: {
      prompt: 'Describe your morning routine in 4–5 sentences: when you wake up, what you do first and next, and what you do yourself.',
      minWords: 30,
      mustUse: [
        { fa: 'بیدار', tr: 'bidâr' },
        { fa: 'دوش', tr: 'dush' },
        { fa: 'مسواک', tr: 'mesvâk' },
        { fa: 'لباس', tr: 'lebâs' },
        { fa: 'خودم', tr: 'khodam', also: ['خودش', 'khodash', 'خودت', 'khodet', 'خودمان', 'khodemân'] },
      ],
      model: {
        fa: 'من هر روز ساعت هفت بیدار می‌شوم. اول دوش می‌گیرم و مسواک می‌زنم. بعد جلوی آینه صورتم را می‌شویم و لباس می‌پوشم. خودم صبحانه درست می‌کنم: نان، پنیر و چای. ساعت هشت سر کار می‌روم.',
        tr: "man har ruz sâ'at-e haft bidâr mishavam. avval dush migiram va mesvâk mizanam. ba'd jelo-ye âyne suratam râ mishuyam va lebâs mipusham. khodam sobhâne dorost mikonam: nân, panir va chây. sâ'at-e hasht sar-e kâr miravam.",
        en: 'Every day I wake up at seven. First I take a shower and brush my teeth. Then I wash my face in front of the mirror and get dressed. I make breakfast myself: bread, cheese and tea. At eight I go to work.',
      },
    },
    it: {
      prompt: 'Descrivi la tua routine del mattino in 4–5 frasi: a che ora ti svegli, cosa fai prima e dopo, e cosa fai da solo.',
      model: 'Ogni giorno mi sveglio alle sette. Prima faccio la doccia e mi lavo i denti. Poi mi lavo la faccia davanti allo specchio e mi vesto. La colazione la preparo da solo: pane, formaggio e tè. Alle otto vado al lavoro.',
    },
  },

  'a2-free-time': {
    writing: {
      prompt: 'Write 4–5 sentences about your hobbies: what you like doing and how often you do it.',
      minWords: 30,
      mustUse: [
        { fa: 'دوست دارم', tr: 'dust dâram', also: ['دوست داری', 'dust dâri', 'دوست دارد', 'dust dârad', 'دوست داریم', 'dust dârim'] },
        { fa: 'معمولاً', tr: "ma'mulan" },
        { fa: 'گاهی', tr: 'gâhi' },
        { fa: 'هیچ‌وقت', tr: 'hichvaght' },
        { fa: 'هفته‌ای', tr: 'hafte-i' },
      ],
      model: {
        fa: 'من کتاب خواندن را خیلی دوست دارم و معمولاً شب‌ها کتاب می‌خوانم. هفته‌ای دو بار به استخر می‌روم، چون شنا را هم دوست دارم. آخر هفته‌ها گاهی با دوستانم به کوه می‌رویم. همیشه موسیقی ایرانی گوش می‌دهم، ولی هیچ‌وقت تلویزیون نمی‌بینم.',
        tr: "man ketâb khândan râ kheyli dust dâram va ma'mulan shabhâ ketâb mikhânam. hafte-i do bâr be estakhr miravam, chon shenâ râ ham dust dâram. âkhar-e haftehâ gâhi bâ dustânam be kuh miravim. hamishe musighi-ye irâni gush midaham, vali hichvaght televiziyon nemibinam.",
        en: 'I really like reading and I usually read in the evenings. I go to the pool twice a week, because I like swimming too. At weekends my friends and I sometimes go to the mountains. I always listen to Persian music, but I never watch TV.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi sui tuoi hobby: cosa ti piace fare e quanto spesso lo fai.',
      model: 'Mi piace molto leggere e di solito leggo la sera. Vado in piscina due volte a settimana, perché mi piace anche nuotare. Nei fine settimana a volte vado in montagna con i miei amici. Ascolto sempre musica persiana, ma non guardo mai la televisione.',
    },
  },

  'a2-adverbs': {
    writing: {
      prompt: 'Write 4–5 sentences about how people in your family do things: who drives fast or slowly, who speaks loudly, who speaks Persian well.',
      minWords: 30,
      mustUse: [
        { fa: 'تند', tr: 'tond' },
        { fa: 'یواش', tr: 'yavâsh' },
        { fa: 'بلند', tr: 'boland' },
        { fa: 'رانندگی', tr: 'rânandegi' },
        { fa: 'حرف', tr: 'harf' },
      ],
      model: {
        fa: 'پدرم خیلی تند رانندگی می‌کند، ولی مادرم یواش و درست رانندگی می‌کند. برادرم همیشه بلند حرف می‌زند. خواهرم خیلی خوب فارسی حرف می‌زند. من هنوز فارسی را راحت نمی‌خوانم، ولی هر روز یاد می‌گیرم.',
        tr: 'pedaram kheyli tond rânandegi mikonad, vali mâdaram yavâsh va dorost rânandegi mikonad. barâdaram hamishe boland harf mizanad. khâharam kheyli khub fârsi harf mizanad. man hanuz fârsi râ râhat nemikhânam, vali har ruz yâd migiram.',
        en: 'My father drives very fast, but my mother drives slowly and carefully. My brother always talks loudly. My sister speaks Persian very well. I still can\'t read Persian easily, but I\'m learning every day.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi su come fanno le cose le persone della tua famiglia: chi guida veloce o piano, chi parla ad alta voce, chi parla bene il persiano.',
      model: 'Mio padre guida molto veloce, ma mia madre guida piano e con attenzione. Mio fratello parla sempre ad alta voce. Mia sorella parla molto bene il persiano. Io non leggo ancora il persiano con facilità, ma imparo ogni giorno.',
    },
  },

  'a2-city': {
    writing: {
      prompt: 'Write 4–5 sentences giving a friend directions from the metro station to your home.',
      minWords: 30,
      mustUse: [
        { fa: 'ایستگاه', tr: 'istgâh' },
        { fa: 'مستقیم', tr: 'mostaghim' },
        { fa: 'چهارراه', tr: 'chahârrâh' },
        { fa: 'بپیچ', tr: 'bepich' },
        { fa: 'کوچه', tr: 'kuche' },
      ],
      model: {
        fa: 'از ایستگاه مترو بیرون بیا و مستقیم برو. سر چهارراه به راست بپیچ. بعد از میدان به چپ بپیچ و به کوچه‌ی دوم برو. خانه‌ی ما آخر کوچه است، نزدیک یک پارک. با تاکسی نیا، چون ساعت پنج ترافیک خیلی زیاد است.',
        tr: "az istgâh-e metro birun biâ va mostaghim boro. sar-e chahârrâh be râst bepich. ba'd az meydân be chap bepich va be kuche-ye dovvom boro. khâne-ye mâ âkhar-e kuche ast, nazdik-e yek pârk. bâ tâksi nayâ, chon sâ'at-e panj terâfik kheyli ziyâd ast.",
        en: 'Come out of the metro station and go straight on. At the intersection turn right. After the square turn left and go into the second alley. Our house is at the end of the alley, near a park. Don\'t come by taxi, because at five there\'s a lot of traffic.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi per spiegare a un amico la strada dalla stazione della metro a casa tua.',
      model: 'Esci dalla stazione della metro e vai dritto. All\'incrocio gira a destra. Dopo la piazza gira a sinistra e prendi il secondo vicolo. Casa nostra è in fondo al vicolo, vicino a un parco. Non venire in taxi, perché alle cinque c\'è tantissimo traffico.',
    },
  },

  'a2-transport': {
    writing: {
      prompt: 'Write 4–5 sentences about a trip you are planning by train: the ticket, when the train leaves and arrives, and how long the journey takes.',
      minWords: 30,
      mustUse: [
        { fa: 'بلیت', tr: 'belit' },
        { fa: 'رفت و برگشت', tr: 'raft o bargasht' },
        { fa: 'حرکت', tr: 'harekat' },
        { fa: 'می‌رسد', tr: 'miresad', also: ['می‌رسیم', 'miresim', 'می‌رسم', 'miresam', 'میرسه', 'mirese'] },
        { fa: 'تا', tr: 'tâ' },
      ],
      model: {
        fa: 'جمعه با قطار به مشهد می‌روم و یک بلیت رفت و برگشت می‌خرم. قطار ساعت نه شب از راه‌آهن تهران حرکت می‌کند و ساعت شش و نیم صبح به مشهد می‌رسد. از تهران تا مشهد با قطار ده ساعت طول می‌کشد. هواپیما زودتر می‌رسد، ولی بلیتش خیلی گران است.',
        tr: "jom'e bâ ghatâr be Mashhad miravam va yek belit-e raft o bargasht mikharam. ghatâr sâ'at-e noh-e shab az râh-âhan-e Tehrân harekat mikonad va sâ'at-e shesh o nim-e sobh be Mashhad miresad. az Tehrân tâ Mashhad bâ ghatâr dah sâ'at tul mikeshad. havâpeymâ zudtar miresad, vali belitash kheyli gerân ast.",
        en: 'On Friday I\'m going to Mashhad by train and I\'m buying a return ticket. The train leaves Tehran station at nine in the evening and arrives in Mashhad at half past six in the morning. From Tehran to Mashhad takes ten hours by train. The plane gets there sooner, but its ticket is very expensive.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi su un viaggio in treno che stai organizzando: il biglietto, quando parte e arriva il treno, e quanto dura il viaggio.',
      model: 'Venerdì vado a Mashhad in treno e compro un biglietto di andata e ritorno. Il treno parte dalla stazione di Teheran alle nove di sera e arriva a Mashhad alle sei e mezza del mattino. Da Teheran a Mashhad in treno ci vogliono dieci ore. L\'aereo arriva prima, ma il biglietto è molto caro.',
    },
  },

  'a2-cooking': {
    writing: {
      prompt: 'Write a short recipe in 4–5 sentences: what you need, then what to do first, next and last.',
      minWords: 30,
      mustUse: [
        { fa: 'کیلو', tr: 'kilo' },
        { fa: 'خرد کن', tr: 'khord kon' },
        { fa: 'لیوان', tr: 'livân' },
        { fa: 'قاشق', tr: 'ghâshogh' },
        { fa: 'بپز', tr: 'bepaz' },
      ],
      model: {
        fa: 'برای این غذا نیم کیلو گوشت، دو پیاز و سه گوجه‌فرنگی لازم است. اول پیاز را خرد کنید و در روغن سرخ کنید. بعد گوشت را با پیاز سرخ کنید و گوجه‌فرنگی و دو لیوان آب بریزید. یک قاشق نمک هم بریزید، نه بیشتر. غذا را دو ساعت روی آتش کم بپزید.',
        tr: "barâ-ye in ghazâ nim kilo gusht, do piyâz va se gojefarangi lâzem ast. avval piyâz râ khord konid va dar roghan sorkh konid. ba'd gusht râ bâ piyâz sorkh konid va gojefarangi va do livân âb berizid. yek ghâshogh namak ham berizid, na bishtar. ghazâ râ do sâ'at ru-ye âtash-e kam bepazid.",
        en: 'For this dish you need half a kilo of meat, two onions and three tomatoes. First chop the onion and fry it in oil. Then fry the meat with the onion and add the tomatoes and two glasses of water. Add a spoonful of salt too, no more. Cook the food for two hours on a low heat.',
      },
    },
    it: {
      prompt: 'Scrivi una breve ricetta in 4–5 frasi: cosa serve, poi cosa fare prima, dopo e alla fine.',
      model: 'Per questo piatto servono mezzo chilo di carne, due cipolle e tre pomodori. Prima tagliate la cipolla e friggetela nell\'olio. Poi rosolate la carne con la cipolla e aggiungete i pomodori e due bicchieri d\'acqua. Aggiungete anche un cucchiaio di sale, non di più. Cuocete per due ore a fuoco basso.',
    },
  },

  'a2-phone': {
    writing: {
      prompt: 'Write what you say on the phone in 4–5 sentences: you call a friend\'s home, ask for them, and leave a message.',
      minWords: 30,
      mustUse: [
        { fa: 'الو', tr: 'alo' },
        { fa: 'می‌توانم', tr: 'mitavânam', also: ['نمی‌توانم', 'nemitavânam', 'می‌تونم', 'mitunam'] },
        { fa: 'پیغام', tr: 'peyghâm' },
        { fa: 'زنگ', tr: 'zang' },
        { fa: 'بعداً', tr: "ba'dan" },
      ],
      model: {
        fa: 'الو، سلام. ببخشید، سارا خانه است؟ من آرش هستم، دوست سارا. نه، اشکالی ندارد. می‌توانم یک پیغام بگذارم؟ لطفاً بگویید که فردا نمی‌توانم به کلاس بیایم و بعداً به او زنگ می‌زنم. شماره‌ی تلفن من را دارد. خیلی ممنون، خداحافظ.',
        tr: "alo, salâm. bebakhshid, Sârâ khâne ast? man Ârash hastam, dust-e Sârâ. na, eshkâli nadârad. mitavânam yek peyghâm begozâram? lotfan beguyid ke fardâ nemitavânam be kelâs biâyam va ba'dan be u zang mizanam. shomâre-ye telefon-e man râ dârad. kheyli mamnun, khodâhâfez.",
        en: 'Hello. Excuse me, is Sara at home? I\'m Arash, Sara\'s friend. No, that\'s fine. Can I leave a message? Please tell her that I can\'t come to class tomorrow and that I\'ll call her later. She has my phone number. Thank you very much, goodbye.',
      },
    },
    it: {
      prompt: 'Scrivi in 4–5 frasi cosa dici al telefono: chiami a casa di un amico, chiedi di lui e lasci un messaggio.',
      model: 'Pronto, buongiorno. Mi scusi, Sara è a casa? Sono Arash, un amico di Sara. No, non fa niente. Posso lasciare un messaggio? Per favore le dica che domani non posso venire a lezione e che la chiamo più tardi. Ha il mio numero di telefono. Grazie mille, arrivederci.',
    },
  },

  'a2-health': {
    writing: {
      prompt: 'Write 4–5 sentences to a doctor: what hurts, since when, and what you are doing about it right now.',
      minWords: 30,
      mustUse: [
        { fa: 'درد', tr: 'dard' },
        { fa: 'تب', tr: 'tab' },
        { fa: 'دکتر', tr: 'doktor' },
        { fa: 'دارو', tr: 'dâru' },
        { fa: 'دارم', tr: 'dâram', also: ['داره', 'dâre', 'دارد', 'dârad'] },
      ],
      model: {
        fa: 'سلام آقای دکتر. از دیروز سرم خیلی درد می‌کند و گلویم هم درد می‌کند. تب هم دارم و خیلی خسته‌ام. الان دارم آب زیاد می‌خورم و در خانه استراحت می‌کنم. چه دارویی بخورم؟',
        tr: "salâm âghâ-ye doktor. az diruz saram kheyli dard mikonad va galuyam ham dard mikonad. tab ham dâram va kheyli khasteam. alân dâram âb ziyâd mikhoram va dar khâne esterâhat mikonam. che dâruyi bokhoram?",
        en: 'Hello, doctor. Since yesterday I\'ve had a bad headache and my throat hurts too. I also have a fever and I\'m very tired. Right now I\'m drinking lots of water and resting at home. What medicine should I take?',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi a un medico: cosa ti fa male, da quando, e cosa stai facendo in questo momento.',
      model: 'Buongiorno, dottore. Da ieri ho un forte mal di testa e mi fa male anche la gola. Ho anche la febbre e sono molto stanco. Adesso sto bevendo tanta acqua e mi sto riposando a casa. Che medicina devo prendere?',
    },
  },

  'a2-past': {
    writing: {
      prompt: 'Write 4–5 sentences about last weekend: where you went, with whom, and what you ate, bought or saw.',
      minWords: 30,
      mustUse: [
        { fa: 'آخر هفته', tr: 'âkhar-e hafte' },
        { fa: 'رفت', tr: 'raft' },
        { fa: 'خورد', tr: 'khord' },
        { fa: 'خرید', tr: 'kharid' },
        { fa: 'دید', tr: 'did' },
      ],
      model: {
        fa: 'آخر هفته با دوستم سارا به شمال رفتیم. هوا خیلی خوب بود. کنار دریا ماهی خوردیم و بعد در بازار یک کیف قرمز خریدم. شب به خانه آمدیم و یک فیلم ایرانی دیدیم. خیلی خسته بودم، پس زود خوابیدم.',
        tr: "âkhar-e hafte bâ dustam Sârâ be shomâl raftim. havâ kheyli khub bud. kenâr-e daryâ mâhi khordim va ba'd dar bâzâr yek kif-e ghermez kharidam. shab be khâne âmadim va yek film-e irâni didim. kheyli khaste budam, pas zud khâbidam.",
        en: 'Last weekend my friend Sara and I went to the north. The weather was very good. We ate fish by the sea and then I bought a red bag at the bazaar. In the evening we came home and watched a Persian film. I was very tired, so I went to bed early.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi sul fine settimana scorso: dove sei andato, con chi, e cosa hai mangiato, comprato o visto.',
      model: 'Il fine settimana scorso sono andata al nord con la mia amica Sara. Il tempo era molto bello. Abbiamo mangiato pesce in riva al mare e poi al bazar ho comprato una borsa rossa. La sera siamo tornate a casa e abbiamo visto un film persiano. Ero molto stanca, quindi sono andata a letto presto.',
    },
  },

  'a2-past-questions': {
    writing: {
      prompt: 'Write 4–5 sentences about a class or event you missed: why you weren\'t there, what you asked afterwards, and what you haven\'t done yet.',
      minWords: 30,
      mustUse: [
        { fa: 'هفته‌ی پیش', tr: 'hafte-ye pish' },
        { fa: 'نبود', tr: 'nabud' },
        { fa: 'پرسید', tr: 'porsid' },
        { fa: 'جواب', tr: 'javâb' },
        { fa: 'هنوز', tr: 'hanuz' },
      ],
      model: {
        fa: 'هفته‌ی پیش به کلاس فارسی نرفتم، چون در تهران نبودم. پریروز از دوستم پرسیدم که در کلاس چه کار کردند. او جواب داد که امتحان هفته‌ی بعد است. ولی من هنوز درس نخواندم و کتابم را هم پیدا نکردم!',
        tr: "hafte-ye pish be kelâs-e fârsi naraftam, chon dar Tehrân nabudam. pariruz az dustam porsidam ke dar kelâs che kâr kardand. u javâb dâd ke emtehân hafte-ye ba'd ast. vali man hanuz dars nakhândam va ketâbam râ ham peydâ nakardam!",
        en: 'Last week I didn\'t go to Persian class, because I wasn\'t in Tehran. The day before yesterday I asked my friend what they did in class. She answered that the exam is next week. But I haven\'t studied yet, and I haven\'t found my book either!',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi su una lezione o un evento che hai perso: perché non c\'eri, cosa hai chiesto dopo e cosa non hai ancora fatto.',
      model: 'La settimana scorsa non sono andato a lezione di persiano, perché non ero a Teheran. L\'altro ieri ho chiesto alla mia amica cosa avevano fatto in classe. Mi ha risposto che l\'esame è la settimana prossima. Ma io non ho ancora studiato, e non ho neanche trovato il mio libro!',
    },
  },

  'a2-object-pronouns': {
    writing: {
      prompt: 'Write 4–5 sentences about a friend\'s birthday: what you gave them, when you called and saw them. Use endings like didamesh and behesh.',
      minWords: 30,
      mustUse: [
        { fa: 'بهش', tr: 'behesh', also: ['بهت', 'behet'] },
        { fa: 'دیدمش', tr: 'didamesh', also: ['دیدیمش', 'didimesh'] },
        { fa: 'هدیه', tr: 'hediye' },
        { fa: 'زنگ زد', tr: 'zang zad' },
      ],
      model: {
        fa: 'دیروز تولد دوستم سارا بود. یک هدیه‌ی کوچک برایش خریدم و صبح بهش زنگ زدم. عصر در کافه دیدمش و هدیه را بهش دادم. خیلی خوشحال شد. بعد کیف پولم را گم کردم، ولی سارا زیر میز پیدایش کرد!',
        tr: 'diruz tavallod-e dustam Sârâ bud. yek hediye-ye kuchak barâyash kharidam va sobh behesh zang zadam. asr dar kâfe didamesh va hediye râ behesh dâdam. kheyli khoshhâl shod. ba\'d kif-e pulam râ gom kardam, vali Sârâ zir-e miz peydâyash kard!',
        en: 'Yesterday was my friend Sara\'s birthday. I bought her a small present and called her in the morning. In the afternoon I saw her at the café and gave her the present. She was very happy. Then I lost my wallet, but Sara found it under the table!',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi sul compleanno di un amico: cosa gli hai regalato, quando l\'hai chiamato e visto. Usa desinenze come didamesh e behesh.',
      model: 'Ieri era il compleanno della mia amica Sara. Le ho comprato un piccolo regalo e la mattina l\'ho chiamata. Il pomeriggio l\'ho vista al bar e le ho dato il regalo. Era felicissima. Poi ho perso il portafoglio, ma Sara l\'ha trovato sotto il tavolo!',
    },
  },

  'a2-weather': {
    writing: {
      prompt: 'Write 4–5 sentences about the weather where you live: what each season is like and which season you like best.',
      minWords: 30,
      mustUse: [
        { fa: 'هوا', tr: 'havâ' },
        { fa: 'می‌شود', tr: 'mishavad', also: ['می‌شه', 'mishe'] },
        { fa: 'فصل', tr: 'fasl' },
        { fa: 'زمستان', tr: 'zemestân' },
        { fa: 'برف', tr: 'barf' },
      ],
      model: {
        fa: 'در شهر ما زمستان‌ها خیلی سرد است و گاهی برف می‌آید. بهار هوا کم‌کم گرم می‌شود و باران زیاد می‌آید. تابستان خیلی گرم است. من پاییز را بیشتر از همه‌ی فصل‌ها دوست دارم، چون هوا خنک می‌شود. در پاییز راه رفتن در پارک عالی است.',
        tr: 'dar shahr-e mâ zemestânhâ kheyli sard ast va gâhi barf miâyad. bahâr havâ kamkam garm mishavad va bârân ziyâd miâyad. tâbestân kheyli garm ast. man pâyiz râ bishtar az hame-ye faslhâ dust dâram, chon havâ khonak mishavad. dar pâyiz râh raftan dar pârk âli ast.',
        en: 'In our city the winters are very cold and sometimes it snows. In spring the weather slowly gets warmer and it rains a lot. Summer is very hot. I like autumn more than all the other seasons, because the weather gets cool. In autumn, walking in the park is wonderful.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi sul tempo dove vivi: com\'è ogni stagione e quale stagione preferisci.',
      model: 'Nella nostra città gli inverni sono molto freddi e a volte nevica. In primavera il tempo diventa piano piano più caldo e piove molto. L\'estate è molto calda. L\'autunno mi piace più di tutte le altre stagioni, perché l\'aria diventa fresca. In autunno camminare nel parco è bellissimo.',
    },
  },

  'a2-feelings': {
    writing: {
      prompt: 'Write 4–5 sentences about how you feel today and why. Use chon and barâ-ye inke.',
      minWords: 30,
      mustUse: [
        { fa: 'چون', tr: 'chon' },
        { fa: 'برای اینکه', tr: 'barâ-ye inke' },
        { fa: 'خسته', tr: 'khaste' },
        { fa: 'عصبانی', tr: 'asabâni' },
        { fa: 'خوشحال', tr: 'khoshhâl' },
      ],
      model: {
        fa: 'امروز خیلی خسته‌ام، چون دیشب کم خوابیدم. همسایه‌ی ما تا ساعت دو مهمانی داشت. اول عصبانی بودم، ولی حالا فقط خوابم می‌آید. اما کمی هم خوشحالم، برای اینکه فردا جمعه است و می‌توانم دیر بیدار شوم.',
        tr: "emruz kheyli khasteam, chon dishab kam khâbidam. hamsâye-ye mâ tâ sâ'at-e do mehmâni dâsht. avval asabâni budam, vali hâlâ faghat khâbam miâyad. ammâ kami ham khoshhâlam, barâ-ye inke fardâ jom'e ast va mitavânam dir bidâr shavam.",
        en: 'Today I\'m very tired, because I slept very little last night. Our neighbour had a party until two o\'clock. At first I was angry, but now I\'m just sleepy. But I\'m also a bit happy, because tomorrow is Friday and I can get up late.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi su come ti senti oggi e perché. Usa chon e barâ-ye inke.',
      model: 'Oggi sono molto stanca, perché stanotte ho dormito poco. Il nostro vicino ha fatto una festa fino alle due. All\'inizio ero arrabbiata, ma adesso ho solo sonno. Però sono anche un po\' contenta, perché domani è venerdì e posso svegliarmi tardi.',
    },
  },

  'a2-connectors': {
    writing: {
      prompt: 'Write 4–5 sentences about yesterday, from morning to night. Link your ideas with va, vali, pas, ghabl az and ba\'d az.',
      minWords: 30,
      mustUse: [
        { fa: 'قبل از', tr: 'ghabl az' },
        { fa: 'بعد از', tr: "ba'd az" },
        { fa: 'ولی', tr: 'vali', also: ['اما', 'ammâ'] },
        { fa: 'پس', tr: 'pas' },
      ],
      model: {
        fa: 'دیروز صبح زود بیدار شدم و قبل از صبحانه دوش گرفتم. بعد سر کار رفتم، ولی خیلی خسته بودم. بعد از ناهار کمی درس خواندم. هوا سرد بود، پس شب در خانه ماندم و شام درست کردم. بعد از شام یک فیلم دیدم و ساعت یازده خوابیدم.',
        tr: "diruz sobh zud bidâr shodam va ghabl az sobhâne dush gereftam. ba'd sar-e kâr raftam, vali kheyli khaste budam. ba'd az nâhâr kami dars khândam. havâ sard bud, pas shab dar khâne mândam va shâm dorost kardam. ba'd az shâm yek film didam va sâ'at-e yâzdah khâbidam.",
        en: 'Yesterday I woke up early and had a shower before breakfast. Then I went to work, but I was very tired. After lunch I studied a little. It was cold, so in the evening I stayed at home and made dinner. After dinner I watched a film and went to sleep at eleven.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi sulla giornata di ieri, dalla mattina alla sera. Collega le idee con va, vali, pas, ghabl az e ba\'d az.',
      model: 'Ieri mi sono svegliato presto e ho fatto la doccia prima di colazione. Poi sono andato al lavoro, ma ero molto stanco. Dopo pranzo ho studiato un po\'. Faceva freddo, quindi la sera sono rimasto a casa e ho preparato la cena. Dopo cena ho visto un film e alle undici sono andato a dormire.',
    },
  },

  'a2-future': {
    writing: {
      prompt: 'Write 4–5 sentences about your plans: for tomorrow, for next week and for next year.',
      minWords: 30,
      mustUse: [
        { fa: 'فردا', tr: 'fardâ' },
        { fa: 'هفته‌ی بعد', tr: "hafte-ye ba'd" },
        { fa: 'سال دیگر', tr: 'sâl-e digar', also: ['سال دیگه', 'sâl-e dige'] },
        { fa: 'خواهم', tr: 'khâham', also: ['خواهیم', 'khâhim'] },
        { fa: 'شاید', tr: 'shâyad' },
      ],
      model: {
        fa: 'فردا صبح سر کار می‌روم و عصر می‌خواهم با دوستم به سینما بروم. هفته‌ی بعد برنامه‌ی زیادی ندارم، شاید به خانه‌ی مادرم بروم. سال دیگر به ایران سفر خواهم کرد. حتماً به شیراز و اصفهان خواهم رفت، چون این دو شهر خیلی قشنگ هستند.',
        tr: "fardâ sobh sar-e kâr miravam va asr mikhâham bâ dustam be sinamâ beravam. hafte-ye ba'd barnâme-ye ziyâdi nadâram, shâyad be khâne-ye mâdaram beravam. sâl-e digar be Irân safar khâham kard. hatman be Shirâz va Esfahân khâham raft, chon in do shahr kheyli ghashang hastand.",
        en: 'Tomorrow morning I\'m going to work, and in the afternoon I want to go to the cinema with my friend. Next week I don\'t have many plans; maybe I\'ll go to my mother\'s house. Next year I will travel to Iran. I will definitely go to Shiraz and Isfahan, because these two cities are very beautiful.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi sui tuoi programmi: per domani, per la settimana prossima e per l\'anno prossimo.',
      model: 'Domani mattina vado al lavoro e il pomeriggio voglio andare al cinema con il mio amico. La settimana prossima non ho molti programmi; forse andrò a casa di mia madre. L\'anno prossimo farò un viaggio in Iran. Andrò sicuramente a Shiraz e a Isfahan, perché queste due città sono bellissime.',
    },
  },

  'a2-invitations': {
    writing: {
      prompt: 'Write a short message (4–5 sentences) inviting a friend to dinner at your home: when, at what time, who else is coming, and what to bring.',
      minWords: 25,
      mustUse: [
        { fa: 'وقت', tr: 'vaght' },
        { fa: 'شام', tr: 'shâm' },
        { fa: 'بیا', tr: 'biâ', also: ['biyâ', 'بیایید', 'biâyid'] },
        { fa: 'زحمت نکش', tr: 'zahmat nakesh' },
        { fa: 'حتماً', tr: 'hatman' },
      ],
      model: {
        fa: 'سلام سارا جان! جمعه شب وقت داری؟ برای شام به خانه‌ی ما بیا. ساعت هشت منتظرت هستیم. آرش و ساسان هم می‌آیند. لطفاً زحمت نکش و چیزی نیاور. فقط خودت حتماً بیا!',
        tr: "salâm Sârâ jân! jom'e shab vaght dâri? barâ-ye shâm be khâne-ye mâ biâ. sâ'at-e hasht montazeret hastim. Ârash va Sâsân ham miâyand. lotfan zahmat nakesh va chizi nayâvar. faghat khodet hatman biâ!",
        en: 'Hi Sara dear! Are you free on Friday evening? Come to our house for dinner. We\'ll be expecting you at eight. Arash and Sasan are coming too. Please don\'t go to any trouble and don\'t bring anything. Just make sure you come yourself!',
      },
    },
    it: {
      prompt: 'Scrivi un breve messaggio (4–5 frasi) per invitare un amico a cena a casa tua: quando, a che ora, chi altro viene e cosa portare.',
      model: 'Ciao Sara cara! Sei libera venerdì sera? Vieni a cena da noi. Ti aspettiamo alle otto. Vengono anche Arash e Sasan. Per favore non disturbarti e non portare niente. Basta che vieni tu, mi raccomando!',
    },
  },

  'a2-celebrations': {
    writing: {
      prompt: 'Write 4–5 sentences about a celebration you like (Yalda, Nowruz, a birthday or a wedding): when it is and what people do.',
      minWords: 30,
      mustUse: [
        { fa: 'جشن', tr: 'jashn' },
        { fa: 'یلدا', tr: 'Yaldâ' },
        { fa: 'انار', tr: 'anâr' },
        { fa: 'هندوانه', tr: 'hendevâne' },
        { fa: 'اولین', tr: 'avvalin' },
      ],
      model: {
        fa: 'من شب یلدا را خیلی دوست دارم. یلدا طولانی‌ترین شب سال است و ما در خانه‌ی مادربزرگم جشن می‌گیریم. انار و هندوانه می‌خوریم و حافظ می‌خوانیم. امسال اولین یلدای دختر کوچکم است و برایش یک کادو خریدم.',
        tr: "man shab-e Yaldâ râ kheyli dust dâram. Yaldâ tulânitarin shab-e sâl ast va mâ dar khâne-ye mâdarbozorgam jashn migirim. anâr va hendevâne mikhorim va Hâfez mikhânim. emsâl avvalin Yaldâ-ye dokhtar-e kuchakam ast va barâyash yek kâdo kharidam.",
        en: 'I really love Yalda night. Yalda is the longest night of the year and we celebrate at my grandmother\'s house. We eat pomegranate and watermelon and read Hafez. This year is my little daughter\'s first Yalda, and I bought her a present.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi su una festa che ti piace (Yalda, Nowruz, un compleanno o un matrimonio): quando cade e cosa fa la gente.',
      model: 'Adoro la notte di Yalda. Yalda è la notte più lunga dell\'anno e noi festeggiamo a casa di mia nonna. Mangiamo melograno e anguria e leggiamo Hafez. Quest\'anno è il primo Yalda della mia figlia piccola, e le ho comprato un regalo.',
    },
  },

  'a2-sports': {
    writing: {
      prompt: 'Write 4–5 sentences about sport: what you used to play or do in the past, and what you play or watch now.',
      minWords: 30,
      mustUse: [
        { fa: 'قبلاً', tr: 'ghablan' },
        { fa: 'می‌کردم', tr: 'mikardam', also: ['می‌کردیم', 'mikardim', 'می‌رفتم', 'miraftam'] },
        { fa: 'تماشا', tr: 'tamâshâ' },
        { fa: 'ورزشگاه', tr: 'varzeshgâh' },
        { fa: 'باخت', tr: 'bâkht' },
      ],
      model: {
        fa: 'قبلاً هر روز بعد از مدرسه با دوستانم فوتبال بازی می‌کردم. تابستان‌ها هم هفته‌ای سه بار به استخر می‌رفتم و شنا می‌کردم. حالا وقت ندارم، پس فقط ورزش تماشا می‌کنم. جمعه‌ها با برادرم به ورزشگاه می‌رویم. دیروز تیم ما بازی را باخت!',
        tr: "ghablan har ruz ba'd az madrese bâ dustânam futbâl bâzi mikardam. tâbestânhâ ham hafte-i se bâr be estakhr miraftam va shenâ mikardam. hâlâ vaght nadâram, pas faghat varzesh tamâshâ mikonam. jom'ehâ bâ barâdaram be varzeshgâh miravim. diruz tim-e mâ bâzi râ bâkht!",
        en: 'I used to play football with my friends every day after school. In the summers I also used to go to the pool three times a week and swim. Now I don\'t have time, so I only watch sport. On Fridays my brother and I go to the stadium. Yesterday our team lost the game!',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi sullo sport: cosa giocavi o facevi in passato, e a cosa giochi o cosa guardi adesso.',
      model: 'Una volta giocavo a calcio con i miei amici ogni giorno dopo la scuola. D\'estate andavo anche in piscina tre volte a settimana a nuotare. Adesso non ho tempo, quindi guardo soltanto lo sport. Il venerdì vado allo stadio con mio fratello. Ieri la nostra squadra ha perso la partita!',
    },
  },

  'a2-school-memories': {
    writing: {
      prompt: 'Write 4–5 sentences about your school days: your school, a teacher you remember, and one memory.',
      minWords: 30,
      mustUse: [
        { fa: 'وقتی', tr: 'vaghti' },
        { fa: 'معلم', tr: "mo'allem" },
        { fa: 'زنگ تفریح', tr: 'zang-e tafrih' },
        { fa: 'همکلاسی', tr: 'hamkelâsi' },
        { fa: 'امتحان', tr: 'emtehân' },
      ],
      model: {
        fa: 'وقتی بچه بودم، مدرسه‌ی ما نزدیک خانه بود و هر روز پیاده به مدرسه می‌رفتم. معلم ریاضی ما خیلی سخت‌گیر بود، ولی خیلی چیزها از او یاد گرفتم. زنگ تفریح با همکلاسی‌هایم در حیاط فوتبال بازی می‌کردیم. یک روز در امتحان ریاضی بیست گرفتم و مادرم خیلی خوشحال شد.',
        tr: "vaghti bachche budam, madrese-ye mâ nazdik-e khâne bud va har ruz piyâde be madrese miraftam. mo'allem-e riyâzi-ye mâ kheyli sakhtgir bud, vali kheyli chizhâ az u yâd gereftam. zang-e tafrih bâ hamkelâsihâyam dar hayât futbâl bâzi mikardim. yek ruz dar emtehân-e riyâzi bist gereftam va mâdaram kheyli khoshhâl shod.",
        en: 'When I was a child, our school was near home and I walked to school every day. Our maths teacher was very strict, but I learned a lot from him. At break my classmates and I played football in the yard. One day I got twenty in the maths exam and my mother was very happy.',
      },
    },
    it: {
      prompt: 'Scrivi 4–5 frasi sui tuoi anni di scuola: la tua scuola, un insegnante che ricordi e un ricordo.',
      model: 'Quando ero bambino, la nostra scuola era vicino a casa e ogni giorno ci andavo a piedi. Il nostro insegnante di matematica era molto severo, ma ho imparato tante cose da lui. Durante la ricreazione giocavo a calcio in cortile con i miei compagni di classe. Un giorno ho preso venti nell\'esame di matematica e mia madre era felicissima.',
    },
  },
}
