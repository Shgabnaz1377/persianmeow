<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { unitById } from '@/content/course.ts'
import { dialogueVoices } from '@/content/speakers.ts'
import { castMember } from '@/content/cast.ts'
import { hasVoice, speak, stopSpeech } from '@/lib/speech.ts'
import { SHADOW_RATE, canShadow } from '@/lib/shadow.ts'
import { provideFaLevel } from '@/lib/vowelMarks.ts'
import AppIcon from '@/components/AppIcon.vue'
import CastFace from '@/components/CastFace.vue'
import FaText from '@/components/FaText.vue'
import { t, tn } from '@/i18n/index.ts'
import { APP } from '@/app.ts'

/**
 * Shadowing (B1–B2): the unit's dialogue at natural speed (1.1×, no slow button), each line lit up as it plays.
 * First listen through, then shadow: read along and speak with the voices, at the same time. No grading.
 */
const props = defineProps<{ id: string }>()
// Bego Ciao's lines are Italian with a Persian-script pronunciation guide.
const trLabel = APP.target === 'it' ? t('Pronunciation') : t('Finglish')
const unit = computed(() => unitById.get(props.id))
provideFaLevel(computed(() => unit.value?.level))
const ok = computed(() => !!unit.value && canShadow(unit.value))
const lines = computed(() => unit.value?.dialogue ?? [])
const voices = computed(() => (unit.value ? dialogueVoices(unit.value) : new Map()))

type Mode = 'listen' | 'shadow'
const mode = ref<Mode | null>(null)
const current = ref(-1)
const countdown = ref(0)
const rounds = ref(0)
const showTr = ref(true)
const showEn = ref(false)
let stop = false

const lineEls = ref<HTMLElement[]>([])
function focusLine(i: number) {
  void nextTick(() => lineEls.value[i]?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }))
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

async function run(m: Mode) {
  if (mode.value) { halt(); return }
  mode.value = m
  stop = false
  if (m === 'shadow') {
    for (let n = 3; n > 0 && !stop; n--) { countdown.value = n; await sleep(700) }
    countdown.value = 0
  }
  for (let i = 0; i < lines.value.length && !stop; i++) {
    const l = lines.value[i]
    current.value = i
    focusLine(i)
    await speak(l.fa, SHADOW_RATE, voices.value.get(l.who))
    // A breath between lines, as in a real conversation.
    if (!stop) await sleep(250)
  }
  if (!stop && m === 'shadow') rounds.value++
  mode.value = null
  current.value = -1
}

/** Tap a line to hear it alone, at the same speed. */
function playLine(i: number) {
  if (mode.value) return
  current.value = i
  const l = lines.value[i]
  void speak(l.fa, SHADOW_RATE, voices.value.get(l.who)).then(() => { if (!mode.value && current.value === i) current.value = -1 })
}

function halt() {
  stop = true
  stopSpeech()
  mode.value = null
  current.value = -1
  countdown.value = 0
}
onBeforeUnmount(halt)
</script>

<template>
  <main v-if="unit" class="wrap page shadow">
    <RouterLink :to="{ name: 'unit', params: { id: unit.id } }" class="back"><AppIcon name="arrow" /> {{ unit.title }}</RouterLink>
    <h1>{{ t('Shadowing') }}</h1>
    <template v-if="ok">
      <p class="muted small">{{ t('Hear the conversation at natural speed, then speak along with it: same words, same time, same melody. Nothing is graded.') }}</p>
      <div v-if="hasVoice()" class="tools">
        <button type="button" class="btn sm" :class="mode === 'listen' ? 'primary' : 'ghost'" :disabled="!!mode && mode !== 'listen'" @click="run('listen')">
          <AppIcon name="speaker" /> {{ mode === 'listen' ? t('Stop') : t('1. Listen') }}
        </button>
        <button type="button" class="btn sm" :class="mode === 'shadow' ? 'primary' : 'ghost'" :disabled="!!mode && mode !== 'shadow'" @click="run('shadow')">
          <AppIcon name="mic" /> {{ mode === 'shadow' ? t('Stop') : t('2. Speak along') }}
        </button>
      </div>
      <p v-else class="tip">{{ t('Shadowing needs audio, and this device cannot play it.') }}</p>
      <div class="toggles" role="group" :aria-label="t('Show')">
        <label class="check"><input v-model="showTr" type="checkbox" /> {{ trLabel }}</label>
        <label class="check"><input v-model="showEn" type="checkbox" /> {{ t('Show English') }}</label>
      </div>
      <p v-if="countdown" class="count" role="status">{{ t('Get ready: {n}', { n: countdown }) }}</p>
      <p v-else-if="mode === 'shadow'" class="count small" role="status">{{ t('Speak with them now, at the same time.') }}</p>
      <p v-if="rounds" class="small muted" role="status">{{ tn(rounds, 'You shadowed it {n} time.', 'You shadowed it {n} times.') }}</p>
      <ol class="lines">
        <li
          v-for="(l, i) in lines" :key="i" :ref="(el) => { if (el) lineEls[i] = el as HTMLElement }"
          :class="{ now: current === i }" :aria-current="current === i ? 'step' : undefined"
        >
          <button type="button" class="line" :disabled="!!mode" :aria-label="t('Play {who}’s line', { who: l.who })" @click="playLine(i)">
            <CastFace v-if="castMember(l.who)" :name="l.who" kind="avatar" :text="l.fa" :voice="voices.get(l.who)" />
            <span class="who">{{ l.who }}</span>
          </button>
          <div class="t">
            <FaText :fa="l.fa" :tr="l.tr" size="sm" :hide-tr="!showTr" keep-fa />
            <span v-if="showEn" class="en">{{ l.en }}</span>
          </div>
        </li>
      </ol>
    </template>
    <p v-else class="muted">{{ t('Shadowing is for the B1 and B2 dialogues.') }}</p>
  </main>
  <main v-else class="wrap page">
    <h1>{{ t('Unit not found') }}</h1>
    <RouterLink to="/">{{ t('Back to the course') }}</RouterLink>
  </main>
</template>

<style scoped>
.shadow { gap: 12px; padding-top: 12px; padding-bottom: calc(var(--tab-h) + 16px) }
.back { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); text-decoration: none; font-weight: 500; font-size: 0.92rem }
h1 { font-size: 1.5rem; font-weight: 800 }
.tools, .toggles { display: flex; gap: 10px; align-items: center; flex-wrap: wrap }
.tools .ico { width: 18px; height: 18px }
.check { display: inline-flex; gap: 8px; align-items: center; font-size: 0.92rem; cursor: pointer }
.check input { accent-color: var(--accent); width: 17px; height: 17px }
.count { margin: 0; font-weight: 800; color: var(--accent); font-size: 1.2rem }
.count.small { font-size: 0.95rem }
.lines { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px }
.lines li { display: flex; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 16px; background: var(--sunk); border: 2px solid transparent; transition: border-color 0.15s }
.lines li.now { border-color: var(--saffron-bright); background: var(--saffron-soft) }
.line { display: flex; flex-direction: column; align-items: center; gap: 2px; border: 0; background: none; padding: 0; font: inherit; cursor: pointer; flex: none; width: 56px; color: var(--muted) }
.line:disabled { cursor: default }
.who { font-size: 0.72rem; font-weight: 700 }
.t { display: flex; flex-direction: column; min-width: 0; flex: 1 }
.en { font-size: 0.85rem; color: var(--muted) }
@media (prefers-reduced-motion: reduce) { .lines li { transition: none } }
</style>
