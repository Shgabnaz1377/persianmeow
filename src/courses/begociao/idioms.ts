import type { Idiom } from '../../content/idioms.ts'

/**
 * Bego Ciao's idioms (modi di dire) that Pizzi acts out: the Italian saying, its pronunciation in Persian
 * letters, what it says word for word and what it really means (in Persian), the closest real Persian saying
 * where there is one, and an example. Ids are stored in progress, so never rename one.
 */
interface BegoIdiom {
  id: string
  emoji: string
  /** The Italian idiom. */
  it: string
  /** Its pronunciation in Persian letters. */
  tr: string
  /** Persian: word for word. */
  literal: string
  /** Persian: what it really means. */
  meaning: string
  /** The closest real Persian saying, when there is one. */
  like?: string
  /** A short note in Persian. */
  note?: string
  example: { it: string; tr: string; fa: string }
}

const RAW: BegoIdiom[] = [
  {
    id: 'in-bocca-al-lupo', emoji: '🐺',
    it: 'In bocca al lupo!', tr: 'این بُکّا آل لوپو!',
    literal: 'در دهان گرگ!',
    meaning: 'موفق باشی! (پیش از امتحان، مصاحبه یا کاری سخت)',
    note: 'جوابش «کرِپی!» است، یعنی «گرگ بمیرد!». خیلی‌ها می‌گویند در جوابش «ممنون» نگو، چون بدشانسی می‌آورد.',
    example: { it: "Domani hai l'esame? In bocca al lupo!", tr: 'دُمانی آی لِزامه؟ این بُکّا آل لوپو!', fa: 'فردا امتحان داری؟ موفق باشی!' },
  },
  {
    id: 'non-vedo-lora', emoji: '⏳',
    it: "Non vedo l'ora", tr: 'نُن وِدو لُرا',
    literal: 'ساعت را نمی‌بینم',
    meaning: 'خیلی مشتاقم؛ بی‌صبرانه منتظرم.',
    like: 'لحظه‌شماری می‌کنم',
    example: { it: "Non vedo l'ora di partire per le vacanze.", tr: 'نُن وِدو لُرا دی پارتیره پِر له واکانتسه.', fa: 'برای رفتن به تعطیلات لحظه‌شماری می‌کنم.' },
  },
  {
    id: 'mani-in-pasta', emoji: '🍝',
    it: 'Avere le mani in pasta', tr: 'آوِره له مانی این پاستا',
    literal: 'دست‌ها را توی خمیر داشتن',
    meaning: 'در کاری دست و نفوذ داشتن و از پشت پرده‌اش خبر داشتن.',
    like: 'دستش توی کار است',
    example: { it: 'Marco conosce tutti: ha le mani in pasta dappertutto.', tr: 'مارکو کُنُشه توتّی: آ له مانی این پاستا داپِّرتوتّو.', fa: 'مارکو همه را می‌شناسد: همه‌جا دستش توی کار است.' },
  },
  {
    id: 'al-verde', emoji: '💸',
    it: 'Essere al verde', tr: 'اِسّره آل وِرده',
    literal: 'در سبز بودن',
    meaning: 'بی‌پول بودن؛ هیچ پولی نداشتن.',
    like: 'آه در بساط نداشتن',
    note: 'یک توضیح رایج: قدیم تهِ شمع‌ها را سبز رنگ می‌کردند و وقتی شمع «به سبز» می‌رسید، تمام شده بود.',
    example: { it: 'Non posso uscire stasera, sono al verde.', tr: 'نُن پُسّو اوشیره اِستاسِرا، سُنو آل وِرده.', fa: 'امشب نمی‌توانم بیرون بیایم، یک قران هم پول ندارم.' },
  },
  {
    id: 'occhio-della-testa', emoji: '👁️',
    it: 'Costare un occhio della testa', tr: 'کُستاره اون اُکّیو دِلّا تِستا',
    literal: 'به قیمت یک چشمِ سر تمام شدن',
    meaning: 'خیلی خیلی گران بودن.',
    like: 'قیمتش سر به فلک می‌زند',
    example: { it: 'Questa borsa costa un occhio della testa.', tr: 'کوئِستا بُرسا کُستا اون اُکّیو دِلّا تِستا.', fa: 'این کیف به طرز وحشتناکی گران است.' },
  },
  {
    id: 'due-piccioni', emoji: '🐦',
    it: 'Prendere due piccioni con una fava', tr: 'پرِندِره دوئه پیچُنی کُن اونا فاوا',
    literal: 'دو کبوتر را با یک باقلا گرفتن',
    meaning: 'با یک کار به دو نتیجه رسیدن.',
    like: 'با یک تیر دو نشان زدن',
    example: { it: 'Vado a Roma per lavoro e vedo anche mia sorella: prendo due piccioni con una fava.', tr: 'وادو آ رُما پِر لاوُرو اِ وِدو آنکه میا سُرِلّا: پرِندو دوئه پیچُنی کُن اونا فاوا.', fa: 'برای کار به رم می‌روم و خواهرم را هم می‌بینم: با یک تیر دو نشان می‌زنم.' },
  },
  {
    id: 'acqua-in-bocca', emoji: '🤫',
    it: 'Acqua in bocca!', tr: 'آکّوا این بُکّا!',
    literal: 'آب در دهان!',
    meaning: 'به هیچ‌کس نگو؛ رازدار باش.',
    like: 'بین خودمان بماند',
    example: { it: 'Ti dico un segreto, ma acqua in bocca!', tr: 'تی دیکو اون سِگرِتو، ما آکّوا این بُکّا!', fa: 'یک راز به تو می‌گویم، ولی بین خودمان بماند!' },
  },
  {
    id: 'fare-la-scarpetta', emoji: '🍞',
    it: 'Fare la scarpetta', tr: 'فاره لا اِسکارپِتّا',
    literal: 'کفش کوچولو درست کردن',
    meaning: 'با یک تکه نان، سسِ تهِ بشقاب را پاک کردن و خوردن.',
    note: 'در خانه و میان دوستان کاملاً عادی است، اما در رستوران‌های خیلی رسمی بعضی آن را بی‌ادبی می‌دانند.',
    example: { it: 'Il sugo era così buono che ho fatto la scarpetta.', tr: 'ایل سوگو اِرا کُزی بُئونو که اُ فاتّو لا اِسکارپِتّا.', fa: 'سس آن‌قدر خوشمزه بود که تهِ بشقاب را با نان پاک کردم.' },
  },
  {
    id: 'piove-sul-bagnato', emoji: '🌧️',
    it: 'Piove sul bagnato', tr: 'پیُوه سول بانیاتو',
    literal: 'روی جای خیس باران می‌بارد',
    meaning: 'خوش‌شانسی و پول سراغ کسی می‌رود که از قبل دارد.',
    like: 'پول، پول می‌آورد',
    example: { it: 'Ha vinto anche la lotteria? Piove sempre sul bagnato!', tr: 'آ وینتو آنکه لا لُتِّریا؟ پیُوه سِمپره سول بانیاتو!', fa: 'لاتاری را هم برده؟ پول همیشه پول می‌آورد!' },
  },
  {
    id: 'chi-dorme', emoji: '🐟',
    it: 'Chi dorme non piglia pesci', tr: 'کی دُرمه نُن پیلیا پِشی',
    literal: 'کسی که می‌خوابد ماهی نمی‌گیرد',
    meaning: 'کسی که تنبلی کند به چیزی نمی‌رسد.',
    like: 'نابرده رنج گنج میسر نمی‌شود',
    example: { it: 'Alzati presto e cerca lavoro: chi dorme non piglia pesci!', tr: 'آلتساتی پرِستو اِ چِرکا لاوُرو: کی دُرمه نُن پیلیا پِشی!', fa: 'زود بلند شو و دنبال کار بگرد: نابرده رنج گنج میسر نمی‌شود!' },
  },
  {
    id: 'dire-e-fare', emoji: '🌊',
    it: "Tra il dire e il fare c'è di mezzo il mare", tr: 'ترا ایل دیره اِ ایل فاره چِ دی مِتسو ایل ماره',
    literal: 'میان گفتن و انجام دادن دریا فاصله است',
    meaning: 'حرف زدن آسان است، عمل کردن سخت.',
    like: 'دو صد گفته چون نیم کردار نیست',
    example: { it: "Vuole cambiare vita, ma tra il dire e il fare c'è di mezzo il mare.", tr: 'وُئوله کامبیاره ویتا، ما ترا ایل دیره اِ ایل فاره چِ دی مِتسو ایل ماره.', fa: 'می‌خواهد زندگی‌اش را عوض کند، اما از حرف تا عمل خیلی فاصله است.' },
  },
  {
    id: 'in-gamba', emoji: '🦵',
    it: 'Essere in gamba', tr: 'اِسّره این گامبا',
    literal: 'روی پا بودن',
    meaning: 'زرنگ، توانا و کاربلد بودن.',
    example: { it: 'La nuova collega è molto in gamba.', tr: 'لا نُئووا کُلّگا اِ مُلتو این گامبا.', fa: 'همکار جدید خیلی کاربلد است.' },
  },
  {
    id: 'rompere-il-ghiaccio', emoji: '🧊',
    it: 'Rompere il ghiaccio', tr: 'رُمپِره ایل گیاچّو',
    literal: 'یخ را شکستن',
    meaning: 'سکوت و خجالتِ اولِ آشنایی را از بین بردن.',
    example: { it: 'Ha raccontato una barzelletta per rompere il ghiaccio.', tr: 'آ راکّونتاتو اونا بارتسِلّتّا پِر رُمپِره ایل گیاچّو.', fa: 'یک لطیفه تعریف کرد تا یخِ جمع آب شود.' },
  },
  {
    id: 'occhio-e-croce', emoji: '✖️',
    it: 'A occhio e croce', tr: 'آ اُکّیو اِ کرُچه',
    literal: 'با چشم و صلیب',
    meaning: 'تقریباً؛ به‌طور حدودی.',
    like: 'سرانگشتی',
    example: { it: 'A occhio e croce saranno cento persone.', tr: 'آ اُکّیو اِ کرُچه سارانّو چِنتو پِرسُنه.', fa: 'سرانگشتی حدود صد نفر می‌شوند.' },
  },
  {
    id: 'pesce-in-barile', emoji: '🛢️',
    it: 'Fare il pesce in barile', tr: 'فاره ایل پِشه این باریله',
    literal: 'ماهیِ توی بشکه شدن',
    meaning: 'خود را به ندانستن زدن تا درگیر ماجرا نشوی.',
    like: 'خود را به کوچهٔ علی‌چپ زدن',
    example: { it: 'Quando si parla di soldi, lui fa sempre il pesce in barile.', tr: 'کواندو سی پارلا دی سُلدی، لویی فا سِمپره ایل پِشه این باریله.', fa: 'وقتی حرف پول پیش می‌آید، همیشه خودش را به کوچهٔ علی‌چپ می‌زند.' },
  },
  {
    id: 'testa-tra-le-nuvole', emoji: '☁️',
    it: 'Avere la testa tra le nuvole', tr: 'آوِره لا تِستا ترا له نووُله',
    literal: 'سر را میان ابرها داشتن',
    meaning: 'حواس‌پرت بودن؛ در خیال خود بودن.',
    like: 'توی هپروت بودن',
    example: { it: 'Oggi Luca ha la testa tra le nuvole: ha dimenticato le chiavi.', tr: 'اُجّی لوکا آ لا تِستا ترا له نووُله: آ دیمِنتیکاتو له کیاوی.', fa: 'لوکا امروز توی هپروت است: کلیدهایش را جا گذاشته.' },
  },
  {
    id: 'cadere-dalle-nuvole', emoji: '🌥️',
    it: 'Cadere dalle nuvole', tr: 'کادِره دالّه نووُله',
    literal: 'از ابرها افتادن',
    meaning: 'از چیزی که همه می‌دانستند بی‌خبر بودن و ناگهان حیرت کردن.',
    like: 'انگار از کرهٔ ماه آمده',
    example: { it: 'Quando gli ho detto la notizia, è caduto dalle nuvole.', tr: 'کواندو لی اُ دِتّو لا نُتیتسیا، اِ کادوتو دالّه نووُله.', fa: 'وقتی خبر را به او گفتم، انگار از کرهٔ ماه آمده بود.' },
  },
  {
    id: 'peli-sulla-lingua', emoji: '👅',
    it: 'Non avere peli sulla lingua', tr: 'نُن آوِره پِلی سولّا لینگوا',
    literal: 'مو روی زبان نداشتن',
    meaning: 'رک و بی‌پرده حرف زدن.',
    example: { it: 'Mia nonna non ha peli sulla lingua: dice sempre quello che pensa.', tr: 'میا نُنّا نُن آ پِلی سولّا لینگوا: دیچه سِمپره کوئِلّو که پِنسا.', fa: 'مادربزرگم خیلی رک است: همیشه هرچه فکر می‌کند می‌گوید.' },
  },
  {
    id: 'ogni-morte-di-papa', emoji: '🗓️',
    it: 'Ogni morte di papa', tr: 'اُنیی مُرته دی پاپا',
    literal: 'هر بار که پاپی می‌میرد',
    meaning: 'خیلی به‌ندرت.',
    like: 'سالی به دوازده ماه',
    example: { it: 'Mio fratello mi telefona ogni morte di papa.', tr: 'میو فراتِلّو می تِلِفُنا اُنیی مُرته دی پاپا.', fa: 'برادرم سالی به دوازده ماه به من زنگ می‌زند.' },
  },
  {
    id: 'abito-monaco', emoji: '👘',
    it: "L'abito non fa il monaco", tr: 'لابیتو نُن فا ایل مُناکو',
    literal: 'ردا کسی را راهب نمی‌کند',
    meaning: 'از ظاهر آدم‌ها نمی‌شود درباره‌شان قضاوت کرد.',
    like: 'هر گردی گردو نیست',
    example: { it: "Sembra un tipo serio, ma l'abito non fa il monaco.", tr: 'سِمبرا اون تیپو سِریو، ما لابیتو نُن فا ایل مُناکو.', fa: 'آدم جدی‌ای به نظر می‌رسد، اما هر گردی گردو نیست.' },
  },
  {
    id: 'meglio-tardi', emoji: '⌛',
    it: 'Meglio tardi che mai', tr: 'مِلیو تاردی که مای',
    literal: 'دیر بهتر از هرگز',
    meaning: 'کاری را دیر انجام دادن بهتر از هیچ‌وقت انجام ندادنش است.',
    like: 'ماهی را هر وقت از آب بگیری تازه است',
    example: { it: 'Hai finalmente imparato a guidare? Meglio tardi che mai!', tr: 'آی فینالمِنته ایمپاراتو آ گویداره؟ مِلیو تاردی که مای!', fa: 'بالاخره رانندگی یاد گرفتی؟ ماهی را هر وقت از آب بگیری تازه است!' },
  },
  {
    id: 'come-il-prezzemolo', emoji: '🌿',
    it: 'Essere come il prezzemolo', tr: 'اِسّره کُمه ایل پرِتسِّمُلو',
    literal: 'مثل جعفری بودن',
    meaning: 'همه‌جا حاضر بودن؛ در هر جمعی پیدا شدن.',
    like: 'نخود هر آش بودن',
    example: { it: 'Giulia è come il prezzemolo: la trovi a tutte le feste.', tr: 'جولیا اِ کُمه ایل پرِتسِّمُلو: لا تروُوی آ توتّه له فِسته.', fa: 'جولیا نخود هر آش است: در همهٔ مهمانی‌ها پیدایش می‌کنی.' },
  },
  {
    id: 'tagliare-la-corda', emoji: '🪢',
    it: 'Tagliare la corda', tr: 'تالیاره لا کُردا',
    literal: 'طناب را بریدن',
    meaning: 'یواشکی و سریع جایی را ترک کردن.',
    like: 'جیم شدن',
    example: { it: 'La festa era noiosa, così abbiamo tagliato la corda.', tr: 'لا فِستا اِرا نُیُزا، کُزی آبّیامو تالیاتو لا کُردا.', fa: 'مهمانی کسل‌کننده بود، برای همین جیم شدیم.' },
  },
  {
    id: 'gatta-da-pelare', emoji: '🐈',
    it: 'Avere una gatta da pelare', tr: 'آوِره اونا گاتّا دا پِلاره',
    literal: 'یک گربه برای پشم‌کندن داشتن',
    meaning: 'با کاری سخت و دردسرساز روبه‌رو بودن.',
    example: { it: 'Con questo progetto ho davvero una bella gatta da pelare.', tr: 'کُن کوئِستو پرُجِتّو اُ داوّرو اونا بِلّا گاتّا دا پِلاره.', fa: 'با این پروژه واقعاً دردسر بزرگی دارم.' },
  },
  {
    id: 'gatto-topi', emoji: '🐭',
    it: "Quando il gatto non c'è, i topi ballano", tr: 'کواندو ایل گاتّو نُن چِ، ای تُپی بالّانو',
    literal: 'وقتی گربه نیست، موش‌ها می‌رقصند',
    meaning: 'وقتی رئیس یا بزرگ‌تر نیست، بقیه هر کاری دلشان بخواهد می‌کنند.',
    example: { it: "Il professore è uscito e gli studenti fanno confusione: quando il gatto non c'è, i topi ballano.", tr: 'ایل پرُفِسّوره اِ اوشیتو اِ لی اِستودِنتی فانّو کُنفوزیُنه: کواندو ایل گاتّو نُن چِ، ای تُپی بالّانو.', fa: 'استاد بیرون رفته و دانشجوها شلوغ می‌کنند: گربه که نباشد، موش‌ها می‌رقصند.' },
  },
  {
    id: 'botte-piena', emoji: '🍷',
    it: 'Volere la botte piena e la moglie ubriaca', tr: 'وُلِره لا بُتّه پیِنا اِ لا مُلیه اوبریاکا',
    literal: 'هم بشکهٔ پُر را خواستن و هم زنِ مست را',
    meaning: 'دو چیزِ ناسازگار را با هم خواستن.',
    like: 'هم خدا را می‌خواهد، هم خرما را',
    example: { it: 'Vuoi guadagnare tanto e lavorare poco? Vuoi la botte piena e la moglie ubriaca!', tr: 'وُئویی گوآدانیاره تانتو اِ لاوُراره پُکو؟ وُئویی لا بُتّه پیِنا اِ لا مُلیه اوبریاکا!', fa: 'می‌خواهی زیاد پول دربیاوری و کم کار کنی؟ هم خدا را می‌خواهی، هم خرما را!' },
  },
  {
    id: 'figuraccia', emoji: '😳',
    it: 'Fare una figuraccia', tr: 'فاره اونا فیگوراچّا',
    literal: 'یک چهرهٔ بد ساختن',
    meaning: 'جلوی دیگران خراب کردن و خجالت‌زده شدن.',
    like: 'آبروریزی کردن',
    example: { it: 'Ho sbagliato il nome del capo: che figuraccia!', tr: 'اُ اِزبالیاتو ایل نُمه دِل کاپو: که فیگوراچّا!', fa: 'اسم رئیس را اشتباه گفتم: چه آبروریزی‌ای!' },
  },
  {
    id: 'chi-va-piano', emoji: '🐢',
    it: 'Chi va piano va sano e va lontano', tr: 'کی وا پیانو وا سانو اِ وا لُنتانو',
    literal: 'کسی که آرام می‌رود، سالم و دور می‌رود',
    meaning: 'آهسته و با دقت پیش رفتن، آدم را به مقصد می‌رساند.',
    like: 'رهرو آن است که آهسته و پیوسته رود',
    example: { it: "Studia un po' ogni giorno: chi va piano va sano e va lontano.", tr: 'اِستودیا اون پُ اُنیی جُرنو: کی وا پیانو وا سانو اِ وا لُنتانو.', fa: 'هر روز کمی درس بخوان: رهرو آن است که آهسته و پیوسته رود.' },
  },
  {
    id: 'buona-forchetta', emoji: '🍴',
    it: 'Essere una buona forchetta', tr: 'اِسّره اونا بُئونا فُرکِتّا',
    literal: 'یک چنگالِ خوب بودن',
    meaning: 'خوش‌خوراک بودن؛ با اشتها و زیاد غذا خوردن.',
    example: { it: 'Mio zio è una buona forchetta: mangia sempre due piatti di pasta.', tr: 'میو تسیو اِ اونا بُئونا فُرکِتّا: مانجا سِمپره دوئه پیاتّی دی پاستا.', fa: 'عمویم خیلی خوش‌خوراک است: همیشه دو بشقاب پاستا می‌خورد.' },
  },
  {
    id: 'sputare-il-rospo', emoji: '🐸',
    it: 'Sputare il rospo', tr: 'اِسپوتاره ایل رُسپو',
    literal: 'وزغ را تُف کردن',
    meaning: 'بالاخره حرف یا رازی را که نگه داشته بودی گفتن.',
    example: { it: 'Dai, sputa il rospo: che cosa è successo?', tr: 'دای، اِسپوتا ایل رُسپو: که کُزا اِ سوچِسّو؟', fa: 'یالا، حرفت را بزن: چه اتفاقی افتاده؟' },
  },
  {
    id: 'amico-tesoro', emoji: '💎',
    it: 'Chi trova un amico trova un tesoro', tr: 'کی تروُوا اون آمیکو تروُوا اون تِزُرو',
    literal: 'کسی که دوستی پیدا می‌کند، گنجی پیدا می‌کند',
    meaning: 'دوستِ خوب مثل گنج باارزش است.',
    example: { it: 'Grazie per il tuo aiuto: chi trova un amico trova un tesoro.', tr: 'گراتسیه پِر ایل توئو آیوتو: کی تروُوا اون آمیکو تروُوا اون تِزُرو.', fa: 'ممنون از کمکت: دوستِ خوب مثل گنج است.' },
  },
]

/** Same shape as PersianMeow's idioms: the Persian text fills both meaning-language fields. */
export const BEGO_IDIOMS: Idiom[] = RAW.map((d) => ({
  id: d.id, emoji: d.emoji, fa: d.it, tr: d.tr,
  literal: { en: d.literal, it: d.literal },
  meaning: { en: d.meaning, it: d.meaning },
  ...(d.like ? { like: { en: d.like, it: d.like } } : {}),
  ...(d.note ? { note: { en: d.note, it: d.note } } : {}),
  example: { fa: d.example.it, tr: d.example.tr, en: d.example.fa, it: d.example.fa },
}))
