/**
 * The Bego Ciao cast: the 21 people of the owner's character bible (BEGO_CIAO_CHARACTER_BIBLE.md, characters.json),
 * the Ferraro family of Milan, their friends, two teachers and three Iranians in Italy. Prof. Marta is the coach.
 * Their drawings are small WebP files in public-begociao/cast/<id>/ (scripts/make-bego-art.mjs):
 *   happy, wink, sad, surprised and pose_wave (still), talking (mouth open), and the round avatar.
 * The dialogues keep their own speaker names (Sara, Reza, Impiegata…): BEGO_FACES gives each one a face from
 * this cast, of the same gender as the voice that speaks the line (tests/brand.test.ts checks it, and that
 * the two people of a dialogue never share a face).
 */
import type { CastMember } from '../../content/cast.ts'

type Member = CastMember & { roleFa: string; about: string }
const m = (id: string, name: string, fa: string, gender: 'f' | 'm', role: string, roleFa: string, about: string): Member =>
  ({ id, name, fa, tr: name, gender, role, roleFa, about })

export const BEGO_CAST: readonly Member[] = [
  // La famiglia Ferraro (Milan, roots in Naples)
  m('nonno', 'Nonno Franco', 'نونّو فرانکو', 'm', 'Grandpa', 'پدربزرگ', 'پدربزرگ خانوادهٔ فرّارو، ۷۶ ساله. اهل ناپل است و حالا در میلان زندگی می‌کند. قهوهٔ همه را نقد می‌کند!'),
  m('nonna', 'Nonna Rosa', 'نونّا رُزا', 'f', 'Grandma', 'مادربزرگ', 'مادربزرگ خانواده، ۷۳ ساله، اهل ناپل. برای همه پیام صوتی سه‌دقیقه‌ای می‌فرستد.'),
  m('papa', 'Marco', 'مارکو', 'm', 'Dad', 'پدر', 'پدر سوفیا و لوکا و همسر اِلِنا، ۴۹ ساله. عاشق فوتبال است.'),
  m('mamma', 'Elena', 'اِلِنا', 'f', 'Mom, doctor', 'مادر، پزشک', 'مادر سوفیا و لوکا و همسر مارکو، ۴۷ ساله. پزشک است.'),
  m('zia', 'Zia Giulia', 'تسیا جولیا', 'f', 'Aunt, architect', 'عمه، معمار', 'خواهر مارکو، همسر پائولو و مادر کیارا و ماتئو، ۴۵ ساله. معمار است.'),
  m('zio', 'Zio Paolo', 'تسیو پائولو', 'm', 'Uncle, chef', 'شوهرعمه، آشپز', 'همسر جولیا و پدر کیارا و ماتئو، ۴۷ ساله. سرآشپز است.'),
  m('sofia', 'Sofia', 'سوفیا', 'f', 'Bassist', 'نوازندهٔ گیتار باس', 'دختر مارکو و اِلِنا، ۲۳ ساله. در گروه موسیقی‌اش با نینا و آسمان باس می‌زند.'),
  m('luca', 'Luca', 'لوکا', 'm', 'Barista & footballer', 'باریستا و فوتبالیست', 'پسر مارکو و اِلِنا، ۲۶ ساله. صبح‌ها قهوه درست می‌کند و عصرها فوتبال بازی می‌کند. با گایا دوست است.'),
  m('chiara', 'Chiara', 'کیارا', 'f', 'Art student', 'دانشجوی هنر', 'دختر جولیا و پائولو، ۲۱ ساله. دانشجوی هنر است و با داویده دوست است.'),
  m('matteo', 'Matteo', 'ماتئو', 'm', 'Skater', 'اسکیت‌باز', 'پسر جولیا و پائولو، ۲۰ ساله. اسکیت‌باز است و به کیان اصطلاحات خودمانی یاد می‌دهد.'),
  // Friends
  m('bianca', 'Bianca', 'بیانکا', 'f', 'Rapper', 'رپر', 'رپر اهل رم، ۲۴ ساله. با آئورورا در بولونیا هم‌خانه است.'),
  m('aurora', 'Aurora', 'آئورورا', 'f', 'Med student', 'دانشجوی پزشکی', 'دانشجوی پزشکی در بولونیا، ۲۳ ساله، هم‌خانهٔ بیانکا.'),
  m('gaia', 'Gaia', 'گایا', 'f', 'Gamer / streamer', 'گیمر و استریمر', 'گیمر و استریمر اهل تورین، ۲۲ ساله. با لوکا دوست است و با کیان همکار.'),
  m('nina', 'Nina', 'نینا', 'f', 'Metal drummer', 'درامر متال', 'درامر گروه سوفیا و آسمان، ۲۵ ساله، اهل میلان. با آله دوست است.'),
  m('ale', 'Ale', 'آلسّاندرو (آله)', 'm', 'Pizzaiolo, the funny one', 'پیتزاپز', 'پیتزاپزِ بامزهٔ ناپلی، ۲۷ ساله. با نینا دوست است.'),
  m('davide', 'Davide', 'داویده', 'm', 'Photographer', 'عکاس', 'عکاس اهل فلورانس، ۲۴ ساله. با کیارا دوست است.'),
  m('teacher_f', 'Prof. Marta', 'استاد مارتا', 'f', 'Teacher / host', 'معلم و مربی تو', 'معلم ایتالیایی در بولونیا، ۳۴ ساله. مربی تو در بگو چائو است و هر روز پیشرفتت را می‌بیند.'),
  m('teacher_m', 'Prof. Enzo', 'استاد اِنتسو', 'm', 'Teacher / helper', 'معلم و دستیار', 'معلم ایتالیایی در بولونیا، ۳۸ ساله. وقتی مارتا نیست، کمکت می‌کند.'),
  // Iranian friends in Italy
  m('yasi', 'Yasi', 'یاسی', 'f', 'Student', 'دانشجو', 'دانشجوی ایرانی در بولونیا، ۲۲ ساله. همیشه خانهٔ بیانکا و آئوروراست.'),
  m('aseman', 'Aseman', 'آسمان', 'f', 'Singer', 'خواننده', 'خوانندهٔ ایرانی در میلان، ۲۴ ساله. با سوفیا و نینا گروه موسیقی دارد.'),
  m('kian', 'Kian', 'کیان', 'm', 'Engineer', 'مهندس', 'مهندس ایرانی در تورین، ۲۵ ساله. همکار گایاست و از ماتئو اصطلاحات خیابانی یاد می‌گیرد.'),
]

/**
 * The face of each dialogue speaker (character id). A role with no grammatical gender (Agente, Cliente…) is said by
 * a woman in some units and a man in others (src/content/speakers.ts BY_UNIT), so it gets one face per gender.
 * The lines keep their names: only the picture comes from the cast.
 */
export const BEGO_FACES: Record<string, string | { f: string; m: string }> = {
  // The same people as in the bible
  Marta: 'teacher_f', Elena: 'mamma', Giulia: 'zia', Paolo: 'zio', Marco: 'papa',
  Luca: 'luca', Chiara: 'chiara', Davide: 'davide', Matteo: 'matteo', Sofia: 'sofia', Nonno: 'nonno', Nonna: 'nonna',
  // Iranians in Italy: the women are Yasi and Aseman, the men all Kian (never two of them in one dialogue)
  Yasi: 'yasi', Sara: 'yasi', Aseman: 'aseman', Nadia: 'aseman', Kian: 'kian', Reza: 'kian', Nima: 'kian', Omid: 'kian', Arash: 'kian', Babak: 'kian',
  // Other Italians, by age and gender
  Francesca: 'aurora', Elisa: 'bianca', Martina: 'gaia', Anna: 'nina',
  Simone: 'ale', Giorgio: 'ale', Tommaso: 'teacher_m', 'Signora Rossi': 'nonna',
  // Roles
  Professoressa: 'teacher_f', Dottoressa: 'mamma', Direttrice: 'zia', Impiegata: 'zia', Segretaria: 'gaia',
  Commessa: 'aurora', Vicina: 'nina', Cameriere: 'ale', Fruttivendolo: 'zio', Commesso: 'teacher_m',
  Impiegato: 'teacher_m', Signore: 'nonno',
  Agente: { f: 'bianca', m: 'davide' }, Cliente: { f: 'gaia', m: 'ale' }, Farmacista: { f: 'aurora', m: 'zio' },
  Ospite: { f: 'bianca', m: 'davide' }, Paziente: { f: 'nonna', m: 'nonno' }, Utente: { f: 'yasi', m: 'kian' },
  Guida: { f: 'zia', m: 'teacher_m' },
}

type Mood = 'idle' | 'happy' | 'sad' | 'confused' | 'shock'
/** The drawing for a mood: still, or mouth open while talking (every mood talks with the `talking` drawing). */
const STILL: Record<Mood, string> = { idle: 'happy', happy: 'wink', sad: 'sad', confused: 'surprised', shock: 'surprised' }
export const begoFaceUrl = (base: string, id: string, mood: Mood, talking: boolean) =>
  `${base}cast/${id}/${talking ? 'talking' : STILL[mood]}.webp`
export const begoWaveUrl = (base: string, id: string) => `${base}cast/${id}/pose_wave.webp`
export const begoAvatarUrl = (base: string, id: string) => `${base}cast/${id}/avatar.webp`
