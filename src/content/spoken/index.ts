import { SPOKEN_B1 } from './b1.ts'
import { SPOKEN_B2 } from './b2.ts'
import { SPOKEN_TRACKS } from './tracks.ts'

/** Pishi's own lines, said the everyday way. */
const SPOKEN_OTHER: Record<string, string> = {
  'اشکالی ندارد': 'اشکالی نداره',
}

/**
 * Displayed Persian → how the recorded voice says it (everyday Tehran Persian), from B1 on.
 * A1–A2 learners hear exactly what they read: a beginner who sees "man Sârâ hastam" and hears "man Sârâm"
 * thinks the audio is cut off. From B1 the audio is the spoken form, and the app shows it under the
 * sentence (FaText), so the difference is visible. Used by scripts/gen-audio.ts and by FaText.
 */
export const SPOKEN: Record<string, string> = { ...SPOKEN_OTHER, ...SPOKEN_B1, ...SPOKEN_B2, ...SPOKEN_TRACKS }
