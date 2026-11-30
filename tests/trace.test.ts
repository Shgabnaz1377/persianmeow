import { describe, expect, it } from 'vitest'
import { alphaOf, dilate, scoreTrace, type Mask } from '@/lib/trace.ts'

const W = 50
/** A W×W mask with the rectangle [x0, x1) × [y0, y1) switched on. */
function rect(x0: number, y0: number, x1: number, y1: number): Mask {
  const data = new Uint8ClampedArray(W * W)
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data[y * W + x] = 255
  return { width: W, height: W, data }
}
const empty = (): Mask => ({ width: W, height: W, data: new Uint8ClampedArray(W * W) })
// A thick vertical bar, like an alef.
const alef = rect(20, 5, 30, 45)

describe('letter tracing score', () => {
  it('says nothing was drawn when the canvas is empty', () => {
    expect(scoreTrace(alef, empty()).verdict).toBe('empty')
  })

  it('praises a thin stroke down the middle of the letter', () => {
    const s = scoreTrace(alef, rect(24, 6, 26, 44), 3)
    expect(s.verdict).toBe('great')
    expect(s.coverage).toBeGreaterThanOrEqual(0.8)
    expect(s.outside).toBe(0)
  })

  it('forgives a slightly wobbly stroke just beside the letter', () => {
    expect(scoreTrace(alef, rect(31, 6, 33, 44), 3).outside).toBe(0)
  })

  it('asks to try again when only a small part is traced', () => {
    const s = scoreTrace(alef, rect(24, 5, 26, 12), 3)
    expect(s.coverage).toBeLessThan(0.45)
    expect(s.verdict).toBe('retry')
  })

  it('asks to try again when the ink is somewhere else', () => {
    const s = scoreTrace(alef, rect(0, 0, 10, 50), 3)
    expect(s.outside).toBe(1)
    expect(s.verdict).toBe('retry')
  })

  it('counts scribbling over everything as mostly outside', () => {
    expect(scoreTrace(alef, rect(0, 0, W, W), 3).verdict).toBe('retry')
  })

  it('rejects masks of different sizes', () => {
    expect(() => scoreTrace(alef, { width: 10, height: 10, data: new Uint8ClampedArray(100) })).toThrow()
  })
})

describe('mask helpers', () => {
  it('reads the alpha channel of RGBA pixels', () => {
    expect([...alphaOf([1, 2, 3, 4, 5, 6, 7, 8])]).toEqual([4, 8])
  })
  it('grows a single pixel into a square', () => {
    const m = rect(25, 25, 26, 26)
    const d = dilate(m, 2)
    let on = 0
    for (let i = 0; i < W * W; i++) if (d.data[i]) on++
    expect(on).toBe(25)
  })
})
