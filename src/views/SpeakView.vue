<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ALL_UNITS, ALL_WORDS, LEVELS } from '@/content/course.ts'
import type { Phrase } from '@/content/types.ts'
import { P, addXp, bumpQuest } from '@/lib/store.ts'
import { shuffle } from '@/lib/random.ts'
import { hasClip, speak, stopSpeech } from '@/lib/speech.ts'
import { mascotSound } from '@/lib/sfx.ts'
import { t } from '@/i18n/index.ts'
import AppIcon from '@/components/AppIcon.vue'
import FaText from '@/components/FaText.vue'
import AppMascot from '@/components/AppMascot.vue'
import RecordCompare from '@/components/RecordCompare.vue'
import SpeakButton from '@/components/SpeakButton.vue'

/** Speaking practice: hear a phrase, record yourself, play both back and compare. */
const ROUNDS = 8
const router = useRouter()

// Words and sentences the learner has met; else the first A1 words.
function pool(): Phrase[] {
  const words = ALL_WORDS.filter((w) => P.cards[w.key]).map((w) => w.word)
  const sentences = ALL_UNITS.filter((u) => P.done[`${u.id}/sentences`]).flatMap((u) => u.sentences)
  const met = [...words, ...sentences]
  if (met.length >= ROUNDS) return met
  const a1 = LEVELS[0].units.slice(0, 3)
  return ALL_WORDS.filter((w) => a1.includes(w.unit)).map((w) => w.word)
}
function choose(): Phrase[] {
  const all = shuffle(pool())
  // Prefer phrases with a recorded clip, so there is a native voice to compare with.
  const voiced = all.filter((p) => hasClip(p.fa))
  return (voiced.length >= ROUNDS ? voiced : all).slice(0, ROUNDS)
}
const phrases = choose()

const round = ref(0)
const recorded = ref(0)
const phase = ref<'ready' | 'run' | 'done'>('ready')
const phrase = computed(() => phrases[round.value])
let tookThis = false

function startRound() {
  tookThis = false
  phase.value = 'run'
  if (phrase.value) void speak(phrase.value.fa)
  else finish()
}

function onRecorded() {
  if (!tookThis) recorded.value++
  tookThis = true
}

function next() {
  stopSpeech()
  round.value++
  if (round.value >= phrases.length) finish()
  else startRound()
}

function finish() {
  phase.value = 'done'
  mascotSound('happy')
  bumpQuest('spoke')
  addXp(Math.max(2, Math.min(phrases.length, recorded.value)))
}

onBeforeUnmount(stopSpeech)
</script>

<template>
  <main class="wrap page speak">
    <header class="s-head">
      <RouterLink :to="{ name: 'practice' }" class="back"><AppIcon name="arrow" /> {{ t('Practice') }}</RouterLink>
    </header>

    <section v-if="phase === 'ready'" class="card intro">
      <AppMascot mood="wave" :size="130" />
      <h1>{{ t('Speaking practice') }}</h1>
      <p class="muted">{{ t('Listen to the phrase, record yourself saying it, then play both and compare. {n} phrases.', { n: phrases.length }) }}</p>
      <p class="muted small">{{ t('Your recordings stay on this device and are never sent anywhere.') }}</p>
      <button type="button" class="btn primary" @click="round = 0; startRound()">{{ t('Start') }}</button>
    </section>

    <section v-else-if="phase === 'run' && phrase" class="stage">
      <p class="count muted small">{{ t('{n} of {total}', { n: round + 1, total: phrases.length }) }}</p>
      <div class="phrase card">
        <FaText :fa="phrase.fa" :tr="phrase.tr" size="xl" keep-tr />
        <p class="en">{{ phrase.en }}</p>
        <div class="listen">
          <SpeakButton :text="phrase.fa" />
          <SpeakButton :text="phrase.fa" slow />
        </div>
      </div>
      <RecordCompare :key="round" :text="phrase.fa" @recorded="onRecorded" />
      <button type="button" class="btn primary next" @click="next">{{ round + 1 >= phrases.length ? t('Finish') : t('Next') }}</button>
    </section>

    <section v-else class="card intro">
      <AppMascot mood="cheer" :size="140" />
      <h1>{{ t('Well spoken!') }}</h1>
      <p class="muted">{{ t('You practised {n} phrases out loud. Saying it is how it sticks.', { n: phrases.length }) }}</p>
      <div class="row">
        <button type="button" class="btn primary" @click="router.go(0)">{{ t('Practise again') }}</button>
        <RouterLink class="btn ghost" :to="{ name: 'practice' }">{{ t('Back to practice') }}</RouterLink>
      </div>
    </section>
  </main>
</template>

<style scoped>
.speak { align-items: stretch }
.s-head { display: flex; align-items: center }
.back { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); text-decoration: none; font-weight: 500 }
.intro { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; padding: 28px 18px }
.intro h1 { font-size: 1.8rem; font-weight: 800 }
.intro p { max-width: 46ch }
.row { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center }
.stage { display: flex; flex-direction: column; align-items: center; gap: 16px }
.count { align-self: flex-start }
.phrase { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 22px 16px; text-align: center }
.en { font-weight: 600 }
.listen { display: flex; gap: 10px }
.next { min-width: 160px }
</style>
