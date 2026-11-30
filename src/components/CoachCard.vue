<script setup lang="ts">
import { computed } from 'vue'
import { P, dueCount, nextLesson, seenCount, streakActiveToday, xpToday } from '@/lib/store.ts'
import { t, tn } from '@/i18n/index.ts'
import CastSays from './CastSays.vue'

/**
 * Khorshid, "your Persian coach": a daily check-in that reads the learner's progress and says the one thing
 * to do next (start, save the streak, review, finish the goal, or rest). Shown on Progress and Practice.
 */
const msg = computed(() => {
  const xp = xpToday()
  const goal = P.settings.goal
  const due = dueCount()
  const next = nextLesson()
  const go = next ? { to: { name: 'lesson', query: { u: next.unit.id, k: next.key.split('/')[1] } }, label: t('Next lesson') } : null
  const review = { to: { name: 'lesson', query: { review: '1' } }, label: t('Review now') }
  if (seenCount() === 0 && P.xp === 0) return { text: t('Hi, I’m Khorshid, your Persian coach. I watch your progress every single day. Start with your first lesson: five minutes is enough.'), cta: go }
  if (P.streak > 0 && !streakActiveToday()) return { text: tn(P.streak, 'Your streak is {n} day. One short lesson today keeps it alive.', 'Your streak is {n} days. One short lesson today keeps it alive.'), cta: go ?? review }
  if (xp >= goal) return { text: due > 0 ? tn(due, 'Daily goal done, âfarin! If you have a minute, {n} word is waiting for review.', 'Daily goal done, âfarin! If you have a minute, {n} words are waiting for review.') : t('Daily goal done, âfarin! Rest now. See you tomorrow.'), cta: due > 0 ? review : null }
  if (due >= 10) return { text: tn(due, '{n} word is due for review. Review first: it is what makes words stay.', '{n} words are due for review. Review first: it is what makes words stay.'), cta: review }
  if (xp > 0) return { text: t('{xp} of {goal} XP today. One more lesson and you are there.', { xp, goal }), cta: go ?? review }
  return { text: t('A new day! {goal} XP is your goal. Let’s start with something short.', { goal }), cta: go ?? review }
})
</script>

<template>
  <section class="coach" :aria-label="t('Your coach')">
    <CastSays name="Khorshid" size="sm">
      <div class="c-body">
        <p class="c-text">{{ msg.text }}</p>
        <RouterLink v-if="msg.cta" :to="msg.cta.to" class="chip-btn c-go">{{ msg.cta.label }}</RouterLink>
      </div>
    </CastSays>
  </section>
</template>

<style scoped>
.c-body { display: flex; flex-direction: column; gap: 8px; align-items: flex-start }
.c-text { margin: 0; font-size: 0.93rem }
.c-go { text-decoration: none }
</style>
