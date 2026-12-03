<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Level } from '@/content/types.ts'
import { LESSON_NAMES, LEVELS, unitById, type LessonKind } from '@/content/course.ts'
import { LETTER_GROUPS } from '@/content/alphabet.ts'
import { VOWELS_KEY } from '@/content/vowels.ts'
import { vowelsLesson } from '@/lib/vowelsLesson.ts'
import { provideFaLevel } from '@/lib/vowelMarks.ts'
import { vocabLesson } from '@/lib/vocabLesson.ts'
import {
  alphabetLesson, checkpointLesson, grade, hardLesson, hardened, levelTest, mistakesLesson, reviewLesson, unitLesson, withoutListening,
  withoutSpeaking, GOLD_MAX_MISTAKES, HARD_XP, TEST_PASS, type Answer, type Ex, type Grade, type Heard, type Shown,
} from '@/lib/exercises.ts'
import {
  P, addXp, bumpQuest, dueWords, earnFish, examState, gainHeart, hasSeen, loseHeart, outOfHearts, paused, recordCard, rollDay, setPaused, today, unitDone,
  weakWords, MAX_HEARTS, type Pause,
} from '@/lib/store.ts'
import { clearMistake, mistakeKeys, noteMistake } from '@/lib/mistakes.ts'
import { EXAM_UNLOCK, betterPass, clock, examSeconds, retakeAt, scoreExam, type ExamAnswer, type ExamScore } from '@/lib/exam.ts'
import { buildExam, type ExamItem } from '@/lib/examBuild.ts'
import { canRecognize } from '@/lib/recognize.ts'
import { HINTS_OFF, lookupWord } from '@/lib/wordLookup.ts'
import { FISH, PRICES, challengeFor, challengeProgress, fishOf, monthKey } from '@/lib/motivation.ts'
import { blocked, boostMs, buy } from '@/lib/shop.ts'
import ShareButton from '@/components/ShareButton.vue'
import { earnedBadges, newBadges } from '@/lib/badges.ts'
import { hasClip, hasVoice, speak, stopSpeech } from '@/lib/speech.ts'
import { chime } from '@/lib/sfx.ts'
import { syncReminder } from '@/lib/reminders.ts'
import { react } from '@/lib/castMood.ts'
import AppIcon from '@/components/AppIcon.vue'
import FaText from '@/components/FaText.vue'
import RichText from '@/components/RichText.vue'
import ChoiceEx from '@/components/ex/ChoiceEx.vue'
import MatchEx from '@/components/ex/MatchEx.vue'
import BuildEx from '@/components/ex/BuildEx.vue'
import TypeEx from '@/components/ex/TypeEx.vue'
import CardEx from '@/components/ex/CardEx.vue'
import SpeakEx from '@/components/ex/SpeakEx.vue'
import ProduceEx from '@/components/ex/ProduceEx.vue'
import MeowCat from '@/components/MeowCat.vue'
import ExamResult from '@/components/ExamResult.vue'
import { t, tn } from '@/i18n/index.ts'
import { APP } from '@/app.ts'

type Mode = 'lesson' | 'review' | 'test' | 'exam'
const route = useRoute()
const router = useRouter()

rollDay()

/* ---------- What this session is ---------- */
const q = route.query
const unit = typeof q.u === 'string' ? unitById.get(q.u) : undefined
const kind = (typeof q.k === 'string' ? q.k : '') as LessonKind
const alpha = typeof q.alpha === 'string' ? Number(q.alpha) : NaN
const testLevel = (typeof q.test === 'string' ? q.test : '') as Level
const vowels = q.vowels === '1'
/** Hard mode replay of a finished unit (no Finglish, typed answers; finishing it turns the unit gold). */
const hard = q.hard === '1' && !!unit
/** A checkpoint review of a finished unit's words. */
const checkpoint = q.check === '1' && !!unit
/** "Your mistakes": the items missed most recently. */
const mistakesRound = q.mistakes === '1'
/** Started from the welcome screen: a pass offers the next level's test straight away. */
const placement = q.place === '1'
/** "More words": the level's vocabulary track (new words plus its due ones). */
const vocabLevel = APP.id === 'persianmeow' ? (['A1', 'A2', 'B1', 'B2'] as Level[]).find((l) => l === q.vocab) : undefined
/** An end-of-level exam (lib/exam.ts): four sections scored on their own, no hearts, no hints, no retries. */
const examLevel = (['A1', 'A2', 'B1', 'B2'] as Level[]).find((l) => l === q.exam)
const mode: Mode = q.review || checkpoint || mistakesRound ? 'review' : examLevel ? 'exam' : testLevel ? 'test' : 'lesson'
/** A test or an exam: answered once, never repeated, no hints. */
const strict = mode === 'test' || mode === 'exam'

let doneKey = ''
let title = ''
let queue: Ex[] = []
// "Can't listen now" / "Can't speak now" leave those exercises out for an hour.
const opts = {
  hasVoice: hasVoice() && !paused('listen'), seen: hasSeen, canHear: hasClip, canSay: canRecognize() && !paused('speak'),
  role: typeof q.role === 'string' ? q.role : undefined,
  box: (key: string) => P.cards[key]?.box,
}

/** The exam's items by exercise, so each answer is scored in its section. */
const examItems = new Map<Ex, ExamItem>()
const examAnswers: ExamAnswer[] = []
/** Why the exam cannot be taken now: too few units done, or the wait after the last try. */
const examBlock = examLevel ? examState(examLevel) : null
const examLocked = !!examBlock && (!examBlock.open || examBlock.retakeAt > 0)

if (examLevel) {
  if (!examLocked) {
    for (const it of buildExam(examLevel, opts)) { examItems.set(it.ex, it); queue.push(it.ex) }
  }
  title = t('{level} exam', { level: examLevel })
} else if (vocabLevel) {
  queue = vocabLesson(vocabLevel, P.cards, today(), opts)
  title = `${vocabLevel} · ${t('More words')}`
} else if (mistakesRound) {
  queue = mistakesLesson(mistakeKeys(P.mistakes), opts)
  title = t('Your mistakes')
} else if (checkpoint && unit) {
  queue = unitDone(unit) ? checkpointLesson(unit, opts) : []
  title = `${unit.title} · ${t('Checkpoint')}`
} else if (hard && unit) {
  queue = unitDone(unit) ? hardLesson(unit, opts) : []
  title = `${unit.title} · ${t('Hard mode')}`
} else if (mode === 'review') {
  const due = dueWords(12)
  queue = reviewLesson(due.length ? due : weakWords(10), opts)
  title = due.length ? t('Review') : t('Practice')
} else if (mode === 'test') {
  queue = levelTest(testLevel, opts)
  title = t('{level} level test', { level: testLevel })
} else if (unit && LESSON_NAMES[kind]) {
  queue = unitLesson(unit, kind, opts)
  doneKey = `${unit.id}/${kind}`
  title = `${unit.title} · ${LESSON_NAMES[kind]}`
} else if (vowels) {
  queue = vowelsLesson(opts)
  doneKey = VOWELS_KEY
  title = `${t('Alphabet')} · ${t('Vowels')}`
} else if (!Number.isNaN(alpha) && LETTER_GROUPS[alpha]) {
  queue = alphabetLesson(alpha)
  doneKey = `alphabet/${alpha}`
  title = `${t('Alphabet')} · ${LETTER_GROUPS[alpha].title}`
}
const usesHearts = mode === 'lesson'
// Vowel marks follow the level being studied (A1 on, A2 single words, B1+ off).
provideFaLevel(unit?.level ?? (examLevel || testLevel || vocabLevel || null))
// No tap-a-word meanings in hard mode, level tests and exams.
provide(HINTS_OFF, hard || strict)
/** Exercises in this session; skipped ones ("can't listen now") are taken off. */
const total = ref(queue.length)

/* ---------- Runner state ---------- */
type Phase = 'run' | 'done' | 'hearts' | 'empty' | 'locked'
const phase = ref<Phase>(examLocked ? 'locked' : !queue.length ? 'empty' : usesHearts && outOfHearts() ? 'hearts' : 'run')
const current = shallowRef<Ex | null>(null)
const answer = ref<Answer>(null)
const result = ref<Grade | null>(null)
/** Right answers in a row (a combo), and the best run of the lesson: every 5 in a row is worth 1 bonus XP. */
const run = ref(0)
const bestRun = ref(0)
const COMBO_AT = [3, 5, 10, 15, 20, 30]
const correct = ref(0)
const answered = ref(0)
const mistakes = ref(0)
const startedAt = Date.now()
/** The exam clock: shown against a suggested time, never enforced. */
const examLimit = examSeconds(queue.length)
const elapsed = ref(0)
let ticker = 0
const examResult = shallowRef<ExamScore | null>(null)
const quitOpen = ref(false)
const choiceRef = ref<InstanceType<typeof ChoiceEx> | null>(null)
const primaryBtn = ref<HTMLButtonElement | null>(null)
const summary = ref({
  xp: 0, acc: 0, time: '0:00', streakUp: false, heartBack: false, passed: false, score: 0, freezeUp: false, badges: [] as string[],
  perfect: false, combo: 0, comboXp: 0, gold: false, fish: 0, doubled: false, challenge: false,
})
/** Pep lines and celebrations, unless switched off in Settings. */
const pep = computed(() => P.settings.motivation)
let exKey = 0
const renderKey = ref(0)

const progress = computed(() => Math.round(((strict ? answered.value : correct.value) / Math.max(1, total.value)) * 100))
const ready = computed(() => {
  const ex = current.value
  if (!ex) return false
  if (ex.kind === 'card') return true
  if (ex.kind === 'match') return false
  if (ex.kind === 'type' || ex.kind === 'speak') return typeof answer.value === 'string' && answer.value.trim().length > 0
  if (ex.kind === 'produce') return (typeof answer.value === 'string' && answer.value.trim().length > 0) || (!!answer.value && typeof answer.value === 'object' && 'heard' in answer.value)
  if (ex.kind === 'build') return Array.isArray(answer.value) && answer.value.length > 0
  return typeof answer.value === 'number'
})

function next() {
  result.value = null
  answer.value = null
  const ex = queue.shift()
  if (!ex) return finish()
  current.value = ex
  renderKey.value = ++exKey
  // The cast waves hello on the first exercise, then shows a plain face until the next answer.
  if (exKey === 1) react('wave', 1800)
  else react('idle')
  window.scrollTo({ top: 0 })
}

function check() {
  const ex = current.value
  if (!ex || result.value) return
  if (ex.kind === 'card') { correct.value++; answered.value++; next(); return }
  const g = grade(ex, answer.value)
  result.value = g
  answered.value++
  const item = examItems.get(ex)
  if (item) examAnswers.push({ section: item.section, ok: g.ok, unit: item.unit })
  // A produced sentence is always followed by the model line, in its speaker's voice.
  if (ex.kind === 'produce' && ex.reveal.fa) speak(ex.reveal.fa, false, ex.reveal.voice)
  // A role-play turn is practice: a miss costs no heart and is not repeated, but it counts against accuracy.
  if (ex.kind === 'produce' && ex.soft && !g.ok) {
    mistakes.value++
    run.value = 0
    total.value = Math.max(1, total.value - 1)
    react('confused')
    chime(false)
    nextTick(() => primaryBtn.value?.focus({ preventScroll: true }))
    return
  }
  // Speaking is never held against the learner: a miss costs no heart, is not repeated and is not a mistake.
  if (ex.kind === 'speak' && !g.ok) {
    run.value = 0
    total.value = Math.max(1, total.value - 1)
    react('confused')
    chime(false)
    nextTick(() => primaryBtn.value?.focus({ preventScroll: true }))
    return
  }
  if ('srs' in ex && ex.srs) {
    recordCard(ex.srs, g.ok)
    if (mode === 'review') bumpQuest('reviewed')
  }
  const itemKey = ('srs' in ex && ex.srs) || ('item' in ex && ex.item) || ''
  // Vocabulary-track words are reviewed in their own rounds, not in "Your mistakes".
  if (itemKey && !g.ok && !itemKey.startsWith('v:')) noteMistake(P.mistakes, itemKey)
  else if (itemKey && mistakesRound) clearMistake(P.mistakes, itemKey)
  if (g.ok) {
    correct.value++
    run.value++
    bestRun.value = Math.max(bestRun.value, run.value)
    chime(true)
    react('happy')
  } else {
    mistakes.value++
    run.value = 0
    chime(false)
    react(mistakes.value % 2 ? 'sad' : 'confused')
    if (usesHearts) loseHeart()
    if (!strict) queue.push(ex)
    const fa = ex.kind !== 'produce' && 'reveal' in ex && ex.reveal && !ex.reveal.hideTr ? ex.reveal.fa : undefined
    if (fa) speak(fa, false, 'reveal' in ex ? ex.reveal?.voice : undefined)
  }
  nextTick(() => primaryBtn.value?.focus({ preventScroll: true }))
}

const isListening = (ex: Ex) => (ex.kind === 'choice' && !!ex.prompt.listen) || (ex.kind === 'type' && !!ex.dictation)
const isSpeaking = (ex: Ex) => ex.kind === 'speak' || (ex.kind === 'produce' && !!ex.word && ex.speech)

/** Skip the current exercise without penalty (it no longer counts towards the session). */
function skipCurrent() {
  if (!current.value || result.value) return
  total.value = Math.max(1, total.value - 1)
  next()
}

/**
 * "Can't listen now" / "Can't speak now": switch those exercises off for an hour, here and in later lessons.
 * Words to hear or say turn into typed ones (lib/exercises.ts withoutListening / withoutSpeaking); the rest go.
 */
function cantDo(what: Pause) {
  setPaused(what, true)
  // In an exam the listening section is left out (and scored as not taken), not turned into something else.
  if (mode === 'exam') {
    const listening = (ex: Ex) => examItems.get(ex)?.section === 'listening'
    const before = queue.length
    queue = queue.filter((ex) => !listening(ex))
    total.value = Math.max(1, total.value - (before - queue.length))
    stopSpeech()
    if (current.value && listening(current.value) && !result.value) skipCurrent()
    return
  }
  const o = { ...opts, hasVoice: what === 'listen' ? false : opts.hasVoice, canSay: what === 'speak' ? false : opts.canSay }
  const swap = (ex: Ex) => {
    const x = what === 'listen' ? withoutListening(ex, o) : withoutSpeaking(ex, o)
    return x && x !== ex && hard ? hardened(x) : x
  }
  const before = queue.length
  queue = queue.map(swap).filter((ex): ex is Ex => !!ex)
  total.value = Math.max(1, total.value - (before - queue.length))
  stopSpeech()
  const now = current.value && !result.value ? swap(current.value) : null
  if (now) {
    queue.unshift(now)
    next()
  } else skipCurrent()
}

function onMatchComplete() {
  answer.value = 'done'
  check()
}

function cont() {
  if (usesHearts && outOfHearts()) { phase.value = 'hearts'; return }
  next()
}

function primary() {
  if (phase.value !== 'run') return
  if (result.value) cont()
  else if (ready.value) check()
}

function finish() {
  const secs = Math.round((Date.now() - startedAt) / 1000)
  const acc = Math.round((correct.value / Math.max(1, correct.value + mistakes.value)) * 100)
  let xp = 0
  let passed = false
  const score = Math.round((correct.value / Math.max(1, total.value)) * 100)
  let heartBack = false
  const badgesBefore = earnedBadges(P)
  const freezesBefore = P.freezes
  const month = monthKey(today())
  const challengeBefore = challengeProgress(P, month)
  const xpBefore = P.xp
  let fish = 0
  let gold = false
  if (mode === 'exam' && examLevel) {
    const sc = scoreExam(examAnswers)
    examResult.value = sc
    passed = sc.passed
    if (passed) P.passedExam[examLevel] = betterPass(P.passedExam[examLevel], { score: sc.pct, date: Date.now() })!
    xp = passed ? 40 : 10
    if (passed) fish = FISH.testPass
  } else if (mode === 'test') {
    passed = correct.value / Math.max(1, total.value) >= TEST_PASS
    if (passed) P.passed[testLevel] = true
    xp = passed ? 25 : 5
    if (passed) fish = FISH.testPass
  } else if (hard && unit) {
    xp = HARD_XP
    gold = mistakes.value <= GOLD_MAX_MISTAKES
    if (gold) P.gold[unit.id] = true
    bumpQuest('lessons')
    fish = FISH.lesson
  } else if (mode === 'review') {
    xp = checkpoint ? 10 : 8
    fish = FISH.review
    if (P.hearts < MAX_HEARTS) { gainHeart(); heartBack = true }
  } else {
    xp = 10 + (mistakes.value === 0 ? 5 : 0)
    if (doneKey) P.done[doneKey] = true
    bumpQuest('lessons')
    fish = FISH.lesson
  }
  const perfect = !strict && mistakes.value === 0 && correct.value >= 3
  if (perfect && mode === 'lesson') fish += FISH.perfect
  const comboXp = strict ? 0 : Math.min(5, Math.floor(bestRun.value / 5))
  xp += comboXp
  const streakUp = addXp(xp)
  // A double-XP boost doubles what addXp adds: show what was really earned.
  const gained = P.xp - xpBefore
  earnFish(fish)
  const target = challengeFor(month).target
  // Practised today: move the daily reminder on to tomorrow (and refresh the streak it mentions).
  void syncReminder()
  const freezeUp = P.freezes > freezesBefore
  const badges = newBadges(badgesBefore, P).map((b) => b.name())
  summary.value = {
    xp: gained, acc, time: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, streakUp, heartBack, passed, score, freezeUp, badges,
    perfect, combo: bestRun.value, comboXp, gold, fish, doubled: gained > xp,
    challenge: challengeBefore < target && challengeProgress(P, month) >= target,
  }
  phase.value = 'done'
  window.clearInterval(ticker)
  chime(true)
}

/** Out of hearts: spend fish to refill them and carry on. */
const canRefill = computed(() => !blocked('hearts'))
function refill() {
  if (!buy('hearts')) return
  phase.value = 'run'
  next()
}
const shareLine = computed(() => P.streak > 1
  ? t('I just earned {xp} XP on {app}, and my streak is {n} days!', { xp: summary.value.xp, app: APP.fullName, n: P.streak })
  : t('I just earned {xp} XP on {app}!', { xp: summary.value.xp, app: APP.fullName }))

function leave() {
  stopSpeech()
  quitOpen.value = false
  if (unit) router.replace({ name: 'unit', params: { id: unit.id } })
  else if (mistakesRound) router.replace({ name: 'practice' })
  else if (!Number.isNaN(alpha) || vowels) router.replace({ name: 'alphabet' })
  else router.replace({ name: 'home' })
}
function askQuit() {
  if (phase.value === 'run' && answered.value > 0) quitOpen.value = true
  else leave()
}

function onKey(e: KeyboardEvent) {
  if (quitOpen.value) { if (e.key === 'Escape') quitOpen.value = false; return }
  if (phase.value !== 'run') return
  const typing = (e.target as HTMLElement | null)?.id === 'type-answer'
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    primary()
  } else if (/^[1-9]$/.test(e.key) && !typing && !result.value && current.value?.kind === 'choice') {
    choiceRef.value?.choose(Number(e.key) - 1)
  } else if (e.key === 'Escape') {
    askQuit()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  if (phase.value !== 'run') return
  // Starting the exam is a try: the next one opens EXAM_RETAKE_MS later.
  if (examLevel) {
    P.examTried[examLevel] = Date.now()
    ticker = window.setInterval(() => { elapsed.value = Math.round((Date.now() - startedAt) / 1000) }, 1000)
  }
  next()
})
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey); window.clearInterval(ticker); stopSpeech(); react('idle') })
const examRetakeAt = computed(() => (examLevel && phase.value === 'done' ? retakeAt(P.examTried[examLevel]) : 0))
/** The exam is open again from (ms), when the wait after the last try is what keeps it closed. */
const lockedUntil = examBlock?.open ? examBlock.retakeAt : 0
const lockedWhen = lockedUntil ? new Date(lockedUntil).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''

const praise = [t('Correct.'), t('Nice work.'), t('Exactly right.'), t('Well done.')]
const praiseLine = computed(() => praise[renderKey.value % praise.length])
const showAnswer = computed(() => {
  const ex = current.value
  const g = result.value
  if (!ex || !g || ex.kind === 'match' || ex.kind === 'card') return false
  if (!g.ok) return true
  if (ex.kind === 'choice' && ex.alwaysReveal) return true
  if (ex.kind === 'choice') return !!ex.prompt.listen || !!ex.prompt.digit || !ex.prompt.fa
  // A produced sentence or word, and a word said out loud, always show the model, even when right.
  if (ex.kind === 'produce' || ex.kind === 'speak') return true
  return ex.kind === 'build' && ex.to === 'en'
})
const reveal = computed(() => {
  const ex = current.value
  if (!ex) return null
  if (ex.kind === 'choice') return ex.reveal ?? (ex.options[ex.answer] ? { ...ex.options[ex.answer] } : null)
  if (ex.kind === 'type' || ex.kind === 'speak' || ex.kind === 'produce') return ex.reveal
  if (ex.kind === 'build') return ex.to === 'en' ? { en: ex.sentence.en } : { fa: ex.sentence.fa, tr: ex.sentence.tr, en: ex.sentence.en }
  return null
})
/** After a wrong pick: what the picked option means (when it is a word with a meaning). */
const pickedGloss = computed<Shown | null>(() => {
  const ex = current.value
  const i = answer.value
  if (!ex || ex.kind !== 'choice' || !result.value || result.value.ok || typeof i !== 'number' || i === ex.answer) return null
  const gloss = ex.glosses?.[i]
  if (gloss?.fa && gloss.en) return gloss
  const o = ex.options[i]
  const w = o?.fa && !o.hideTr ? lookupWord(o.fa) : undefined
  return w ? { fa: w.fa, tr: w.tr, en: w.en } : null
})
/** Placement from the welcome screen: after passing, the next level's test. */
const nextTest = computed(() => {
  if (!placement || mode !== 'test' || !summary.value.passed) return null
  const i = LEVELS.findIndex((l) => l.level === testLevel)
  const nx = LEVELS[i + 1]
  return nx && nx.units.length ? nx.level : null
})
function takeNextTest() {
  if (nextTest.value) router.replace({ name: 'lesson', query: { test: nextTest.value, place: '1' } })
}

/** A typed or said sentence that was not exact: the words that were missing or extra (and small typos). */
const diff = computed(() => {
  const d = result.value?.diff
  if (!d?.length || d.every((w) => w.s === 'ok')) return null
  return {
    words: d,
    missing: d.filter((w) => w.s === 'missing').map((w) => w.w),
    extra: d.filter((w) => w.s === 'extra').map((w) => w.w),
    rtl: /\p{Script=Arabic}/u.test(d.map((w) => w.w).join('')),
  }
})

const notes = computed(() => {
  const ex = current.value
  const out: string[] = []
  if (result.value?.note) out.push(result.value.note)
  if (ex && 'note' in ex && ex.note) out.push(ex.note)
  return out
})
const endLine = computed(() => (mode === 'test' && !summary.value.passed ? APP.pishi.noProblem : APP.pishi.cheer))
const endFa = computed(() => endLine.value.fa)
const endTr = computed(() => `${endLine.value.tr} ${mode === 'test' && !summary.value.passed ? t('(no problem)') : t('(well done)')}`)
const testLevelName = LEVELS.find((l) => l.level === testLevel)?.name
</script>

<template>
  <div class="lesson">
    <header class="top">
      <div class="wrap bar-top">
        <button type="button" class="icon-btn" :aria-label="t('Quit')" @click="askQuit"><AppIcon name="x" /></button>
        <div class="progress" role="progressbar" :aria-label="t('{title} progress', { title })" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="progress"><i :style="{ width: progress + '%' }"></i></div>
        <span v-if="boostMs() > 0" class="stat boost" :title="t('Double XP is on')"><span aria-hidden="true">⚡</span>2×</span>
        <span v-if="usesHearts" class="stat hearts" :title="t('Hearts left today')"><AppIcon name="heart" />{{ P.settings.relaxed ? '∞' : P.hearts }}</span>
        <span v-else-if="mode === 'exam'" class="chip lapis exam-clock" :class="{ over: elapsed > examLimit }" role="timer" :aria-label="t('Time: {time} of a suggested {limit}', { time: clock(elapsed), limit: clock(examLimit) })">
          <span aria-hidden="true">⏱</span>{{ clock(elapsed) }} / {{ clock(examLimit) }}
        </span>
        <span v-else class="chip lapis">{{ mode === 'test' ? t('Test') : t('Review') }}</span>
      </div>
    </header>

    <main v-if="phase === 'run' && current" class="wrap stage">
      <p class="crumb">{{ title }}</p>
      <div class="ex" :class="{ locked: !!result }">
        <div class="ask">
          <MeowCat :mood="result ? (result.ok ? 'happy' : 'sad') : 'think'" :size="58" class="ask-cat" />
          <h1 class="kicker">
            {{ current.title }}
          </h1>
        </div>
        <ChoiceEx v-if="current.kind === 'choice'" :key="'c' + renderKey" ref="choiceRef" v-model="(answer as number | null)" :ex="current" :locked="!!result" />
        <MatchEx v-else-if="current.kind === 'match'" :key="'m' + renderKey" :ex="current" :locked="!!result" @complete="onMatchComplete" />
        <BuildEx v-else-if="current.kind === 'build'" :key="'b' + renderKey" v-model="(answer as number[] | null)" :ex="current" :locked="!!result" />
        <TypeEx v-else-if="current.kind === 'type'" :key="'t' + renderKey" v-model="(answer as string | null)" :ex="current" :locked="!!result" />
        <ProduceEx v-else-if="current.kind === 'produce'" :key="'p' + renderKey" v-model="(answer as string | Heard | null)" :ex="current" :locked="!!result" />
        <SpeakEx v-else-if="current.kind === 'speak'" :key="'s' + renderKey" v-model="(answer as string | null)" :ex="current" :locked="!!result" @skip="skipCurrent" />
        <CardEx v-else :key="'k' + renderKey" :ex="current" />
        <div v-if="!result && (isListening(current) || isSpeaking(current))" class="cant">
          <button v-if="isListening(current)" type="button" class="btn ghost sm" @click="cantDo('listen')"><AppIcon name="speaker" /> {{ t("Can't listen now") }}</button>
          <button v-else type="button" class="btn ghost sm" @click="cantDo('speak')"><AppIcon name="mic" /> {{ t("Can't speak now") }}</button>
        </div>
      </div>
    </main>

    <footer v-if="phase === 'run' && current" class="foot" :class="result ? (result.ok ? 'good' : 'bad') : ''">
      <div class="wrap foot-in">
        <MeowCat v-if="result" :key="'fb' + renderKey" :mood="result.ok ? 'cheer' : 'sad'" :size="64" class="fb-cat" />
        <div v-if="result" class="fb" aria-live="polite">
          <h2>
            <AppIcon :name="result.ok ? 'check' : 'x'" />
            {{ current.kind === 'match' ? t('All pairs matched.') : result.ok ? (current.kind === 'produce' ? (diff ? t('Close enough. The model:') : praiseLine) : praiseLine) : t('Not quite. The answer is:') }}
            <span v-if="pep && result.ok && COMBO_AT.includes(run)" :key="'combo' + run" class="combo" role="status">🔥 {{ t('{n} in a row!', { n: run }) }}</span>
          </h2>
          <div v-if="showAnswer && reveal" class="ans">
            <FaText v-if="reveal.fa" :fa="reveal.fa" :tr="reveal.tr" inline keep-tr keep-fa />
            <b v-if="reveal.en">{{ reveal.en }}</b>
          </div>
          <div v-if="diff" class="diff">
            <p class="yours" :dir="diff.rtl ? 'rtl' : 'ltr'">
              <template v-for="(w, i) in diff.words" :key="i">
                <ins v-if="w.s === 'missing'" :title="t('Missing')">{{ w.w }}</ins>
                <del v-else-if="w.s === 'extra'" :title="t('Extra')">{{ w.w }}</del>
                <span v-else :class="w.s">{{ w.w }}</span>{{ ' ' }}
              </template>
            </p>
            <p v-if="diff.missing.length" class="small">{{ t('Missing: {words}', { words: diff.missing.join(' · ') }) }}</p>
            <p v-if="diff.extra.length" class="small">{{ t('Not in the model: {words}', { words: diff.extra.join(' · ') }) }}</p>
          </div>
          <p v-if="pickedGloss" class="picked">
            <span>{{ t('You picked:') }}</span>
            <FaText :fa="pickedGloss.fa!" :tr="pickedGloss.tr" inline keep-tr keep-fa />
            <span>= {{ pickedGloss.en }}</span>
          </p>
          <RichText v-for="(n, i) in notes" :key="i" :html="n" class="note" />
        </div>
        <button
          v-if="current.kind !== 'match' || result"
          ref="primaryBtn"
          type="button"
          class="btn primary go"
          :disabled="!result && !ready"
          @click="primary"
        >
          {{ result || current.kind === 'card' ? t('Continue') : t('Check') }}
        </button>
      </div>
    </footer>

    <ExamResult
      v-if="phase === 'done' && mode === 'exam' && examLevel && examResult"
      :level="examLevel" :score="examResult" :xp="summary.xp" :fish="summary.fish" :time="summary.time" :retake-at="examRetakeAt" @leave="leave"
    />
    <main v-else-if="phase === 'done'" class="wrap end">
      <MeowCat :mood="mode === 'test' && !summary.passed ? 'sad' : 'cheer'" :size="150" />
      <template v-if="pep">
        <div class="big-fa fa keep" :lang="APP.target" :dir="APP.targetDir" :class="{ bad: mode === 'test' && !summary.passed }">{{ endFa }}</div>
        <p class="muted">{{ endTr }}</p>
        <p v-if="summary.streakUp" class="streak-up" role="status" :aria-label="tn(P.streak, 'Streak: {n} day.', 'Streak: {n} days.')"><span class="flame" aria-hidden="true">🔥</span><b>{{ P.streak }}</b></p>
      </template>
      <h1 v-if="mode === 'test'">{{ summary.passed ? t('You passed {level}', { level: testLevel }) : t('{score}%: not yet', { score: summary.score }) }}</h1>
      <h1 v-else-if="hard">{{ summary.gold ? t('Gold unit!') : t('Hard mode complete') }}</h1>
      <h1 v-else>{{ mode === 'review' ? t('{title} complete', { title }) : t('Lesson complete') }}</h1>
      <div class="tiles3">
        <div class="t3 xp"><span>{{ summary.doubled ? t('XP ×2') : t('XP') }}</span><b>+{{ summary.xp }}</b></div>
        <div class="t3 acc"><span>{{ mode === 'test' ? t('Score') : t('Accuracy') }}</span><b>{{ mode === 'test' ? summary.score : summary.acc }}%</b></div>
        <div class="t3 time"><span>{{ t('Time') }}</span><b>{{ summary.time }}</b></div>
      </div>
      <p class="muted msg">
        <template v-if="mode === 'test'">
          {{ summary.passed ? t('Every {level} unit is open, and the next level is unlocked.', { level: testLevel }) : t('You need {pct}% to pass. The {name} units will get you there.', { pct: Math.round(TEST_PASS * 100), name: testLevelName ?? '' }) }}
        </template>
        <template v-else>
          <span v-if="summary.streakUp">{{ tn(P.streak, 'Streak: {n} day.', 'Streak: {n} days.') }} </span>
          <span v-if="summary.heartBack">{{ t('You won back a heart.') }} </span>
          <span v-if="mode === 'lesson' && mistakes === 0">{{ t('No mistakes, so you earned 5 bonus XP.') }} </span>
          <span v-if="summary.freezeUp">{{ t('You earned a streak freeze: it covers one missed day.') }}</span>
          <span v-if="hard">{{ summary.gold ? t('{unit} is gold now.', { unit: unit?.title ?? '' }) : t('Finish with {n} mistakes or fewer to turn this unit gold.', { n: GOLD_MAX_MISTAKES }) }}</span>
        </template>
      </p>
      <p v-if="summary.fish" class="new-badge fish" role="status"><span aria-hidden="true">🐟</span> {{ t('+{n} fish for Pishi', { n: summary.fish }) }}</p>
      <p v-if="summary.challenge" class="new-badge" role="status"><AppIcon name="trophy" /> {{ t('Monthly challenge complete!') }}</p>
      <p v-if="pep && summary.perfect" class="new-badge" role="status">✨ {{ t('Perfect lesson: no mistakes! +5 XP') }}</p>
      <p v-if="summary.comboXp" class="new-badge" role="status">🔥 {{ t('Best run: {n} in a row (+{xp} XP)', { n: summary.combo, xp: summary.comboXp }) }}</p>
      <p v-for="b in summary.badges" :key="b" class="new-badge" role="status"><AppIcon name="trophy" /> {{ t('New badge: {name}!', { name: b }) }}</p>
      <div v-if="nextTest" class="actions">
        <button type="button" class="btn ghost" @click="leave">{{ t('Start learning here') }}</button>
        <button type="button" class="btn primary" @click="takeNextTest">{{ t('Keep going: test out of {level}', { level: nextTest }) }}</button>
      </div>
      <div v-else class="actions">
        <ShareButton card :text="shareLine" />
        <button type="button" class="btn primary" @click="leave">{{ t('Continue') }}</button>
      </div>
    </main>

    <main v-if="phase === 'hearts'" class="wrap end">
      <MeowCat mood="sleep" :size="150" />
      <div class="big-fa bad fa keep" :lang="APP.target" :dir="APP.targetDir">{{ APP.pishi.oops.fa }}</div>
      <p class="muted">{{ APP.pishi.oops.tr }} {{ t('(oh no)') }}</p>
      <h1>{{ t('You are out of hearts') }}</h1>
      <p class="muted msg">{{ t('Hearts refill tomorrow. A review round uses no hearts and wins one back. You can also switch on relaxed mode in Settings.') }}</p>
      <p v-if="!canRefill" class="muted small">{{ t('You have {n} fish; a refill costs {price}.', { n: fishOf(P), price: PRICES.hearts }) }}</p>
      <div class="actions">
        <button type="button" class="btn ghost" @click="leave">{{ t('Back') }}</button>
        <button v-if="canRefill" type="button" class="btn primary" @click="refill"><span aria-hidden="true">🐟</span> {{ t('Refill hearts for {n} fish', { n: PRICES.hearts }) }}</button>
        <RouterLink v-if="APP.id === 'persianmeow'" class="btn ghost" :to="{ name: 'facts' }">{{ t('Read a fun fact to win a heart') }}</RouterLink>
        <RouterLink class="btn primary" :to="{ name: 'lesson', query: { review: '1' } }" replace>{{ t('Review to win a heart') }}</RouterLink>
      </div>
    </main>

    <main v-if="phase === 'locked' && examLevel" class="wrap end">
      <MeowCat mood="sleep" :size="130" />
      <h1>{{ t('{level} exam', { level: examLevel }) }}</h1>
      <p v-if="lockedUntil" class="muted msg">{{ t('You can take it again from {date}.', { date: lockedWhen }) }}</p>
      <p v-else class="muted msg">{{ t('Finish {n} of the {total} {level} units to open the exam.', { n: Math.ceil(examBlock!.total * EXAM_UNLOCK - 1e-9), total: examBlock!.total, level: examLevel }) }}</p>
      <RouterLink class="btn primary" to="/">{{ t('Go to the course') }}</RouterLink>
    </main>

    <main v-if="phase === 'empty'" class="wrap end">
      <MeowCat mood="think" :size="130" />
      <h1>{{ t('Nothing to practise yet') }}</h1>
      <p class="muted msg">{{ t('Finish a lesson first. Words you learn come back here for review.') }}</p>
      <RouterLink class="btn primary" to="/">{{ t('Go to the course') }}</RouterLink>
    </main>

    <div v-if="quitOpen" class="scrim" @click.self="quitOpen = false">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="quit-title">
        <h2 id="quit-title">{{ mode === 'exam' ? t('Quit this exam?') : mode === 'test' ? t('Quit this test?') : t('Quit this lesson?') }}</h2>
        <p class="muted">{{ mode === 'exam' ? t('Your answers will be lost, and the next try opens 24 hours after this one started.') : t('Your progress in it will be lost. Hearts already lost stay lost.') }}</p>
        <div class="actions end-row">
          <button type="button" class="btn ghost sm" @click="quitOpen = false">{{ t('Keep going') }}</button>
          <button type="button" class="btn danger sm" @click="leave">{{ t('Quit') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.top { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 20; background: var(--bg); border-bottom: 1px solid var(--line) }
.bar-top { display: flex; align-items: center; gap: 14px; padding-block: 10px }
.progress { flex: 1; height: 14px; background: var(--sunk); border-radius: 999px; overflow: hidden }
.progress > i { display: block; height: 100%; background: var(--accent); border-radius: 999px; transition: width 0.35s ease }
.stat { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; background: var(--surface); border: 1px solid var(--line); font-weight: 600; font-size: 0.9rem }
.stat .ico { color: var(--bad) }
.stage { padding-block: 18px 220px }
.crumb { font-size: 0.8rem; color: var(--muted); margin-bottom: 8px }
.ex { display: flex; flex-direction: column; gap: 18px }
.ask { display: flex; align-items: center; gap: 12px }
.ask-cat { margin-block: -6px }
.fb-cat { flex: none }
.kicker { font-size: 1.45rem; font-weight: 800; display: flex; align-items: center; gap: 10px; flex-wrap: wrap }
.foot { position: fixed; left: 0; right: 0; bottom: 0; z-index: 25; background: var(--surface); border-top: 1px solid var(--line); padding-block: 14px calc(14px + env(safe-area-inset-bottom, 0px)) }
.foot-in { display: flex; align-items: center; gap: 16px; flex-wrap: wrap }
.go { margin-inline-start: auto; min-width: 160px }
.fb { flex: 1 1 280px; min-width: 0; display: flex; flex-direction: column; gap: 4px }
.fb h2 { font-size: 1.2rem; display: flex; align-items: center; gap: 8px }
.fb h2 .ico { width: 22px; height: 22px }
.ans { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px }
.note { font-size: 0.9rem }
.diff { display: flex; flex-direction: column; gap: 2px }
.diff p { margin: 0 }
.yours { font-size: 1.05rem; line-height: 1.7 }
.yours ins { text-decoration: none; border-bottom: 2px dashed currentColor; padding: 0 3px; border-radius: 4px; background: var(--saffron-soft); color: var(--ink) }
.yours del { opacity: 0.75 }
.yours .typo { text-decoration: underline wavy var(--saffron) }
.picked { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; font-size: 0.92rem }
.cant { display: flex; justify-content: center }
.cant .ico { width: 18px; height: 18px }
.foot.good { background: var(--good-bg); border-top-color: var(--good) }
.foot.good h2 { color: var(--good) }
.foot.good .btn.primary { background: var(--good); color: var(--good-ink) }
.foot.bad { background: var(--bad-bg); border-top-color: var(--bad) }
.foot.bad h2 { color: var(--bad) }
.foot.bad .btn.primary { background: var(--bad); color: var(--bad-ink) }
.end { padding-block: 48px 64px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 16px }
.big-fa { font-size: 3.4rem; font-weight: 700; color: var(--accent); line-height: 1.3 }
.big-fa.bad { color: var(--bad) }
.end h1 { font-size: 2rem; font-weight: 800 }
.msg { max-width: 46ch }
.new-badge { display: inline-flex; align-items: center; gap: 6px; margin: 0; padding: 6px 12px; border-radius: 999px; background: var(--saffron-soft); color: var(--ink); font-weight: 700 }
.new-badge .ico { color: var(--saffron) }
.tiles3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; width: 100%; max-width: 460px }
.t3 { border-radius: 16px; padding: 12px 8px; border: 2px solid; display: flex; flex-direction: column; gap: 2px }
.t3 b { font-family: var(--f-display); font-size: 1.5rem; font-weight: 800; font-variant-numeric: tabular-nums }
.t3 span { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600 }
.t3.xp { border-color: var(--saffron); color: var(--saffron); background: var(--saffron-soft) }
.t3.acc { border-color: var(--accent); color: var(--accent); background: var(--accent-soft) }
.t3.time { border-color: var(--lapis); color: var(--lapis); background: var(--lapis-soft) }
.actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center }
.end-row { justify-content: flex-end }
.scrim { position: fixed; inset: 0; background: var(--scrim); z-index: 40; display: grid; place-items: end center; padding: 16px max(16px, env(safe-area-inset-right, 0px)) calc(16px + env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px)) }
.sheet { background: var(--surface); border-radius: 20px; padding: 22px; max-width: 440px; width: 100%; display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow) }
@media (max-width: 520px) { .go { width: 100%; margin-inline-start: 0 } .kicker { font-size: 1.22rem } .fb-cat { display: none } }
.exam-clock { display: inline-flex; align-items: center; gap: 4px; font-variant-numeric: tabular-nums; white-space: nowrap }
.exam-clock.over { color: var(--saffron) }
.stat.boost { background: var(--saffron-soft); border-color: var(--saffron) }
.new-badge.fish { background: var(--accent-soft) }
.streak-up { margin: 0; display: inline-flex; align-items: center; gap: 4px; font-family: var(--f-display); font-size: 2rem; font-weight: 800; color: var(--saffron) }
.streak-up .flame { display: inline-block; animation: flame-up 0.9s cubic-bezier(0.2, 1.6, 0.4, 1) both }
.streak-up b { animation: combo-pop 0.5s 0.35s cubic-bezier(0.2, 1.6, 0.4, 1) both }
@keyframes flame-up { 0% { transform: translateY(16px) scale(0.3); opacity: 0 } 60% { transform: translateY(-6px) scale(1.25); opacity: 1 } 100% { transform: none } }
@media (prefers-reduced-motion: reduce) { .streak-up .flame, .streak-up b { animation: none } }
.combo { display: inline-flex; align-items: center; margin-inline-start: 8px; padding: 2px 10px; border-radius: 999px; background: var(--saffron-soft); color: var(--ink); border: 1.5px solid var(--saffron); font-size: 0.85rem; font-weight: 800; white-space: nowrap; animation: combo-pop 0.45s cubic-bezier(0.2, 1.6, 0.4, 1) }
@keyframes combo-pop { 0% { transform: scale(0.4); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
@media (prefers-reduced-motion: reduce) { .combo { animation: none } }
</style>
