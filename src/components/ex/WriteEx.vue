<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { WriteEx } from '@/lib/exercises.ts'
import { MAX_WRITING, SELF_RATINGS, checklist, countWords, type SelfRating } from '@/lib/writing.ts'
import { P } from '@/lib/store.ts'
import AppIcon from '../AppIcon.vue'
import FaText from '../FaText.vue'
import { t } from '@/i18n/index.ts'

/**
 * Free writing: the task, a box to write in (Persian script or Finglish), a live word count and the checklist of
 * words to use, ticking as they appear. "Compare with a model answer" shows the model; the learner then rates
 * themselves (the v-model), and LessonView saves the text (v-model:text) in Progress.writing.
 */
const props = defineProps<{ ex: WriteEx; locked: boolean }>()
const rating = defineModel<string | null>({ default: null })
const text = defineModel<string>('text', { default: '' })
const input = ref<HTMLTextAreaElement | null>(null)
const comparing = ref(false)
/** The text written last time, to reread or improve. */
const before = P.writing[props.ex.unitId]

const words = computed(() => countWords(text.value))
const ticks = computed(() => checklist(props.ex.task, text.value))
const ticked = computed(() => ticks.value.filter(Boolean).length)
const enough = computed(() => words.value >= props.ex.task.minWords)

const LABELS: Record<SelfRating, () => string> = {
  yes: () => t('I did it'),
  almost: () => t('Almost'),
  'not-yet': () => t('Not yet'),
}

onMounted(() => {
  if (!text.value && before) text.value = before.text
  // On a phone the keyboard would cover the task: focus only where there is a real keyboard.
  if (!window.matchMedia?.('(pointer: coarse)').matches) input.value?.focus({ preventScroll: true })
})
</script>

<template>
  <div class="write">
    <p class="task">{{ ex.task.prompt }}</p>

    <section class="use" :aria-label="t('Try to use')">
      <h2 class="small-head">{{ t('Try to use') }} <span class="muted">{{ ticked }}/{{ ex.task.mustUse.length }}</span></h2>
      <ul class="checks">
        <li v-for="(m, i) in ex.task.mustUse" :key="i" :class="{ on: ticks[i] }">
          <span class="box" aria-hidden="true"><AppIcon v-if="ticks[i]" name="check" /></span>
          <FaText :fa="m.fa" :tr="m.tr" inline keep-fa keep-tr size="sm" />
          <span class="sr-only">{{ ticks[i] ? t('used') : t('not used yet') }}</span>
        </li>
      </ul>
    </section>

    <label class="sr-only" for="write-answer">{{ t('Your text, in Persian script or Finglish') }}</label>
    <textarea
      id="write-answer"
      ref="input"
      v-model="text"
      class="write-in"
      rows="7"
      dir="auto"
      lang="fa"
      :maxlength="MAX_WRITING"
      :placeholder="t('Write in Persian script or Finglish')"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      :readonly="locked"
    ></textarea>
    <p class="count" :class="{ ok: enough }" aria-live="polite">
      <AppIcon v-if="enough" name="check" />
      {{ t('{n} words (aim for {min} or more)', { n: words, min: ex.task.minWords }) }}
    </p>
    <p v-if="before && !comparing" class="muted small">{{ t('This is what you wrote last time: improve it, or start again.') }}</p>

    <button v-if="!comparing" type="button" class="btn ghost" :disabled="!words" @click="comparing = true">
      {{ t('Compare with a model answer') }}
    </button>

    <template v-else>
      <section class="model" :aria-label="t('A model answer')">
        <h2 class="small-head">{{ t('A model answer') }}</h2>
        <FaText :fa="ex.task.model.fa" :tr="ex.task.model.tr" keep-fa class="model-fa" />
        <p class="muted">{{ ex.task.model.en }}</p>
        <p class="small muted">{{ t('Yours does not have to look like it. Check that you answered the task, used the words above, and that your verbs and word order look like the model’s.') }}</p>
      </section>
      <fieldset class="rate">
        <legend class="small-head">{{ t('How did it go?') }}</legend>
        <div class="rate-btns">
          <button
            v-for="r in SELF_RATINGS"
            :key="r"
            type="button"
            class="btn sm"
            :class="rating === r ? 'primary' : 'ghost'"
            :aria-pressed="rating === r"
            :disabled="locked"
            @click="rating = r"
          >
            {{ LABELS[r]() }}
          </button>
        </div>
      </fieldset>
    </template>
  </div>
</template>

<style scoped>
.write { display: flex; flex-direction: column; gap: 14px }
.task { margin: 0; padding: 14px 16px; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; font-size: 1.05rem; font-weight: 600 }
.small-head { font-size: 0.95rem; font-weight: 700; margin: 0 0 6px }
.checks { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px }
.checks li { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; border: 1.5px solid var(--line); background: var(--surface) }
.checks li.on { border-color: var(--good); background: var(--good-bg) }
.box { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 6px; border: 2px solid var(--line); flex: none }
.checks li.on .box { border-color: var(--good); background: var(--good); color: var(--good-ink) }
.box :deep(.ico) { width: 14px; height: 14px }
.write-in { width: 100%; font-size: 1.15rem; line-height: 1.7; padding: 14px 16px; border-radius: 16px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); min-height: 170px; resize: vertical }
.write-in:focus { border-color: var(--lapis); outline: none }
.count { margin: -6px 0 0; font-size: 0.9rem; color: var(--muted); display: inline-flex; align-items: center; gap: 6px }
.count.ok { color: var(--good) }
.count :deep(.ico) { width: 16px; height: 16px }
.model { padding: 14px 16px; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; display: flex; flex-direction: column; gap: 8px }
.model-fa { align-items: flex-start; text-align: start }
.model-fa :deep(.fa) { font-size: 1.2rem; line-height: 1.9 }
.model p { margin: 0 }
.rate { border: 0; margin: 0; padding: 0 }
.rate-btns { display: flex; flex-wrap: wrap; gap: 8px }
</style>
