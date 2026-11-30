<script setup lang="ts">
import { computed } from 'vue'
import { P, dueCount, nextLesson, seenCount, streakActiveToday, xpToday } from '@/lib/store.ts'
import { t, tn } from '@/i18n/index.ts'
import CastFace from './CastFace.vue'

/**
 * Khorshid, "your Persian coach": a daily check-in that reads the learner's progress and says the one thing
 * to do next (start, save the streak, review, finish the goal, or rest).
 * - Practice: a strip with her face, the message and a link to do it.
 * - Progress (`mini`): in place of Pishi beside the title, a short line in a bubble, so the page still fits a phone.
 */
defineProps<{ mini?: boolean }>()

const msg = computed(() => {
  const xp = xpToday()
  const goal = P.settings.goal
  const due = dueCount()
  const next = nextLesson()
  const go = next ? { to: { name: 'lesson', query: { u: next.unit.id, k: next.key.split('/')[1] } }, label: t('Next lesson') } : null
  const review = { to: { name: 'lesson', query: { review: '1' } }, label: t('Review now') }
  if (seenCount() === 0 && P.xp === 0) return { text: t('I’m your coach, and I watch your progress every day. Start with one short lesson.'), short: t('Start with one short lesson!'), cta: go }
  if (P.streak > 0 && !streakActiveToday()) return { text: tn(P.streak, 'Your streak is {n} day. One short lesson today keeps it alive.', 'Your streak is {n} days. One short lesson today keeps it alive.'), short: tn(P.streak, '{n}-day streak: one lesson saves it.', '{n}-day streak: one lesson saves it.'), cta: go ?? review }
  if (xp >= goal) return { text: due > 0 ? tn(due, 'Daily goal done, âfarin! If you have a minute, {n} word is waiting for review.', 'Daily goal done, âfarin! If you have a minute, {n} words are waiting for review.') : t('Daily goal done, âfarin! Rest now. See you tomorrow.'), short: t('Goal done, âfarin!'), cta: due > 0 ? review : null }
  if (due >= 10) return { text: tn(due, '{n} word is due for review. Review first: it is what makes words stay.', '{n} words are due for review. Review first: it is what makes words stay.'), short: tn(due, '{n} word due: review first.', '{n} words due: review first.'), cta: review }
  if (xp > 0) return { text: t('{xp} of {goal} XP today. One more lesson and you are there.', { xp, goal }), short: t('{xp} of {goal} XP today. Almost there!', { xp, goal }), cta: go ?? review }
  return { text: t('A new day! {goal} XP is your goal. Let’s start with something short.', { goal }), short: t('A new day! Let’s start small.'), cta: go ?? review }
})
</script>

<template>
  <div v-if="mini" class="mini" :aria-label="t('Your coach')" role="note">
    <span class="m-bubble small">{{ msg.short }}</span>
    <CastFace name="Khorshid" kind="avatar" class="m-face" :reacts="false" />
  </div>
  <section v-else class="coach card" :aria-label="t('Your coach')">
    <CastFace name="Khorshid" kind="avatar" class="c-face" :reacts="false" />
    <p class="c-text"><b>{{ 'Khorshid' }}:</b> {{ msg.text }}<RouterLink v-if="msg.cta" :to="msg.cta.to" class="c-go">{{ msg.cta.label }} →</RouterLink></p>
  </section>
</template>

<style scoped>
.coach { display: flex; align-items: center; gap: 10px; padding: 8px 12px }
.c-face :deep(.cast-avatar), .c-face.cast-avatar { width: 40px; height: 40px }
.c-text { margin: 0; font-size: 0.84rem; line-height: 1.35 }
.c-go { font-weight: 700; white-space: nowrap; margin-inline-start: 6px }
.mini { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 0 1 auto }
.m-face.cast-avatar, .m-face :deep(.cast-avatar) { width: 48px; height: 48px }
.m-bubble { position: relative; background: var(--surface); border: 2px solid var(--line); border-radius: 14px; padding: 6px 10px; line-height: 1.3; max-width: 190px }
.m-bubble::after { content: ''; position: absolute; right: -8px; top: 50%; width: 12px; height: 12px; background: var(--surface); border-right: 2px solid var(--line); border-top: 2px solid var(--line); transform: translateY(-50%) rotate(45deg) }
[dir='rtl'] .m-bubble::after { right: auto; left: -8px; transform: translateY(-50%) rotate(-135deg) }
</style>
