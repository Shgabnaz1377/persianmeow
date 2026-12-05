<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { Level } from '@/content/types.ts'
import { LEVELS, wordByKey } from '@/content/course.ts'
import {
  MAX_MANY, NAME_MAX, SLOTS, buildLines, gradeHeardLine, gradeTypedLine, lineOpen, meaningOf, type Line, type Option, type Slot,
} from '@/lib/aboutMe.ts'
import { P, addXp, bumpQuest, levelUnlocked, paused } from '@/lib/store.ts'
import { hasClip, speak, stopSpeech } from '@/lib/speech.ts'
import { canRecognize, hearOnce, stopHearing } from '@/lib/recognize.ts'
import { mascotSound } from '@/lib/sfx.ts'
import { APP } from '@/app.ts'
import { lang, t, tn } from '@/i18n/index.ts'
import AppIcon from '@/components/AppIcon.vue'
import FaText from '@/components/FaText.vue'
import RecordCompare from '@/components/RecordCompare.vue'

/**
 * Talk about yourself: choose what is true for you, read your own paragraph in written and spoken Persian
 * (PersianMeow) or in Italian with its pronunciation in Persian letters (Bego Ciao), then practise it line by
 * line (lib/aboutMe.ts builds the sentences).
 */
/** Persian has a spoken form next to the written one; Italian is said as written. */
const spokenForm = APP.target === 'fa'

/** The highest level open to the learner: later sentences unlock with it. */
const reached = computed<Level>(() => {
  let r: Level = 'A1'
  for (const lv of LEVELS) if (levelUnlocked(lv.level)) r = lv.level
  return r
})

type Tab = 'choose' | 'read' | 'practise'
const TABS: Tab[] = ['choose', 'read', 'practise']
const tab = ref<Tab>(P.me.at ? 'read' : 'choose')
const tabLabel = (x: Tab) => (x === 'choose' ? t('Choose') : x === 'read' ? t('Your paragraph') : t('Practise'))
function onTabKey(e: KeyboardEvent) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  const i = TABS.indexOf(tab.value)
  tab.value = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]
  document.getElementById(`me-tab-${tab.value}`)?.focus()
}

/* ---------- Choosing ---------- */

const SLOT_LABEL: Record<string, () => string> = {
  gender: () => t('You are (Italian words change with it)'),
  from: () => t('Where are you from?'),
  live: () => t('Where do you live?'),
  job: () => t('What do you do?'),
  married: () => t('Are you married?'),
  kids: () => t('Children'),
  brothers: () => t('Brothers'),
  sisters: () => t('Sisters'),
  languages: () => t('Languages you speak (up to 2)'),
  hobbies: () => t('What you like (up to 2)'),
  yesterday: () => t('What you did yesterday (up to 2)'),
  weekend: () => t('Plans for the weekend (up to 2)'),
  why: () => t('Why you are learning Persian'),
  opinion: () => t('An opinion'),
  ifCond: () => t('If…'),
  ifResult: () => t('…you would'),
}
const LEVEL_NOTE: Partial<Record<Level, () => string>> = {
  A1: () => t('Who you are, your family and what you like.'),
  A2: () => t('The past and your plans.'),
  B1: () => t('Reasons with chon, and an opinion.'),
  B2: () => t('An agar… sentence: what you would do if…'),
}
const groups = computed(() => LEVELS.filter((lv) => LEVEL_NOTE[lv.level]).map((lv) => ({ level: lv.level, open: lineOpen(lv.level, reached.value), slots: SLOTS.filter((s) => s.level === lv.level) })))
const optionLabel = (s: Slot, op: Option) => (s.kind === 'count' ? op.id : `${lang() === 'it' ? op.it : op.en} · ${op.fa}`)

function touch() { P.me.at = Date.now() }
function setOne(slot: string, value: string) {
  if (value) P.me.picks[slot] = [value]
  else delete P.me.picks[slot]
  touch()
}
function toggleMany(slot: string, id: string) {
  const now = P.me.picks[slot] ?? []
  const next = now.includes(id) ? now.filter((x) => x !== id) : now.length < MAX_MANY ? [...now, id] : now
  if (next.length) P.me.picks[slot] = next
  else delete P.me.picks[slot]
  touch()
}
function setName(field: 'name' | 'nameFa', value: string) {
  P.me[field] = value.slice(0, NAME_MAX)
  touch()
}

/* ---------- Reading ---------- */

const lines = computed(() => buildLines(P.me))
const open = computed(() => lines.value.filter((l) => lineOpen(l.level, reached.value)))
const lockedCount = computed(() => lines.value.length - open.value.length)
type Form = 'fa' | 'spoken' | 'tr' | 'meaning'
const form = ref<Form>('fa')
const FORMS: { id: Form; label: () => string }[] = [
  { id: 'fa', label: () => t('Written') },
  { id: 'spoken', label: () => t('Spoken') },
  { id: 'tr', label: () => t('Finglish') },
  { id: 'meaning', label: () => t('Meaning') },
].filter((f) => spokenForm || f.id !== 'spoken') as { id: Form; label: () => string }[]
const paragraph = computed(() => open.value.map((l) => (form.value === 'fa' ? l.fa : form.value === 'spoken' ? l.sfa : form.value === 'tr' ? (spokenForm ? `${l.tr} / ${l.str}` : l.tr) : meaningOf(l, lang()))).join(' '))
/** The paragraph in the language being learned (not its pronunciation or meaning). */
const targetForm = computed(() => form.value === 'fa' || form.value === 'spoken')
/** Persian runs right to left: the target text in PersianMeow; the pronunciation and meaning in Bego Ciao. */
const rtl = computed(() => (APP.targetDir === 'rtl' ? targetForm.value : !targetForm.value))

/** The course words in a line, each with its own recording (the whole line usually has none). */
function wordsOf(l: Line) {
  return [...new Set(l.keys)].map((k) => wordByKey.get(k)).filter((w) => !!w).map((w) => ({ key: w.key, fa: w.word.fa, tr: w.word.tr, en: w.word.en, clip: hasClip(w.word.fa) }))
}
/** A recording of the whole line exists only when it is word for word a course sentence. */
const lineClip = (l: Line) => (hasClip(l.sfa) ? l.sfa : hasClip(l.fa) ? l.fa : '')

/* ---------- Practising ---------- */

type Stage = 'read' | 'say' | 'checked'
const step = ref(0)
const stage = ref<Stage>('read')
const typed = ref('')
const heard = ref('')
const result = ref<boolean | null>(null)
const listening = ref(false)
const problem = ref('')
const right = ref(0)
const finished = ref(false)
let rewarded = false
const current = computed(() => open.value[step.value])
const canHear = computed(() => canRecognize() && !paused('speak'))

function startPractice() {
  step.value = 0
  right.value = 0
  finished.value = false
  resetLine()
  tab.value = 'practise'
}
function resetLine() {
  stage.value = 'read'
  typed.value = ''
  heard.value = ''
  result.value = null
  problem.value = ''
}
function checkTyped() {
  if (!current.value || !typed.value.trim()) return
  settle(gradeTypedLine(typed.value, current.value))
}
async function listen() {
  if (!current.value || listening.value) return
  stopSpeech()
  problem.value = ''
  listening.value = true
  const r = await hearOnce(APP.ttsLang)
  listening.value = false
  if (r.ok) {
    heard.value = r.heard
    settle(gradeHeardLine(r.heard, current.value))
  } else {
    problem.value = r.error === 'not-allowed' || r.error === 'service-not-allowed'
      ? t('Allow the microphone to record.')
      : r.error === 'no-speech' ? t('I did not hear anything. Tap the microphone and try again.') : t('Speech checking is not working right now.')
  }
}
function settle(ok: boolean) {
  result.value = ok
  if (ok) right.value++
  stage.value = 'checked'
  mascotSound(ok ? 'happy' : 'sad')
}
function showAnswer() {
  result.value = null
  stage.value = 'checked'
}
function next() {
  stopSpeech()
  stopHearing()
  if (step.value + 1 >= open.value.length) {
    finished.value = true
    if (!rewarded) {
      rewarded = true
      bumpQuest('spoke')
      addXp(Math.max(2, Math.min(10, right.value + 2)))
    }
    return
  }
  step.value++
  resetLine()
}
const firstHeard = computed(() => heard.value.split('\n')[0])

onBeforeUnmount(() => { stopSpeech(); stopHearing() })
</script>

<template>
  <main class="wrap page me">
    <header class="m-head">
      <RouterLink :to="{ name: 'practice' }" class="back"><AppIcon name="arrow" /> {{ t('Practice') }}</RouterLink>
    </header>
    <h1>{{ t('Talk about yourself') }}</h1>

    <p class="muted small intro">{{ t('Choose what is true for you and get your own paragraph in Persian, written and spoken. More sentences open as you reach new levels.') }}</p>

    <div class="tabs" role="tablist" :aria-label="t('Talk about yourself')">
      <button
        v-for="x in TABS" :id="`me-tab-${x}`" :key="x" type="button" role="tab" class="tab" :aria-selected="tab === x"
        :aria-controls="`me-panel-${x}`" :tabindex="tab === x ? 0 : -1" @click="x === 'practise' && tab !== 'practise' ? startPractice() : (tab = x)" @keydown="onTabKey"
      >
        {{ tabLabel(x) }}
      </button>
    </div>

    <!-- Choose -->
    <section v-show="tab === 'choose'" id="me-panel-choose" class="panel" role="tabpanel" aria-labelledby="me-tab-choose">
      <div v-for="g in groups" :key="g.level" class="card group" :class="{ locked: !g.open }">
        <h2 class="g-title"><span class="lv">{{ g.level }}</span> {{ LEVEL_NOTE[g.level]?.() }}</h2>
        <p v-if="!g.open" class="muted small lock-note"><AppIcon name="lock" /> {{ t('Opens when you reach {level}.', { level: g.level }) }}</p>
        <template v-else>
          <template v-if="g.level === 'A1'">
            <label class="field">
              <span class="f-label">{{ t('Your name') }}</span>
              <input :value="P.me.name" :maxlength="NAME_MAX" autocomplete="given-name" @input="setName('name', ($event.target as HTMLInputElement).value)" />
            </label>
            <label class="field">
              <span class="f-label">{{ t('Your name in Persian letters (optional)') }}</span>
              <input :value="P.me.nameFa" :maxlength="NAME_MAX" lang="fa" dir="rtl" @input="setName('nameFa', ($event.target as HTMLInputElement).value)" />
            </label>
          </template>
          <template v-for="s in g.slots" :key="s.id">
            <fieldset v-if="s.kind === 'many'" class="field">
              <legend class="f-label">{{ SLOT_LABEL[s.id]() }}</legend>
              <div class="chips">
                <button
                  v-for="op in s.options" :key="op.id" type="button" class="chip-btn"
                  :class="{ on: P.me.picks[s.id]?.includes(op.id) }" :aria-pressed="!!P.me.picks[s.id]?.includes(op.id)"
                  :disabled="!P.me.picks[s.id]?.includes(op.id) && (P.me.picks[s.id]?.length ?? 0) >= MAX_MANY"
                  @click="toggleMany(s.id, op.id)"
                >
                  {{ lang() === 'it' ? op.it : op.en }}
                </button>
              </div>
            </fieldset>
            <label v-else class="field" :class="{ count: s.kind === 'count' }">
              <span class="f-label">{{ SLOT_LABEL[s.id]() }}</span>
              <select :value="P.me.picks[s.id]?.[0] ?? ''" @change="setOne(s.id, ($event.target as HTMLSelectElement).value)">
                <option value="">{{ t('Not saying') }}</option>
                <option v-for="op in s.options" :key="op.id" :value="op.id">{{ optionLabel(s, op) }}</option>
              </select>
            </label>
          </template>
        </template>
      </div>
      <button type="button" class="btn primary" :disabled="!open.length" @click="tab = 'read'">{{ t('See your paragraph') }}</button>
    </section>

    <!-- Your paragraph -->
    <section v-show="tab === 'read'" id="me-panel-read" class="panel" role="tabpanel" aria-labelledby="me-tab-read">
      <p v-if="!open.length" class="card muted">{{ t('Choose a few things about yourself first.') }}</p>
      <template v-else>
        <div class="forms" role="radiogroup" :aria-label="t('Show the paragraph as')">
          <button v-for="f in FORMS" :key="f.id" type="button" role="radio" class="chip-btn" :class="{ on: form === f.id }" :aria-checked="form === f.id" @click="form = f.id">{{ f.label() }}</button>
        </div>
        <p class="card whole" :lang="targetForm ? APP.target : rtl ? 'fa' : undefined" :dir="rtl ? 'rtl' : 'ltr'" :class="{ fa: rtl }">{{ paragraph }}</p>
        <p class="muted small">{{ t('Each sentence is built from your choices, so only its words have recordings: tap a word to hear it.') }}</p>
        <ol class="lines">
          <li v-for="l in open" :key="l.id" class="card line">
            <FaText :fa="l.fa" :tr="l.tr" size="md" />
            <p v-if="spokenForm" class="spoken small"><span class="muted">{{ t('Spoken:') }}</span> <bdi lang="fa" dir="rtl" class="s-fa">{{ l.sfa }}</bdi> <span class="muted">({{ l.str }})</span></p>
            <p class="mean">{{ meaningOf(l, lang()) }}</p>
            <div class="words">
              <button
                v-for="w in wordsOf(l)" :key="w.key" type="button" class="word" :disabled="!w.clip"
                :aria-label="t('Play {word}', { word: w.tr }) + ', ' + w.en" @click="speak(w.fa)"
              >
                <bdi :lang="APP.target" :dir="APP.targetDir">{{ w.fa }}</bdi> <span class="w-tr">{{ w.tr }}</span><AppIcon v-if="w.clip" name="speaker" />
              </button>
              <button v-if="lineClip(l)" type="button" class="word whole-clip" @click="speak(lineClip(l))"><AppIcon name="speaker" /> {{ t('Whole sentence') }}</button>
            </div>
          </li>
        </ol>
        <p v-if="lockedCount" class="muted small"><AppIcon name="lock" /> {{ tn(lockedCount, '{n} more sentence opens at a higher level.', '{n} more sentences open at a higher level.') }}</p>
        <button type="button" class="btn primary" @click="startPractice">{{ t('Practise saying it') }}</button>
      </template>
    </section>

    <!-- Practise -->
    <section v-show="tab === 'practise'" id="me-panel-practise" class="panel" role="tabpanel" aria-labelledby="me-tab-practise">
      <p v-if="!open.length" class="card muted">{{ t('Choose a few things about yourself first.') }}</p>
      <div v-else-if="finished" class="card done">
        <h2>{{ t('Well spoken!') }}</h2>
        <p class="muted">{{ t('You said {n} of {total} sentences about yourself. Say the whole paragraph once a day and it becomes yours.', { n: right, total: open.length }) }}</p>
        <div class="row">
          <button type="button" class="btn primary" @click="startPractice">{{ t('Practise again') }}</button>
          <RouterLink class="btn ghost" :to="{ name: 'practice' }">{{ t('Back to practice') }}</RouterLink>
        </div>
      </div>
      <div v-else-if="current" class="stage">
        <p class="count muted small">{{ t('{n} of {total}', { n: step + 1, total: open.length }) }}</p>
        <div class="card prompt">
          <p class="mean big">{{ meaningOf(current, lang()) }}</p>
          <template v-if="stage !== 'say'">
            <FaText :fa="current.fa" :tr="current.tr" size="lg" keep-tr />
            <p v-if="spokenForm" class="spoken"><span class="muted small">{{ t('Spoken:') }}</span> <bdi lang="fa" dir="rtl" class="s-fa">{{ current.sfa }}</bdi> <span class="muted small">({{ current.str }})</span></p>
            <div class="words">
              <button v-for="w in wordsOf(current)" :key="w.key" type="button" class="word" :disabled="!w.clip" :aria-label="t('Play {word}', { word: w.tr }) + ', ' + w.en" @click="speak(w.fa)">
                <bdi :lang="APP.target" :dir="APP.targetDir">{{ w.fa }}</bdi><AppIcon v-if="w.clip" name="speaker" />
              </button>
            </div>
          </template>
          <p v-else class="muted small">{{ t('Now say it in Persian, without looking.') }}</p>
        </div>

        <button v-if="stage === 'read'" type="button" class="btn primary" @click="stage = 'say'">{{ t('Hide it and say it') }}</button>

        <template v-else-if="stage === 'say'">
          <button v-if="canHear" type="button" class="mic" :class="{ on: listening }" :aria-pressed="listening" @click="listen">
            <AppIcon name="mic" /><span>{{ listening ? t('Listening…') : t('Tap and speak') }}</span>
          </button>
          <p v-if="problem" class="small muted" role="status">{{ problem }}</p>
          <form class="typed" @submit.prevent="checkTyped">
            <label for="me-typed" class="small muted">{{ canHear ? t('Or type it, in Persian or Finglish:') : t('Type it, in Persian or Finglish:') }}</label>
            <span class="inline">
              <input id="me-typed" v-model="typed" autocomplete="off" autocapitalize="off" spellcheck="false" />
              <button type="submit" class="btn primary sm" :disabled="!typed.trim()">{{ t('Check') }}</button>
            </span>
          </form>
          <button type="button" class="linkish small" @click="showAnswer">{{ t('Show me') }}</button>
        </template>

        <template v-else>
          <p v-if="result !== null" class="verdict" :class="result ? 'ok' : 'bad'" role="status">{{ result ? t('Yes, that’s it!') : t('Not quite. Compare with the sentence above.') }}</p>
          <p v-if="firstHeard" class="small">{{ t('Heard:') }} <bdi :lang="APP.target" :dir="APP.targetDir">{{ firstHeard }}</bdi></p>
          <RecordCompare :key="step" :text="lineClip(current)" />
          <p v-if="!lineClip(current)" class="muted small center">{{ t('There is no recording of this whole sentence: play its words above, then listen to your own take.') }}</p>
          <button type="button" class="btn primary next" @click="next">{{ step + 1 >= open.length ? t('Finish') : t('Next') }}</button>
        </template>
      </div>
    </section>
  </main>
</template>

<style scoped>
.me { gap: 12px; padding-top: 12px }
.m-head { display: flex; align-items: center }
.back { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); text-decoration: none; font-weight: 500 }
h1 { font-size: 1.6rem; font-weight: 800 }
.intro { margin: 0 }
.block { padding: 16px }
.tabs { display: flex; gap: 4px; padding: 4px; background: var(--sunk); border-radius: 14px }
.tab { flex: 1; border: 0; background: none; font: inherit; font-size: 0.9rem; font-weight: 600; color: var(--muted); padding: 7px 4px; border-radius: 10px; cursor: pointer }
.tab[aria-selected='true'] { background: var(--surface); color: var(--ink); box-shadow: var(--shadow) }
.tab:focus-visible { outline: 3px solid var(--lapis); outline-offset: 1px }
.panel { display: flex; flex-direction: column; gap: 10px }
.group { display: flex; flex-direction: column; gap: 10px; padding: 14px }
.group.locked { opacity: 0.75 }
.g-title { font-size: 1rem; font-weight: 700; display: flex; align-items: baseline; gap: 8px }
.lv { font-family: var(--f-display); font-weight: 800; color: var(--accent) }
.lock-note { display: flex; align-items: center; gap: 6px; margin: 0 }
.lock-note .ico, .panel > .muted .ico { width: 16px; height: 16px; vertical-align: -3px }
.field { display: flex; flex-direction: column; gap: 4px; border: 0; padding: 0; margin: 0; min-width: 0 }
.f-label { font-weight: 600; font-size: 0.9rem; padding: 0 }
.field input, .field select, .typed input { padding: 10px 12px; border-radius: 12px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font: inherit; font-size: 1rem; min-width: 0 }
.field input:focus, .field select:focus, .typed input:focus { border-color: var(--lapis); outline: none }
.chips { display: flex; flex-wrap: wrap; gap: 6px }
.chips .chip-btn:disabled { opacity: 0.45; cursor: default }
.forms { display: flex; flex-wrap: wrap; gap: 6px }
.whole { margin: 0; padding: 14px; line-height: 1.8 }
.whole.fa { font-size: 1.2rem }
.lines { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px }
.line { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 12px 14px }
.line :deep(.fw) { align-items: flex-start }
.spoken { margin: 0; line-height: 1.6 }
.s-fa { font-size: 1.1rem }
.mean { margin: 0; font-weight: 600 }
.mean.big { font-size: 1.15rem; text-align: center }
.words { display: flex; flex-wrap: wrap; gap: 6px }
.word { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-size: 0.85rem; cursor: pointer }
.word:disabled { cursor: default; opacity: 0.7 }
.word:hover:not(:disabled) { border-color: var(--lapis) }
.word bdi { font-size: 1.05rem }
.word .ico { width: 16px; height: 16px; color: var(--lapis) }
.w-tr { color: var(--muted) }
.whole-clip { border-color: var(--lapis); font-weight: 600 }
.stage { display: flex; flex-direction: column; align-items: center; gap: 12px }
.count { align-self: flex-start; margin: 0 }
.prompt { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 18px 14px; text-align: center }
.prompt .words { justify-content: center }
.mic { display: inline-flex; align-items: center; gap: 10px; padding: 14px 26px; border-radius: 999px; border: 2px solid var(--accent); background: var(--accent-soft); color: var(--accent); font: inherit; font-weight: 700; cursor: pointer }
.mic .ico { width: 24px; height: 24px }
.mic.on { background: var(--accent); color: var(--accent-ink) }
.typed { width: 100%; display: flex; flex-direction: column; gap: 6px }
.inline { display: flex; gap: 8px }
.inline input { flex: 1 }
.linkish { font: inherit; background: none; border: 0; padding: 0; color: var(--accent); text-decoration: underline; cursor: pointer }
.verdict { margin: 0; font-weight: 700; padding: 8px 14px; border-radius: 12px }
.verdict.ok { background: var(--accent-soft); color: var(--accent) }
.verdict.bad { background: var(--sunk); color: var(--bad) }
.center { text-align: center; margin: 0 }
.next { min-width: 160px }
.done { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 24px 16px }
.done h2 { font-size: 1.4rem; font-weight: 800 }
.row { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center }
</style>
