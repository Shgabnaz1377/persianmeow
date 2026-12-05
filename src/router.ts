import { watch } from 'vue'
import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import HomeView from './views/HomeView.vue'
import { account, accountReady, needsAccount } from './lib/account.ts'
import { takeReturn } from './lib/returnTo.ts'
import { APP_ID } from './app.ts'

/**
 * Pages only PersianMeow has (the Persian alphabet, its songs and its cast's corners). Bego Ciao's build leaves them
 * out entirely: APP_ID is the build's app id written in (vite.config.ts `app-constant`), so the bundler drops the dead
 * branch and never makes those pages' files (scripts/check-bego-brand.mjs).
 */
const PERSIAN_ONLY: RouteRecordRaw[] = APP_ID === 'persianmeow'
  ? [
      { path: '/alphabet', name: 'alphabet', component: () => import('./views/AlphabetView.vue') },
      { path: '/persian-not-arabic', name: 'not-arabic', component: () => import('./views/NotArabicView.vue') },
      { path: '/music', name: 'music', component: () => import('./views/MusicView.vue') },
      { path: '/mistakes', name: 'mistakes', component: () => import('./views/CastCornerView.vue'), props: { which: 'mistakes' } },
      { path: '/diary', name: 'diary', component: () => import('./views/CastCornerView.vue'), props: { which: 'diary' } },
      // Aseman's songs moved into Learn with music, which she hosts.
      { path: '/songs', redirect: '/music' },
    ]
  : []

export const router = createRouter({
  // Hash history so deep links work on any static host without rewrites.
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/practice', name: 'practice', component: () => import('./views/PracticeView.vue') },
    { path: '/unit/:id', name: 'unit', component: () => import('./views/UnitView.vue'), props: true },
    { path: '/lesson', name: 'lesson', component: () => import('./views/LessonView.vue') },
    { path: '/words', name: 'words', component: () => import('./views/WordsView.vue') },
    { path: '/progress', name: 'progress', component: () => import('./views/ProgressView.vue') },
    { path: '/league', name: 'league', component: () => import('./views/LeagueView.vue') },
    { path: '/friend/:code', name: 'friend', component: () => import('./views/FriendView.vue'), props: true },
    { path: '/account', name: 'account', component: () => import('./views/AccountView.vue') },
    { path: '/review', name: 'review', component: () => import('./views/ReviewView.vue') },
    { path: '/admin', name: 'admin', component: () => import('./views/AdminView.vue') },
    { path: '/settings', name: 'settings', component: () => import('./views/SettingsView.vue') },
    { path: '/did-you-know', name: 'facts', component: () => import('./views/FactsView.vue') },
    { path: '/idioms', name: 'idioms', component: () => import('./views/IdiomsView.vue') },
    { path: '/characters', name: 'cast', component: () => import('./views/CastView.vue') },
    ...PERSIAN_ONLY,
    { path: '/quick', name: 'quick', component: () => import('./views/QuickQuizView.vue') },
    { path: '/speak', name: 'speak', component: () => import('./views/SpeakView.vue') },
    { path: '/me-in-persian', name: 'me', component: () => import('./views/AboutMeView.vue') },
    { path: '/shadow/:id', name: 'shadow', component: () => import('./views/ShadowView.vue'), props: true },
    { path: '/privacy', name: 'privacy', component: () => import('./views/LegalView.vue'), props: { doc: 'privacy' } },
    { path: '/terms', name: 'terms', component: () => import('./views/LegalView.vue'), props: { doc: 'terms' } },
    { path: '/download', name: 'download', component: () => import('./views/DownloadView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./views/NotFoundView.vue') },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

// Guests get one free lesson, then sign up to go on; the owner page needs a signed-in account.
router.beforeEach(async (to) => {
  if (to.name !== 'lesson' && to.name !== 'admin' && to.name !== 'review') return true
  await accountReady()
  if (to.name === 'lesson' && needsAccount()) return { name: 'account', query: { gate: '1', next: to.fullPath } }
  if ((to.name === 'admin' || to.name === 'review') && account.enabled && !account.user) return { name: 'account', query: { next: to.fullPath } }
  return true
})

// Back from Google / Apple / Facebook or an emailed sign-in link: open the page that asked for the sign-in
// (lib/returnTo.ts), for example the Friends tab of the league.
watch(() => account.user?.id, (id) => {
  if (!id || account.recovering) return
  const next = takeReturn()
  if (next && router.currentRoute.value.fullPath !== next) void router.replace(next)
})
