import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Two native apps from one codebase. Default: PersianMeow (android/, ios/).
 * APP=begociao: Bego Ciao, with its own native projects under native/begociao/ and its own build (dist-begociao).
 * Every lesson and audio clip is bundled, so both apps work offline.
 */
const bego = process.env.APP === 'begociao'

// Daily reminder (src/lib/reminders.ts): the mascot in the Android status bar — Pishi's head in PersianMeow
// (android/…/res/drawable/ic_stat_pishi.xml), Pizzi the pizza slice in Bego Ciao (native/begociao/…/ic_stat_pizzi.xml).
const plugins: CapacitorConfig['plugins'] = {
  LocalNotifications: bego ? { smallIcon: 'ic_stat_pizzi', iconColor: '#E2725B' } : { smallIcon: 'ic_stat_pishi', iconColor: '#0a7b7a' },
}

const config: CapacitorConfig = bego
  ? {
      appId: 'com.shabnazghaffari.begociao',
      appName: 'Bego Ciao',
      webDir: 'dist-begociao',
      backgroundColor: '#eef3f6',
      android: { path: 'native/begociao/android', allowMixedContent: false },
      ios: { path: 'native/begociao/ios', contentInset: 'never' },
      plugins,
    }
  : {
      appId: 'com.shabnazghaffari.persianmeow',
      appName: 'PersianMeow',
      webDir: 'dist',
      backgroundColor: '#eef3f6',
      android: { allowMixedContent: false },
      ios: { contentInset: 'never' },
      plugins,
    }

export default config
