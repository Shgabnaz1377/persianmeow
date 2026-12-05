<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { Sentence } from '@/content/types.ts'
import type { VoiceId } from '@/content/speakers.ts'
import { speak, stopSpeech } from '@/lib/speech.ts'
import { t } from '@/i18n/index.ts'
import CastFace from './CastFace.vue'
import FaText from './FaText.vue'
import RecordCompare from './RecordCompare.vue'

/**
 * "Repeat after me", the way the cast teaches a sentence in the T and G reels:
 * listen → meaning → word by word → slowly, with gaps → repeat with me → your turn (a pause) → again.
 * Play runs every step in order; a step's chip runs only that step. Each word is said in the speaker's own
 * voice (women by the female voice: every word has a female clip too), and the speaker's mouth moves.
 */
const props = defineProps<{ sentence: Sentence; name?: string; voice?: VoiceId }>()

type Step = 'listen' | 'meaning' | 'words' | 'slow' | 'with' | 'turn' | 'again'
const STEPS: Step[] = ['listen', 'meaning', 'words', 'slow', 'with', 'turn', 'again']
const label = (s: Step) => ({
  listen: t('Listen'),
  meaning: t('Meaning'),
  words: t('Word by word'),
  slow: t('Slowly'),
  with: t('Repeat with me'),
  turn: t('Your turn'),
  again: t('Again'),
})[s]
const hint = (s: Step) => ({
  listen: t('Just listen to the whole sentence.'),
  meaning: t('This is what it means.'),
  words: t('One word at a time.'),
  slow: t('Slowly, with a gap after each word: say it in the gap.'),
  with: t('Say it together with me, slowly.'),
  turn: t('Now you: say the whole sentence out loud.'),
  again: t('Once more, at normal speed. Did yours sound the same?'),
})[s]

const step = ref<Step | null>(null)
const tile = ref(-1)
const running = ref(false)
const finished = ref(false)
/** 0–1 while the learner's turn runs. */
const turnLeft = ref(0)
let run = 0

const words = computed(() => props.sentence.tiles.map((fa, i) => ({ fa, tr: props.sentence.trTiles[i] ?? '' })))
const showMeaning = computed(() => step.value !== null && step.value !== 'listen')

const wait = (ms: number, token: number) =>
  new Promise<boolean>((resolve) => setTimeout(() => resolve(token === run), ms))

async function doStep(s: Step, token: number): Promise<boolean> {
  step.value = s
  tile.value = -1
  const fa = props.sentence.fa
  switch (s) {
    case 'listen':
    case 'again':
      await speak(fa, false, props.voice)
      return wait(700, token)
    case 'meaning':
      return wait(2200, token)
    case 'words':
    case 'slow':
      for (let i = 0; i < words.value.length; i++) {
        if (token !== run) return false
        tile.value = i
        const started = Date.now()
        await speak(words.value[i].fa, s === 'slow', props.voice)
        // In the slow step the gap is as long as the word took: time to say it back.
        const gap = s === 'slow' ? Math.max(900, Date.now() - started + 300) : 350
        if (!(await wait(gap, token))) return false
      }
      tile.value = -1
      return wait(500, token)
    case 'with':
      await speak(fa, true, props.voice)
      return wait(700, token)
    case 'turn': {
      // About as long as the sentence takes to say slowly, plus a breath.
      const ms = 2000 + words.value.length * 900
      const start = Date.now()
      turnLeft.value = 1
      while (token === run && Date.now() - start < ms) {
        turnLeft.value = 1 - (Date.now() - start) / ms
        await wait(100, token)
      }
      turnLeft.value = 0
      return token === run
    }
  }
}

async function play(from: Step = 'listen', only = false) {
  const token = ++run
  stopSpeech()
  running.value = true
  finished.value = false
  const list = only ? [from] : STEPS.slice(STEPS.indexOf(from))
  for (const s of list) {
    if (!(await doStep(s, token))) return
  }
  if (token !== run) return
  running.value = false
  tile.value = -1
  if (!only) finished.value = true
}

function stop() {
  run++
  stopSpeech()
  running.value = false
  tile.value = -1
  turnLeft.value = 0
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="ram">
    <div class="who">
      <CastFace v-if="name" :name="name" :voice="voice" :talking="running && step !== 'turn' && step !== 'meaning'" :reacts="false" class="bust" />
      <div class="bubble">
        <p class="step-name">{{ step ? label(step) : t('Repeat after me') }}</p>
        <p class="muted small">{{ step ? hint(step) : t('Seven short steps, like in our videos. Press play and say it with me.') }}</p>
        <div v-if="step === 'turn'" class="turn" role="progressbar" :aria-label="t('Your turn')" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(turnLeft * 100)">
          <span :style="{ width: turnLeft * 100 + '%' }"></span>
        </div>
      </div>
    </div>

    <div class="sentence" :class="{ dim: step === 'turn' }">
      <ul class="tiles" lang="fa" dir="rtl">
        <li v-for="(w, i) in words" :key="i" :class="{ on: tile === i }">
          <button type="button" class="tile" :aria-label="w.tr" @click="speak(w.fa, false, voice)">
            <FaText :fa="w.fa" :tr="w.tr" size="sm" keep-tr />
          </button>
        </li>
      </ul>
      <p class="en" :class="{ hide: !showMeaning }">{{ sentence.en }}</p>
    </div>

    <ol class="steps" :aria-label="t('Steps')">
      <li v-for="(s, i) in STEPS" :key="s">
        <button type="button" class="chip-btn" :class="{ on: step === s, past: step && STEPS.indexOf(step) > i }" :aria-current="step === s ? 'step' : undefined" @click="play(s, true)">{{ i + 1 }}. {{ label(s) }}</button>
      </li>
    </ol>

    <div class="ctl">
      <button v-if="!running" type="button" class="btn primary" @click="play()">{{ finished ? t('Play again') : t('Play') }}</button>
      <button v-else type="button" class="btn" @click="stop">{{ t('Stop') }}</button>
    </div>

    <div v-if="finished" class="rec">
      <p class="small muted">{{ t('Want to check? Record yourself and compare.') }}</p>
      <RecordCompare :text="sentence.fa" :voice="voice" />
    </div>
  </div>
</template>

<style scoped>
.ram { display: flex; flex-direction: column; gap: 14px }
.who { display: flex; align-items: flex-end; gap: 10px; padding-inline-end: 34px }
.bust { width: 96px; flex: none }
.bubble { flex: 1; min-width: 0; background: var(--bg, var(--surface)); border: 2px solid var(--line); border-radius: 16px; padding: 10px 12px; margin-bottom: 14px }
.step-name { font-weight: 800; margin: 0 }
.bubble .small { margin: 2px 0 0 }
.turn { height: 8px; border-radius: 9px; background: var(--line); overflow: hidden; margin-top: 8px }
.turn span { display: block; height: 100%; background: var(--accent); transition: width 0.1s linear }
.sentence { display: flex; flex-direction: column; gap: 8px; transition: opacity 0.3s }
.sentence.dim { opacity: 0.25 }
.tiles { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; justify-content: center }
.tile { border: 2px solid var(--line); background: var(--surface); color: var(--ink); border-radius: 12px; padding: 6px 10px; cursor: pointer; font: inherit }
.tiles li.on .tile { border-color: var(--accent); background: var(--lapis-soft); transform: translateY(-2px); transition: transform 0.15s }
.en { text-align: center; margin: 0; font-weight: 600; transition: opacity 0.3s }
.en.hide { opacity: 0 }
.steps { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; justify-content: center }
.steps .chip-btn { font-size: 0.8rem }
.steps .chip-btn.past { opacity: 0.7 }
.ctl { display: flex; justify-content: center }
.ctl .btn { min-width: 160px }
.rec { display: flex; flex-direction: column; gap: 6px; align-items: center; border-top: 1px solid var(--line); padding-top: 12px }
@media (prefers-reduced-motion: reduce) {
  .tiles li.on .tile { transform: none }
}
</style>
