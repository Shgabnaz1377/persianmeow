<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Level } from '@/content/types.ts'
import { ALL_WORDS, LEVELS } from '@/content/course.ts'
import { P, MAX_FREEZES, freezeSavedToday, learnedCount, seenCount, today, unitDone, streakActiveToday } from '@/lib/store.ts'
import { BADGES, badgeStats } from '@/lib/badges.ts'
import AppIcon from '@/components/AppIcon.vue'
import MeowCat from '@/components/MeowCat.vue'
import FoldSection from '@/components/FoldSection.vue'
import CanDoSheet from '@/components/CanDoSheet.vue'
import CoachCard from '@/components/CoachCard.vue'
import { APP } from '@/app.ts'
import { account } from '@/lib/account.ts'
import { t, tn } from '@/i18n/index.ts'
import ShareButton from '@/components/ShareButton.vue'
import { PRICES, canRepair, challengeFor, challengeProgress, completedMonths, monthKey, monthLabel } from '@/lib/motivation.ts'
import { openShop } from '@/lib/shop.ts'

const WEEKS = 12
const days = computed(() => {
  const t = today()
  // Start on the Saturday WEEKS weeks back: the Persian week starts on Saturday.
  const dow = (new Date().getDay() + 1) % 7
  const start = t - dow - (WEEKS - 1) * 7
  return Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = start + i
    const xp = P.days[d] ?? 0
    return { d, xp, future: d > t, level: xp === 0 ? 0 : xp < 15 ? 1 : xp < 30 ? 2 : 3 }
  })
})
const activeDays = computed(() => Object.values(P.days).filter((x) => x > 0).length)
const unitsAll = LEVELS.reduce((n, l) => n + l.units.length, 0)
const unitsDone = computed(() => LEVELS.reduce((n, l) => n + l.units.filter(unitDone).length, 0))
const badges = computed(() => {
  const s = badgeStats(P)
  return BADGES.map((b) => ({ id: b.id, icon: b.icon, name: b.name(), hint: b.hint(), earned: b.earned(s) }))
})
/** One badge for each month whose challenge was completed, newest first. */
const monthBadges = computed(() => completedMonths(P).reverse().map((m) => ({ id: m, name: t('{month} challenge', { month: monthLabel(m, P.settings.lang, true) }) })))
const badgesEarned = computed(() => badges.value.filter((b) => b.earned).length + monthBadges.value.length)
const month = monthKey(today())
const challenge = challengeFor(month)
const challengeHave = computed(() => Math.min(challenge.target, challengeProgress(P, month)))
const monthName = monthLabel(month, P.settings.lang)
const repairable = computed(() => canRepair(P, today()))
const pep = computed(() => P.settings.motivation)
const shareLine = computed(() => t('{n}-day streak and {xp} XP learning with {app}!', { n: P.streak, xp: P.xp, app: APP.fullName }))
/** The level whose can-do checklist is open (a sheet, so the page keeps fitting one screen). */
const canDoLevel = ref<Level | null>(null)
const dateOf = (d: number) => new Date(d * 86400000).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' })
</script>

<template>
  <main class="wrap page progress">
    <div class="title-row">
      <div class="h-group">
        <h1>{{ t('Progress') }}</h1>
        <span v-if="account.enabled" class="social">
          <RouterLink class="chip-btn league-link" :to="{ name: 'league' }"><AppIcon name="trophy" />{{ t('League') }}</RouterLink>
          <RouterLink class="chip-btn league-link friends-link" :to="{ name: 'league', query: { tab: 'friends' } }"><AppIcon name="user" />{{ t('Friends') }}</RouterLink>
        </span>
      </div>
      <CoachCard v-if="APP.id === 'persianmeow' && pep" mini />
      <MeowCat v-else :mood="streakActiveToday() ? 'cheer' : P.streak ? 'sad' : 'sleep'" :size="56" :bubble="pep && streakActiveToday() ? APP.pishi.cheer.tr : ''" :bubble-fa="APP.pishi.cheer.fa" />
    </div>
    <div class="tiles">
      <div class="card tile"><span class="eyebrow">{{ t('Streak') }}</span><b>{{ P.streak }}</b><button v-if="repairable" type="button" class="repair small" @click="openShop">🩹 {{ t('Repair: {n} fish', { n: PRICES.repair }) }}</button><span v-else class="muted small">{{ t('best {n}', { n: P.bestStreak }) }}</span><span class="muted small freeze" :title="t('Streak freezes: one is earned every 7 streak days (up to {max}) and covers one missed day.', { max: MAX_FREEZES })"><AppIcon name="snow" />{{ tn(P.freezes, '{n} freeze', '{n} freezes') }}</span></div>
      <div class="card tile"><span class="eyebrow">{{ t('Total XP') }}</span><b>{{ P.xp }}</b><span class="muted small">{{ tn(activeDays, '{n} active day', '{n} active days') }}</span><ShareButton card small :text="shareLine" /></div>
      <div class="card tile"><span class="eyebrow">{{ t('Words learned') }}</span><b>{{ learnedCount() }}</b><span class="muted small">{{ t('{n} met of {total}', { n: seenCount(), total: ALL_WORDS.length }) }}</span></div>
    </div>

    <p v-if="freezeSavedToday()" class="card note small" role="status"><AppIcon name="snow" /> {{ t('A streak freeze saved your streak.') }}</p>

    <FoldSection :title="t('Last {n} weeks', { n: WEEKS })" open>
      <div class="cal-wrap">
        <div class="cal" role="img" :aria-label="t('Activity over the last {weeks} weeks: {n} active days', { weeks: WEEKS, n: activeDays })">
          <span v-for="x in days" :key="x.d" class="day" :class="['l' + x.level, { future: x.future }]" :title="`${dateOf(x.d)}: ${x.xp} XP`"></span>
        </div>
        <p class="muted small cal-note">{{ t('Each square is a day, Saturday to Friday down each column.') }}</p>
      </div>
      <div class="legend small muted">{{ t('Less') }} <span class="day l0"></span><span class="day l1"></span><span class="day l2"></span><span class="day l3"></span> {{ t('More') }}</div>
    </FoldSection>

    <FoldSection :title="t('Levels: what you can do')" :badge="`${unitsDone}/${unitsAll}`" open>
      <ul class="levels">
        <li v-for="lv in LEVELS" :key="lv.level">
          <button type="button" class="lv-row" :aria-label="t('{level}: what you can do', { level: lv.level })" @click="canDoLevel = lv.level">
            <span class="lv">{{ lv.level }}</span>
            <span class="meter accent"><i :style="{ width: Math.round((lv.units.filter(unitDone).length / lv.units.length) * 100) + '%' }"></i></span>
            <span class="small muted">{{ lv.units.filter(unitDone).length }}/{{ lv.units.length }} {{ t('units') }}<template v-if="P.passed[lv.level]"> · {{ t('test passed') }}</template></span>
            <AppIcon name="chev" class="lv-go" />
          </button>
        </li>
      </ul>
    </FoldSection>

    <FoldSection :title="t('Badges')" :badge="`${badgesEarned}/${badges.length + monthBadges.length}`">
      <div class="month">
        <b><span aria-hidden="true">🎯</span> {{ t('{month} challenge', { month: monthName }) }}</b>
        <span class="small muted">{{ challenge.kind === 'xp' ? t('Earn {n} XP this month.', { n: challenge.target }) : t('Finish {n} daily quests this month.', { n: challenge.target }) }} {{ t('Each completed month earns a badge.') }}</span>
        <div class="m-bar">
          <span class="meter" role="progressbar" :aria-label="t('{month} challenge', { month: monthName })" :aria-valuenow="challengeHave" aria-valuemin="0" :aria-valuemax="challenge.target"><i :style="{ width: Math.round((challengeHave / challenge.target) * 100) + '%' }"></i></span>
          <span class="small muted">{{ challengeHave }} / {{ challenge.target }}</span>
        </div>
      </div>
      <ul class="badges">
        <li v-for="m in monthBadges" :key="m.id" class="badge">
          <span class="badge-ico" aria-hidden="true">🎯</span>
          <b>{{ m.name }}</b>
          <span class="small muted">{{ t('Earned') }}</span>
        </li>
        <li v-for="b in badges" :key="b.id" class="badge" :class="{ locked: !b.earned }">
          <span class="badge-ico"><AppIcon :name="b.earned ? b.icon : 'lock'" /></span>
          <b>{{ b.name }}</b>
          <span class="small muted">{{ b.earned ? t('Earned') : b.hint }}</span>
        </li>
      </ul>
    </FoldSection>
    <CanDoSheet :level="canDoLevel" @close="canDoLevel = null" />
  </main>
</template>

<style scoped>
/* One screen on a phone: three small tiles, then the calendar and the levels fold open and closed. */
.progress { gap: 10px; padding-top: 12px; padding-bottom: calc(var(--tab-h) + 16px) }
h1 { font-size: 1.6rem; font-weight: 800 }
.title-row { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.h-group { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0 }
.league-link { display: inline-flex; align-items: center; gap: 5px; text-decoration: none }
.league-link .ico { color: var(--saffron) }
.tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px }
.tile { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px }
.tile b { font-family: var(--f-display); font-size: 1.7rem; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.15 }
.tile .small { font-size: 0.78rem; line-height: 1.25 }
.cal-wrap { display: flex; align-items: center; gap: 12px }
.cal { flex: none }
.cal-note { flex: 1; min-width: 0; margin: 0; font-size: 0.75rem; line-height: 1.3 }
.cal { display: grid; grid-template-rows: repeat(7, 14px); grid-auto-flow: column; grid-auto-columns: 14px; gap: 4px; width: max-content }
.day { display: inline-block; width: 14px; height: 14px; border-radius: 4px; background: var(--sunk) }
.day.l1 { background: color-mix(in srgb, var(--accent) 35%, var(--sunk)) }
.day.l2 { background: color-mix(in srgb, var(--accent) 65%, var(--sunk)) }
.day.l3 { background: var(--accent) }
.day.future { opacity: 0.3 }
.legend { display: flex; align-items: center; gap: 4px }
.levels { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px }
.lv-row { width: 100%; display: grid; grid-template-columns: 36px 1fr auto 16px; align-items: center; gap: 12px; min-height: 26px; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: start; cursor: pointer; border-radius: 8px }
.lv-row:hover .lv-go, .lv-row:focus-visible .lv-go { color: var(--accent) }
.lv-go { width: 16px; height: 16px; color: var(--muted); transform: rotate(-90deg) }
.friends-link .ico { color: var(--lapis) }
/* League and Friends share one line under the title, so the header is no taller than with League alone. */
.social { display: inline-flex; gap: 5px; flex-wrap: nowrap }
.social .chip-btn { padding: 3px 9px; font-size: 0.84rem; gap: 4px }
.social .ico { width: 16px; height: 16px }
.lv { font-family: var(--f-display); font-weight: 800 }
.repair { font: inherit; font-weight: 700; color: var(--accent); background: var(--accent-soft); border: 0; border-radius: 999px; padding: 0 6px; cursor: pointer; text-align: start; font-size: 0.78rem; line-height: 1.25 }
.month { display: flex; flex-direction: column; gap: 4px }
.m-bar { display: flex; align-items: center; gap: 8px }
.m-bar .meter { flex: 1; display: block }
.freeze { display: inline-flex; align-items: center; gap: 3px }
.freeze .ico { color: var(--accent) }
.note { display: flex; align-items: center; gap: 8px; margin: 0; padding: 10px 12px }
.note .ico { color: var(--accent) }
.badges { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px }
.badge { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 4px; padding: 10px 8px; border-radius: 12px; background: var(--sunk) }
.badge b { font-size: 0.9rem; line-height: 1.2 }
.badge .small { font-size: 0.75rem; line-height: 1.25 }
.badge-ico { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: var(--saffron-soft); color: var(--saffron); font-size: 1.3rem }
.badge.locked b { color: var(--muted) }
.badge.locked .badge-ico { background: var(--line); color: var(--muted) }
@media (max-width: 520px) {
  .tile { padding: 9px 10px }
  .tile b { font-size: 1.4rem }
  .tile .eyebrow { font-size: 0.62rem; letter-spacing: 0.05em }
  .lv-row { grid-template-columns: 30px 1fr auto 16px; gap: 10px }
}
</style>
