<script setup lang="ts">
import { computed, ref } from 'vue'
import { P, exportProgress, importProgress, paused, resetProgress, setPaused, type Pause } from '@/lib/store.ts'
import { canRecognize } from '@/lib/recognize.ts'
import { clipCount, faVoice } from '@/lib/speech.ts'
import { GUEST_SIGNIN, account } from '@/lib/account.ts'
import { LANGS, t } from '@/i18n/index.ts'
import InstallCard from '@/components/InstallCard.vue'
import FoldSection from '@/components/FoldSection.vue'
import { APP } from '@/app.ts'
import { isNative } from '@/lib/platform.ts'
import { reminder, reminderNote, setReminder } from '@/lib/reminders.ts'
import { setWebReminder, webReminder, webReminderBusy } from '@/lib/webPush.ts'
import { isIOS } from '@/lib/install.ts'
import { parseTime } from '@/lib/reminderTime.ts'
import { reasonOptions } from '@/lib/welcome.ts'

const modes = computed(() => [['both', t('Persian script + Finglish')], ['latin', t('Finglish only')], ['script', t('Persian script only')]] as const)
const vowelModes = computed(() => [['auto', t('By level')], ['always', t('Always')], ['never', t('Never')]] as const)
const themes = computed(() => [['system', t('Match system')], ['light', t('Light')], ['dark', t('Dark')]] as const)
const goals = [10, 20, 30, 50] as const
const wordVoices = computed(() => [['m', t('Man (Farid)')], ['f', t('Woman (Dilara)')]] as const)
const keyRows = computed(() => [
  ['â', t('long a, as in “father”')],
  ['a', t('short a, as in “cat”')],
  ['e', t('as in “bed”')],
  ['o', t('short o, as in “go” said quickly')],
  ['u / i', t('as in “food” / “see”')],
  ['sh / ch', t('as in “shop” / “church”')],
  ['kh', t('rough throat sound, as in Scottish “loch”')],
  ['gh', t('a gargled g, deep in the throat')],
  ['zh', t('the s in “measure”')],
  ["'", t('a short catch in the voice (glottal stop)')],
  ['-e / -ye', t('the ezâfe, linking words: ketâb-e man, “my book”')],
])

/** "Can't listen / speak now": on for the next hour, then back by itself. */
function togglePause(what: Pause, e: Event) {
  setPaused(what, (e.target as HTMLInputElement).checked)
}
const untilTime = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

const backup = ref('')
const backupMsg = ref('')
const confirmReset = ref(false)

async function copyBackup() {
  backup.value = exportProgress()
  try {
    await navigator.clipboard.writeText(backup.value)
    backupMsg.value = t('Copied. Paste it into the box on another device and press Restore.')
  } catch {
    backupMsg.value = t('Copy the text in the box below by hand.')
  }
}
async function toggleReminder(e: Event) {
  const box = e.target as HTMLInputElement
  if (isNative) await setReminder(box.checked)
  else await setWebReminder(box.checked)
  box.checked = reminder.on // permission refused: show it off again
}
/** The switch works in the phone apps, and on the web once push is possible here (or to turn an old one off). */
const canRemind = computed(() => isNative || (!webReminderBusy.value && (webReminder.value === 'ready' || reminder.on)))
/** One line under the switch: what it does here, or why it cannot. */
const reminderHint = computed(() => {
  const app = APP.fullName
  switch (webReminder.value) {
    case 'native':
    case 'ready':
      return APP.id === 'persianmeow' ? t('A check-in from Khorshid, your coach, once a day, skipped on days you have already practised.') : t('A nudge from Pishi once a day, skipped on days you have already practised.')
    case 'ios-install':
      return t('On iPhone and iPad, reminders need iOS 16.4 or later and {app} on your Home Screen: in Safari tap Share, then Add to Home Screen, open it from there and turn the reminder on.', { app })
    case 'unsupported':
      return t('This browser cannot show reminders. Try Chrome, Edge, Firefox or Safari, or the Android and iPhone app.')
    case 'denied':
      return t('Notifications are blocked for this site. Allow them in your browser settings, then try again.')
    case 'desktop':
      return t('Reminders work on the website and in the Android and iPhone app.')
    case 'signin':
      return ''
    default:
      return t('Reminders work in the Android and iPhone app.')
  }
})
function setReminderTime(e: Event) {
  const input = e.target as HTMLInputElement
  if (parseTime(input.value)) reminder.time = input.value
  else input.value = reminder.time
}
function restore() {
  backupMsg.value = importProgress(backup.value) ? t('Progress restored.') : t('That text is not a {app} backup. Copy it again from the other device.', { app: APP.fullName })
}
</script>

<template>
  <main class="wrap page">
    <h1>{{ t('Settings') }}</h1>
    <InstallCard />

    <FoldSection v-if="LANGS.length > 1" :title="t('I speak')" open>
      <div class="seg" role="radiogroup" :aria-label="t('I speak')">
        <template v-for="l in LANGS" :key="l.code">
          <input :id="'lang-' + l.code" v-model="P.settings.lang" type="radio" name="lang" :value="l.code" />
          <label :for="'lang-' + l.code">{{ l.name }}</label>
        </template>
      </div>
      <p class="muted small">{{ t('Meanings, explanations and buttons appear in this language. The Persian stays the same.') }}</p>
    </FoldSection>

    <FoldSection :title="t('Show Persian as')" :open="LANGS.length <= 1">
      <div class="seg" role="radiogroup" :aria-label="t('Show Persian as')">
        <template v-for="[v, label] in modes" :key="v">
          <input :id="'mode-' + v" v-model="P.settings.mode" type="radio" name="mode" :value="v" />
          <label :for="'mode-' + v">{{ label }}</label>
        </template>
      </div>
      <p class="muted small">{{ t('Finglish is Persian written in English letters, like salâm for hello. Keep it on while you learn the alphabet. Switch to script only once you can read, so you stop leaning on it.') }}</p>
      <template v-if="APP.target === 'fa'">
        <p class="eyebrow">{{ t('Vowel marks') }}</p>
        <div class="seg" role="radiogroup" :aria-label="t('Vowel marks')">
          <template v-for="[v, label] in vowelModes" :key="v">
            <input :id="'vowels-' + v" v-model="P.settings.vowels" type="radio" name="vowels" :value="v" />
            <label :for="'vowels-' + v">{{ label }}</label>
          </template>
        </div>
        <p class="muted small">{{ t('Marks for the short vowels, like مُبل (mobl). By level: on every word in A1, on single words in A2, and gone from B1, as in real Persian.') }}</p>
      </template>
    </FoldSection>

    <FoldSection :title="t('Lessons')">
      <p class="eyebrow">{{ t('Daily goal') }}</p>
      <div class="seg" role="radiogroup" :aria-label="t('Daily goal')">
        <template v-for="g in goals" :key="g">
          <input :id="'goal-' + g" v-model="P.settings.goal" type="radio" name="goal" :value="g" />
          <label :for="'goal-' + g">{{ g }} XP</label>
        </template>
      </div>
      <div class="reminder">
        <label class="check"><input id="reminder" type="checkbox" :checked="reminder.on" :disabled="!canRemind" @change="toggleReminder" /> {{ t('Daily reminder') }}</label>
        <input id="reminder-time" type="time" :value="reminder.time" :aria-label="t('Reminder time')" :disabled="!canRemind || !reminder.on" @change="setReminderTime" />
      </div>
      <p v-if="reminderHint" class="muted small">{{ reminderHint }}</p>
      <p v-if="webReminder === 'signin'" class="muted small">
        <RouterLink to="/account">{{ t('Sign in') }}</RouterLink> {{ GUEST_SIGNIN ? t('to get a daily reminder on this device. Just a name is enough.') : t('to get a daily reminder on this device.') }}
      </p>
      <p v-if="(webReminder === 'ready' || webReminder === 'signin') && !isIOS" class="muted small">{{ t('On iPhone and iPad, reminders work when {app} is opened from the Home Screen (iOS 16.4 or later).', { app: APP.fullName }) }}</p>
      <p v-if="reminderNote" class="small" role="status">{{ reminderNote }}</p>
      <label class="check"><input id="relaxed" v-model="P.settings.relaxed" type="checkbox" /> {{ t('Relaxed mode: no hearts, mistakes cost nothing') }}</label>
      <label class="check"><input id="sfx" v-model="P.settings.sfx" type="checkbox" /> {{ t('Sound effects') }}</label>
      <label class="check"><input id="motivation" v-model="P.settings.motivation" type="checkbox" /> {{ t('Motivational messages') }}</label>
      <p class="muted small">{{ APP.id === 'persianmeow' ? t('Khorshid’s and Pishi’s pep lines, and the streak celebrations.') : t('Pishi’s pep lines and the streak celebrations.') }}</p>
      <p class="eyebrow">{{ t('Why I am learning') }}</p>
      <div class="seg" role="radiogroup" :aria-label="t('Why I am learning')">
        <template v-for="r in reasonOptions()" :key="r.id">
          <input :id="'reason-' + r.id" v-model="P.settings.reason" type="radio" name="reason" :value="r.id" />
          <label :for="'reason-' + r.id">{{ r.icon }} {{ r.label }}</label>
        </template>
      </div>
      <label class="check"><input id="autoplay" v-model="P.settings.autoplay" type="checkbox" /> {{ t('Read Persian aloud automatically') }}</label>
      <label class="check"><input id="no-listen" type="checkbox" :checked="paused('listen')" @change="togglePause('listen', $event)" /> {{ t("Can't listen now: no listening exercises for an hour") }}</label>
      <p v-if="paused('listen')" class="muted small">{{ t('Listening exercises come back at {time}.', { time: untilTime(P.settings.noListenUntil) }) }}</p>
      <template v-if="canRecognize()">
        <label class="check"><input id="no-speak" type="checkbox" :checked="paused('speak')" @change="togglePause('speak', $event)" /> {{ t("Can't speak now: no speaking exercises for an hour") }}</label>
        <p v-if="paused('speak')" class="muted small">{{ t('Speaking exercises come back at {time}.', { time: untilTime(P.settings.noSpeakUntil) }) }}</p>
      </template>
      <template v-if="APP.id === 'persianmeow'">
        <p class="eyebrow">{{ t('Voice for single words') }}</p>
        <div class="seg" role="radiogroup" :aria-label="t('Voice for single words')">
          <template v-for="[v, label] in wordVoices" :key="v">
            <input :id="'wv-' + v" v-model="P.settings.wordVoice" type="radio" name="wordVoice" :value="v" />
            <label :for="'wv-' + v">{{ label }}</label>
          </template>
        </div>
      </template>
      <p class="muted small">
        <template v-if="clipCount">{{ t('Every word, sentence, dialogue and reading has recorded Persian audio ({n} clips). Tap any speaker button to hear it; the smaller button next to it plays it slowly.', { n: clipCount }) }}</template>
        <template v-else-if="faVoice">{{ t('Audio uses the voice “{name}”.', { name: faVoice.name }) }}</template>
        <template v-else>{{ t("Audio needs a Persian (fa-IR) voice. Microsoft Edge has one built in. Elsewhere, add a Persian voice in your system's speech settings and reload.") }}</template>
      </p>
    </FoldSection>

    <FoldSection :title="t('Appearance')">
      <div class="seg" role="radiogroup" :aria-label="t('Theme')">
        <template v-for="[v, label] in themes" :key="v">
          <input :id="'theme-' + v" v-model="P.settings.theme" type="radio" name="theme" :value="v" />
          <label :for="'theme-' + v">{{ label }}</label>
        </template>
      </div>
    </FoldSection>

    <FoldSection v-if="APP.target === 'fa'" :title="t('How to read Finglish')">
      <dl class="key">
        <template v-for="[k, d] in keyRows" :key="k"><dt>{{ k }}</dt><dd>{{ d }}</dd></template>
      </dl>
    </FoldSection>

    <FoldSection :title="t('Your progress')">
      <p class="muted small">
        <template v-if="account.enabled"><RouterLink to="/account">{{ t('Sign in') }}</RouterLink> {{ t('to keep your progress in sync on every device. Without an account, progress stays in this browser; you can also move it by hand with a backup.') }}</template>
        <template v-else>{{ t('Progress is saved in this browser only. To move it to another device, copy a backup here and restore it there.') }}</template>
      </p>
      <div class="row">
        <button type="button" class="btn ghost sm" @click="copyBackup">{{ t('Copy backup') }}</button>
        <button type="button" class="btn ghost sm" :disabled="!backup.trim()" @click="restore">{{ t('Restore from box') }}</button>
      </div>
      <label class="sr-only" for="backup">{{ t('Backup text') }}</label>
      <textarea id="backup" v-model="backup" rows="3" :placeholder="t('Paste a backup here to restore it')"></textarea>
      <p v-if="backupMsg" class="small" role="status">{{ backupMsg }}</p>
      <div class="row">
        <template v-if="!confirmReset">
          <button type="button" class="btn ghost sm" @click="confirmReset = true">{{ t('Reset progress') }}</button>
        </template>
        <template v-else>
          <span class="small">{{ t('This erases XP, streak, finished lessons and review history.') }}</span>
          <button type="button" class="btn danger sm" @click="resetProgress(); confirmReset = false">{{ t('Erase progress') }}</button>
          <button type="button" class="btn ghost sm" @click="confirmReset = false">{{ t('Keep it') }}</button>
        </template>
      </div>
    </FoldSection>

    <p class="muted small about">
      {{ t('{app} is free and open source. The course content was written with AI help and is being reviewed by native speakers; if you spot a mistake,', { app: APP.fullName }) }}
      <a href="https://github.com/Shgabnaz1377/persianmeow/issues" target="_blank" rel="noopener">{{ t('open an issue on GitHub') }}</a>.
    </p>
    <section v-if="APP.id === 'persianmeow'" class="card support">
      <p>{{ t('{app} is free, with no ads. If it helps you, a small tip keeps it that way and pays for native speakers to review the audio.', { app: APP.fullName }) }}</p>
      <a class="btn primary sm" href="https://ko-fi.com/persianmeow" target="_blank" rel="noopener">{{ t('Support PersianMeow') }}</a>
    </section>
    <p class="muted small about">
      <RouterLink to="/privacy">{{ t('Privacy policy') }}</RouterLink> · <RouterLink to="/terms">{{ t('Terms of use') }}</RouterLink>
    </p>
  </main>
</template>

<style scoped>
h1 { font-size: 1.7rem; font-weight: 800 }
.block { display: flex; flex-direction: column; gap: 12px }
.block h2 { font-size: 1.1rem; font-weight: 800 }
.seg { display: flex; flex-wrap: wrap; gap: 6px }
.seg input { position: absolute; opacity: 0; pointer-events: none }
.seg label { padding: 7px 12px; border-radius: 10px; border: 1px solid var(--line); cursor: pointer; font-size: 0.92rem; background: var(--bg) }
.seg input:checked + label { background: var(--lapis-soft); border-color: var(--lapis); font-weight: 600 }
.seg input:focus-visible + label { outline: 3px solid var(--lapis); outline-offset: 2px }
.check { display: flex; align-items: center; gap: 10px; font-size: 0.95rem; cursor: pointer }
.check input { width: 18px; height: 18px; accent-color: var(--accent) }
.check:has(input:disabled) { cursor: default; color: var(--muted) }
.reminder { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap }
.reminder input[type="time"] { padding: 6px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: inherit; font: inherit; font-size: 0.92rem }
.reminder input[type="time"]:disabled { opacity: 0.55 }
.key { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; margin: 0; font-size: 0.92rem }
.key dt { font-weight: 600 }
.key dd { margin: 0; color: var(--muted) }
.row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center }
textarea { width: 100%; padding: 10px 12px; border-radius: 12px; border: 2px solid var(--line); background: var(--bg); font-family: ui-monospace, monospace; font-size: 0.8rem }
.about { text-align: center }
.support { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center }
</style>
