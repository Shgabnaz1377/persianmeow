import type { Unit } from '@/content/types.ts'

/** Shadowing plays a dialogue a little faster than recorded, as people really talk (no slow button). */
export const SHADOW_RATE = 1.1

/** Shadowing is for B1–B2 dialogues: by then the learner can keep up with natural speed. */
export const canShadow = (u: Unit) => (u.dialogue?.length ?? 0) >= 2 && (u.level === 'B1' || u.level === 'B2' || u.level === 'C1' || u.level === 'C2')
