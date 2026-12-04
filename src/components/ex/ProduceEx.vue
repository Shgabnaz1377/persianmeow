<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Heard, ProduceEx } from '@/lib/exercises.ts'
import { speak, stopSpeech } from '@/lib/speech.ts'
import { hearOnce, stopHearing } from '@/lib/recognize.ts'
import { paused } from '@/lib/store.ts'
import { APP } from '@/app.ts'
import AppIcon from '../AppIcon.vue'
import CastSays from '../CastSays.vue'
import FaText from '../FaText.vue'
import SpeakButton from '../SpeakButton.vue'
import { t } from '@/i18n/index.ts'

/**
 * Produce a sentence from its meaning: role-play turns, typed translation, the speaking part of a level test.
 * The other speaker's lines (role-play) play first; the learner then says the line into the microphone, where
 * speech recognition works, or types it in script or Finglish (always possible). LessonView grades it.
 */
const props = defineProps<{ ex: ProduceEx; locked: boolean }>()
const answer = defineModel<string | Heard | null>({ default: null })
const input = ref<HTMLTextAreaElement | null>(null)
const listening = ref(false)
const problem = ref('')
/** The line of `before` playing now (-1: none). */
const playing = ref(-1)
let alive = true

const canMic = computed(() => props.ex.speech && !paused('speak'))
const typed = computed(() => (typeof answer.value === 'string' ? answer.value : ''))
const heard = computed(() => (answer.value && typeof answer.value === 'object' ? answer.value.heard.split('\n')[0] : ''))

async function playBefore() {
  for (let i = 0; i < (props.ex.before?.length ?? 0) && alive; i++) {
    const l = props.ex.before![i]
    playing.value = i
    await speak(l.fa, false, l.voice)
  }
  playing.value = -1
}

onMounted(() => {
  if (props.ex.before?.length && !paused('listen')) void playBefore()
  // On a phone the keyboard would cover the conversation: focus only where there is a real keyboard.
  if (!window.matchMedia?.('(pointer: coarse)').matches) input.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => { alive = false; stopHearing() })

async function listen() {
  if (props.locked || listening.value) return
  alive = false
  stopSpeech()
  problem.value = ''
  listening.value = true
  const r = await hearOnce(APP.ttsLang)
  listening.value = false
  if (r.ok) answer.value = { heard: r.heard }
  else problem.value = r.error === 'not-allowed' || r.error === 'service-not-allowed'
    ? t('Allow the microphone to record.')
    : r.error === 'no-speech' ? t('I did not hear anything. Tap the microphone and try again.') : t('Speech checking is not working right now. Type your answer instead.')
}
</script>

<template>
  <ol v-if="ex.before?.length" class="before" :aria-label="t('The conversation so far')">
    <li v-for="(l, i) in ex.before" :key="i" :class="{ now: playing === i }">
      <CastSays v-if="l.speaker" :name="l.speaker" :text="l.fa" :voice="l.voice" size="sm">
        <SpeakButton :text="l.fa" :voice="l.voice" />
        <span class="t">
          <FaText :fa="l.fa" :tr="l.tr" size="sm" :hide-tr="ex.prompt.hideTr" keep-fa />
          <span class="en">{{ l.en }}</span>
        </span>
      </CastSays>
      <div v-else class="line">
        <span class="who chip lapis">{{ l.who }}</span>
        <span class="row">
          <SpeakButton :text="l.fa" :voice="l.voice" />
          <span class="t">
            <FaText :fa="l.fa" :tr="l.tr" size="sm" :hide-tr="ex.prompt.hideTr" keep-fa />
            <span class="en">{{ l.en }}</span>
          </span>
        </span>
      </div>
    </li>
  </ol>
  <div class="cue">
    <span v-if="ex.role" class="chip saffron you">{{ t('You are {who}', { who: ex.role }) }}</span>
    <span v-if="ex.prompt.emoji" class="pic" aria-hidden="true">{{ ex.prompt.emoji }}</span>
    <p class="say">“{{ ex.prompt.en }}”</p>
  </div>
  <div v-if="canMic" class="mic-row">
    <button type="button" class="mic" :class="{ on: listening }" :disabled="locked" :aria-pressed="listening" @click="listen">
      <AppIcon name="mic" />
      <span>{{ listening ? t('Listening…') : heard ? t('Try again') : t('Tap and speak') }}</span>
    </button>
    <p v-if="heard" class="heard">{{ t('Heard:') }} <bdi :lang="APP.target" :dir="APP.targetDir">{{ heard }}</bdi></p>
    <p v-if="problem" class="small muted" role="status">{{ problem }}</p>
    <p class="small muted mic-note">{{ t('Your browser turns your voice into text. In Chrome and Edge the recording is sent to Google or Microsoft to do it.') }}</p>
    <span class="or small muted">{{ t('or type it') }}</span>
  </div>
  <label class="sr-only" for="type-answer">{{ t('Your answer, in Persian script or Finglish') }}</label>
  <textarea
    id="type-answer"
    ref="input"
    class="type-in"
    :class="{ word: ex.word }"
    :rows="ex.word ? 1 : 2"
    dir="auto"
    :lang="APP.target"
    :placeholder="t('Type it in Persian or Finglish')"
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    :readonly="locked"
    :value="typed"
    @input="answer = ($event.target as HTMLTextAreaElement).value || null"
  ></textarea>
</template>

<style scoped>
.before { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px }
.before :deep(.says .bubble) { margin-bottom: 10px }
.line { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; background: var(--sunk); border-radius: 16px; padding: 8px 12px; border: 2px solid transparent }
.now .line, .now :deep(.bubble) { border-color: var(--saffron-bright) }
.row { display: flex; gap: 10px; align-items: center }
.t { display: flex; flex-direction: column; min-width: 0 }
.t .en { font-size: 0.85rem; color: var(--muted) }
.before :deep(.spk) { width: 36px; height: 36px; border-radius: 10px }
.cue { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px; background: var(--surface); border: 1px solid var(--line); border-radius: 20px; text-align: center }
.say { font-size: 1.2rem; font-weight: 700; margin: 0 }
.pic { font-size: 3.6rem; line-height: 1 }
.mic-row { display: flex; flex-direction: column; align-items: center; gap: 8px }
.mic { display: inline-flex; align-items: center; gap: 10px; padding: 12px 24px; border-radius: 999px; border: 2px solid var(--accent); background: var(--accent-soft); color: var(--accent); font: inherit; font-weight: 700; cursor: pointer }
.mic .ico { width: 22px; height: 22px }
.mic.on { background: var(--accent); color: var(--accent-ink); animation: pulse 1.2s ease-in-out infinite }
.mic:disabled { cursor: default; opacity: 0.7 }
.heard { font-size: 1.05rem; margin: 0 }
.heard bdi { font-size: 1.2rem; font-weight: 600 }
.type-in { width: 100%; font-size: 1.15rem; padding: 14px 16px; border-radius: 16px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); min-height: 88px; resize: vertical }
.type-in.word { min-height: 0 }
.type-in:focus { border-color: var(--lapis); outline: none }
@keyframes pulse { 50% { box-shadow: 0 0 0 8px color-mix(in srgb, var(--accent) 25%, transparent) } }
@media (prefers-reduced-motion: reduce) { .mic.on { animation: none } }
.mic-note { max-width: 34ch; text-align: center; margin: 0; font-size: 0.75rem }
</style>
