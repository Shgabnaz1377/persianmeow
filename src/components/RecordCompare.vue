<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { canSpeak, speak, stopSpeech } from '@/lib/speech.ts'
import type { VoiceId } from '@/content/speakers.ts'
import { t } from '@/i18n/index.ts'
import AppIcon from './AppIcon.vue'

/**
 * Listen, record yourself, compare. The recording lives only in memory as a blob URL: it is never
 * uploaded or saved, the microphone is released as soon as recording stops, and the URL is revoked
 * when a new take replaces it or the component goes away.
 */
const props = withDefaults(defineProps<{ text: string; voice?: VoiceId }>(), { voice: undefined })
const emit = defineEmits<{ recorded: [] }>()

/** Long enough for a sentence; the recorder stops itself after this. */
const MAX_MS = 10_000

type State = 'idle' | 'asking' | 'recording' | 'ready' | 'off'
const state = ref<State>('idle')
const problem = ref('')
const mine = ref<string | null>(null)

const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
if (!supported) {
  state.value = 'off'
  problem.value = t('Recording is not available here. Listen, say it out loud, and compare in your head.')
}

let stream: MediaStream | null = null
let recorder: MediaRecorder | null = null
let chunks: Blob[] = []
let limit: ReturnType<typeof setTimeout> | undefined
let player: HTMLAudioElement | null = null
let gone = false

function releaseMic() {
  stream?.getTracks().forEach((tr) => tr.stop())
  stream = null
}
function dropTake() {
  if (mine.value) URL.revokeObjectURL(mine.value)
  mine.value = null
}
function stopPlayer() {
  player?.pause()
  player = null
}

async function record() {
  if (state.value === 'recording') { stop(); return }
  stopSpeech()
  stopPlayer()
  state.value = 'asking'
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch (e) {
    releaseMic()
    const name = (e as { name?: string })?.name
    state.value = 'off'
    problem.value = name === 'NotAllowedError' || name === 'SecurityError'
      ? t('Microphone access is blocked. Allow it in your browser settings to record yourself, or just say it out loud.')
      : t('No microphone found. Listen and say it out loud instead.')
    return
  }
  if (gone) { releaseMic(); return }
  chunks = []
  try {
    recorder = new MediaRecorder(stream)
  } catch {
    releaseMic()
    state.value = 'off'
    problem.value = t('Recording is not available here. Listen, say it out loud, and compare in your head.')
    return
  }
  recorder.ondataavailable = (ev) => { if (ev.data.size) chunks.push(ev.data) }
  recorder.onstop = () => {
    clearTimeout(limit)
    releaseMic()
    if (gone) { chunks = []; return }
    dropTake()
    if (chunks.length) {
      mine.value = URL.createObjectURL(new Blob(chunks, { type: recorder?.mimeType || chunks[0].type }))
      state.value = 'ready'
      emit('recorded')
      playMine()
    } else {
      state.value = 'idle'
    }
    chunks = []
    recorder = null
  }
  recorder.start()
  state.value = 'recording'
  limit = setTimeout(stop, MAX_MS)
}

function stop() {
  clearTimeout(limit)
  if (recorder && recorder.state !== 'inactive') recorder.stop()
  else releaseMic()
}

function playMine() {
  if (!mine.value) return
  stopSpeech()
  stopPlayer()
  player = new Audio(mine.value)
  void player.play().catch(() => {})
}

function playNative() {
  stopPlayer()
  void speak(props.text, false, props.voice)
}

onBeforeUnmount(() => {
  gone = true
  clearTimeout(limit)
  if (recorder && recorder.state !== 'inactive') recorder.stop()
  releaseMic()
  stopPlayer()
  dropTake()
})
</script>

<template>
  <div class="rc">
    <template v-if="state !== 'off'">
      <button
        type="button" class="rec" :class="{ on: state === 'recording' }"
        :disabled="state === 'asking'" :aria-pressed="state === 'recording'"
        @click="record"
      >
        <AppIcon name="mic" />
        <span>{{ state === 'recording' ? t('Stop recording') : state === 'ready' ? t('Record again') : t('Record') }}</span>
      </button>
      <p class="muted small hint" aria-live="polite">
        {{ state === 'recording' ? t('Recording… say it now.') : state === 'asking' ? t('Allow the microphone to record.') : state === 'ready' ? t('Now compare the two.') : t('Listen first, then record yourself.') }}
      </p>
    </template>
    <p v-else class="off" role="status">{{ problem }}</p>

    <div class="compare">
      <button v-if="mine" type="button" class="btn ghost" @click="playMine"><AppIcon name="user" /> {{ t('Play mine') }}</button>
      <button v-if="canSpeak(text, voice)" type="button" class="btn ghost" @click="playNative"><AppIcon name="speaker" /> {{ t('Play native') }}</button>
    </div>
  </div>
</template>

<style scoped>
.rc { display: flex; flex-direction: column; align-items: center; gap: 10px; width: 100% }
.rec { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-width: 200px; min-height: 64px; padding: 14px 24px; border: 0; border-radius: 22px; background: var(--accent); color: var(--accent-ink); box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.18); font: inherit; font-family: var(--f-display); font-size: 1.15rem; font-weight: 800; cursor: pointer }
.rec:hover:not(:disabled) { filter: brightness(0.96) }
.rec:disabled { opacity: 0.6; cursor: wait }
.rec .ico { width: 26px; height: 26px }
.rec.on { background: var(--bad); color: var(--bad-ink); animation: pulse 1.2s ease-in-out infinite }
.hint { text-align: center; min-height: 1.3em }
.off { text-align: center; max-width: 46ch; padding: 10px 14px; border-radius: 14px; background: var(--sunk) }
.compare { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center }
.compare .btn { display: inline-flex; align-items: center; gap: 8px }
.compare .ico { width: 20px; height: 20px }
@keyframes pulse { 50% { filter: brightness(1.15) } }
@media (prefers-reduced-motion: reduce) { .rec.on { animation: none } }
</style>
