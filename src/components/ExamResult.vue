<script setup lang="ts">
import { computed } from 'vue'
import type { Level } from '@/content/types.ts'
import { unitById } from '@/content/course.ts'
import { P } from '@/lib/store.ts'
import { EXAM_PASS, EXAM_SECTIONS, SECTION_MIN, certDate, type ExamScore, type ExamSection } from '@/lib/exam.ts'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'
import MeowCat from './MeowCat.vue'
import ExamCertificate from './ExamCertificate.vue'

/** The end of an exam: the score overall and per section, pass or not, what to review, and the certificate. */
const props = defineProps<{ level: Level; score: ExamScore; xp: number; fish: number; time: string; retakeAt: number }>()
defineEmits<{ leave: [] }>()

const sectionName = (s: ExamSection) => ({ vocab: t('Vocabulary'), grammar: t('Grammar'), reading: t('Reading'), listening: t('Listening') })[s]
const rows = computed(() => EXAM_SECTIONS.map((s) => ({ s, name: sectionName(s), sc: props.score.sections[s] })))
const pass = computed(() => P.passedExam[props.level])
const when = (ms: number) => `${certDate(ms, P.settings.lang)} ${new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
const unitTitle = (id: string) => unitById.get(id)?.title ?? id
</script>

<template>
  <main class="wrap end exam-end">
    <MeowCat :mood="score.passed ? 'cheer' : 'sad'" :size="120" />
    <h1>{{ score.passed ? t('You passed the {level} exam', { level }) : t('{score}%: not yet', { score: score.pct }) }}</h1>
    <p class="muted msg">
      {{ score.passed ? t('Well done: you have shown you are at {level} level.', { level }) : t('You need {pct}% overall and at least {min}% in each part.', { pct: Math.round(EXAM_PASS * 100), min: Math.round(SECTION_MIN * 100) }) }}
    </p>

    <section class="card scores" :aria-label="t('Your score')">
      <div class="overall">
        <span>{{ t('Overall') }}</span>
        <b :class="score.passed ? 'ok' : 'no'">{{ score.pct }}%</b>
      </div>
      <ul>
        <li v-for="r in rows" :key="r.s" class="row">
          <span class="r-name">{{ r.name }}</span>
          <template v-if="r.sc">
            <span class="meter" :class="r.sc.right / r.sc.total >= SECTION_MIN ? 'accent' : 'bad'" role="progressbar" :aria-label="r.name" :aria-valuenow="r.sc.pct" aria-valuemin="0" aria-valuemax="100"><i :style="{ width: r.sc.pct + '%' }"></i></span>
            <span class="r-num">{{ r.sc.right }}/{{ r.sc.total }} · {{ r.sc.pct }}%</span>
          </template>
          <span v-else class="r-skip small muted">{{ t('Left out (no audio)') }}</span>
        </li>
      </ul>
      <p class="small muted">{{ t('Time') }}: {{ time }} · +{{ xp }} XP<template v-if="fish"> · 🐟 +{{ fish }}</template></p>
    </section>

    <section v-if="score.weak.length" class="card review">
      <h2>{{ t('What to review') }}</h2>
      <div v-for="w in score.weak" :key="w.section" class="weak">
        <b>{{ sectionName(w.section) }}</b>
        <span class="links">
          <RouterLink v-for="u in w.units" :key="u" class="chip-btn" :to="{ name: 'unit', params: { id: u } }">{{ unitTitle(u) }}</RouterLink>
          <RouterLink v-if="w.vocab && APP.id === 'persianmeow'" class="chip-btn" :to="{ name: 'lesson', query: { vocab: level } }">{{ t('More {level} words', { level }) }}</RouterLink>
        </span>
      </div>
    </section>

    <ExamCertificate v-if="score.passed && pass" :level="level" :pass="pass" />
    <p v-if="retakeAt" class="small muted">{{ t('You can take it again from {date}.', { date: when(retakeAt) }) }}</p>
    <button type="button" class="btn primary" @click="$emit('leave')">{{ t('Continue') }}</button>
  </main>
</template>

<style scoped>
.exam-end { padding-block: 32px 64px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px }
.exam-end h1 { font-size: 1.8rem; font-weight: 800 }
.msg { max-width: 46ch }
.card { width: 100%; max-width: 460px; padding: 14px 16px; text-align: start }
.overall { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 8px }
.overall span { font-weight: 700 }
.overall b { font-family: var(--f-display); font-size: 2rem; font-weight: 800 }
.overall b.ok { color: var(--good) }
.overall b.no { color: var(--bad) }
.scores ul { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-direction: column; gap: 8px }
.row { display: grid; grid-template-columns: 96px 1fr auto; align-items: center; gap: 10px }
.r-name { font-weight: 600 }
.r-num { font-variant-numeric: tabular-nums; font-size: 0.9rem }
.r-skip { grid-column: 2 / 4 }
.meter.bad > i { background: var(--bad) }
.review h2 { font-size: 1.1rem; margin-bottom: 8px }
.weak { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px }
.links { display: flex; flex-wrap: wrap; gap: 6px }
.chip-btn { border: 1.5px solid var(--line); background: var(--surface); border-radius: 999px; padding: 4px 12px; font-size: 0.85rem; font-weight: 600; text-decoration: none; color: var(--accent) }
@media (max-width: 420px) { .row { grid-template-columns: 80px 1fr auto; gap: 8px } }
</style>
