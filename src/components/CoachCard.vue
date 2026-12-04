<script setup lang="ts">
import { computed } from 'vue'
import { P, dueCount, nextLesson, seenCount, streakActiveToday, today, xpToday } from '@/lib/store.ts'
import { canRepair, type Reason } from '@/lib/motivation.ts'
import { openShop } from '@/lib/shop.ts'
import { t, tn } from '@/i18n/index.ts'
import CastFace from './CastFace.vue'
import MeowCat from './MeowCat.vue'
import { APP } from '@/app.ts'

/**
 * Khorshid, "your Persian coach": a daily check-in that reads the learner's progress and says the one thing
 * to do next (start, save the streak, review, finish the goal, or rest).
 * - Practice: a strip with her face, the message and a link to do it.
 * - Progress (`mini`): in place of Pishi beside the title, a short line in a bubble, so the page still fits a phone.
 * She knows why the learner is learning (asked on the first visit) and mentions it on a fresh start.
 * Bego Ciao has no Persian cast: there Pishi, the app's cat, is the coach, with the same messages.
 */
defineProps<{ mini?: boolean }>()

/** Khorshid coaches in PersianMeow; Pishi in Bego Ciao. */
const khorshid = APP.id === 'persianmeow'
const coachName = () => (khorshid ? 'Khorshid' : t('Pishi'))

/** One line about why the learner is learning, for a fresh start ('' when they did not say). */
const why = (r: Reason) => ({
  family: t('Every word brings you closer to your family.'),
  partner: t('Your partner will love hearing you try.'),
  travel: t('Every word makes your next trip easier.'),
  culture: t('Every word opens up more of the culture.'),
  heritage: t('Every word brings your roots closer.'),
  other: '',
  '': '',
})[r]

interface Cta { label: string; to?: { name: string; query: Record<string, string> }; act?: () => void }

const msg = computed((): { text: string; short: string; cta: Cta | null } => {
  const xp = xpToday()
  const goal = P.settings.goal
  const due = dueCount()
  const next = nextLesson()
  const go = next ? { to: { name: 'lesson', query: { u: next.unit.id, k: next.key.split('/')[1] } }, label: t('Next lesson') } : null
  const review = { to: { name: 'lesson', query: { review: '1' } }, label: t('Review now') }
  const reason = why(P.settings.reason)
  if (seenCount() === 0 && P.xp === 0) return { text: `${t('I’m your coach, and I watch your progress every day. Start with one short lesson.')}${reason ? ' ' + reason : ''}`, short: t('Start with one short lesson!'), cta: go }
  if (canRepair(P, today())) return { text: t('Your {n}-day streak broke, but it is not too late: repair it in the fish shop.', { n: P.lostStreak }), short: t('Repair your {n}-day streak!', { n: P.lostStreak }), cta: { label: t('Repair it'), act: openShop } }
  if (P.streak > 0 && !streakActiveToday()) return { text: tn(P.streak, 'Your streak is {n} day. One short lesson today keeps it alive.', 'Your streak is {n} days. One short lesson today keeps it alive.'), short: tn(P.streak, '{n}-day streak: one lesson saves it.', '{n}-day streak: one lesson saves it.'), cta: go ?? review }
  if (xp >= goal) return { text: due > 0 ? tn(due, 'Daily goal done, âfarin! If you have a minute, {n} word is waiting for review.', 'Daily goal done, âfarin! If you have a minute, {n} words are waiting for review.') : t('Daily goal done, âfarin! Rest now. See you tomorrow.'), short: t('Goal done, âfarin!'), cta: due > 0 ? review : null }
  if (due >= 10) return { text: tn(due, '{n} word is due for review. Review first: it is what makes words stay.', '{n} words are due for review. Review first: it is what makes words stay.'), short: tn(due, '{n} word due: review first.', '{n} words due: review first.'), cta: review }
  if (xp > 0) return { text: t('{xp} of {goal} XP today. One more lesson and you are there.', { xp, goal }), short: t('{xp} of {goal} XP today. Almost there!', { xp, goal }), cta: go ?? review }
  return { text: `${t('A new day! {goal} XP is your goal. Let’s start with something short.', { goal })}${reason ? ' ' + reason : ''}`, short: t('A new day! Let’s start small.'), cta: go ?? review }
})
</script>

<template>
  <div v-if="mini" class="mini" :aria-label="t('Your coach')" role="note">
    <button v-if="msg.cta?.act" type="button" class="m-bubble small m-btn" @click="msg.cta.act">{{ msg.short }}</button>
    <span v-else class="m-bubble small">{{ msg.short }}</span>
    <CastFace v-if="khorshid" name="Khorshid" kind="avatar" class="m-face" :reacts="false" />
    <MeowCat v-else mood="happy" face :size="48" class="m-face" />
  </div>
  <section v-else class="coach card" :aria-label="t('Your coach')">
    <CastFace v-if="khorshid" name="Khorshid" kind="avatar" class="c-face" :reacts="false" />
    <MeowCat v-else mood="happy" face :size="40" class="c-face" />
    <p class="c-text"><b>{{ coachName() }}:</b> {{ msg.text }}<RouterLink v-if="msg.cta?.to" :to="msg.cta.to" class="c-go">{{ msg.cta.label }} →</RouterLink><button v-else-if="msg.cta?.act" type="button" class="c-go c-btn" @click="msg.cta.act">{{ msg.cta.label }} →</button></p>
  </section>
</template>

<style scoped>
.coach { display: flex; align-items: center; gap: 10px; padding: 8px 12px }
.c-face :deep(.cast-avatar), .c-face.cast-avatar { width: 40px; height: 40px }
.c-text { margin: 0; font-size: 0.84rem; line-height: 1.35 }
.c-go { font-weight: 700; white-space: nowrap; margin-inline-start: 6px }
.c-btn, .m-btn { font: inherit; cursor: pointer }
.c-btn { border: 0; background: none; padding: 0; color: var(--accent) }
.m-btn { color: var(--ink); text-align: start; font-size: 0.88rem }
.mini { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 0 1 auto }
.m-face.cast-avatar, .m-face :deep(.cast-avatar) { width: 48px; height: 48px }
.m-bubble { position: relative; background: var(--surface); border: 2px solid var(--line); border-radius: 14px; padding: 6px 10px; line-height: 1.3; max-width: 190px }
.m-bubble::after { content: ''; position: absolute; right: -8px; top: 50%; width: 12px; height: 12px; background: var(--surface); border-right: 2px solid var(--line); border-top: 2px solid var(--line); transform: translateY(-50%) rotate(45deg) }
[dir='rtl'] .m-bubble::after { right: auto; left: -8px; transform: translateY(-50%) rotate(-135deg) }
</style>
