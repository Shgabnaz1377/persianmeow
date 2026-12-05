import { computed, ref } from 'vue'
import { APP, APP_ID } from '@/app.ts'
import { P, type Reason } from './store.ts'
import { t } from '@/i18n/index.ts'

/**
 * The first-visit welcome: a short full-screen intro shown once to a learner with no progress,
 * then the path. While it is open the app hides its top and tab bars (App.vue).
 */
const KEY = `${APP.storage}:welcome-seen`

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

const seen = ref(read())

/** No lesson finished and no level test passed yet. */
export const isFresh = () => Object.keys(P.done).length === 0 && !Object.keys(P.passed).length

export const welcomeOpen = computed(() => !seen.value && isFresh())

export function finishWelcome() {
  seen.value = true
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked: the welcome shows again next visit */
  }
}

/** The answers to "Why are you learning?" (first visit and Settings), translated when read. */
export const reasonOptions = (): { id: Exclude<Reason, ''>; icon: string; label: string }[] => [
  { id: 'family', icon: '👪', label: t('Family') },
  { id: 'partner', icon: '💞', label: t('Partner') },
  { id: 'travel', icon: '✈️', label: t('Travel') },
  { id: 'culture', icon: '🎶', label: t('Culture') },
  { id: 'heritage', icon: '🌳', label: t('Heritage') },
  // Bego Ciao has a track for studying in Italy (src/courses/begociao/study.ts); choosing this opens on it.
  ...(APP_ID === 'begociao' ? [{ id: 'study' as const, icon: '🎓', label: t('Study') }] : []),
  { id: 'other', icon: '✨', label: t('Other') },
]

/** The track the Learn page opens on after the welcome, for the chosen reason (Bego Ciao: study → Study and live in Italy). */
export const trackForReason = (r: Reason): string | undefined => (APP_ID === 'begociao' && r === 'study' ? 'study' : undefined)

/** Daily goals offered on the first visit (XP a day), with a word for how hard each is. */
export const goalOptions = () => [
  { xp: 10, label: t('Casual') },
  { xp: 20, label: t('Regular') },
  { xp: 30, label: t('Serious') },
  { xp: 50, label: t('Intense') },
]
