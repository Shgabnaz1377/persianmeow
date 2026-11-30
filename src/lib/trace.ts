/**
 * Scoring for the letter tracer (src/components/TraceLetter.vue). Pure functions on pixel masks, so they
 * can be tested without a canvas: the component renders the letter and the learner's strokes into two
 * small offscreen canvases and passes their alpha channels here.
 */

/** A square or rectangular mask: one value per pixel, anything above the threshold counts as "on". */
export interface Mask {
  width: number
  height: number
  /** One value per pixel (0–255), e.g. the alpha channel of an ImageData. */
  data: ArrayLike<number>
}

export type TraceVerdict = 'great' | 'close' | 'retry' | 'empty'

export interface TraceScore {
  /** Share of the letter's pixels the strokes went over (0–1). */
  coverage: number
  /** Share of the ink that fell clearly outside the letter (0–1). */
  outside: number
  verdict: TraceVerdict
}

const ON = 64

/** The alpha channel of RGBA pixel data (ImageData.data), one value per pixel. */
export function alphaOf(rgba: ArrayLike<number>): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba.length / 4)
  for (let i = 0; i < out.length; i++) out[i] = rgba[i * 4 + 3]
  return out
}

/** Grows a mask by r pixels in every direction (a square neighbourhood, which is plenty here). */
export function dilate(m: Mask, r: number): Mask {
  const { width: w, height: h } = m
  if (r <= 0) return m
  // Two passes (rows, then columns) keep it linear in r instead of quadratic.
  const rows = new Uint8ClampedArray(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (m.data[y * w + x] <= ON) continue
      for (let dx = Math.max(0, x - r); dx <= Math.min(w - 1, x + r); dx++) rows[y * w + dx] = 255
    }
  }
  const out = new Uint8ClampedArray(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!rows[y * w + x]) continue
      for (let dy = Math.max(0, y - r); dy <= Math.min(h - 1, y + r); dy++) out[dy * w + x] = 255
    }
  }
  return { width: w, height: h, data: out }
}

/**
 * How well the strokes trace the letter. Lenient on purpose: a finger is wider and wobblier than a font,
 * so the ink is thickened before measuring coverage, and ink only counts as outside when it is more than
 * `tolerance` pixels away from the letter.
 */
export function scoreTrace(glyph: Mask, ink: Mask, tolerance = Math.round(glyph.width * 0.06)): TraceScore {
  if (glyph.width !== ink.width || glyph.height !== ink.height) throw new Error('scoreTrace: masks differ in size')
  const n = glyph.width * glyph.height
  let inkPx = 0
  for (let i = 0; i < n; i++) if (ink.data[i] > ON) inkPx++
  if (!inkPx) return { coverage: 0, outside: 0, verdict: 'empty' }

  const wideInk = dilate(ink, tolerance)
  const wideGlyph = dilate(glyph, tolerance)
  let glyphPx = 0
  let covered = 0
  let out = 0
  for (let i = 0; i < n; i++) {
    if (glyph.data[i] > ON) {
      glyphPx++
      if (wideInk.data[i] > ON) covered++
    }
    if (ink.data[i] > ON && wideGlyph.data[i] <= ON) out++
  }
  const coverage = glyphPx ? covered / glyphPx : 0
  const outside = out / inkPx
  const verdict: TraceVerdict = coverage >= 0.7 && outside <= 0.3 ? 'great' : coverage >= 0.45 && outside <= 0.5 ? 'close' : 'retry'
  return { coverage, outside, verdict }
}
