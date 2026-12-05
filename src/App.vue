<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { P, freezeSavedToday, rollDay, streakActiveToday } from '@/lib/store.ts'
import { account, initAccount } from '@/lib/account.ts'
import { initLeague } from '@/lib/league.ts'
import { initFriends } from '@/lib/friends.ts'
import AppIcon from '@/components/AppIcon.vue'
import AppMascot from '@/components/AppMascot.vue'
import { setLang, t, tn } from '@/i18n/index.ts'
import { applyCourseLang } from '@/content/localize.ts'
import { APP } from '@/app.ts'
import { welcomeOpen } from '@/lib/welcome.ts'
import { fishOf, clock } from '@/lib/motivation.ts'
import { boostMs, openShop } from '@/lib/shop.ts'
import { canPrompt, installed, isIOS, promptInstall } from '@/lib/install.ts'
import ShopSheet from '@/components/ShopSheet.vue'
import MilestoneSheet from '@/components/MilestoneSheet.vue'
import MoveBanner from '@/components/MoveBanner.vue'
// Only signed-in people can flag pronunciation, so guests never download it.
const PronFlag = defineAsyncComponent(() => import('@/components/PronFlag.vue'))

const route = useRoute()

// Install button on every page: one tap puts the app on the home screen / desktop (Chrome, Edge, Android);
// iPhone Safari has no prompt, so the button shows how to do it by hand; other browsers go to the
// download page (Android, Windows, Mac and Linux apps).
const showInstall = computed(() => !installed.value)
const iosHint = ref(false)
const router = useRouter()
function install() {
  if (canPrompt.value) void promptInstall()
  else if (isIOS) iosHint.value = !iosHint.value
  else void router.push('/download')
}

// Hash routing: a plain #main link would change the route, so the skip link moves focus itself.
function skipToMain() {
  const main = document.querySelector('main')
  if (!main) return
  main.setAttribute('tabindex', '-1')
  main.focus()
}
const inLesson = computed(() => route.name === 'lesson')

rollDay()
initAccount()
initLeague()
initFriends()

watchEffect(() => {
  setLang(P.settings.lang)
  applyCourseLang(P.settings.lang)
  document.documentElement.lang = P.settings.lang
  document.documentElement.dir = APP.uiDir
  document.documentElement.classList.add(`app-${APP.id}`)
})

watchEffect(() => {
  const root = document.documentElement
  root.classList.remove('mode-both', 'mode-script', 'mode-latin')
  root.classList.add(`mode-${P.settings.mode}`)
  if (P.settings.theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', P.settings.theme)
})

// Which tab a screen belongs to, so the tab stays lit on its sub-pages (a unit is part of Learn).
const SECTION: Record<string, string> = {
  home: 'learn', unit: 'learn',
  practice: 'practice', quick: 'practice', facts: 'practice', idioms: 'practice', alphabet: 'practice', 'not-arabic': 'practice',
  words: 'words', progress: 'progress', settings: 'settings', account: 'settings',
}
const section = computed(() => SECTION[String(route.name)] ?? '')
// The lesson player and the first-visit welcome take the whole screen.
const chrome = computed(() => !inLesson.value && !(route.name === 'home' && welcomeOpen.value))

const nav = computed(() => [
  { id: 'learn', to: '/', label: t('Learn'), icon: 'path' },
  { id: 'practice', to: '/practice', label: t('Practice'), icon: 'bolt' },
  { id: 'words', to: '/words', label: t('Words'), icon: 'book' },
  { id: 'progress', to: '/progress', label: t('Progress'), icon: 'chart' },
  { id: 'settings', to: '/settings', label: t('Settings'), icon: 'gear' },
])
</script>

<template>
  <a href="#" class="skip" @click.prevent="skipToMain">{{ t('Skip to content') }}</a>
  <header v-if="chrome" class="top">
    <div class="top-in" :class="{ boosting: boostMs() > 0, installable: showInstall }">
      <RouterLink to="/" class="brand" :aria-label="t('{app}, home', { app: APP.fullName })">
        <AppMascot face :size="32" class="mark" />
        <span class="name" dir="ltr">{{ APP.name[0] }}<span class="name-2">{{ APP.name[1] }}</span></span>
        <span class="fa-brand brand-fa" lang="fa" dir="rtl">{{ APP.brandFa }}</span>
      </RouterLink>
      <nav class="tabs" :aria-label="t('Main')">
        <RouterLink v-for="n in nav" :key="n.to" v-slot="{ href, navigate }" :to="n.to" custom>
          <a :href="href" class="tab" :class="{ on: section === n.id }" :aria-current="section === n.id ? 'page' : undefined" @click="navigate">
            <span class="tab-ico"><AppIcon :name="n.icon" /></span><span class="tab-label">{{ n.label }}</span>
          </a>
        </RouterLink>
      </nav>
      <div class="stats" :aria-label="t('Your stats')">
        <span class="stat streak" :class="{ off: !streakActiveToday() }" :title="freezeSavedToday() ? t('A streak freeze saved your streak.') : streakActiveToday() ? t('Day streak') : t('Finish a lesson today to keep your streak')">
          <AppIcon name="flame" /><span>{{ P.streak }}</span><span class="sr-only"> {{ t('day streak') }}</span>
          <span v-if="P.freezes" class="frz" :title="tn(P.freezes, '{n} streak freeze', '{n} streak freezes')"><AppIcon name="snow" /><span>{{ P.freezes }}</span><span class="sr-only"> {{ tn(P.freezes, '{n} streak freeze', '{n} streak freezes') }}</span></span>
        </span>
        <span v-if="boostMs() > 0" class="stat boost" role="timer" :title="t('Double XP is on')">
          <span aria-hidden="true">⚡2×</span><span>{{ clock(boostMs()) }}</span><span class="sr-only"> {{ t('Double XP is on') }}</span>
        </span>
        <span class="stat xp" :title="t('Total XP')"><AppIcon name="star" /><span>{{ P.xp }}</span><span class="sr-only"> XP</span></span>
        <button type="button" class="stat fish" :title="t('Fish shop')" :aria-label="t('{n} fish: open the fish shop', { n: fishOf(P) })" @click="openShop">
          <span aria-hidden="true">{{ APP.coin }}</span><span>{{ fishOf(P) }}</span>
        </button>
        <!-- Hearts only when the learner plays with them (relaxed mode, the default, has none to show). -->
        <span v-if="!P.settings.relaxed" class="stat hearts" :title="t('Hearts left today')">
          <AppIcon name="heart" /><span>{{ P.hearts }}</span><span class="sr-only"> {{ t('hearts') }}</span>
        </span>
        <button v-if="showInstall" type="button" class="stat install" :aria-label="t('Install the app')" :title="t('Install the app')" :aria-expanded="isIOS ? iosHint : undefined" @click="install">
          <span aria-hidden="true">📲</span><span class="install-label">{{ t('Install') }}</span>
        </button>
        <RouterLink v-if="account.enabled" to="/account" class="stat acct" :class="{ on: account.user }" :aria-label="account.user ? t('Account: {email}', { email: account.user.email }) : t('Sign in to save your progress')" :title="account.user ? t('Signed in as {email}', { email: account.user.email }) : t('Sign in to save your progress')">
          <span v-if="account.user" class="initial" aria-hidden="true">{{ account.user.email.charAt(0).toUpperCase() }}</span>
          <AppIcon v-else name="user" /><span v-if="!account.user" class="acct-label">{{ t('Sign in') }}</span>
        </RouterLink>
      </div>
    </div>
  </header>
  <p v-if="chrome && showInstall && iosHint" class="ios-hint" role="status">📲 {{ t('In Safari, tap Share, then Add to Home Screen. Every lesson then works offline.') }}</p>
  <!-- The move to the app's own address (lib/move.ts): a card on the old address, a note on the new one. -->
  <MoveBanner :card="chrome" />
  <RouterView :key="route.fullPath + P.settings.lang" />
  <ShopSheet />
  <MilestoneSheet />
  <PronFlag v-if="account.user" />
</template>

<style scoped>
.top { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 20; height: var(--top-h); background: var(--bg); border-bottom: 1px solid var(--line) }
.top-in { height: 100%; max-width: 1280px; margin: 0 auto; display: flex; align-items: center; gap: 16px; padding-inline: max(16px, env(safe-area-inset-left, 0px)) max(16px, env(safe-area-inset-right, 0px)) }
.brand { display: flex; align-items: center; gap: 8px; text-decoration: none; color: var(--ink); flex: none }
.mark { background: var(--accent); border-radius: 10px; padding: 1px }
.name-2 { color: var(--accent) }
.name { font-family: var(--f-display); font-size: 1.4rem; font-weight: 800; letter-spacing: -0.01em }
.brand-fa { font-family: var(--f-fa); font-size: 1.15rem; color: var(--accent); font-weight: 700 }
.stats { display: flex; gap: 6px; flex: none; margin-inline-start: auto }
.stat { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; background: var(--surface); border: 1px solid var(--line); font-weight: 600; font-size: 0.9rem; font-variant-numeric: tabular-nums }
.stat.streak .ico { color: var(--saffron) }
.stat.streak .frz { display: inline-flex; align-items: center; gap: 2px; margin-inline-start: 2px; font-size: 0.8rem }
.stat.streak .frz .ico { color: var(--accent) }
.stat.xp .ico { color: var(--accent) }
.stat.hearts .ico { color: var(--bad) }
/* Small phones: the XP total moves to the profile page, so the bar keeps streak, fish, hearts and the buttons. */
@media (max-width: 430px) { .stat.xp { display: none } }
.stat.install { cursor: pointer; font: inherit; font-weight: 700; font-size: 0.9rem; color: var(--accent); background: var(--accent-soft); border-color: transparent }
.ios-hint { position: sticky; top: calc(env(safe-area-inset-top, 0px) + var(--top-h)); z-index: 19; margin: 0; padding: 10px 16px; background: var(--accent-soft); color: var(--ink); font-weight: 600; text-align: center }
.stat.fish { font: inherit; font-weight: 600; font-size: 0.9rem; color: var(--ink); cursor: pointer; gap: 3px }
.stat.fish:hover { border-color: var(--accent) }
.stat.boost { background: var(--saffron-soft); border-color: var(--saffron); gap: 3px }
.stat.off { opacity: 0.55 }
.acct { text-decoration: none; color: var(--lapis) }
.acct:hover { border-color: var(--lapis) }
.acct.on { padding: 2px; border-color: var(--lapis) }
.initial { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--lapis); color: var(--lapis-ink); font-size: 0.8rem; font-weight: 700 }

/* Wide screens: the tabs sit in the top bar. */
.tabs { display: flex; gap: 2px; min-width: 0; overflow-x: auto; scrollbar-width: none }
.tabs::-webkit-scrollbar { display: none }
.tab { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: 12px; color: var(--muted); text-decoration: none; font-weight: 500; font-size: 0.94rem; white-space: nowrap }
.tab-ico { display: inline-flex }
.tab:hover { background: var(--sunk); color: var(--ink) }
.tab.on { background: var(--accent-soft); color: var(--accent); font-weight: 600 }

/* Not quite wide enough for everything: drop the extras before anything can overlap. */
@media (max-width: 1280px) {
  .brand-fa, .acct-label, .install-label { display: none }
}
@media (min-width: 721px) and (max-width: 1180px) {
  .name { display: none }
  .tab { padding: 8px 10px }
}

/* Phones: a slim top bar and a tab bar fixed to the bottom of the screen. */
@media (max-width: 720px) {
  .top-in { gap: 8px }
  .brand-fa { display: none }
  .name { font-size: 1.2rem }
  .stats { gap: 4px }
  .stat { padding: 3px 8px; font-size: 0.85rem }
  .acct-label, .install-label { display: none }
  /* Total XP lives on the Progress page; on a phone the top bar keeps the fish (and a boost timer) instead. */
  .stat.xp { display: none }
  .stat.fish { font-size: 0.85rem }
  .tabs {
    position: fixed; inset: auto 0 0; z-index: 25; height: var(--tab-h); gap: 0;
    padding: 6px max(6px, env(safe-area-inset-right, 0px)) env(safe-area-inset-bottom, 0px) max(6px, env(safe-area-inset-left, 0px));
    background: var(--surface); border-top: 1px solid var(--line); box-shadow: 0 -8px 24px -18px rgba(19, 33, 58, 0.45);
  }
  .tab { flex: 1 1 0; min-width: 0; flex-direction: column; justify-content: center; gap: 3px; padding: 0 2px 6px; border-radius: 0; font-size: 0.7rem; font-weight: 600 }
  .tab:hover, .tab.on { background: none }
  .tab-ico { width: 52px; height: 30px; border-radius: 999px; display: grid; place-items: center; transition: background 0.2s }
  .tab-ico .ico { width: 22px; height: 22px }
  .tab.on .tab-ico { background: var(--accent-soft) }
  .tab-label { max-width: 100%; overflow: hidden; text-overflow: ellipsis }
}
@media (max-width: 430px) {
  .boosting .name, .installable .name { display: none }
}
@media (max-width: 360px) {
  .name { font-size: 1.05rem }
  .stat { padding: 3px 6px }
}
</style>
