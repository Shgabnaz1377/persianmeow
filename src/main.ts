import { createApp } from 'vue'
import { App as NativeApp } from '@capacitor/app'
import App from './App.vue'
import { router } from './router.ts'
import { isDesktopApp, isNative, platform } from './lib/platform.ts'
import { syncReminder } from './lib/reminders.ts'
import { startWebReminders } from './lib/webPush.ts'
import { pushWidget, startWidgetSync } from './lib/widget.ts'
// Fonts are served from this site, not Google Fonts, so no visitor data goes to Google (GDPR).
import '@fontsource-variable/bricolage-grotesque/opsz.css'
import '@fontsource/lexend/400.css'
import '@fontsource/lexend/500.css'
import '@fontsource/lexend/600.css'
import '@fontsource/vazirmatn/400.css'
import '@fontsource/vazirmatn/500.css'
import '@fontsource/vazirmatn/700.css'
import './styles/base.css'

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
// Daily reminder on the website and the iPhone home-screen app (Web Push): keep this browser's subscription current.
if (!isNative && !isDesktopApp) startWebReminders()
