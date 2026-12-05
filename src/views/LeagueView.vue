<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { account } from '@/lib/account.ts'
import {
  NICK_MAX, TIER_COLORS, TOP_TIER, daysLeft, joinLeague, league, leaveLeague, myWeekXp, nextTier, nicknameOk, refreshBoard,
  tierName, weekStart, zoneOf, zoneSizes,
} from '@/lib/league.ts'
import { follow, formatCode, friends, inviteLink, loadMyCode, parseFriendCode, refreshFriends, unfollow } from '@/lib/friends.ts'
import AppIcon from '@/components/AppIcon.vue'
import AppMascot from '@/components/AppMascot.vue'
import ShareButton from '@/components/ShareButton.vue'
import { APP } from '@/app.ts'
import { t, tn } from '@/i18n/index.ts'

const MEDALS = ['🥇', '🥈', '🥉']

const route = useRoute()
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
// Asking for the friend code also tells us whether friends are open on the server (no tabs until then).
watch(() => league.joined, (j) => { if (j && friends.available === null) void loadMyCode() }, { immediate: true })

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

// ── Tiers ──
const zones = computed(() => zoneSizes(league.board.length))
const zone = (i: number) => (league.tiers ? zoneOf(i + 1, league.board.length, league.tier) : 'stay')
const tierColor = computed(() => TIER_COLORS[league.tier] ?? TIER_COLORS[0])
const zoneNote = computed(() => {
  const up = league.tier < TOP_TIER ? zones.value.up : 0
  const down = league.tier > 0 ? zones.value.down : 0
  if (up && down) return t('Top {up} move up, bottom {down} move down', { up, down })
  if (up) return t('Top {up} move up', { up })
  if (down) return t('Bottom {down} move down', { down })
  return ''
})
/** Last week's result, shown during the week after it. */
const lastNote = computed(() => {
  const l = league.last
  if (!league.tiers || !l || l.week !== weekStart() - 7) return ''
  const p = { rank: l.rank, n: l.size, tier: tierName(nextTier(l.tier, l.result)) }
  if (l.result === 'up') return t('Last week you were number {rank} of {n}: up to {tier}!', p)
  if (l.result === 'down') return t('Last week you were number {rank} of {n}: down to {tier}.', p)
  return t('Last week you were number {rank} of {n}: you stay in {tier}.', p)
})

// ── Friends ──
type Tab = 'league' | 'friends'
const tab = ref<Tab>(route.query.tab === 'friends' ? 'friends' : 'league')
const showTabs = computed(() => friends.available === true)
watch([tab, () => friends.available], ([tb, ok]) => { if (tb === 'friends' && ok && !friends.listLoaded) void refreshFriends() }, { immediate: true })
function onTabKey(e: KeyboardEvent) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  tab.value = tab.value === 'league' ? 'friends' : 'league'
  document.getElementById(`ltab-${tab.value}`)?.focus()
}

const link = computed(() => (friends.code ? inviteLink(friends.code) : ''))
const addCode = ref('')
const addMsg = ref('')
const addErr = ref('')
async function add() {
  addMsg.value = ''
  addErr.value = ''
  const code = parseFriendCode(addCode.value)
  if (!code) { addErr.value = t('That is not a friend code. A code has 8 letters and numbers.'); return }
  if (code === friends.code) { addErr.value = t('That is your own code. Share it with your friends.'); return }
  busy.value = true
  const r = await follow(code)
  busy.value = false
  if (r.error) { addErr.value = r.error; return }
  addMsg.value = t('You now follow {name}.', { name: r.nickname ?? '' })
  addCode.value = ''
  await refreshFriends()
}

const confirmUnfollow = ref<number | null>(null)
async function drop(fid: number) {
  busy.value = true
  addErr.value = (await unfollow(fid)) ?? ''
  busy.value = false
  confirmUnfollow.value = null
}

const newCodeAsk = ref(false)
async function renewCode() {
  busy.value = true
  await loadMyCode(true)
  busy.value = false
  newCodeAsk.value = false
}
</script>

<template>
  <main class="wrap page league">
    <div class="title-row">
      <h1>{{ t('Weekly league') }}</h1>
      <AppMascot :mood="league.joined && myRank > 0 && myRank <= 3 ? 'cheer' : 'happy'" :size="56" />
    </div>

    <!-- Guests: an account comes first. -->
    <section v-if="!account.user" class="card block">
      <span class="big-ico"><AppIcon name="trophy" /></span>
      <h2>{{ t('Sign in to join the league') }}</h2>
      <p class="muted">{{ t('Each week, learners in the league compare the XP they earned, Monday to Sunday. It is free and you can leave any time.') }}</p>
      <p v-if="tab === 'friends'" class="muted small">{{ t('Friends are part of the league: sign in, choose a nickname, then follow your friends.') }}</p>
      <!-- Back to this very page after signing in (the Friends tab too). -->
      <RouterLink class="btn primary" :to="{ name: 'account', query: { next: route.fullPath } }">{{ t('Sign in') }}</RouterLink>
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
      <p class="friends-note small"><AppIcon name="user" /> {{ t('Joining with a nickname also turns on Friends: follow friends and compare your weeks.') }}</p>
      <form class="form" @submit.prevent="join">
        <label for="nick">{{ t('Your nickname') }}</label>
        <input id="nick" v-model="nickname" autocomplete="nickname" :maxlength="NICK_MAX" minlength="2" required />
        <p class="note small">{{ t('Your nickname and weekly XP are shown to other league members. Leave any time.') }}</p>
        <button type="submit" class="btn primary" :disabled="busy">{{ t('Join the league') }}</button>
      </form>
      <p v-if="error" class="err small" role="alert">{{ error }}</p>
    </section>

    <!-- A member: this week's board, and the friends board when friends are open. -->
    <template v-else>
      <div v-if="showTabs" class="tabs" role="tablist" :aria-label="t('Weekly league')">
        <button
          id="ltab-league" type="button" role="tab" class="tab" :aria-selected="tab === 'league'" aria-controls="lpanel-league"
          :tabindex="tab === 'league' ? 0 : -1" @click="tab = 'league'" @keydown="onTabKey"
        >
          {{ t('League') }}
        </button>
        <button
          id="ltab-friends" type="button" role="tab" class="tab" :aria-selected="tab === 'friends'" aria-controls="lpanel-friends"
          :tabindex="tab === 'friends' ? 0 : -1" @click="tab = 'friends'" @keydown="onTabKey"
        >
          {{ t('Friends') }}
        </button>
      </div>

      <section v-show="!showTabs || tab === 'league'" id="lpanel-league" class="panel" :role="showTabs ? 'tabpanel' : undefined" :aria-labelledby="showTabs ? 'ltab-league' : undefined">
        <div v-if="league.tiers" class="tier-row">
          <span class="tier-badge" :style="{ background: tierColor }">{{ t('{tier} league', { tier: tierName(league.tier) }) }}</span>
          <span v-if="zoneNote" class="muted small">{{ zoneNote }}</span>
        </div>
        <p v-if="lastNote" class="last small" role="status">{{ lastNote }}</p>
        <div class="tiles">
          <div class="card tile"><span class="eyebrow">{{ t('This week') }}</span><b>{{ myWeekXp }}</b><span class="muted small">XP</span></div>
          <div class="card tile"><span class="eyebrow">{{ t('Your rank') }}</span><b>{{ myRank > 0 ? myRank : '–' }}</b><span class="muted small">{{ tn(league.board.length, '{n} member', '{n} members') }}</span></div>
          <div class="card tile"><span class="eyebrow">{{ t('Ends in') }}</span><b>{{ left }}</b><span class="muted small">{{ tn(left, 'day', 'days') }}</span></div>
        </div>
        <ol class="board card" :aria-label="t('This week’s league')" tabindex="0">
          <li v-if="league.boardLoaded && !league.board.length" class="muted small empty">{{ t('No one has earned XP yet this week. Be the first!') }}</li>
          <template v-for="(r, i) in league.board" :key="i">
            <li v-if="zone(i) === 'down' && (i === 0 || zone(i - 1) !== 'down')" class="zone-line down" aria-hidden="true">▼ {{ t('Move-down zone') }}</li>
            <li class="row" :class="[{ me: r.me }, 'z-' + zone(i)]" :aria-current="r.me ? 'true' : undefined">
              <span class="rank">
                <span v-if="i < 3" class="medal" aria-hidden="true">{{ MEDALS[i] }}</span>
                <span :class="{ 'sr-only': i < 3 }">{{ i + 1 }}</span>
              </span>
              <span class="nick">
                {{ r.nickname }}<span v-if="r.me" class="you small">{{ t('you') }}</span>
                <span v-if="zone(i) === 'up'" class="sr-only">{{ t('moves up') }}</span>
                <span v-else-if="zone(i) === 'down'" class="sr-only">{{ t('moves down') }}</span>
              </span>
              <span class="xp">{{ r.week_xp }} XP</span>
            </li>
            <li v-if="zone(i) === 'up' && zone(i + 1) !== 'up' && i + 1 < league.board.length" class="zone-line up" aria-hidden="true">▲ {{ t('Move-up zone') }}</li>
          </template>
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
      </section>

      <section v-if="showTabs" v-show="tab === 'friends'" id="lpanel-friends" class="panel" role="tabpanel" aria-labelledby="ltab-friends">
        <div class="card invite">
          <div class="code-row">
            <span class="eyebrow">{{ t('Your friend code') }}</span>
            <b class="code" dir="ltr">{{ friends.code ? formatCode(friends.code) : '–' }}</b>
          </div>
          <div class="invite-actions">
            <ShareButton v-if="link" :text="t('Learn with me on {app}! Follow me with this link:', { app: APP.fullName })" :url="link" :label="t('Invite a friend')" />
            <button v-if="!newCodeAsk" type="button" class="linkish small" :disabled="busy" @click="newCodeAsk = true">{{ t('New code') }}</button>
            <span v-else class="confirm small">
              {{ t('Old links stop working.') }}
              <button type="button" class="btn ghost sm" :disabled="busy" @click="renewCode">{{ t('New code') }}</button>
              <button type="button" class="btn ghost sm" @click="newCodeAsk = false">{{ t('Keep this code') }}</button>
            </span>
          </div>
          <form class="add" @submit.prevent="add">
            <label for="fcode" class="sr-only">{{ t('A friend’s code') }}</label>
            <input id="fcode" v-model="addCode" :placeholder="t('A friend’s code')" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="200" />
            <button type="submit" class="btn primary sm" :disabled="busy || !addCode.trim()">{{ t('Follow') }}</button>
          </form>
          <p v-if="addMsg" class="ok small" role="status">{{ addMsg }}</p>
          <p v-if="addErr || friends.error" class="err small" role="alert">{{ addErr || friends.error }}</p>
        </div>
        <ol class="board card" :aria-label="t('Friends this week')" tabindex="0">
          <li v-if="friends.listLoaded && friends.list.length <= 1" class="muted small empty">{{ t('Send your invite link to a friend, or type their code above. Only nicknames, weekly XP and streaks are shown.') }}</li>
          <li v-for="(f, i) in friends.list" :key="f.fid ?? 'me'" class="row friend" :class="{ me: f.me }" :aria-current="f.me ? 'true' : undefined">
            <span class="rank">{{ i + 1 }}</span>
            <span class="nick">{{ f.nickname }}<span v-if="f.me" class="you small">{{ t('you') }}</span></span>
            <span class="streak small" :title="t('Streak')"><AppIcon name="flame" />{{ f.streak }}<span class="sr-only">{{ t('day streak') }}</span></span>
            <span class="xp">{{ f.week_xp }} XP</span>
            <span class="act">
              <template v-if="f.fid != null">
                <button v-if="confirmUnfollow !== f.fid" type="button" class="icon-btn" :aria-label="t('Unfollow {name}', { name: f.nickname })" :disabled="busy" @click="confirmUnfollow = f.fid"><AppIcon name="x" /></button>
                <button v-else type="button" class="btn danger sm" :disabled="busy" @click="drop(f.fid)">{{ t('Unfollow') }}</button>
              </template>
            </span>
          </li>
        </ol>
        <p v-if="!friends.visible" class="muted small">{{ t('You are hidden from your friends’ boards. Change it on the Account page.') }}</p>
      </section>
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
.form input, .add input { padding: 12px 14px; border-radius: 12px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font-size: 1rem }
.form input:focus, .add input:focus { border-color: var(--lapis); outline: none }
.friends-note { display: flex; align-items: flex-start; gap: 6px; margin: 0; font-weight: 600 }
.friends-note .ico { flex: none; width: 18px; height: 18px; color: var(--lapis) }
.note { margin: 2px 0 6px; padding: 8px 10px; border-radius: 10px; background: var(--sunk) }
.err { color: var(--bad); margin: 0 }
.ok { color: var(--good, var(--accent)); margin: 0; font-weight: 600 }
.tabs { flex: none; display: flex; gap: 4px; padding: 4px; background: var(--sunk); border-radius: 14px }
.tab { flex: 1; border: 0; background: none; font: inherit; font-size: 0.92rem; font-weight: 600; color: var(--muted); padding: 7px 6px; border-radius: 10px; cursor: pointer }
.tab[aria-selected='true'] { background: var(--surface); color: var(--ink); box-shadow: var(--shadow) }
.tab:focus-visible { outline: 3px solid var(--lapis); outline-offset: 1px }
.panel { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 10px }
.tier-row { flex: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap }
.tier-badge { padding: 3px 10px; border-radius: 999px; color: #fff; font-weight: 800; font-size: 0.85rem; text-shadow: 0 1px 1px rgb(0 0 0 / 0.25) }
.last { flex: none; margin: 0; padding: 7px 10px; border-radius: 10px; background: var(--accent-soft); font-weight: 600 }
.tiles { flex: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px }
.tile { display: flex; flex-direction: column; gap: 2px; padding: 9px 10px }
.tile b { font-family: var(--f-display); font-size: 1.5rem; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.15 }
.tile .eyebrow { font-size: 0.62rem; letter-spacing: 0.05em }
.tile .small { font-size: 0.78rem }
.board { position: relative; flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; list-style: none; margin: 0; padding: 6px; display: flex; flex-direction: column; gap: 2px }
.board:focus-visible { outline: 3px solid var(--lapis); outline-offset: 2px }
.row { display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px }
.row.me { background: var(--accent-soft); font-weight: 700 }
.row.z-up { box-shadow: inset 3px 0 0 #2e9e5b }
.row.z-down { box-shadow: inset 3px 0 0 var(--bad) }
.zone-line { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; padding: 2px 10px; text-align: center }
.zone-line.up { color: #2e9e5b; border-top: 1px dashed #2e9e5b }
.zone-line.down { color: var(--bad); border-bottom: 1px dashed var(--bad) }
.rank { font-family: var(--f-display); font-weight: 800; text-align: center; font-variant-numeric: tabular-nums }
.medal { font-size: 1.25rem; line-height: 1 }
.nick { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 6px }
.you { padding: 1px 7px; border-radius: 999px; background: var(--accent); color: var(--accent-ink); font-weight: 600; font-size: 0.72rem }
.xp { font-variant-numeric: tabular-nums; font-weight: 600 }
.empty { padding: 12px }
.foot { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap }
.confirm { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap }
.invite { flex: none; display: flex; flex-direction: column; gap: 8px; padding: 12px }
.code-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px }
.code { font-family: var(--f-display); font-size: 1.3rem; font-weight: 800; letter-spacing: 0.08em }
.invite-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap }
.linkish { border: 0; background: none; padding: 0; font: inherit; color: var(--accent); font-weight: 700; cursor: pointer }
.add { display: flex; gap: 6px }
.add input { flex: 1; min-width: 0; padding: 9px 12px; text-transform: uppercase }
.add input::placeholder { text-transform: none }
.row.friend { grid-template-columns: 26px 1fr auto auto 34px; gap: 8px }
.streak { display: inline-flex; align-items: center; gap: 2px; color: var(--saffron); font-weight: 700; font-variant-numeric: tabular-nums }
.act { display: flex; justify-content: flex-end }
.icon-btn { display: grid; place-items: center; width: 30px; height: 30px; border: 0; border-radius: 50%; background: none; color: var(--muted); cursor: pointer; font-size: 0.9rem }
.icon-btn:hover, .icon-btn:focus-visible { background: var(--sunk); color: var(--ink) }
.row.friend:has(.btn.danger) { grid-template-columns: 26px 1fr auto auto auto }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap }
</style>
