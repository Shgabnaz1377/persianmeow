<script setup lang="ts">
import { computed } from 'vue'
import { ARIA_MISTAKES, VENUS_DIARY, type Local } from '@/content/castCorners.ts'
import { lang, t } from '@/i18n/index.ts'
import AppIcon from '@/components/AppIcon.vue'
import CastSays from '@/components/CastSays.vue'
import FaText from '@/components/FaText.vue'
import SpeakButton from '@/components/SpeakButton.vue'

/**
 * The cast's corners (src/content/castCorners.ts): Aria's common mistakes and Venus' diary.
 * Persian is read by the host in their own voice (Aria: male, Venus: female). Aseman hosts Learn with music.
 */
const props = defineProps<{ which: 'mistakes' | 'diary' }>()
const loc = (l: Local) => (lang() === 'it' ? l.it : l.en)

const host = computed(() => ({
  mistakes: { name: 'Aria', voice: 'm' as const, title: t('{name}’s mistakes', { name: 'Aria' }), intro: t('I make all the mistakes first, so you don’t have to. Here is what I said, and what I should have said.') },
  diary: { name: 'Venus', voice: 'f' as const, title: t('{name}’s diary', { name: 'Venus' }), intro: t('I’m learning Persian just like you. My mistakes, my wins, and all the funny moments. If I can do it, you can too!') },
})[props.which])
</script>

<template>
  <main class="wrap page corner">
    <RouterLink :to="{ name: 'practice' }" class="back"><AppIcon name="arrow" /> {{ t('Practice') }}</RouterLink>
    <h1>{{ host.title }}</h1>
    <CastSays :name="host.name" size="sm"><p class="intro">{{ host.intro }}</p></CastSays>

    <ol v-if="which === 'mistakes'" class="items">
      <li v-for="m in ARIA_MISTAKES" :key="m.id" class="card item">
        <h2>{{ loc(m.title) }}</h2>
        <p class="wrong">
          <span class="tag no" aria-hidden="true">✗</span><span class="sr-only">{{ t('Wrong:') }}</span>
          <s><FaText :fa="m.wrong.fa" :tr="m.wrong.tr" inline keep-tr size="sm" /></s>
        </p>
        <p class="right">
          <span class="tag yes" aria-hidden="true">✓</span><span class="sr-only">{{ t('Right:') }}</span>
          <SpeakButton :text="m.right.fa" :voice="host.voice" />
          <span class="col"><FaText :fa="m.right.fa" :tr="m.right.tr" inline keep-tr size="sm" /><span class="muted small">{{ loc(m.right.meaning) }}</span></span>
        </p>
        <p class="why small">{{ loc(m.why) }}</p>
      </li>
    </ol>

    <ol v-else class="items">
      <li v-for="(d, i) in VENUS_DIARY" :key="d.id" class="card item diary">
        <p class="eyebrow">{{ t('Page {n}', { n: i + 1 }) }}</p>
        <h2>{{ loc(d.title) }}</h2>
        <p class="text">{{ loc(d.text) }}</p>
        <p class="right">
          <SpeakButton :text="d.word.fa" :voice="host.voice" />
          <span class="col"><FaText :fa="d.word.fa" :tr="d.word.tr" inline keep-tr size="sm" /><span class="muted small">{{ loc(d.word.meaning) }}</span></span>
        </p>
      </li>
    </ol>
  </main>
</template>

<style scoped>
.corner { gap: 12px; padding-top: 12px }
.back { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); text-decoration: none; font-weight: 500; font-size: 0.92rem }
.intro { margin: 0; font-size: 0.95rem }
.items { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px }
.item { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px }
.item h2 { font-size: 1.05rem; margin: 0 }
.item p { margin: 0 }
.wrong, .right { display: flex; align-items: center; gap: 10px }
.wrong s { text-decoration-color: var(--bad); text-decoration-thickness: 2px; opacity: 0.75 }
.tag { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; flex: none; font-size: 0.85rem }
.tag.no { background: var(--bad-bg); color: var(--bad) }
.tag.yes { background: var(--good-bg); color: var(--good) }
.col { display: flex; flex-direction: column; min-width: 0 }
.right :deep(.spk) { width: 36px; height: 36px; border-radius: 10px }
.why { color: var(--muted) }
.diary .text { font-style: italic }
</style>
