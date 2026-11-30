<script setup lang="ts">
import { computed } from 'vue'
import { ARIA_MISTAKES, ASEMAN_SONGS, VENUS_DIARY, songSearchUrl, type Local } from '@/content/castCorners.ts'
import { lang, t } from '@/i18n/index.ts'
import AppIcon from '@/components/AppIcon.vue'
import CastSays from '@/components/CastSays.vue'
import FaText from '@/components/FaText.vue'
import SpeakButton from '@/components/SpeakButton.vue'

/**
 * The cast's corners (src/content/castCorners.ts): Aria's common mistakes, Venus' diary and Aseman's songs.
 * Persian is read by the host in their own voice (Aria: male, Venus and Aseman: female).
 */
const props = defineProps<{ which: 'mistakes' | 'diary' | 'songs' }>()
const loc = (l: Local) => (lang() === 'it' ? l.it : l.en)

const host = computed(() => ({
  mistakes: { name: 'Aria', voice: 'm' as const, title: t('Aria’s mistakes'), intro: t('I make all the mistakes first, so you don’t have to. Here is what I said, and what I should have said.') },
  diary: { name: 'Venus', voice: 'f' as const, title: t('Venus’ diary'), intro: t('I’m learning Persian just like you. My mistakes, my wins, and all the funny moments. If I can do it, you can too!') },
  songs: { name: 'Aseman', voice: 'f' as const, title: t('Learn with songs'), intro: t('I learned English with songs, so now I teach Persian with songs! Start with the title: one word or two in each.') },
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

    <ol v-else-if="which === 'diary'" class="items">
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

    <ol v-else class="items">
      <li v-for="s in ASEMAN_SONGS" :key="s.id" class="card item">
        <p class="eyebrow">{{ s.artist }}</p>
        <p class="right">
          <SpeakButton :text="s.title.fa" :voice="host.voice" />
          <span class="col"><FaText :fa="s.title.fa" :tr="s.title.tr" inline keep-tr /><span class="muted small">{{ loc(s.title.meaning) }}</span></span>
        </p>
        <p class="why small">{{ loc(s.note) }}</p>
        <a class="chip-btn listen" :href="songSearchUrl(s)" target="_blank" rel="noopener noreferrer">{{ t('Find it on YouTube') }}</a>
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
.listen { align-self: flex-start; text-decoration: none }
</style>
