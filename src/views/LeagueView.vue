<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { account } from '@/lib/account.ts'
import { NICK_MAX, daysLeft, joinLeague, league, leaveLeague, myWeekXp, nicknameOk, refreshBoard } from '@/lib/league.ts'
import AppIcon from '@/components/AppIcon.vue'
import MeowCat from '@/components/MeowCat.vue'
import { t, tn } from '@/i18n/index.ts'

const MEDALS = ['🥇', '🥈', '🥉']

const nickname = ref('')
const busy = ref(false)
const error = ref('')
const left = computed(() => daysLeft())
const myRank = computed(() => league.board.findIndex((r) => r.me) + 1)

// Suggest the first name as a starting nickname; the learner can change it.
watch(() => account.profile?.name, (n) => { if (!nickname.value && n) nickname.value = n.trim().split(/\s+/)[0].slice(0, NICK_MAX) }, { immediate: true })

// Load the board when the page opens, and again once we know the learner is a member.
onMounted(() => void refreshBoard())
watch(() => league.joined, (j) => { if (j && !league.boardLoaded) void refreshBoard() })

async function join() {
  error.value = ''
  if (!nicknameOk(nickname.value)) { error.value = t('Choose a nickname of 2 to 20 characters.'); return }
  busy.value = true
  error.value = (await joinLeague(nickname.value)) ?? ''
  busy.value = false
}

const confirmLeave = ref(false)
async function leave() {
  busy.value = true
  error.value = (await leaveLeague()) ?? ''
  busy.value = false
  confirmLeave.value = false
}
</script>

<template>
  <main class="wrap page league">
    <div class="title-row">
      <h1>{{ t('Weekly league') }}</h1>
      <MeowCat :mood="league.joined && myRank > 0 && myRank <= 3 ? 'cheer' : 'happy'" :size="56" />
    </div>

    <!-- Guests: an account comes first. -->
    <section v-if="!account.user" class="card block">
      <span class="big-ico"><AppIcon name="trophy" /></span>
      <h2>{{ t('Sign in to join the league') }}</h2>
      <p class="muted">{{ t('Each week, learners in the league compare the XP they earned, Monday to Sunday. It is free and you can leave any time.') }}</p>
      <RouterLink class="btn primary" :to="{ name: 'account', query: { next: '/league' } }">{{ t('Sign in') }}</RouterLink>
    </section>

    <section v-else-if="!league.loaded" class="card block"><p class="muted">{{ t('Checking…') }}</p></section>

    <section v-else-if="!league.available" class="card block">
      <span class="big-ico"><AppIcon name="trophy" /></span>
      <h2>{{ t('The league opens soon.') }}</h2>
      <p class="muted">{{ t('Keep learning: your XP this week already counts.') }}</p>
    </section>

    <!-- Signed in, not a member: choose a nickname. -->
    <section v-else-if="!league.joined" class="card block">
      <span class="big-ico"><AppIcon name="trophy" /></span>
      <h2>{{ t('Join the weekly league') }}</h2>
      <p class="muted small">{{ t('Each week, learners in the league compare the XP they earned, Monday to Sunday.') }}</p>
      <form class="form" @submit.prevent="join">
        <label for="nick">{{ t('Your nickname') }}</label>
        <input id="nick" v-model="nickname" autocomplete="nickname" :maxlength="NICK_MAX" minlength="2" required />
        <p class="note small">{{ t('Your nickname and weekly XP are shown to other league members. Leave any time.') }}</p>
        <button type="submit" class="btn primary" :disabled="busy">{{ t('Join the league') }}</button>
      </form>
      <p v-if="error" class="err small" role="alert">{{ error }}</p>
    </section>

    <!-- A member: this week's board. -->
    <template v-else>
      <div class="tiles">
        <div class="card tile"><span class="eyebrow">{{ t('This week') }}</span><b>{{ myWeekXp }}</b><span class="muted small">XP</span></div>
        <div class="card tile"><span class="eyebrow">{{ t('Your rank') }}</span><b>{{ myRank > 0 ? myRank : '–' }}</b><span class="muted small">{{ tn(league.board.length, '{n} member', '{n} members') }}</span></div>
        <div class="card tile"><span class="eyebrow">{{ t('Ends in') }}</span><b>{{ left }}</b><span class="muted small">{{ tn(left, 'day', 'days') }}</span></div>
      </div>
      <ol class="board card" :aria-label="t('This week’s league')" tabindex="0">
        <li v-if="league.boardLoaded && !league.board.length" class="muted small empty">{{ t('No one has earned XP yet this week. Be the first!') }}</li>
        <li v-for="(r, i) in league.board" :key="i" class="row" :class="{ me: r.me }" :aria-current="r.me ? 'true' : undefined">
          <span class="rank">
            <span v-if="i < 3" class="medal" aria-hidden="true">{{ MEDALS[i] }}</span>
            <span :class="{ 'sr-only': i < 3 }">{{ i + 1 }}</span>
          </span>
          <span class="nick">{{ r.nickname }}<span v-if="r.me" class="you small">{{ t('you') }}</span></span>
          <span class="xp">{{ r.week_xp }} XP</span>
        </li>
      </ol>
      <div class="foot">
        <span class="muted small">{{ t('Playing as {name}', { name: league.nickname }) }}</span>
        <button v-if="!confirmLeave" type="button" class="btn ghost sm" :disabled="busy" @click="confirmLeave = true">{{ t('Leave the league') }}</button>
        <span v-else class="confirm">
          <button type="button" class="btn danger sm" :disabled="busy" @click="leave">{{ t('Leave') }}</button>
          <button type="button" class="btn ghost sm" @click="confirmLeave = false">{{ t('Stay') }}</button>
        </span>
      </div>
      <p v-if="league.error || error" class="err small" role="alert">{{ error || league.error }}</p>
    </template>
  </main>
</template>

<style scoped>
/* A screen-sized column: the totals stay put and the board scrolls inside on a phone. */
.league { height: calc(100dvh - var(--top-h) - var(--tab-h) - env(safe-area-inset-top, 0px)); min-height: 420px; gap: 10px; padding-top: 12px; padding-bottom: 16px; overflow: hidden }
h1 { font-size: 1.6rem; font-weight: 800 }
.title-row { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px }
.block { display: flex; flex-direction: column; gap: 10px; align-items: flex-start }
.block h2 { font-size: 1.15rem; font-weight: 800 }
.block .btn.primary { align-self: stretch }
.big-ico { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--saffron-soft); color: var(--saffron); font-size: 1.5rem }
.form { display: flex; flex-direction: column; gap: 6px; align-self: stretch }
.form label { font-weight: 600; font-size: 0.92rem }
.form input { padding: 12px 14px; border-radius: 12px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font-size: 1rem }
.form input:focus { border-color: var(--lapis); outline: none }
.note { margin: 2px 0 6px; padding: 8px 10px; border-radius: 10px; background: var(--sunk) }
.err { color: var(--bad); margin: 0 }
.tiles { flex: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px }
.tile { display: flex; flex-direction: column; gap: 2px; padding: 9px 10px }
.tile b { font-family: var(--f-display); font-size: 1.5rem; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.15 }
.tile .eyebrow { font-size: 0.62rem; letter-spacing: 0.05em }
.tile .small { font-size: 0.78rem }
.board { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; list-style: none; margin: 0; padding: 6px; display: flex; flex-direction: column; gap: 2px }
.board:focus-visible { outline: 3px solid var(--lapis); outline-offset: 2px }
.row { display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px }
.row.me { background: var(--accent-soft); font-weight: 700 }
.rank { font-family: var(--f-display); font-weight: 800; text-align: center; font-variant-numeric: tabular-nums }
.medal { font-size: 1.25rem; line-height: 1 }
.nick { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 6px }
.you { padding: 1px 7px; border-radius: 999px; background: var(--accent); color: var(--accent-ink); font-weight: 600; font-size: 0.72rem }
.xp { font-variant-numeric: tabular-nums; font-weight: 600 }
.empty { padding: 12px }
.foot { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap }
.confirm { display: inline-flex; gap: 6px }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap }
</style>
