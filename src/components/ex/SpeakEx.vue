<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { SpeakEx } from '@/lib/exercises.ts'
import { speak, stopSpeech } from '@/lib/speech.ts'
import { hearOnce, stopHearing } from '@/lib/recognize.ts'
import { P } from '@/lib/store.ts'
import { APP } from '@/app.ts'
import AppIcon from '../AppIcon.vue'
import PromptBox from './PromptBox.vue'
import { t } from '@/i18n/index.ts'

/** Say it out loud: the browser listens (fa-IR) and LessonView grades what it heard loosely. */
const props = defineProps<{ ex: SpeakEx; locked: boolean }>()
const answer = defineModel<string | null>({ default: null })
const emit = defineEmits<{ skip: [] }>()
const listening = ref(false)
const problem = ref('')

onMounted(() => {
  if (props.ex.prompt.audio && P.settings.autoplay) speak(props.ex.prompt.audio, false, props.ex.prompt.voice)
})
onBeforeUnmount(stopHearing)

async function listen() {
  if (props.locked || listening.value) return
  stopSpeech()
  problem.value = ''
  listening.value = true
  const r = await hearOnce(APP.ttsLang)
  listening.value = false
  if (r.ok) answer.value = r.heard
  else problem.value = r.error === 'not-allowed' || r.error === 'service-not-allowed'
    ? t('Allow the microphone to record.')
    : r.error === 'no-speech' ? t('I did not hear anything. Tap the microphone and try again.') : t('Speech checking is not working right now.')
}
const firstHeard = () => (answer.value ?? '').split('\n')[0]
</script>

<template>
  <PromptBox :prompt="ex.prompt" />
  <div class="say">
    <button type="button" class="mic" :class="{ on: listening }" :disabled="locked" :aria-pressed="listening" @click="listen">
      <AppIcon name="mic" />
      <span>{{ listening ? t('Listening…') : answer ? t('Try again') : t('Tap and speak') }}</span>
    </button>
    <p v-if="answer" class="heard">{{ t('Heard:') }} <bdi :lang="APP.target" :dir="APP.targetDir">{{ firstHeard() }}</bdi></p>
    <p v-if="problem" class="small muted" role="status">{{ problem }}</p>
    <p class="small muted mic-note">{{ t('Your browser turns your voice into text. In Chrome and Edge the recording is sent to Google or Microsoft to do it.') }}</p>
    <button v-if="!locked" type="button" class="btn ghost sm" @click="emit('skip')">{{ t('Skip this one') }}</button>
  </div>
</template>

<style scoped>
.say { display: flex; flex-direction: column; align-items: center; gap: 10px }
.mic { display: inline-flex; align-items: center; gap: 10px; padding: 14px 26px; border-radius: 999px; border: 2px solid var(--accent); background: var(--accent-soft); color: var(--accent); font: inherit; font-weight: 700; cursor: pointer }
.mic .ico { width: 24px; height: 24px }
.mic.on { background: var(--accent); color: var(--accent-ink); animation: pulse 1.2s ease-in-out infinite }
.mic:disabled { cursor: default; opacity: 0.7 }
.heard { font-size: 1.05rem }
.heard bdi { font-size: 1.25rem; font-weight: 600 }
@keyframes pulse { 50% { box-shadow: 0 0 0 8px color-mix(in srgb, var(--accent) 25%, transparent) } }
@media (prefers-reduced-motion: reduce) { .mic.on { animation: none } }
.mic-note { max-width: 34ch; text-align: center; margin: 0; font-size: 0.75rem }
</style>
