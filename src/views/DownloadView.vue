<script setup lang="ts">
import { computed, ref } from 'vue'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'
import { canPrompt, promptInstall } from '@/lib/install.ts'

type Device = 'android' | 'ios' | 'windows' | 'mac' | 'linux'

/**
 * Files published by .github/workflows/native.yml to the "app-latest" release on every push to main,
 * always under the same names, so these links never change.
 */
const REPO = 'https://github.com/Shgabnaz1377/persianmeow'
const FILE = APP.fullName.replace(/\s+/g, '')
const url = (name: string) => `${REPO}/releases/download/app-latest/${FILE}${name}`
const LINKS: Record<Exclude<Device, 'ios'>, string> = {
  android: url('.apk'),
  windows: url('-Setup.exe'),
  mac: url('.dmg'),
  linux: url('.AppImage'),
}

function detect(): Device {
  const ua = navigator.userAgent
  if (/Android/i.test(ua)) return 'android'
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Mac/i.test(ua)) return 'mac'
  if (/Linux|CrOS/i.test(ua)) return 'linux'
  return 'windows'
}
const mine = detect()
const device = ref<Device>(mine)
const DEVICES = computed<{ id: Device; name: string }[]>(() => [
  { id: 'android', name: 'Android' },
  { id: 'ios', name: t('iPhone and iPad') },
  { id: 'windows', name: 'Windows' },
  { id: 'mac', name: 'Mac' },
  { id: 'linux', name: 'Linux' },
])
const desktop = computed(() => device.value === 'windows' || device.value === 'mac' || device.value === 'linux')
</script>

<template>
  <main class="wrap page dl">
    <h1>{{ t('Get {app}', { app: APP.fullName }) }}</h1>
    <p class="muted">{{ t('Free on every device. Sign in with the same account and your progress comes with you.') }}</p>

    <div class="seg" role="radiogroup" :aria-label="t('Your device')">
      <template v-for="d in DEVICES" :key="d.id">
        <input :id="'dev-' + d.id" v-model="device" type="radio" name="device" :value="d.id" />
        <label :for="'dev-' + d.id">{{ d.name }}<small v-if="d.id === mine" class="here">{{ t('this device') }}</small></label>
      </template>
    </div>

    <section class="card panel" aria-live="polite">
      <template v-if="device === 'ios'">
        <h2>{{ t('iPhone and iPad') }}</h2>
        <p>{{ t('The App Store version is on its way. Until then, add {app} to your Home Screen: it opens full screen and every lesson works offline.', { app: APP.fullName }) }}</p>
        <ol>
          <li>{{ t('Open this page in Safari.') }}</li>
          <li>{{ t('Tap Share, then Add to Home Screen.') }}</li>
          <li>{{ t('Tap Add. {app} is now on your Home Screen.', { app: APP.fullName }) }}</li>
        </ol>
      </template>

      <template v-else>
        <h2 v-if="device === 'android'">{{ t('Android app') }}</h2>
        <h2 v-else-if="device === 'windows'">{{ t('Windows app') }}</h2>
        <h2 v-else-if="device === 'mac'">{{ t('Mac app') }}</h2>
        <h2 v-else>{{ t('Linux app') }}</h2>

        <a class="btn primary get" :href="LINKS[device]" rel="noopener">
          <span aria-hidden="true">⬇</span>
          <template v-if="device === 'android'">{{ t('Download for Android') }}</template>
          <template v-else-if="device === 'windows'">{{ t('Download for Windows') }}</template>
          <template v-else-if="device === 'mac'">{{ t('Download for Mac') }}</template>
          <template v-else>{{ t('Download for Linux') }}</template>
        </a>

        <ol v-if="device === 'android'">
          <li>{{ t('Open the downloaded file.') }}</li>
          <li>{{ t('If Android asks, allow installs from this source, then go back.') }}</li>
          <li>{{ t('Tap Install, then Open.') }}</li>
        </ol>
        <ol v-else-if="device === 'windows'">
          <li>{{ t('Open the downloaded file. It installs {app} and opens it.', { app: APP.fullName }) }}</li>
          <li>{{ t('If Windows says it protected your PC, choose More info, then Run anyway.') }}</li>
        </ol>
        <ol v-else-if="device === 'mac'">
          <li>{{ t('Open the downloaded file and drag {app} into Applications.', { app: APP.fullName }) }}</li>
          <li>{{ t('The first time, right-click {app} in Applications and choose Open. If the Mac still refuses, go to System Settings, Privacy & Security, and choose Open Anyway.', { app: APP.fullName }) }}</li>
        </ol>
        <ol v-else>
          <li>{{ t('Right-click the downloaded file, open Properties and allow it to run as a program.') }}</li>
          <li>{{ t('Double-click it to open {app}.', { app: APP.fullName }) }}</li>
        </ol>

        <p class="muted small">
          <template v-if="device === 'android'">{{ t('Coming soon to Google Play. To update, download it again from here.') }}</template>
          <template v-else>{{ t('To update, download it again from here.') }}</template>
        </p>
      </template>

      <div v-if="desktop || device === 'android'" class="alt">
        <p v-if="device === 'android'" class="muted small">{{ t('Or install it from Chrome: no download, and it updates by itself.') }}</p>
        <p v-else class="muted small">{{ t('Or install it from Chrome or Edge: it gets its own window and icon, and updates by itself.') }}</p>
        <button v-if="canPrompt && device === mine" type="button" class="btn ghost sm" @click="promptInstall">{{ t('Install') }}</button>
      </div>
    </section>

    <p class="muted small">
      {{ t('Every version is built from the same open code.') }}
      <a :href="`${REPO}/releases/tag/app-latest`" rel="noopener">{{ t('See all files') }}</a>
    </p>
  </main>
</template>

<style scoped>
.dl { display: flex; flex-direction: column; gap: 14px; max-width: 720px }
.dl h1 { margin: 0 }
.seg { display: flex; flex-wrap: wrap; gap: 6px }
.seg input { position: absolute; opacity: 0; pointer-events: none }
.seg label { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; padding: 8px 14px; border-radius: 12px; border: 1px solid var(--line); cursor: pointer; background: var(--bg); font-weight: 600 }
.seg input:checked + label { background: var(--lapis-soft); border-color: var(--lapis) }
.seg input:focus-visible + label { outline: 3px solid var(--lapis); outline-offset: 2px }
.here { font-size: 0.72rem; font-weight: 500; color: var(--muted) }
.panel { display: flex; flex-direction: column; gap: 10px; align-items: flex-start }
.panel h2 { margin: 0; font-size: 1.2rem }
.panel ol { margin: 0; padding-inline-start: 1.3em; display: flex; flex-direction: column; gap: 4px }
.get { align-self: stretch }
.alt { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; border-top: 1px solid var(--line); padding-top: 10px; align-self: stretch }
.alt p { margin: 0; flex: 1; min-width: 200px }
@media (min-width: 560px) { .get { align-self: flex-start } }
</style>
