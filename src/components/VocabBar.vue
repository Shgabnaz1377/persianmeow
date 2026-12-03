<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Level } from '@/content/types.ts'
import { P, today } from '@/lib/store.ts'
import { t } from '@/i18n/index.ts'
import type { VocabState } from '@/lib/vocabLesson.ts'

/** The level's "More words" track: how many of its words are known, and a button for the next round. */
const props = defineProps<{ level: Level }>()
const state = ref<VocabState | null>(null)
// The word list is big, so it loads with the lesson chunk, after the home page is on screen.
watch(() => [props.level, Object.keys(P.cards).length], async () => {
  const { vocabState } = await import('@/lib/vocabLesson.ts')
  state.value = vocabState(props.level, P.cards, today())
}, { immediate: true })
</script>

<template>
  <div v-if="state && state.total" class="vocab">
    <span class="v-ico" aria-hidden="true">📚</span>
    <div class="v-text">
      <b>{{ t('More {level} words', { level }) }}</b>
      <span class="muted small">{{ t('{n} of {total} learned', { n: state.learned, total: state.total }) }}<template v-if="state.due"> · {{ t('{n} to review', { n: state.due }) }}</template></span>
      <span class="bar" aria-hidden="true"><span :style="{ width: (100 * state.learned) / state.total + '%' }" /></span>
    </div>
    <RouterLink class="btn primary sm" :to="{ name: 'lesson', query: { vocab: level } }">
      {{ state.seen < state.total ? t('Learn') : t('Review') }}
    </RouterLink>
  </div>
</template>

<style scoped>
.vocab { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface) }
.v-ico { font-size: 1.3rem }
.v-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; line-height: 1.25 }
.bar { height: 5px; border-radius: 3px; background: var(--sunk); overflow: hidden; margin-top: 2px }
.bar span { display: block; height: 100%; background: var(--accent) }
</style>
