import type { WritingTask } from '../types.ts'

export const DRAFT: Record<string, { writing: WritingTask; it: { prompt: string; model: string } }> = {
  'b1-travel': {
    writing: {
      prompt: 'Write 5–7 sentences about a trip you want to take: where you want to go and with whom, what you have to do before you leave, and what you will do if something goes wrong (agar).',
      minWords: 50,
      mustUse: [
        { fa: 'می‌خواهم', tr: 'mikhâham', also: ['می‌خواهیم', 'mikhâhim', 'می‌خواهد', 'mikhâhad', 'می‌خوام', 'mikhâm'] },
        { fa: 'باید', tr: 'bâyad' },
        { fa: 'اگر', tr: 'agar', also: ['اگه', 'age'] },
        { fa: 'بلیت', tr: 'belit' },
        { fa: 'رزرو', tr: 'rezerv' },
      ],
      model: {
        fa: 'تابستان می‌خواهم با خواهرم به اصفهان بروم. باید بلیت قطار را از قبل بخریم، چون در تابستان خیلی‌ها سفر می‌کنند. خواهرم می‌خواهد یک هتل کوچک نزدیک میدان نقش جهان رزرو کند. اگر هتل اتاق خالی نداشته باشد، می‌توانیم در خانه‌ی خاله‌ام بمانیم. در اصفهان می‌خواهم پل‌های قدیمی را ببینم و کنار رودخانه قدم بزنم. قبل از برگشتن باید برای پدر و مادرم سوغاتی بخریم.',
        tr: 'tâbestân mikhâham bâ khâharam be Esfahân beravam. bâyad belit-e ghatâr râ az ghabl bekharim, chon dar tâbestân kheylihâ safar mikonand. khâharam mikhâhad yek hotel-e kuchak nazdik-e meydân-e Naghsh-e Jahân rezerv konad. agar hotel otâgh-e khâli nadâshte bâshad, mitavânim dar khâne-ye khâle-am bemânim. dar Esfahân mikhâham polhâ-ye ghadimi râ bebinam va kenâr-e rudkhâne ghadam bezanam. ghabl az bargashtan bâyad barâye pedar va mâdaram soghâti bekharim.',
        en: "This summer I want to go to Isfahan with my sister. We have to buy the train tickets in advance, because a lot of people travel in summer. My sister wants to book a small hotel near Naqsh-e Jahan Square. If the hotel doesn't have a free room, we can stay at my aunt's house. In Isfahan I want to see the old bridges and walk by the river. Before going back we have to buy souvenirs for my mum and dad.",
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi su un viaggio che vuoi fare: dove vuoi andare e con chi, cosa devi fare prima di partire e cosa farai se qualcosa va storto (agar).',
      model: "Quest'estate voglio andare a Isfahan con mia sorella. Dobbiamo comprare i biglietti del treno in anticipo, perché d'estate viaggiano in tanti. Mia sorella vuole prenotare un piccolo albergo vicino a piazza Naqsh-e Jahan. Se l'albergo non ha una camera libera, possiamo stare a casa di mia zia. A Isfahan voglio vedere i ponti antichi e passeggiare lungo il fiume. Prima di tornare dobbiamo comprare dei souvenir per mamma e papà.",
    },
  },

  'b1-opinions': {
    writing: {
      prompt: 'Write 5–7 sentences giving your opinion on living in a big city or a small town: say what you think and why, what someone who disagrees might say, and what you hope for.',
      minWords: 50,
      mustUse: [
        { fa: 'به نظر من', tr: 'be nazar-e man' },
        { fa: 'موافق', tr: 'movâfegh' },
        { fa: 'مخالف', tr: 'mokhâlef' },
        { fa: 'شاید', tr: 'shâyad', also: ['ممکن است', 'momken ast'] },
        { fa: 'امیدوار', tr: 'omidvâr' },
      ],
      model: {
        fa: 'به نظر من زندگی در شهر کوچک بهتر از زندگی در شهر بزرگ است. در شهر کوچک هوا تمیزتر است و مردم همدیگر را می‌شناسند. من با کسانی که می‌گویند شهر کوچک خسته‌کننده است موافق نیستم. البته برادرم مخالف است؛ او فکر می‌کند که در شهر بزرگ کار و فرصت بیشتری هست. شاید حق با او باشد، چون پیدا کردن کار در شهر کوچک سخت است. امیدوارم یک روز بتوانم در یک شهر کوچک کنار دریا زندگی کنم.',
        tr: 'be nazar-e man zendegi dar shahr-e kuchak behtar az zendegi dar shahr-e bozorg ast. dar shahr-e kuchak havâ tamiztar ast va mardom hamdigar râ mishenâsand. man bâ kasâni ke miguyand shahr-e kuchak khastekonande ast movâfegh nistam. albatte barâdaram mokhâlef ast; u fekr mikonad ke dar shahr-e bozorg kâr va forsat-e bishtari hast. shâyad hagh bâ u bâshad, chon peydâ kardan-e kâr dar shahr-e kuchak sakht ast. omidvâram yek ruz betavânam dar yek shahr-e kuchak kenâr-e daryâ zendegi konam.',
        en: "In my opinion, living in a small town is better than living in a big city. In a small town the air is cleaner and people know each other. I don't agree with people who say a small town is boring. Of course my brother disagrees; he thinks there is more work and more opportunity in a big city. Maybe he is right, because finding a job in a small town is hard. I hope one day I can live in a small town by the sea.",
      },
    },
    it: {
      prompt: "Scrivi 5–7 frasi con la tua opinione sul vivere in una grande città o in un piccolo paese: di' cosa pensi e perché, cosa potrebbe dire chi non è d'accordo e cosa speri.",
      model: "Secondo me vivere in un piccolo paese è meglio che vivere in una grande città. In un piccolo paese l'aria è più pulita e la gente si conosce. Non sono d'accordo con chi dice che un piccolo paese è noioso. Certo, mio fratello non è d'accordo: pensa che in una grande città ci siano più lavoro e più opportunità. Forse ha ragione lui, perché in un piccolo paese trovare lavoro è difficile. Spero un giorno di poter vivere in un piccolo paese vicino al mare.",
    },
  },

  'b1-advice-health': {
    writing: {
      prompt: 'A friend is always tired and stressed. Write 5–7 sentences of advice: what they should and shouldn\'t do, and why.',
      minWords: 50,
      mustUse: [
        { fa: 'بهتر است', tr: 'behtar ast' },
        { fa: 'باید', tr: 'bâyad' },
        { fa: 'نباید', tr: 'nabâyad' },
        { fa: 'ورزش', tr: 'varzesh' },
        { fa: 'خواب', tr: 'khâb' },
      ],
      model: {
        fa: 'دوست عزیزم، به نظر من تو خیلی کار می‌کنی و کم می‌خوابی. بهتر است هر شب زودتر بخوابی، چون خواب خوب برای سلامتی خیلی مهم است. نباید شب‌ها قهوه بخوری و نباید قبل از خواب به گوشی نگاه کنی. باید هر روز کمی ورزش کنی؛ مثلاً بعد از کار نیم ساعت پیاده‌روی کن. بهتر است سبزیجات بیشتر و شکر کمتر بخوری. اگر استرس داری، با یک دوست حرف بزن.',
        tr: "dust-e azizam, be nazar-e man to kheyli kâr mikoni va kam mikhâbi. behtar ast har shab zudtar bekhâbi, chon khâb-e khub barâye salâmati kheyli mohem ast. nabâyad shabhâ ghahve bekhori va nabâyad ghabl az khâb be gushi negâh koni. bâyad har ruz kami varzesh koni; masalan ba'd az kâr nim sâ'at piâderavi kon. behtar ast sabzijât-e bishtar va shekar-e kamtar bekhori. agar esteres dâri, bâ yek dust harf bezan.",
        en: "My dear friend, I think you work a lot and sleep too little. You'd better go to bed earlier every night, because good sleep is very important for your health. You shouldn't drink coffee in the evening and you shouldn't look at your phone before bed. You should do a little exercise every day; for example, walk for half an hour after work. You'd better eat more vegetables and less sugar. If you are stressed, talk to a friend.",
      },
    },
    it: {
      prompt: 'Un amico è sempre stanco e stressato. Scrivi 5–7 frasi di consigli: cosa dovrebbe e non dovrebbe fare, e perché.',
      model: "Caro amico, secondo me lavori tanto e dormi poco. Faresti meglio ad andare a letto prima ogni sera, perché dormire bene è importantissimo per la salute. Non dovresti bere caffè la sera e non dovresti guardare il telefono prima di dormire. Dovresti fare un po' di sport ogni giorno: per esempio, dopo il lavoro cammina per mezz'ora. Faresti meglio a mangiare più verdura e meno zucchero. Se sei stressato, parla con un amico.",
    },
  },

  'b1-purpose': {
    writing: {
      prompt: 'Write 5–7 sentences about a goal you have: what you want to achieve, why, and what you are doing (or not doing) to reach it.',
      minWords: 50,
      mustUse: [
        { fa: 'هدف', tr: 'hadaf' },
        { fa: 'برای اینکه', tr: 'barâye inke' },
        { fa: 'به جای اینکه', tr: 'be jâ-ye inke', also: ['بدون اینکه', 'bedun-e inke'] },
        { fa: 'تمرین', tr: 'tamrin' },
        { fa: 'پس‌انداز', tr: 'pasandâz' },
      ],
      model: {
        fa: 'هدف من این است که سال آینده در یک دانشگاه خوب در خارج قبول شوم. برای اینکه بتوانم آنجا درس بخوانم، باید انگلیسی‌ام را بهتر کنم. هر روز یک ساعت تمرین می‌کنم تا برای امتحان آماده شوم. شب‌ها به جای اینکه فیلم ببینم، کتاب انگلیسی می‌خوانم. همچنین هر ماه کمی پول پس‌انداز می‌کنم، چون زندگی در خارج گران است. امیدوارم موفق شوم.',
        tr: "hadaf-e man in ast ke sâl-e âyande dar yek dâneshgâh-e khub dar khârej ghabul shavam. barâye inke betavânam ânjâ dars bekhânam, bâyad engelisi-am râ behtar konam. har ruz yek sâ'at tamrin mikonam tâ barâye emtehân âmâde shavam. shabhâ be jâ-ye inke film bebinam, ketâb-e engelisi mikhânam. hamchenin har mâh kami pul pasandâz mikonam, chon zendegi dar khârej gerân ast. omidvâram movaffagh shavam.",
        en: 'My goal is to get into a good university abroad next year. To be able to study there, I have to improve my English. Every day I practise for an hour so that I am ready for the exam. In the evenings, instead of watching films, I read English books. I also save a little money every month, because life abroad is expensive. I hope I succeed.',
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi su un tuo obiettivo: cosa vuoi raggiungere, perché e cosa fai (o non fai) per arrivarci.',
      model: "Il mio obiettivo è entrare l'anno prossimo in una buona università all'estero. Per poter studiare lì devo migliorare il mio inglese. Ogni giorno mi esercito per un'ora per essere pronto per l'esame. La sera, invece di guardare film, leggo libri in inglese. Inoltre ogni mese metto da parte un po' di soldi, perché la vita all'estero è cara. Spero di farcela.",
    },
  },

  'b1-work-study': {
    writing: {
      prompt: 'Write 5–7 sentences about your studies and work so far: what you have studied, where you have worked, what you have learned and what you are doing now.',
      minWords: 50,
      mustUse: [
        { fa: 'رشته', tr: 'reshte' },
        { fa: 'کار کرده‌ام', tr: 'kâr karde-am', also: ['کار کرده‌اید', 'kâr karde-id', 'کار کرده‌ای', 'kâr karde-i'] },
        { fa: 'تجربه', tr: 'tajrobe' },
        { fa: 'همکار', tr: 'hamkâr' },
        { fa: 'برای پیدا کردن', tr: 'barâye peydâ kardan' },
      ],
      model: {
        fa: 'من در دانشگاه تهران رشته‌ی ادبیات فارسی خوانده‌ام و پارسال فارغ‌التحصیل شدم. تا حالا در دو شرکت کار کرده‌ام. در شرکت اول همکارهای خیلی خوبی داشتم و از آن‌ها چیزهای زیادی یاد گرفته‌ام. حقوقم زیاد نبود، ولی تجربه‌ی خوبی بود. حالا برای پیدا کردن یک شغل بهتر رزومه‌ام را برای چند شرکت فرستاده‌ام. هنوز جوابی نگرفته‌ام، ولی امیدوارم.',
        tr: 'man dar dâneshgâh-e Tehrân reshte-ye adabiyât-e fârsi khânde-am va pârsâl fâregh-ot-tahsil shodam. tâ hâlâ dar do sherkat kâr karde-am. dar sherkat-e avval hamkârhâ-ye kheyli khubi dâshtam va az ânhâ chizhâ-ye ziâdi yâd gerefte-am. hoghugham ziâd nabud, vali tajrobe-ye khubi bud. hâlâ barâye peydâ kardan-e yek shoghl-e behtar rezume-am râ barâye chand sherkat ferestâde-am. hanuz javâbi nagerefte-am, vali omidvâram.',
        en: "I studied Persian literature at the University of Tehran and graduated last year. So far I have worked at two companies. At the first company I had very good colleagues and I have learned a lot from them. My salary wasn't high, but it was a good experience. Now, to find a better job, I have sent my CV to several companies. I haven't had an answer yet, but I'm hopeful.",
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi sui tuoi studi e sul tuo lavoro finora: cosa hai studiato, dove hai lavorato, cosa hai imparato e cosa fai adesso.',
      model: "Ho studiato letteratura persiana all'Università di Teheran e mi sono laureata l'anno scorso. Finora ho lavorato in due aziende. Nella prima avevo colleghi molto bravi e da loro ho imparato tantissimo. Lo stipendio non era alto, ma è stata una bella esperienza. Adesso, per trovare un lavoro migliore, ho mandato il mio CV a diverse aziende. Non ho ancora ricevuto risposta, ma sono fiduciosa.",
    },
  },

  'b1-job-interview': {
    writing: {
      prompt: 'You are at a job interview. Write 5–7 sentences about yourself: your experience so far, your main skill, one strength and one weakness, and why you want this job.',
      minWords: 55,
      mustUse: [
        { fa: 'تا حالا', tr: 'tâ hâlâ' },
        { fa: 'مهارت', tr: 'mahârat' },
        { fa: 'نقطه‌ی قوت', tr: 'noghte-ye ghovvat' },
        { fa: 'نقطه‌ی ضعف', tr: "noghte-ye za'f" },
        { fa: 'کار تیمی', tr: 'kâr-e timi' },
      ],
      model: {
        fa: 'من سه سال است که در یک شرکت کوچک کار می‌کنم و تا حالا مسئولیت چهار پروژه‌ی بزرگ را داشته‌ام. مهارت اصلی من برنامه‌نویسی است و به انگلیسی هم خوب صحبت می‌کنم. نقطه‌ی قوت من کار تیمی است و با همکارانم رابطه‌ی خوبی دارم. نقطه‌ی ضعفم این است که گاهی خیلی زیاد کار می‌کنم و خسته می‌شوم. آگهی شما را در اینترنت دیدم و فکر می‌کنم که این شغل فرصت خوبی برای من است، چون می‌خواهم چیزهای تازه یاد بگیرم.',
        tr: "man se sâl ast ke dar yek sherkat-e kuchak kâr mikonam va tâ hâlâ mas'uliyat-e chahâr porozhe-ye bozorg râ dâshte-am. mahârat-e asli-ye man barnâmenevisi ast va be engelisi ham khub sohbat mikonam. noghte-ye ghovvat-e man kâr-e timi ast va bâ hamkârânam râbete-ye khubi dâram. noghte-ye za'fam in ast ke gâhi kheyli ziâd kâr mikonam va khaste mishavam. âgahi-ye shomâ râ dar internet didam va fekr mikonam ke in shoghl forsat-e khubi barâye man ast, chon mikhâham chizhâ-ye tâze yâd begiram.",
        en: "I have been working at a small company for three years, and so far I have been in charge of four big projects. My main skill is programming, and I also speak English well. My strength is teamwork, and I get on well with my colleagues. My weakness is that I sometimes work too much and get tired. I saw your advert online, and I think this job is a good opportunity for me, because I want to learn new things.",
      },
    },
    it: {
      prompt: 'Sei a un colloquio di lavoro. Scrivi 5–7 frasi su di te: la tua esperienza finora, la tua competenza principale, un punto di forza e un punto debole, e perché vuoi questo lavoro.',
      model: "Lavoro da tre anni in una piccola azienda e finora sono stato responsabile di quattro grandi progetti. La mia competenza principale è la programmazione, e parlo bene anche l'inglese. Il mio punto di forza è il lavoro di squadra, e ho un buon rapporto con i colleghi. Il mio punto debole è che a volte lavoro troppo e mi stanco. Ho visto il vostro annuncio su internet e penso che questo lavoro sia una buona occasione per me, perché voglio imparare cose nuove.",
    },
  },

  'b1-taarof': {
    writing: {
      prompt: 'Write 5–7 sentences about a time you were a guest in an Iranian home (real or imagined): who invited you, how you were welcomed, what was offered, and what people said.',
      minWords: 55,
      mustUse: [
        { fa: 'دعوت', tr: "da'vat" },
        { fa: 'بفرمایید', tr: 'befarmâyid' },
        { fa: 'تعارف', tr: "ta'ârof" },
        { fa: 'پذیرایی', tr: 'pazirâyi' },
        { fa: 'زحمت', tr: 'zahmat' },
      ],
      model: {
        fa: 'هفته‌ی پیش همکارم مرا برای شام به خانه‌اش دعوت کرد. وقتی رسیدم، مادرش گفت: «خیلی خوش آمدید، بفرمایید داخل.» من با خودم یک جعبه شیرینی برده بودم و آن‌ها از من تشکر کردند. سر شام مادرش چند بار برایم برنج کشید و من تعارف کردم و گفتم که سیر شده‌ام. آن‌ها خیلی خوب از من پذیرایی کردند. وقت رفتن گفتم: «ببخشید، خیلی زحمت کشیدید.» و او گفت: «خواهش می‌کنم، کاری نکردیم.»',
        tr: "hafte-ye pish hamkâram marâ barâye shâm be khâne-ash da'vat kard. vaghti residam, mâdarash goft: «kheyli khosh âmadid, befarmâyid dâkhel.» man bâ khodam yek ja'be shirini borde budam va ânhâ az man tashakkor kardand. sar-e shâm mâdarash chand bâr barâyam berenj keshid va man ta'ârof kardam va goftam ke sir shode-am. ânhâ kheyli khub az man pazirâyi kardand. vaght-e raftan goftam: «bebakhshid, kheyli zahmat keshidid.» va u goft: «khâhesh mikonam, kâri nakardim.»",
        en: "Last week my colleague invited me to his home for dinner. When I arrived, his mother said, \"You're very welcome, please come in.\" I had brought a box of pastries with me, and they thanked me. At dinner his mother served me rice several times, and I politely declined and said I was full. They looked after me very well. When I left I said, \"Sorry, you went to a lot of trouble,\" and she said, \"Not at all, we didn't do anything.\"",
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi su una volta in cui sei stato ospite in una casa iraniana (vera o immaginata): chi ti ha invitato, come sei stato accolto, cosa ti hanno offerto e cosa si è detto.',
      model: "La settimana scorsa un mio collega mi ha invitato a cena a casa sua. Quando sono arrivato, sua madre ha detto: «Benvenuto, prego, entri.» Avevo portato una scatola di pasticcini e mi hanno ringraziato. A cena sua madre mi ha servito il riso più volte, e io ho fatto ta'ârof e ho detto che ero sazio. Mi hanno accolto benissimo. Andando via ho detto: «Scusate, vi siete disturbati tanto», e lei ha risposto: «Ma si figuri, non abbiamo fatto niente.»",
    },
  },

  'b1-services': {
    writing: {
      prompt: 'Write a short, polite message (5–7 sentences) to your bank about a problem: what happened, what you have already done, and what you would like them to do.',
      minWords: 55,
      mustUse: [
        { fa: 'ممکن است', tr: 'momken ast', also: ['می‌شود', 'mishavad'] },
        { fa: 'لطفاً', tr: 'lotfan' },
        { fa: 'حساب', tr: 'hesâb' },
        { fa: 'شکایت', tr: 'shekâyat' },
        { fa: 'واریز', tr: 'vâriz' },
      ],
      model: {
        fa: 'با سلام، من در بانک شما حساب دارم. هفته‌ی گذشته قبض برق را با کارت بانکی‌ام پرداختم، ولی پول آن دو بار از حسابم کم شد. دیروز به بانک رفتم و نوبت گرفتم. کارمند گفت که باید برای شکایت یک فرم پر کنم. فرم را پر و امضا کردم، ولی هنوز جوابی نگرفته‌ام. ممکن است لطفاً این مشکل را حل کنید و پول را دوباره به حسابم واریز کنید؟ با تشکر.',
        tr: 'bâ salâm, man dar bânk-e shomâ hesâb dâram. hafte-ye gozashte ghabz-e bargh râ bâ kârt-e bânki-am pardâkhtam, vali pul-e ân do bâr az hesâbam kam shod. diruz be bânk raftam va nowbat gereftam. kârmand goft ke bâyad barâye shekâyat yek form por konam. form râ por va emzâ kardam, vali hanuz javâbi nagerefte-am. momken ast lotfan in moshkel râ hal konid va pul râ dobâre be hesâbam vâriz konid? bâ tashakkor.',
        en: "Hello, I have an account at your bank. Last week I paid the electricity bill with my bank card, but the money was taken from my account twice. Yesterday I went to the bank and took a number. The clerk said I had to fill in a form to make a complaint. I filled in and signed the form, but I still haven't had an answer. Could you please solve this problem and pay the money back into my account? Thank you.",
      },
    },
    it: {
      prompt: 'Scrivi un breve messaggio cortese (5–7 frasi) alla tua banca su un problema: cosa è successo, cosa hai già fatto e cosa vorresti che facessero.',
      model: "Buongiorno, ho un conto presso la vostra banca. La settimana scorsa ho pagato la bolletta della luce con la mia carta, ma i soldi mi sono stati addebitati due volte. Ieri sono andato in banca e ho preso il numero. L'impiegato mi ha detto che per fare reclamo dovevo compilare un modulo. Ho compilato e firmato il modulo, ma non ho ancora ricevuto risposta. Potreste per favore risolvere il problema e riaccreditarmi i soldi sul conto? Grazie.",
    },
  },

  'b1-tech-media': {
    writing: {
      prompt: 'Write 5–7 sentences comparing two ways of getting the news (for example newspapers and social media): which is faster, which is better, which you use most, and what matters most to you.',
      minWords: 55,
      mustUse: [
        { fa: 'سریع‌تر', tr: "sari'tar" },
        { fa: 'مهم‌ترین', tr: 'mohemtarin', also: ['بهترین', 'behtarin'] },
        { fa: 'آن‌قدر', tr: 'ân-ghadr' },
        { fa: 'روزنامه', tr: 'ruznâme' },
        { fa: 'شبکه‌های اجتماعی', tr: "shabakehâ-ye ejtemâ'i", also: ['شبکه‌ی اجتماعی', "shabake-ye ejtemâ'i"] },
      ],
      model: {
        fa: 'پدرم هنوز هر روز صبح روزنامه می‌خواند، ولی من خبرها را بیشتر در اینترنت می‌خوانم. به نظر من اینترنت از روزنامه خیلی سریع‌تر است، چون خبرها همان لحظه روی گوشی می‌آیند. اما خبرهای شبکه‌های اجتماعی همیشه درست نیستند. گاهی آن‌قدر پیام و خبر روی گوشی‌ام هست که نمی‌دانم کدام درست است. پدرم می‌گوید روزنامه کندتر است، ولی بهتر و دقیق‌تر است. برای من مهم‌ترین چیز این است که خبر درست باشد، نه سریع.',
        tr: "pedaram hanuz har ruz sobh ruznâme mikhânad, vali man khabarhâ râ bishtar dar internet mikhânam. be nazar-e man internet az ruznâme kheyli sari'tar ast, chon khabarhâ hamân lahze ru-ye gushi miâyand. ammâ khabarhâ-ye shabakehâ-ye ejtemâ'i hamishe dorost nistand. gâhi ân-ghadr payâm va khabar ru-ye gushi-am hast ke nemidânam kodâm dorost ast. pedaram miguyad ruznâme kondtar ast, vali behtar va daghightar ast. barâye man mohemtarin chiz in ast ke khabar dorost bâshad, na sari'.",
        en: "My father still reads the newspaper every morning, but I mostly read the news online. I think the internet is much faster than the newspaper, because the news arrives on your phone at that very moment. But the news on social media isn't always true. Sometimes there are so many messages and news items on my phone that I don't know which is true. My father says the newspaper is slower, but better and more accurate. For me the most important thing is that the news is true, not fast.",
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi confrontando due modi di informarsi (per esempio i giornali e i social): quale è più veloce, quale è migliore, quale usi di più e cosa conta di più per te.',
      model: "Mio padre legge ancora il giornale ogni mattina, ma io leggo le notizie soprattutto su internet. Secondo me internet è molto più veloce del giornale, perché le notizie arrivano sul telefono in tempo reale. Però le notizie dei social non sono sempre vere. A volte ho così tanti messaggi e notizie sul telefono che non so quale sia vera. Mio padre dice che il giornale è più lento, ma è migliore e più preciso. Per me la cosa più importante è che la notizia sia vera, non veloce.",
    },
  },

  'b1-cinema-music': {
    writing: {
      prompt: 'Write 5–7 sentences about a film, series or singer you like: who made it or sings, what it is about, why you like it, and who you would recommend it to.',
      minWords: 55,
      mustUse: [
        { fa: 'خوشم می‌آید', tr: 'khosham miâyad', also: ['خوشم آمد', 'khosham âmad', 'خوشش می‌آید', 'khoshash miâyad'] },
        { fa: 'کارگردان', tr: 'kârgardân', also: ['خواننده', 'khânande'] },
        { fa: 'بازیگر', tr: 'bâzigar' },
        { fa: 'جذاب', tr: 'jazzâb' },
        { fa: 'پیشنهاد', tr: 'pishnahâd' },
      ],
      model: {
        fa: 'من از فیلم‌های اصغر فرهادی خیلی خوشم می‌آید. او کارگردان معروفی است و فیلم‌هایش درباره‌ی زندگی معمولی مردم ایران است. فیلم «جدایی نادر از سیمین» را سه بار دیده‌ام و هر بار بیشتر از آن خوشم آمد. بازیگرهای این فیلم خیلی خوب بازی می‌کنند و قصه‌اش جذاب است، ولی کمی غمگین است. اگر فیلم‌های آرام و واقعی را دوست داری، این فیلم را به تو پیشنهاد می‌کنم.',
        tr: "man az filmhâ-ye Asghar Farhâdi kheyli khosham miâyad. u kârgardân-e ma'rufi ast va filmhâyash darbâre-ye zendegi-ye ma'muli-ye mardom-e Irân ast. film-e «Jodâyi-ye Nâder az Simin» râ se bâr dide-am va har bâr bishtar az ân khosham âmad. bâzigarhâ-ye in film kheyli khub bâzi mikonand va ghesse-ash jazzâb ast, vali kami ghamgin ast. agar filmhâ-ye ârâm va vâghe'i râ dust dâri, in film râ be to pishnahâd mikonam.",
        en: "I really like Asghar Farhadi's films. He is a famous director, and his films are about the ordinary lives of people in Iran. I have seen \"A Separation\" three times, and each time I liked it more. The actors in this film are very good, and the story is gripping, but a little sad. If you like quiet, realistic films, I recommend this film to you.",
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi su un film, una serie o un cantante che ti piace: chi l\'ha fatto o chi canta, di cosa parla, perché ti piace e a chi lo consiglieresti.',
      model: "Mi piacciono molto i film di Asghar Farhadi. È un regista famoso e i suoi film parlano della vita quotidiana della gente in Iran. Ho visto «Una separazione» tre volte e ogni volta mi è piaciuto di più. Gli attori di questo film recitano benissimo e la storia è avvincente, ma un po' triste. Se ti piacciono i film tranquilli e realistici, te lo consiglio.",
    },
  },

  'b1-relative-ke': {
    writing: {
      prompt: 'Describe a person you know well in 5–7 sentences: what they look like, what they are like, and something they once did for you. Use ke "who, that" at least once.',
      minWords: 50,
      mustUse: [
        { fa: 'روزی که', tr: 'ruzi ke', also: ['کسی که', 'kasi ke', 'کسانی که', 'kasâni ke', 'دوستی که', 'dusti ke', 'مردی که', 'mardi ke', 'زنی که', 'zani ke', 'جایی که', 'jâyi ke'] },
        { fa: 'قدبلند', tr: 'ghadboland' },
        { fa: 'عینک', tr: 'eynak' },
        { fa: 'شخصیت', tr: 'shakhsiyat' },
        { fa: 'مهربان', tr: 'mehrabân' },
      ],
      model: {
        fa: 'نگار دوستی است که از بچگی می‌شناسمش. او قدبلند است، موهای سیاه دارد و عینک می‌زند. چهره‌ی آرامی دارد، ولی شخصیتش خیلی شاد است. کمی خجالتی است، اما با کسانی که می‌شناسد زیاد حرف می‌زند. او خیلی مهربان است و به همه کمک می‌کند. روزی که کیفم را در تاکسی جا گذاشتم، نگار با من دنبال کیف گشت تا آن را پیدا کردیم.',
        tr: 'Negâr dusti ast ke az bachchegi mishenâsamash. u ghadboland ast, muhâ-ye siâh dârad va eynak mizanad. chehre-ye ârâmi dârad, vali shakhsiyatash kheyli shâd ast. kami khejâlati ast, ammâ bâ kasâni ke mishenâsad ziâd harf mizanad. u kheyli mehrabân ast va be hame komak mikonad. ruzi ke kifam râ dar tâksi jâ gozâshtam, Negâr bâ man donbâl-e kif gasht tâ ân râ peydâ kardim.',
        en: "Negar is a friend I have known since childhood. She is tall, has black hair and wears glasses. She has a calm face, but her personality is very cheerful. She is a bit shy, but she talks a lot with people she knows. She is very kind and helps everyone. The day I left my bag in a taxi, Negar looked for it with me until we found it.",
      },
    },
    it: {
      prompt: 'Descrivi in 5–7 frasi una persona che conosci bene: com\'è fisicamente, che carattere ha e qualcosa che ha fatto per te. Usa almeno una volta ke "che".',
      model: "Negar è un'amica che conosco da quando eravamo bambine. È alta, ha i capelli neri e porta gli occhiali. Ha un viso calmo, ma un carattere molto allegro. È un po' timida, ma con le persone che conosce parla tanto. È molto gentile e aiuta tutti. Il giorno in cui ho dimenticato la borsa in un taxi, Negar l'ha cercata con me finché non l'abbiamo trovata.",
    },
  },

  'b1-housing': {
    writing: {
      prompt: 'Write 5–7 sentences about a flat you have rented or would like to rent: what it has and doesn\'t have (ham… ham, na… na), the rent and the neighbourhood, and a problem you had.',
      minWords: 55,
      mustUse: [
        { fa: 'اجاره', tr: 'ejâre' },
        { fa: 'محله', tr: 'mahalle' },
        { fa: 'صاحبخانه', tr: 'sâhebkhâne' },
        { fa: 'خراب', tr: 'kharâb' },
        { fa: 'هیچ‌کس', tr: 'hichkas', also: ['هیچ‌چیز', 'hichchiz', 'کسی', 'kasi'] },
      ],
      model: {
        fa: 'پارسال یک آپارتمان کوچک در شمال تهران اجاره کردم. این آپارتمان هم نور خوبی دارد هم نزدیک مترو است، ولی نه آسانسور دارد نه پارکینگ. اجاره‌اش کمی گران است، اما محله‌اش آرام و تمیز است. ماه پیش شیر آب آشپزخانه خراب شد. چند بار به صاحبخانه زنگ زدم، ولی هیچ‌کس جواب نداد. بالاخره او یک لوله‌کش فرستاد و شیر درست شد. با این حال، از خانه‌ام راضی هستم.',
        tr: 'pârsâl yek âpârtemân-e kuchak dar shomâl-e Tehrân ejâre kardam. in âpârtemân ham nur-e khubi dârad ham nazdik-e metro ast, vali na âsânsor dârad na pârking. ejâre-ash kami gerân ast, ammâ mahalle-ash ârâm va tamiz ast. mâh-e pish shir-e âb-e âshpazkhâne kharâb shod. chand bâr be sâhebkhâne zang zadam, vali hichkas javâb nadâd. bâlakhare u yek lulekesh ferestâd va shir dorost shod. bâ in hâl, az khâne-am râzi hastam.',
        en: "Last year I rented a small flat in the north of Tehran. The flat both gets good light and is near the metro, but it has neither a lift nor parking. The rent is a bit expensive, but the neighbourhood is quiet and clean. Last month the kitchen tap broke. I called the landlord several times, but nobody answered. In the end he sent a plumber and the tap was fixed. All the same, I'm happy with my home.",
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi su un appartamento che hai affittato o che vorresti affittare: cosa ha e cosa non ha (ham… ham, na… na), l\'affitto e il quartiere, e un problema che hai avuto.',
      model: "L'anno scorso ho preso in affitto un piccolo appartamento nel nord di Teheran. L'appartamento è luminoso ed è anche vicino alla metro, ma non ha né ascensore né parcheggio. L'affitto è un po' caro, ma il quartiere è tranquillo e pulito. Il mese scorso si è rotto il rubinetto della cucina. Ho chiamato il proprietario diverse volte, ma non ha risposto nessuno. Alla fine ha mandato un idraulico e il rubinetto è stato riparato. Comunque, sono contento della mia casa.",
    },
  },

  'b1-stories': {
    writing: {
      prompt: 'Write 5–7 sentences about something surprising that happened to you: what you were doing when it happened (dâshtam … ke), what happened suddenly, how you felt and how it ended.',
      minWords: 55,
      mustUse: [
        { fa: 'داشتم', tr: 'dâshtam', also: ['داشتیم', 'dâshtim', 'داشت', 'dâsht'] },
        { fa: 'ناگهان', tr: 'nâgahân' },
        { fa: 'اتفاق', tr: 'ettefâgh' },
        { fa: 'ترسیدم', tr: 'tarsidam', also: ['ترسیدیم', 'tarsidim'] },
        { fa: 'تعجب', tr: "ta'ajjob" },
      ],
      model: {
        fa: 'پارسال یک شب زمستان اتفاق عجیبی برایم افتاد. داشتم در خانه کتاب می‌خواندم که ناگهان برق رفت. اول ترسیدم، چون صدایی از آشپزخانه شنیدم. آرام به آشپزخانه رفتم و دیدم که پنجره باز است و گربه‌ی همسایه روی میز نشسته است. گربه داشت غذایم را می‌خورد! خیلی تعجب کردم، چون قبلاً هرگز به خانه‌ی ما نیامده بود. بعد خندیدم و گربه را به خانه‌ی همسایه برگرداندم.',
        tr: "pârsâl yek shab-e zemestân ettefâgh-e ajibi barâyam oftâd. dâshtam dar khâne ketâb mikhândam ke nâgahân bargh raft. avval tarsidam, chon sedâyi az âshpazkhâne shenidam. ârâm be âshpazkhâne raftam va didam ke panjare bâz ast va gorbe-ye hamsâye ru-ye miz neshaste ast. gorbe dâsht ghazâyam râ mikhord! kheyli ta'ajjob kardam, chon ghablan hargez be khâne-ye mâ nayâmade bud. ba'd khandidam va gorbe râ be khâne-ye hamsâye bargardândam.",
        en: "One winter night last year, something strange happened to me. I was reading a book at home when suddenly the power went off. At first I was scared, because I heard a noise from the kitchen. I went quietly into the kitchen and saw that the window was open and the neighbours' cat was sitting on the table. The cat was eating my food! I was very surprised, because it had never come into our house before. Then I laughed and took the cat back to the neighbours' house.",
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi su una cosa sorprendente che ti è successa: cosa stavi facendo quando è successa (dâshtam … ke), cosa è successo all\'improvviso, come ti sei sentito e come è finita.',
      model: "Una sera d'inverno dell'anno scorso mi è successa una cosa strana. Stavo leggendo un libro a casa quando all'improvviso è andata via la luce. All'inizio ho avuto paura, perché ho sentito un rumore dalla cucina. Sono entrata piano in cucina e ho visto che la finestra era aperta e il gatto dei vicini era seduto sul tavolo. Il gatto stava mangiando il mio cibo! Sono rimasta molto sorpresa, perché non era mai entrato in casa nostra. Poi ho riso e ho riportato il gatto a casa dei vicini.",
    },
  },

  'b1-used-to': {
    writing: {
      prompt: 'Write 5–7 sentences about your childhood: where you lived or spent your summers, what you used to do, and what has changed since then.',
      minWords: 55,
      mustUse: [
        { fa: 'می‌رفتیم', tr: 'miraftim', also: ['می‌رفتم', 'miraftam'] },
        { fa: 'آن موقع', tr: "ân mowghe'" },
        { fa: 'معمولاً', tr: "ma'mulan" },
        { fa: 'یادم می‌آید', tr: 'yâdam miâyad' },
        { fa: 'تغییر', tr: 'taghyir' },
      ],
      model: {
        fa: 'بچه که بودم، تابستان‌ها با خانواده‌ام به روستای پدربزرگم می‌رفتیم. آن موقع در روستا تلویزیون و اینترنت نبود، پس بیشتر وقت‌ها در کوچه با بچه‌های دیگر بازی می‌کردیم. صبح‌ها معمولاً با پدربزرگم به باغ می‌رفتم و به او کمک می‌کردم. یادم می‌آید که شب‌ها همه روی پشت‌بام می‌خوابیدیم و ستاره‌ها را نگاه می‌کردیم. حالا همه چیز تغییر کرده است. روستا بزرگ‌تر شده و بچه‌ها بیشتر با گوشی بازی می‌کنند.',
        tr: "bachche ke budam, tâbestânhâ bâ khânevâde-am be rustâ-ye pedarbozorgam miraftim. ân mowghe' dar rustâ televiziyon va internet nabud, pas bishtar-e vaghthâ dar kuche bâ bachchehâ-ye digar bâzi mikardim. sobhhâ ma'mulan bâ pedarbozorgam be bâgh miraftam va be u komak mikardam. yâdam miâyad ke shabhâ hame ru-ye posht-e bâm mikhâbidim va setârehâ râ negâh mikardim. hâlâ hame chiz taghyir karde ast. rustâ bozorgtar shode va bachchehâ bishtar bâ gushi bâzi mikonand.",
        en: "When I was a child, we used to go to my grandfather's village with my family every summer. Back then there was no TV or internet in the village, so most of the time we played in the lane with the other children. In the mornings I usually went to the orchard with my grandfather and helped him. I remember that at night everyone slept on the roof and we looked at the stars. Now everything has changed. The village has got bigger, and the children mostly play on their phones.",
      },
    },
    it: {
      prompt: "Scrivi 5–7 frasi sulla tua infanzia: dove vivevi o passavi l'estate, cosa facevi di solito e cosa è cambiato da allora.",
      model: "Da bambino, ogni estate andavamo con la famiglia al villaggio di mio nonno. A quei tempi nel villaggio non c'erano né la televisione né internet, quindi passavamo quasi tutto il tempo a giocare nel vicolo con gli altri bambini. La mattina di solito andavo nel frutteto con il nonno e lo aiutavo. Mi ricordo che la notte dormivamo tutti sul tetto e guardavamo le stelle. Adesso è cambiato tutto. Il villaggio è diventato più grande e i bambini giocano soprattutto con il telefono.",
    },
  },

  'b1-time-clauses': {
    writing: {
      prompt: 'Write 5–7 sentences about your mornings: what you do as soon as you wake up, before you leave and after you shower, and what happened on a morning when you were in a rush.',
      minWords: 55,
      mustUse: [
        { fa: 'همین که', tr: 'hamin ke' },
        { fa: 'قبل از اینکه', tr: 'ghabl az inke' },
        { fa: 'بعد از اینکه', tr: "ba'd az inke" },
        { fa: 'وقتی', tr: 'vaghti' },
        { fa: 'عجله', tr: 'ajale' },
      ],
      model: {
        fa: 'صبح‌ها همین که بیدار می‌شوم، یک لیوان آب می‌خورم. بعد از اینکه دوش گرفتم، صبحانه می‌خورم و در حالی که صبحانه می‌خورم، به اخبار گوش می‌دهم. قبل از اینکه از خانه بیرون بروم، مسواک می‌زنم و لباس می‌پوشم. ولی دیروز دیر بیدار شدم و وقتی ساعت را دیدم، خیلی ترسیدم، چون ساعت نه جلسه داشتم. بدون صبحانه از خانه بیرون رفتم و عجله کردم تا دیر نرسم. خوشبختانه درست قبل از اینکه جلسه شروع شود، رسیدم.',
        tr: "sobhhâ hamin ke bidâr mishavam, yek livân âb mikhoram. ba'd az inke dush gereftam, sobhâne mikhoram va dar hâli ke sobhâne mikhoram, be akhbâr gush midaham. ghabl az inke az khâne birun beravam, mesvâk mizanam va lebâs mipusham. vali diruz dir bidâr shodam va vaghti sâ'at râ didam, kheyli tarsidam, chon sâ'at-e noh jalase dâshtam. bedun-e sobhâne az khâne birun raftam va ajale kardam tâ dir naresam. khoshbakhtâne dorost ghabl az inke jalase shoru' shavad, residam.",
        en: "In the mornings, as soon as I wake up, I drink a glass of water. After I've showered, I have breakfast, and while I eat breakfast I listen to the news. Before I leave the house, I brush my teeth and get dressed. But yesterday I woke up late, and when I saw the time I panicked, because I had a meeting at nine. I left the house without breakfast and hurried so as not to be late. Luckily I arrived just before the meeting started.",
      },
    },
    it: {
      prompt: 'Scrivi 5–7 frasi sulle tue mattine: cosa fai appena ti svegli, prima di uscire e dopo la doccia, e cosa è successo una mattina in cui eri di corsa.',
      model: "La mattina, appena mi sveglio, bevo un bicchiere d'acqua. Dopo la doccia faccio colazione e, mentre mangio, ascolto il telegiornale. Prima di uscire di casa mi lavo i denti e mi vesto. Ieri però mi sono svegliato tardi e, quando ho visto l'ora, mi sono spaventato, perché alle nove avevo una riunione. Sono uscito senza colazione e mi sono sbrigato per non arrivare in ritardo. Per fortuna sono arrivato giusto prima che la riunione cominciasse.",
    },
  },

  'b1-relationships': {
    writing: {
      prompt: 'Write 5–7 sentences about a close friend or relative: how long you have known each other, what you do together, how you get on, and how you feel when you are apart.',
      minWords: 55,
      mustUse: [
        { fa: 'همدیگر', tr: 'hamdigar', also: ['یکدیگر', 'yekdigar'] },
        { fa: 'با هم', tr: 'bâ ham' },
        { fa: 'خودش', tr: 'khodash', also: ['خودم', 'khodam', 'خود او', 'khod-e u'] },
        { fa: 'صمیمی', tr: 'samimi' },
        { fa: 'دلتنگ', tr: 'deltang' },
      ],
      model: {
        fa: 'من و مینا همدیگر را از دبیرستان می‌شناسیم. آن موقع هر روز با هم به مدرسه می‌رفتیم و بعد از مدرسه با هم درس می‌خواندیم. حالا او در شهر دیگری زندگی می‌کند، ولی هنوز دوستان صمیمی هستیم و هر روز به همدیگر پیام می‌دهیم. گاهی با هم قهر می‌کنیم، اما زود آشتی می‌کنیم. من به او اعتماد کامل دارم و مینا خودش همیشه می‌گوید که من مثل خواهرش هستم. وقتی مدتی همدیگر را نمی‌بینیم، خیلی دلتنگش می‌شوم.',
        tr: "man va Minâ hamdigar râ az dabirestân mishenâsim. ân mowghe' har ruz bâ ham be madrese miraftim va ba'd az madrese bâ ham dars mikhândim. hâlâ u dar shahr-e digari zendegi mikonad, vali hanuz dustân-e samimi hastim va har ruz be hamdigar payâm midahim. gâhi bâ ham ghahr mikonim, ammâ zud âshti mikonim. man be u e'temâd-e kâmel dâram va Minâ khodash hamishe miguyad ke man mesl-e khâharash hastam. vaghti moddati hamdigar râ nemibinim, kheyli deltangash mishavam.",
        en: "Mina and I have known each other since secondary school. Back then we went to school together every day and studied together after school. Now she lives in another city, but we are still close friends and we message each other every day. Sometimes we fall out, but we make up quickly. I trust her completely, and Mina herself always says I'm like a sister to her. When we don't see each other for a while, I miss her a lot.",
      },
    },
    it: {
      prompt: "Scrivi 5–7 frasi su un amico intimo o un parente: da quanto vi conoscete, cosa fate insieme, come andate d'accordo e come ti senti quando siete lontani.",
      model: "Io e Mina ci conosciamo dal liceo. A quei tempi andavamo a scuola insieme ogni giorno e dopo la scuola studiavamo insieme. Adesso lei vive in un'altra città, ma siamo ancora amiche intime e ci scriviamo ogni giorno. A volte litighiamo, ma facciamo pace subito. Mi fido completamente di lei, e Mina stessa dice sempre che sono come una sorella per lei. Quando non ci vediamo per un po', mi manca tantissimo.",
    },
  },

  'b1-reported-requests': {
    writing: {
      prompt: 'Someone phoned for a family member or colleague while they were out. Write them a note of 5–7 sentences: who called, what they said, and what they asked them to do.',
      minWords: 55,
      mustUse: [
        { fa: 'گفت که', tr: 'goft ke' },
        { fa: 'خواست که', tr: 'khâst ke' },
        { fa: 'پیغام', tr: 'peyghâm' },
        { fa: 'تماس گرفت', tr: 'tamâs gereft' },
        { fa: 'قول', tr: 'ghowl' },
      ],
      model: {
        fa: 'سلام علی، امروز صبح خانم احمدی از شرکت با تو تماس گرفت. تو در خانه نبودی، برای همین من پیغامش را گرفتم. او گفت که جلسه‌ی فردا ساعت ده است، نه ساعت نه. از تو خواست که قبل از جلسه گزارش پروژه را برایش بفرستی. همچنین گفت که اگر سؤالی داری، به منشی‌اش زنگ بزنی. من قول دادم که پیغامش را به تو برسانم. لطفاً یادت نرود!',
        tr: "salâm Ali, emruz sobh khânom-e Ahmadi az sherkat bâ to tamâs gereft. to dar khâne nabudi, barâye hamin man peyghâmash râ gereftam. u goft ke jalase-ye fardâ sâ'at-e dah ast, na sâ'at-e noh. az to khâst ke ghabl az jalase gozâresh-e porozhe râ barâyash beferesti. hamchenin goft ke agar so'âli dâri, be monshi-ash zang bezani. man ghowl dâdam ke peyghâmash râ be to beresânam. lotfan yâdat naravad!",
        en: "Hi Ali, this morning Mrs Ahmadi from the company called you. You weren't home, so I took her message. She said that tomorrow's meeting is at ten, not at nine. She asked you to send her the project report before the meeting. She also said that if you have any questions, you should call her secretary. I promised to pass her message on to you. Please don't forget!",
      },
    },
    it: {
      prompt: 'Qualcuno ha telefonato a un familiare o a un collega mentre era fuori. Lasciagli un biglietto di 5–7 frasi: chi ha chiamato, cosa ha detto e cosa gli ha chiesto di fare.',
      model: "Ciao Ali, stamattina ti ha chiamato la signora Ahmadi dell'azienda. Tu non eri a casa, quindi ho preso io il messaggio. Ha detto che la riunione di domani è alle dieci, non alle nove. Ti ha chiesto di mandarle il rapporto sul progetto prima della riunione. Ha detto anche che, se hai domande, devi chiamare la sua segretaria. Le ho promesso di riferirti il messaggio. Mi raccomando, non dimenticartelo!",
    },
  },

  'b1-persian-food-culture': {
    writing: {
      prompt: 'Write 5–7 sentences for a foreign friend about Persian food and table manners: a dish and how it is eaten, and what one should or shouldn\'t do at the table (bâyad / nabâyad + short infinitive).',
      minWords: 55,
      mustUse: [
        { fa: 'برنج', tr: 'berenj' },
        { fa: 'ته‌دیگ', tr: 'tahdig' },
        { fa: 'سفره', tr: 'sofre' },
        { fa: 'نباید', tr: 'nabâyad', also: ['نمی‌شود', 'nemishavad'] },
        { fa: 'نوش جان', tr: 'nush-e jân' },
      ],
      model: {
        fa: 'در ایران تقریباً سر هر سفره‌ای برنج هست. برای پختن برنج خوب باید حوصله داشت و آن را آرام پخت. بهترین قسمت برنج ته‌دیگ است و همه دوستش دارند. خورش را معمولاً با برنج می‌خورند؛ مثلاً قورمه‌سبزی را باید با برنج خورد. ایرانی‌ها بیشتر با قاشق و چنگال غذا می‌خورند. سر سفره نباید زودتر از بزرگ‌ترها شروع کرد. وقتی کسی غذایش را تمام می‌کند و تشکر می‌کند، میزبان می‌گوید: «نوش جان!»',
        tr: "dar Irân taghriban sar-e har sofre-i berenj hast. barâye pokhtan-e berenj-e khub bâyad howsele dâsht va ân râ ârâm pokht. behtarin ghesmat-e berenj tahdig ast va hame dustash dârand. khoresh râ ma'mulan bâ berenj mikhorand; masalan ghormesabzi râ bâyad bâ berenj khord. irânihâ bishtar bâ ghâshogh va changâl ghazâ mikhorand. sar-e sofre nabâyad zudtar az bozorgtarhâ shoru' kard. vaghti kasi ghazâyash râ tamâm mikonad va tashakkor mikonad, mizbân miguyad: «nush-e jân!»",
        en: "In Iran there is rice on almost every table. To cook good rice you need patience and have to cook it slowly. The best part of the rice is the tahdig, and everyone loves it. Stews are usually eaten with rice; for example, ghormeh sabzi should be eaten with rice. Iranians mostly eat with a spoon and fork. At the table you shouldn't start before the older people. When someone finishes their food and says thank you, the host says, \"Nush-e jan!\" (Enjoy!)",
      },
    },
    it: {
      prompt: "Scrivi 5–7 frasi per un amico straniero sul cibo persiano e sulle buone maniere a tavola: un piatto e come si mangia, e cosa si deve o non si deve fare a tavola (bâyad / nabâyad + infinito breve).",
      model: "In Iran il riso c'è quasi su ogni tavola. Per cucinare un buon riso ci vuole pazienza e bisogna cuocerlo piano. La parte migliore del riso è il tahdig, e piace a tutti. Gli stufati di solito si mangiano con il riso; per esempio il ghormeh sabzi va mangiato con il riso. Gli iraniani mangiano per lo più con cucchiaio e forchetta. A tavola non si comincia prima dei più grandi. Quando qualcuno finisce di mangiare e ringrazia, il padrone di casa dice: «Nush-e jan!» (Buon pro!)",
    },
  },

  'b1-places-history': {
    writing: {
      prompt: 'Write 5–7 sentences about a historic place you have visited or would like to visit: where it is, when it was built, what you saw there, and whether it was your first visit.',
      minWords: 55,
      mustUse: [
        { fa: 'قرن', tr: 'gharn' },
        { fa: 'ساخته شد', tr: 'sâkhte shod', also: ['ساخته شده', 'sâkhte shode'] },
        { fa: 'اولین', tr: 'avvalin', also: ['دومین', 'dovvomin', 'سومین', 'sevvomin'] },
        { fa: 'معماری', tr: "me'mâri" },
        { fa: 'گردشگر', tr: 'gardeshgar' },
      ],
      model: {
        fa: 'پارسال برای اولین بار به اصفهان سفر کردم. میدان نقش جهان در قرن هفدهم میلادی ساخته شد و یکی از بزرگ‌ترین میدان‌های دنیاست. دور میدان دو مسجد زیبا و یک کاخ قدیمی هست. معماری مسجدها و کاشی‌های آبی آن‌ها خیلی زیباست. روز دوم روی پل‌های قدیمی شهر قدم زدیم. آنجا پر از گردشگر بود، هم ایرانی و هم خارجی. می‌خواهم سال آینده برای دومین بار به اصفهان بروم.',
        tr: "pârsâl barâye avvalin bâr be Esfahân safar kardam. meydân-e Naghsh-e Jahân dar gharn-e hefdahom-e milâdi sâkhte shod va yeki az bozorgtarin meydânhâ-ye donyâst. dowr-e meydân do masjed-e zibâ va yek kâkh-e ghadimi hast. me'mâri-ye masjedhâ va kâshihâ-ye âbi-ye ânhâ kheyli zibâst. ruz-e dovvom ru-ye polhâ-ye ghadimi-ye shahr ghadam zadim. ânjâ por az gardeshgar bud, ham irâni va ham khâreji. mikhâham sâl-e âyande barâye dovvomin bâr be Esfahân beravam.",
        en: "Last year I travelled to Isfahan for the first time. Naqsh-e Jahan Square was built in the seventeenth century and is one of the largest squares in the world. Around the square there are two beautiful mosques and an old palace. The architecture of the mosques and their blue tiles are very beautiful. On the second day we walked on the city's old bridges. It was full of tourists, both Iranian and foreign. I want to go to Isfahan for the second time next year.",
      },
    },
    it: {
      prompt: "Scrivi 5–7 frasi su un luogo storico che hai visitato o che vorresti visitare: dove si trova, quando è stato costruito, cosa hai visto e se era la tua prima visita.",
      model: "L'anno scorso sono andata a Isfahan per la prima volta. Piazza Naqsh-e Jahan fu costruita nel Seicento ed è una delle piazze più grandi del mondo. Intorno alla piazza ci sono due bellissime moschee e un antico palazzo. L'architettura delle moschee e le loro piastrelle azzurre sono bellissime. Il secondo giorno abbiamo passeggiato sui ponti antichi della città. Era pieno di turisti, sia iraniani sia stranieri. L'anno prossimo voglio tornare a Isfahan per la seconda volta.",
    },
  },

  'b1-spoken-forms': {
    writing: {
      prompt: 'Write a text message of 5–7 sentences to a friend in everyday spoken Persian: your plan for tomorrow, what you\'d like them to do with you, and one thing they should bring.',
      minWords: 50,
      mustUse: [
        { fa: 'می‌خوام', tr: 'mikhâm' },
        { fa: 'می‌تونی', tr: 'mituni', also: ['می‌تونم', 'mitunam'] },
        { fa: 'خونه', tr: 'khune' },
        { fa: 'می‌دونم', tr: 'midunam', also: ['می‌دونی', 'miduni'] },
        { fa: 'اون', tr: 'un' },
      ],
      model: {
        fa: 'سلام سارا، خوبی؟ فردا می‌خوام برم بازار یه کم خرید کنم. می‌تونی با من بیای؟ بعدش می‌ریم خونه‌ی ما و با هم ناهار می‌خوریم. مامانم یه قورمه‌سبزی خوشمزه درست کرده. می‌دونم که سرت شلوغه، ولی اگه وقت داری، حتماً بیا. ساعت ده جلوی ایستگاه مترو منتظرتم. اون کتابی رو که بهت قرض دادم هم بیار، لطفاً!',
        tr: "salâm Sârâ, khubi? fardâ mikhâm beram bâzâr ye kam kharid konam. mituni bâ man biây? ba'desh mirim khune-ye mâ va bâ ham nâhâr mikhorim. mâmânam ye ghormesabzi-ye khoshmaze dorost karde. midunam ke saret shologhe, vali age vaght dâri, hatman biâ. sâ'at-e dah jelo-ye istgâh-e metro montazeretam. un ketâbi ro ke behet gharz dâdam ham biâr, lotfan!",
        en: "Hi Sara, how are you? Tomorrow I want to go to the bazaar to do a bit of shopping. Can you come with me? Afterwards we'll go to our place and have lunch together. My mum has made a delicious ghormeh sabzi. I know you're busy, but if you have time, do come. I'll wait for you at ten in front of the metro station. And please bring that book I lent you!",
      },
    },
    it: {
      prompt: 'Scrivi un messaggio di 5–7 frasi a un amico in persiano parlato di tutti i giorni: il tuo programma per domani, cosa ti piacerebbe fare insieme e una cosa che deve portare.',
      model: "Ciao Sara, come stai? Domani voglio andare al bazar a fare un po' di spesa. Puoi venire con me? Dopo andiamo a casa nostra e pranziamo insieme. La mamma ha preparato un ghormeh sabzi buonissimo. So che sei impegnata, ma se hai tempo vieni, mi raccomando. Ti aspetto alle dieci davanti alla stazione della metro. E portami quel libro che ti ho prestato, per favore!",
    },
  },
}
