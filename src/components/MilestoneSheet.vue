<script setup lang="ts">
import { computed, watch } from 'vue'
import { P, milestone } from '@/lib/store.ts'
import { MILESTONE_FISH } from '@/lib/motivation.ts'
import { APP, NAMES } from '@/app.ts'
import { t } from '@/i18n/index.ts'
import BottomSheet from './BottomSheet.vue'
import AppMascot from './AppMascot.vue'
import ShareButton from './ShareButton.vue'

/**
 * The streak-milestone celebration (7, 30, 50, 100 and 365 days): Pishi cheers, the fish reward is shown, and the
 * learner can share it. With motivational messages off the fish still arrive but nothing pops up.
 */
const open = computed(() => milestone.value !== null && P.settings.motivation)
watch(() => [milestone.value, P.settings.motivation] as const, ([m, on]) => { if (m !== null && !on) milestone.value = null }, { immediate: true })

const n = computed(() => milestone.value ?? 0)
const line = computed(() =>
  n.value >= 365 ? t('A whole year, every single day. {mascot} is speechless.', NAMES)
    : n.value >= 100 ? t('One hundred days! You are a legend.')
      : n.value >= 50 ? t('Fifty days in a row. That is a real habit.')
        : n.value >= 30 ? t('A whole month without missing a day!')
          : t('One full week! Keep it going.'))
const shareLine = computed(() => t('I have a {n}-day streak learning with {app}!', { n: n.value, app: APP.fullName }))
const close = () => { milestone.value = null }
</script>

<template>
  <BottomSheet :open="open" labelledby="ms-title" @close="close">
    <div v-if="open" class="ms">
      <AppMascot mood="cheer" :size="130" class="ms-cat" />
      <p class="ms-flame" aria-hidden="true">🔥 <b>{{ n }}</b></p>
      <h2 id="ms-title" class="ms-title">{{ t('{n}-day streak!', { n }) }}</h2>
      <div class="ms-fa fa keep" :lang="APP.target" :dir="APP.targetDir">{{ APP.mascot.lines.cheer.fa }}</div>
      <p class="muted">{{ line }}</p>
      <p class="ms-fish" role="status"><span aria-hidden="true">{{ APP.coin }}</span> {{ t('+{n} fish for {mascot}', { ...NAMES, n: MILESTONE_FISH[n] ?? 0 }) }}</p>
      <div class="ms-acts">
        <ShareButton card :text="shareLine" />
        <button type="button" class="btn primary" @click="close">{{ t('Continue') }}</button>
      </div>
    </div>
  </BottomSheet>
</template>

<style scoped>
.ms { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding-block: 8px }
.ms-flame { margin: 0; font-size: 2.6rem; line-height: 1; animation: ms-pop 0.6s cubic-bezier(0.2, 1.6, 0.4, 1) }
.ms-flame b { font-family: var(--f-display); color: var(--saffron) }
.ms-title { font-family: var(--f-display); font-size: 1.7rem; font-weight: 800 }
.ms-fa { font-size: 2rem; font-weight: 700; color: var(--accent) }
.ms-fish { margin: 0; padding: 6px 14px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-weight: 700 }
.ms-acts { display: flex; gap: 10px; align-items: flex-start; flex-wrap: wrap; justify-content: center }
.ms-cat { animation: ms-bounce 1.2s ease-in-out 2 }
@keyframes ms-pop { 0% { transform: scale(0.3); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
@keyframes ms-bounce { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-10px) } }
@media (prefers-reduced-motion: reduce) { .ms-flame, .ms-cat { animation: none } }
</style>
