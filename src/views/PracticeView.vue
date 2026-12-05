<script setup lang="ts">
import { computed, ref } from 'vue'
import { wordOfTheDay } from '@/lib/shareCard.ts'
import { P, alphabetDone, dueCount, seenCount, today } from '@/lib/store.ts'
import { mistakeKeys } from '@/lib/mistakes.ts'
import { mistakeItems } from '@/lib/exercises.ts'
import { QUEST_XP, bonusTaken, claimQuest, questRows } from '@/lib/quests.ts'
import { BOOST_MS, FISH, challengeFor, challengeProgress, monthKey, monthLabel } from '@/lib/motivation.ts'
import { APP, APP_ID, NAMES } from '@/app.ts'
import { APP_FACTS } from '@/content/facts.ts'
import { APP_IDIOMS } from '@/content/idioms.ts'
import { t, tn } from '@/i18n/index.ts'
import AppIcon from '@/components/AppIcon.vue'
import BottomSheet from '@/components/BottomSheet.vue'
import FaText from '@/components/FaText.vue'
import InstallCard from '@/components/InstallCard.vue'
import CoachCard from '@/components/CoachCard.vue'
import SpeakButton from '@/components/SpeakButton.vue'

/** Practice: everything besides the path, on one screen of tiles. */
// Daily quests: a compact tile (in place of the old daily-goal tile; the XP quest is the daily goal) opening a sheet.
const rows = computed(() => questRows())
const questsDone = computed(() => rows.value.filter((r) => r.done).length)
const claimable = computed(() => rows.value.some((r) => r.done && !r.claimed))
const allClaimed = computed(() => rows.value.every((r) => r.claimed))
const nextQuest = computed(() => rows.value.find((r) => !r.done))
const questsOpen = ref(false)
const castOpen = ref(false)
const speakOpen = ref(false)
const reward = ref<{ id: string; got: 'heart' | 'xp' } | null>(null)
/** The all-quests bonus (fish and a free double-XP boost) was just given in this sheet. */
const bonusNow = ref(false)
function claim(id: string) {
  const had = bonusTaken()
  const got = claimQuest(id)
  if (got) reward.value = { id, got }
  if (!had && bonusTaken()) bonusNow.value = true
}
function closeQuests() {
  questsOpen.value = false
  reward.value = null
  bonusNow.value = false
}
/** This month's challenge, shown under the daily quests. */
const month = monthKey(today())
const challenge = challengeFor(month)
const monthName = monthLabel(month, P.settings.lang)
const challengeHave = computed(() => Math.min(challenge.target, challengeProgress(P, month)))
const due = computed(() => dueCount())
/** Recent mistakes that can be practised: with any, the Review tile opens a sheet with both rounds. */
const mistakeCount = computed(() => {
  const { words, sentences } = mistakeItems(mistakeKeys(P.mistakes))
  return Math.min(words.length, 10) + Math.min(sentences.length, 5)
})
const reviewOpen = ref(false)
const wotd = wordOfTheDay()
/** The cast (characters, songs, Aria and Venus) is PersianMeow's own. */
const persian = APP_ID === 'persianmeow'
/** Who hosts the cast's corners (PersianMeow only). */
const CORNER_HOSTS = APP_ID === 'persianmeow' ? { mistakes: 'Aria', diary: 'Venus' } : { mistakes: '', diary: '' }
</script>

<template>
  <main class="wrap page practice">
    <h1 class="sr-only">{{ t('Practice') }}</h1>
    <CoachCard v-if="P.settings.motivation" />

    <div class="today">
      <button type="button" class="card tile goal" :aria-label="t('Daily quests') + ', ' + t('{n} of {total} done', { n: questsDone, total: rows.length })" @click="questsOpen = true">
        <span class="eyebrow">{{ t('Daily quests') }}</span>
        <span class="goal-num">{{ questsDone }}<small> / {{ rows.length }}</small></span>
        <span class="meter" aria-hidden="true"><i :style="{ width: Math.round((questsDone / rows.length) * 100) + '%' }"></i></span>
        <span class="small hint" :class="claimable ? 'claim-hint' : 'muted'">{{ claimable ? t('A reward is waiting.') : allClaimed ? t('All done. New quests tomorrow.') : nextQuest?.quest.label() }}</span>
      </button>
      <section class="card tile wotd" :aria-label="t('Word of the day')">
        <p class="eyebrow">{{ t('Word of the day') }}</p>
        <div class="wotd-row">
          <FaText :fa="wotd.word.fa" :tr="wotd.word.tr" size="lg" keep-tr />
          <SpeakButton :text="wotd.word.fa" />
        </div>
        <p class="en">{{ wotd.word.en }}</p>
      </section>
    </div>

    <nav class="tiles" :aria-label="t('Practice')">
      <button v-if="seenCount() > 0 && mistakeCount > 0" type="button" class="card tile act" @click="reviewOpen = true">
        <span class="a-ico lapis"><AppIcon name="review" /></span>
        <b>{{ due > 0 ? t('Review') : t('Practice') }}</b>
        <span class="muted small">{{ due > 0 ? tn(due, '{n} word due today', '{n} words due today') : t('Your weakest words, or your mistakes.') }}</span>
      </button>
      <RouterLink v-else-if="seenCount() > 0" class="card tile act" :to="{ name: 'lesson', query: { review: '1' } }">
        <span class="a-ico lapis"><AppIcon name="review" /></span>
        <b>{{ due > 0 ? t('Review') : t('Practice') }}</b>
        <span class="muted small">{{ due > 0 ? tn(due, '{n} word due today', '{n} words due today') : t('Nothing due. Practise your weakest words.') }}</span>
      </RouterLink>
      <RouterLink class="card tile act" :to="{ name: 'quick', query: { mode: 'guess' } }">
        <span class="a-ico saffron"><AppIcon name="star" /></span>
        <b>{{ t('Quick play') }}</b>
        <span class="muted small">{{ t('Quiz, or listen & repeat.') }}</span>
      </RouterLink>
      <!-- Speaking opens a sheet with "Talk about yourself" too, so Practice stays one screen. -->
      <button type="button" class="card tile act" @click="speakOpen = true">
        <span class="a-ico accent"><AppIcon name="mic" /></span>
        <b>{{ t('Speaking') }}</b>
        <span class="muted small">{{ t('Record and compare.') }}</span>
      </button>
      <!-- Each app reads its own facts and idioms (Persian ones in PersianMeow, Italian ones in Bego Ciao). -->
      <RouterLink v-if="APP_FACTS.length" class="card tile act" :to="{ name: 'facts' }">
        <span class="a-ico accent" aria-hidden="true">💡</span>
        <b>{{ t('Did you know?') }}</b>
        <span class="muted small">{{ t('Fun facts and words.') }}</span>
      </RouterLink>
      <RouterLink v-if="APP_IDIOMS.length" class="card tile act" :to="{ name: 'idioms' }">
        <span class="a-ico saffron" aria-hidden="true">{{ persian ? '😼' : '🍕' }}</span>
        <b>{{ t('Persian idioms') }}</b>
        <span class="muted small">{{ t('{mascot} acts them out.', NAMES) }}</span>
      </RouterLink>
      <button v-if="persian" type="button" class="card tile act" @click="castOpen = true">
        <span class="a-ico lapis-soft" aria-hidden="true">👥</span>
        <b>{{ t('The cast') }}</b>
        <span class="muted small">{{ t('Characters, diaries, songs.') }}</span>
      </button>
      <RouterLink v-else class="card tile act" :to="{ name: 'cast' }">
        <span class="a-ico lapis-soft" aria-hidden="true">👥</span>
        <b>{{ t('Characters') }}</b>
        <span class="muted small">{{ t('Meet everyone who speaks in the dialogues.') }}</span>
      </RouterLink>
      <RouterLink v-if="APP.alphabet" class="card tile act" :to="{ name: 'alphabet' }">
        <span class="a-ico accent fa-brand" lang="fa" aria-hidden="true">ب</span>
        <b>{{ t('Alphabet') }}</b>
        <span class="muted small">{{ alphabetDone() ? t('All done. Look up any letter.') : t('32 letters, 6 lessons.') }}</span>
      </RouterLink>
      <RouterLink v-if="APP.target === 'fa'" class="card tile act" :to="{ name: 'not-arabic' }">
        <span class="a-ico lapis-soft fa-brand" lang="fa" aria-hidden="true">پ</span>
        <b>{{ t('Persian is not Arabic') }}</b>
        <span class="muted small">{{ t('Words you know.') }}</span>
      </RouterLink>
    </nav>

    <InstallCard dismissible class="install" />

    <BottomSheet :open="reviewOpen" labelledby="review-title" @close="reviewOpen = false">
      <h2 id="review-title" class="q-title">{{ due > 0 ? t('Review') : t('Practice') }}</h2>
      <nav class="cast-links" :aria-label="t('Review')">
        <RouterLink class="card tile act" :to="{ name: 'lesson', query: { review: '1' } }"><b>🔁 {{ due > 0 ? t('Review') : t('Practice') }}</b><span class="muted small">{{ due > 0 ? tn(due, '{n} word due today', '{n} words due today') : t('Nothing due. Practise your weakest words.') }}</span></RouterLink>
        <RouterLink class="card tile act" :to="{ name: 'lesson', query: { mistakes: '1' } }"><b>🎯 {{ t('Your mistakes') }}</b><span class="muted small">{{ tn(mistakeCount, 'Practise the {n} item you missed lately.', 'Practise the {n} items you missed lately.') }}</span></RouterLink>
      </nav>
    </BottomSheet>

    <BottomSheet :open="speakOpen" labelledby="speak-title" @close="speakOpen = false">
      <h2 id="speak-title" class="q-title">{{ t('Speaking') }}</h2>
      <nav class="cast-links" :aria-label="t('Speaking')">
        <RouterLink class="card tile act" :to="{ name: 'me' }"><b>🙋 {{ t('Talk about yourself') }}</b><span class="muted small">{{ t('Your own paragraph in Persian: who you are, your family, what you like. Then say it.') }}</span></RouterLink>
        <RouterLink class="card tile act" :to="{ name: 'speak' }"><b>🎙️ {{ t('Speaking practice') }}</b><span class="muted small">{{ t('Listen, record yourself, compare.') }}</span></RouterLink>
      </nav>
    </BottomSheet>

    <BottomSheet v-if="persian" :open="castOpen" labelledby="cast-title" @close="castOpen = false">
      <h2 id="cast-title" class="q-title">{{ t('The cast') }}</h2>
      <nav class="cast-links" :aria-label="t('The cast')">
        <RouterLink class="card tile act" :to="{ name: 'music' }"><b>🎵 {{ t('Learn with music') }}</b><span class="muted small">{{ t('Song titles and sung poems.') }}</span></RouterLink>
        <RouterLink class="card tile act" :to="{ name: 'cast' }"><b>👥 {{ t('Characters') }}</b><span class="muted small">{{ t('Meet everyone who speaks in the dialogues.') }}</span></RouterLink>
        <RouterLink class="card tile act" :to="{ name: 'mistakes' }"><b>🙈 {{ t('{name}’s mistakes', { name: CORNER_HOSTS.mistakes }) }}</b><span class="muted small">{{ t('Common mistakes, and how to fix them.') }}</span></RouterLink>
        <RouterLink class="card tile act" :to="{ name: 'diary' }"><b>📔 {{ t('{name}’s diary', { name: CORNER_HOSTS.diary }) }}</b><span class="muted small">{{ t('A learner’s wins and funny moments.') }}</span></RouterLink>
      </nav>
    </BottomSheet>

    <BottomSheet :open="questsOpen" labelledby="quests-title" @close="closeQuests">
      <h2 id="quests-title" class="q-title">{{ t('Daily quests') }}</h2>
      <p class="muted small">{{ t('Three new quests every day. Each one wins a heart, or {n} XP when your hearts are full.', { n: QUEST_XP }) }} {{ t('Each also brings {n} fish; all three bring {all} more and {min} minutes of double XP.', { n: FISH.quest, all: FISH.allQuests, min: BOOST_MS / 60000 }) }}</p>
      <ul class="quests">
        <li v-for="r in rows" :key="r.quest.id" class="quest">
          <span class="q-ico" aria-hidden="true">{{ r.quest.icon }}</span>
          <div class="q-main">
            <b>{{ r.quest.label() }}</b>
            <div class="q-bar">
              <span class="meter" role="progressbar" :aria-label="r.quest.label()" :aria-valuenow="r.have" aria-valuemin="0" :aria-valuemax="r.need"><i :style="{ width: Math.round((r.have / r.need) * 100) + '%' }"></i></span>
              <span class="small muted q-num">{{ r.have }} / {{ r.need }}</span>
            </div>
          </div>
          <button v-if="r.done && !r.claimed" type="button" class="btn primary q-claim" @click="claim(r.quest.id)">{{ t('Claim') }}</button>
          <span v-else-if="r.claimed" class="q-got small">{{ reward?.id === r.quest.id ? (reward.got === 'heart' ? t('+1 heart') : t('+{n} XP', { n: QUEST_XP })) : t('Claimed') }}</span>
        </li>
      </ul>
      <p v-if="allClaimed" class="q-party" role="status">
        <template v-if="P.settings.motivation">🎉 {{ t('All three quests done. {mascot} is proud of you!', NAMES) }}</template>
        <template v-if="bonusNow"> {{ t('+{n} fish and {min} minutes of double XP!', { n: FISH.allQuests, min: BOOST_MS / 60000 }) }}</template>
      </p>
      <section class="month" aria-labelledby="month-title">
        <h3 id="month-title" class="m-title"><span aria-hidden="true">🎯</span> {{ t('{month} challenge', { month: monthName }) }}</h3>
        <p class="small muted">{{ challenge.kind === 'xp' ? t('Earn {n} XP this month.', { n: challenge.target }) : t('Finish {n} daily quests this month.', { n: challenge.target }) }} {{ t('Each completed month earns a badge.') }}</p>
        <div class="q-bar">
          <span class="meter" role="progressbar" :aria-label="t('{month} challenge', { month: monthName })" :aria-valuenow="challengeHave" aria-valuemin="0" :aria-valuemax="challenge.target"><i :style="{ width: Math.round((challengeHave / challenge.target) * 100) + '%' }"></i></span>
          <span class="small muted q-num">{{ challengeHave }} / {{ challenge.target }}</span>
        </div>
      </section>
    </BottomSheet>
  </main>
</template>

<style scoped>
.cast-links { display: flex; flex-direction: column; gap: 8px }
.cast-links .tile { display: flex; flex-direction: column; gap: 2px; text-decoration: none; color: inherit; padding: 12px 14px }
.practice { gap: 10px; padding-top: 14px }
.today { display: grid; grid-template-columns: 1fr 1fr; gap: 10px }
.tile { padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; min-width: 0 }
.goal-num { font-family: var(--f-display); font-size: 1.45rem; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.2 }
.goal-num small { font-family: var(--f-body); font-size: 0.85rem; font-weight: 500; color: var(--muted) }
.goal { font: inherit; color: var(--ink); text-align: start; cursor: pointer }
.goal:hover { border-color: var(--muted) }
.goal .meter { margin: 4px 0 2px; display: block }
.goal .hint { line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }
.claim-hint { color: var(--accent); font-weight: 700 }
.q-title { font-family: var(--f-display); font-size: 1.3rem; padding-inline-end: 40px }
.quests { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px }
.quest { display: flex; align-items: center; gap: 12px }
.q-ico { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; flex: none; font-size: 1.2rem; background: var(--saffron-soft) }
.q-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px }
.q-main b { font-size: 0.95rem; line-height: 1.25 }
.q-bar { display: flex; align-items: center; gap: 8px }
.q-bar .meter { flex: 1; display: block }
.q-num { font-variant-numeric: tabular-nums; flex: none }
.q-claim { flex: none; padding: 8px 14px; min-height: 0 }
.q-got { flex: none; color: var(--accent); font-weight: 700 }
.q-party { font-weight: 700; text-align: center; color: var(--accent) }
.q-party:empty { display: none }
.month { display: flex; flex-direction: column; gap: 6px; padding-top: 12px; border-top: 1px solid var(--line) }
.m-title { font-family: var(--f-display); font-size: 1.05rem }
.wotd-row { display: flex; align-items: center; justify-content: space-between; gap: 8px }
.wotd-row :deep(.fw) { align-items: flex-start; min-width: 0 }
.wotd-row :deep(.spk) { width: 38px; height: 38px; flex: none }
.en { font-weight: 600; font-size: 0.92rem; line-height: 1.3 }
.tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px }
.act { text-decoration: none; color: var(--ink); text-align: start }
.act:hover { border-color: var(--muted) }
.act { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 10px; row-gap: 2px; align-content: start; padding: 10px 12px }
.act .a-ico { grid-row: span 2; width: 34px; height: 34px }
.act b { font-family: var(--f-display); font-size: 1rem; line-height: 1.2; align-self: end }
.act .small { line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }
.a-ico { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; flex: none; font-size: 1.2rem; font-weight: 700 }
.a-ico .ico { width: 20px; height: 20px }
.a-ico.lapis { background: var(--lapis); color: var(--lapis-ink) }
.a-ico.lapis-soft { background: var(--lapis-soft); color: var(--lapis) }
.a-ico.saffron { background: var(--saffron-soft); color: var(--saffron) }
.a-ico.accent { background: var(--accent-soft); color: var(--accent) }
.install { padding: 12px 14px }
@media (min-width: 721px) {
  .tiles { grid-template-columns: repeat(3, minmax(0, 1fr)) }
}
</style>
