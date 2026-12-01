import { registerPlugin } from '@capacitor/core'
import { watch } from 'vue'
import { t } from '@/i18n/index.ts'
import { isNative } from './platform.ts'
import { wordOfTheDay } from './shareCard.ts'
import { dayNumber } from './srs.ts'
import { P, type Progress } from './store.ts'

/**
 * Home-screen widget (Android app widget, iPhone WidgetKit): streak, today's XP against the daily goal and the word
 * of the day. The widget cannot run the web app, so the app writes a small JSON snapshot to storage the widget reads
 * (Android SharedPreferences, iOS App Group UserDefaults) through the local WidgetBridge plugin, whenever progress
 * changes. On the web nothing happens.
 */
export interface WidgetSnapshot {
  streak: number
  xpToday: number
  goal: number
  /** Word of the day in the language being learned, its pronunciation and its meaning. */
  word: string
  finglish: string
  meaning: string
  /** When the snapshot was made (ms). The widget shows 0 XP once this is from an earlier day. */
  updated: number
  /** Widget captions in the learner's interface language. */
  labels: { streak: string; xp: string; word: string }
}

type Snap = Pick<Progress, 'streak' | 'lastDay' | 'days'> & { settings: Pick<Progress['settings'], 'goal'> }

/** The snapshot for progress p at time now. A streak whose last lesson is two or more days back shows as 0. */
export function widgetSnapshot(p: Snap, now = new Date()): WidgetSnapshot {
  const day = dayNumber(now)
  const w = wordOfTheDay(day).word
  return {
    streak: p.lastDay && day - p.lastDay <= 1 ? p.streak : 0,
    xpToday: p.days[day] ?? 0,
    goal: p.settings.goal,
    word: w.fa,
    finglish: w.tr,
    meaning: w.en,
    updated: now.getTime(),
    labels: { streak: t('Day streak'), xp: t('XP today'), word: t('Word of the day') },
  }
}

interface WidgetBridgePlugin {
  update(o: { snapshot: string }): Promise<void>
}
const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge')

let last = ''
/** Write the snapshot now (native only; skipped when nothing changed). */
export async function pushWidget(now = new Date()) {
  if (!isNative) return
  const snap = widgetSnapshot(P, now)
  const key = JSON.stringify({ ...snap, updated: 0 })
  if (key === last) return
  try {
    await WidgetBridge.update({ snapshot: JSON.stringify(snap) })
    last = key
  } catch {
    /* an older app build without the plugin: no widget to update */
  }
}

const DEBOUNCE_MS = 1500

/** Keep the widget in step with progress: a debounced write after every change, and one at start. */
export function startWidgetSync() {
  if (!isNative) return
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(
    () => [P.streak, P.lastDay, P.xp, P.settings.goal, P.settings.lang],
    () => {
      clearTimeout(timer)
      timer = setTimeout(() => void pushWidget(), DEBOUNCE_MS)
    },
  )
  void pushWidget()
}
