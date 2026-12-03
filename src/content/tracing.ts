/**
 * "Trace the letter" (src/views/TraceView.vue): the 32 Persian letters as a child would write them.
 *
 * Every letter is drawn in its isolated form in a 300 × 300 box whose baseline is y = 190. Each stroke is
 * an SVG path whose direction is the writing direction (mostly right to left), and strokes are in writing
 * order: the body first, then bars (ک گ, the upright of ط ظ). Dots come after all the strokes, in order.
 * Shapes follow naskh handwriting with the Persian forms: ک with its slanted bar, ی without dots.
 * The example word starts with the letter and has a recorded clip (public/audio), and a small
 * watercolour picture drawn from simple shapes (see TracePicture.vue).
 */

/** One shape of a picture: a circle, an ellipse or a path, with its fill (and optional stroke). */
export type Shape =
  | { c: [number, number, number]; fill: string; o?: number }
  | { e: [number, number, number, number, number?]; fill: string; o?: number }
  | { d: string; fill?: string; stroke?: string; w?: number; o?: number }

export interface TraceWord {
  fa: string
  tr: string
  en: string
  it: string
  /** Picture in a 400 × 300 box. */
  art: Shape[]
  /** Background washes of the picture: two or three soft colours. */
  sky: string[]
}

export interface TraceLetter {
  fa: string
  /** Paths, in writing order and direction. */
  strokes: string[]
  /** Dot centres, in the order they are tapped. */
  dots: [number, number][]
  word: TraceWord
}

/** Width of the white "road" (and the dots' diameter is a little more). */
export const ROAD = 30
export const DOT_R = 17

const W = (fa: string, tr: string, en: string, it: string, sky: string[], art: Shape[]): TraceWord => ({ fa, tr, en, it, sky, art })

// Pictures are built from a few soft shapes; colours are watercolour pastels with a few strong accents.
const leaf = (x: number, y: number, r = 0, s = 1, fill = '#7cc47f'): Shape => ({
  d: `M${x} ${y} c${12 * s} ${-14 * s} ${32 * s} ${-14 * s} ${44 * s} 0 c${-12 * s} ${14 * s} ${-32 * s} ${14 * s} ${-44 * s} 0z`,
  fill,
  o: r || undefined,
})

export const TRACE_LETTERS: TraceLetter[] = [
  {
    fa: 'ا',
    strokes: ['M154 40 C152 100 150 150 148 192'],
    dots: [],
    word: W('اسب', 'asb', 'horse', 'cavallo', ['#ffe3c4', '#ffd0da'], []),
  },
  {
    fa: 'ب',
    strokes: ['M238 110 C250 132 252 160 240 176 C230 188 212 190 190 190 L95 190 C66 190 52 172 52 116'],
    dots: [[146, 238]],
    word: W('باد', 'bâd', 'wind', 'vento', ['#cfe8ff', '#e6f0ff'], []),
  },
  {
    fa: 'پ',
    strokes: ['M238 110 C250 132 252 160 240 176 C230 188 212 190 190 190 L95 190 C66 190 52 172 52 116'],
    dots: [[166, 236], [126, 236], [146, 268]],
    word: W('پروانه', 'parvâne', 'butterfly', 'farfalla', ['#ffd6e7', '#fff1c1'], []),
  },
  {
    fa: 'ت',
    strokes: ['M238 110 C250 132 252 160 240 176 C230 188 212 190 190 190 L95 190 C66 190 52 172 52 116'],
    dots: [[166, 140], [126, 140]],
    word: W('توپ', 'tup', 'ball', 'palla', ['#d4f1ff', '#fff3c9'], []),
  },
  {
    fa: 'ث',
    strokes: ['M238 110 C250 132 252 160 240 176 C230 188 212 190 190 190 L95 190 C66 190 52 172 52 116'],
    dots: [[166, 146], [126, 146], [146, 112]],
    word: W('ثانیه', 'sâniye', 'second', 'secondo', ['#e9e2ff', '#d7f3ef'], []),
  },
  {
    fa: 'ج',
    strokes: ['M72 128 C80 106 96 100 128 100 L200 100 C168 118 104 150 88 206 C76 256 118 290 246 290'],
    dots: [[152, 230]],
    word: W('جوجه', 'juje', 'chick', 'pulcino', ['#fff1b8', '#d9f5c9'], []),
  },
  {
    fa: 'چ',
    strokes: ['M72 128 C80 106 96 100 128 100 L200 100 C168 118 104 150 88 206 C76 256 118 290 246 290'],
    dots: [[168, 220], [136, 220], [152, 252]],
    word: W('چتر', 'chatr', 'umbrella', 'ombrello', ['#d6ecff', '#ffd9e4'], []),
  },
  {
    fa: 'ح',
    strokes: ['M72 128 C80 106 96 100 128 100 L200 100 C168 118 104 150 88 206 C76 256 118 290 246 290'],
    dots: [],
    word: W('حلزون', 'halazun', 'snail', 'lumaca', ['#e2f6d3', '#fff0cf'], []),
  },
  {
    fa: 'خ',
    strokes: ['M72 128 C80 106 96 100 128 100 L200 100 C168 118 104 150 88 206 C76 256 118 290 246 290'],
    dots: [[146, 56]],
    word: W('خرگوش', 'khargush', 'rabbit', 'coniglio', ['#ffe0ec', '#e3f4dc'], []),
  },
  {
    fa: 'د',
    strokes: ['M148 70 C174 94 198 122 198 154 C198 178 172 186 134 189 C108 191 94 189 92 160'],
    dots: [],
    word: W('درخت', 'derakht', 'tree', 'albero', ['#dff3d2', '#d4ecff'], []),
  },
  {
    fa: 'ذ',
    strokes: ['M148 70 C174 94 198 122 198 154 C198 178 172 186 134 189 C108 191 94 189 92 160'],
    dots: [[146, 30]],
    word: W('ذرت', 'zorrat', 'corn', 'mais', ['#fff0b3', '#e5f5d0'], []),
  },
  {
    fa: 'ر',
    strokes: ['M232 110 C250 150 248 200 210 226 C176 250 126 254 74 244'],
    dots: [],
    word: W('رنگین‌کمان', 'rangin-kamân', 'rainbow', 'arcobaleno', ['#d7ecff', '#ffe6f0'], []),
  },
  {
    fa: 'ز',
    strokes: ['M232 110 C250 150 248 200 210 226 C176 250 126 254 74 244'],
    dots: [[226, 62]],
    word: W('زنبور', 'zanbur', 'bee', 'ape', ['#fff2b8', '#d8f0ff'], []),
  },
  {
    fa: 'ژ',
    strokes: ['M232 110 C250 150 248 200 210 226 C176 250 126 254 74 244'],
    dots: [[244, 74], [208, 74], [226, 42]],
    word: W('ژاکت', 'zhâket', 'jacket', 'giacca', ['#ffe1d3', '#dbe9ff'], []),
  },
  {
    fa: 'س',
    strokes: ['M272 126 C274 160 268 184 252 186 C238 187 234 172 234 136 C234 172 230 186 214 187 C200 188 196 174 196 136 C198 210 182 262 128 262 C82 262 56 232 60 170'],
    dots: [],
    word: W('سیب', 'sib', 'apple', 'mela', ['#ffd9d9', '#e2f5d4'], []),
  },
  {
    fa: 'ش',
    strokes: ['M272 126 C274 160 268 184 252 186 C238 187 234 172 234 136 C234 172 230 186 214 187 C200 188 196 174 196 136 C198 210 182 262 128 262 C82 262 56 232 60 170'],
    dots: [[252, 96], [216, 96], [234, 64]],
    word: W('شب', 'shab', 'night', 'notte', ['#c9d3ff', '#e3d7ff'], []),
  },
  {
    fa: 'ص',
    strokes: ['M192 176 C200 136 250 112 278 136 C294 152 282 186 250 186 L206 186 C190 186 182 172 180 134 C182 204 166 262 116 262 C72 262 50 232 55 172'],
    dots: [],
    word: W('صبح', 'sobh', 'morning', 'mattina', ['#ffe2c2', '#d9ecff'], []),
  },
  {
    fa: 'ض',
    strokes: ['M192 176 C200 136 250 112 278 136 C294 152 282 186 250 186 L206 186 C190 186 182 172 180 134 C182 204 166 262 116 262 C72 262 50 232 55 172'],
    dots: [[236, 82]],
    word: W('ضعیف', "za'if", 'weak', 'debole', ['#eef0e0', '#ffe6d9'], []),
  },
  {
    fa: 'ط',
    strokes: ['M96 190 C112 140 190 102 234 126 C262 142 258 190 224 190 L66 190', 'M120 40 L114 184'],
    dots: [],
    word: W('طاووس', 'tâvus', 'peacock', 'pavone', ['#d3f2ec', '#dcd9ff'], []),
  },
  {
    fa: 'ظ',
    strokes: ['M96 190 C112 140 190 102 234 126 C262 142 258 190 224 190 L66 190', 'M120 40 L114 184'],
    dots: [[172, 78]],
    word: W('ظرف', 'zarf', 'bowl', 'ciotola', ['#ffe9cf', '#d8ecff'], []),
  },
  {
    fa: 'ع',
    strokes: ['M218 72 C200 50 148 52 136 84 C126 110 152 132 200 112 C150 140 98 180 92 232 C88 274 140 290 246 290'],
    dots: [],
    word: W('عسل', 'asal', 'honey', 'miele', ['#ffe8b0', '#ffd9c4'], []),
  },
  {
    fa: 'غ',
    strokes: ['M218 72 C200 50 148 52 136 84 C126 110 152 132 200 112 C150 140 98 180 92 232 C88 274 140 290 246 290'],
    dots: [[176, 24]],
    word: W('غاز', 'ghâz', 'goose', 'oca', ['#d6efff', '#e6f6d8'], []),
  },
  {
    fa: 'ف',
    strokes: ['M222 148 C200 140 198 96 225 84 C250 74 268 110 260 150 C256 176 248 190 222 190 L86 190 C56 190 40 166 42 112'],
    dots: [[232, 38]],
    word: W('فیل', 'fil', 'elephant', 'elefante', ['#e0e6ff', '#ffe3ec'], []),
  },
  {
    fa: 'ق',
    strokes: ['M238 168 C215 178 175 172 172 140 C170 112 200 100 222 108 C245 118 246 150 242 180 C236 230 200 250 150 250 C105 250 78 220 82 160'],
    dots: [[222, 64], [190, 64]],
    word: W('قایق', 'ghâyegh', 'boat', 'barca', ['#cfeaff', '#fff1c9'], []),
  },
  {
    fa: 'ک',
    strokes: [
      'M192 62 C214 90 248 124 248 160 C248 180 238 190 214 190 L86 190 C56 190 42 166 45 112',
      'M254 22 L198 50',
    ],
    dots: [],
    word: W('کتاب', 'ketâb', 'book', 'libro', ['#ffe2d6', '#dcefff'], []),
  },
  {
    fa: 'گ',
    strokes: [
      'M192 72 C214 98 248 128 248 162 C248 180 238 190 214 190 L86 190 C56 190 42 166 45 112',
      'M254 34 L198 62',
      'M260 4 L204 32',
    ],
    dots: [],
    word: W('گل', 'gol', 'flower', 'fiore', ['#ffd9e6', '#e4f6d6'], []),
  },
  {
    fa: 'ل',
    strokes: ['M208 30 L210 178 C212 226 186 250 150 250 C108 250 84 220 90 152'],
    dots: [],
    word: W('لیوان', 'livân', 'glass', 'bicchiere', ['#d9f1ff', '#e9e3ff'], []),
  },
  {
    fa: 'م',
    strokes: ['M168 152 C170 118 214 112 228 140 C238 162 214 172 180 168 L152 166 C136 168 128 192 128 280'],
    dots: [],
    word: W('ماهی', 'mâhi', 'fish', 'pesce', ['#cde9ff', '#d6f5ec'], []),
  },
  {
    fa: 'ن',
    strokes: ['M212 104 C232 140 242 190 220 220 C200 245 170 255 135 255 C95 255 70 225 75 175 C78 150 85 135 92 122'],
    dots: [[150, 62]],
    word: W('نان', 'nân', 'bread', 'pane', ['#ffe9c8', '#ffdcc9'], []),
  },
  {
    fa: 'و',
    strokes: ['M190 148 C170 160 130 150 132 125 C134 100 165 88 186 100 C210 115 215 160 200 200 C180 240 130 258 72 246'],
    dots: [],
    word: W('ورزش', 'varzesh', 'sport', 'sport', ['#dff4d6', '#d7eaff'], []),
  },
  {
    fa: 'ه',
    strokes: ['M150 70 C190 95 228 140 228 190 C200 200 175 192 160 180 C135 160 150 120 172 140 C190 160 160 195 110 205 C80 212 55 212 40 212'],
    dots: [],
    word: W('هندوانه', 'hendevâne', 'watermelon', 'anguria', ['#ffd9de', '#dcf5d0'], []),
  },
  {
    fa: 'ی',
    strokes: ['M280 112 C268 85 230 95 212 120 C195 145 210 168 245 178 C275 186 290 195 280 225 C265 265 200 280 150 275 C100 270 75 230 80 165'],
    dots: [],
    word: W('یخ', 'yakh', 'ice', 'ghiaccio', ['#dff3ff', '#e9e6ff'], []),
  },
]

export const traceByFa = new Map(TRACE_LETTERS.map((l) => [l.fa, l]))
void leaf
