/**
 * The app itself, started by main.ts once a move link (if any) has been imported (lib/move.ts): the store reads
 * the browser's storage and the router reads the address when this module loads, so it must load after that.
 */
import { createApp } from 'vue'
import { App as NativeApp } from '@capacitor/app'
import App from './App.vue'
import { router } from './router.ts'
import { isDesktopApp, isNative, platform } from './lib/platform.ts'
import { syncReminder } from './lib/reminders.ts'
import { pushWidget, startWidgetSync } from './lib/widget.ts'

createApp(App).use(router).mount('#app')

if (isNative) {
  // Android back button: go back inside the app, and leave it from the home screen.
  void NativeApp.addListener('backButton', ({ canGoBack }) => {
    if (router.currentRoute.value.name !== 'home' && canGoBack) router.back()
    else void NativeApp.exitApp()
  })
  // Daily reminder: reschedule at start and on every return to the app, so today's is skipped once practised.
  void syncReminder()
  // Home-screen widget: rewritten when progress changes, and on return (a new day means new XP and a new word).
  startWidgetSync()
  // Android: tell the learner when a newer APK is out (src/lib/appUpdate.ts).
  if (platform === 'android') void import('./lib/appUpdate.ts').then((u) => u.startUpdateCheck((cb) => void NativeApp.addListener('resume', cb)))
  void NativeApp.addListener('resume', () => {
    void syncReminder()
    void pushWidget()
  })
} else if ('serviceWorker' in navigator && import.meta.env.PROD && !isDesktopApp) {
  // Web (not the desktop app, which already has every file on disk): cache the whole app so every lesson works offline, and update quietly in the background.
  void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }))
}
