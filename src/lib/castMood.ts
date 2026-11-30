import { ref } from 'vue'

/**
 * How the cast reacts to the learner, Duolingo-style: the talking busts in a lesson wave hello on the first
 * exercise, cheer after a right answer and look sad or puzzled after a wrong one. LessonView sets it; every
 * bust (src/components/CastFace.vue) shows the matching drawing and plays a short movement.
 */
export type Reaction = 'idle' | 'wave' | 'happy' | 'sad' | 'confused'

export const castReaction = ref<Reaction>('idle')
/** Goes up on every reaction, so the same reaction twice in a row still plays its movement. */
export const reactionTick = ref(0)

let calm: ReturnType<typeof setTimeout> | undefined

/** React now; `ms` > 0 goes back to the plain face after that long. */
export function react(r: Reaction, ms = 0) {
  if (calm) clearTimeout(calm)
  calm = undefined
  castReaction.value = r
  reactionTick.value++
  if (ms > 0) calm = setTimeout(() => { castReaction.value = 'idle' }, ms)
}
