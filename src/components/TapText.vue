<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { APP } from '@/app.ts'
import { useMarkedText } from '@/lib/vowelMarks.ts'
import { HINTS_OFF, tokenize } from '@/lib/wordLookup.ts'
import { speak } from '@/lib/speech.ts'
import { t } from '@/i18n/index.ts'
import FaText from './FaText.vue'

/**
 * A Persian sentence whose course words can be tapped for their Finglish and meaning (a small popover).
 * Single words, hard mode and level tests get plain FaText: there a hint would give the answer away.
 */
const props = withDefaults(defineProps<{
  fa: string
  tr?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  hideTr?: boolean
  keepFa?: boolean
  noHints?: boolean
}>(), { tr: '', size: 'md', hideTr: false, keepFa: false, noHints: false })

const hintsOff = inject(HINTS_OFF, false)
const shown = useMarkedText(() => props.fa, () => (props.hideTr ? '' : props.tr))
const tokens = computed(() => {
  const plain = tokenize(props.fa)
  const marked = shown.value.split(/\s+/).filter(Boolean)
  // Show the vowel-marked form of each word when the marks line up word for word.
  return plain.map((tok, i) => ({ ...tok, shown: marked.length === plain.length ? marked[i] : tok.text }))
})
const tappable = computed(() => !hintsOff && !props.noHints && tokens.value.length > 1 && tokens.value.some((x) => x.word))

const open = ref<number | null>(null)
const root = ref<HTMLElement | null>(null)
function tap(i: number) {
  open.value = open.value === i ? null : i
  const w = tokens.value[i]?.word
  if (open.value !== null && w) void speak(w.fa)
}
function outside(e: Event) {
  if (open.value !== null && root.value && !root.value.contains(e.target as Node)) open.value = null
}
onMounted(() => document.addEventListener('pointerdown', outside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside))
</script>

<template>
  <span v-if="tappable" ref="root" class="fw tap" :class="size">
    <span class="fa" :class="{ keep: keepFa || hideTr || !tr }" :lang="APP.target" :dir="APP.targetDir">
      <template v-for="(tok, i) in tokens" :key="i">
        <span v-if="tok.word" class="tok-wrap">
          <button type="button" class="tok" :aria-expanded="open === i" :aria-label="t('Meaning of {w}', { w: tok.text })" @click.stop="tap(i)">{{ tok.shown }}</button>
          <span v-if="open === i" class="pop" role="status" :dir="APP.uiDir">
            <b v-if="tok.word.tr" class="pop-tr">{{ tok.word.tr }}</b>
            <span>{{ tok.word.en }}</span>
          </span>
        </span>
        <span v-else>{{ tok.shown }}</span>
        {{ ' ' }}
      </template>
    </span>
    <span v-if="tr && !hideTr" class="tr" :dir="APP.uiDir">{{ tr }}</span>
  </span>
  <FaText v-else :fa="fa" :tr="tr" :size="size" :hide-tr="hideTr" :keep-fa="keepFa" />
</template>

<style scoped>
.fw { display: inline-flex; flex-direction: column; align-items: center; min-width: 0; max-width: 100% }
.fa { overflow-wrap: anywhere }
.tr { color: color-mix(in srgb, var(--ink) 78%, var(--bg)); overflow-wrap: anywhere; font-weight: 500 }
.sm .fa { font-size: 1.12rem; line-height: 1.55 } .sm .tr { font-size: 0.82rem }
.md .fa { font-size: 1.35rem; line-height: 1.6 } .md .tr { font-size: 0.95rem }
.lg .fa { font-size: 1.9rem; line-height: 1.6; font-weight: 600 } .lg .tr { font-size: 1.1rem }
.xl .fa { font-size: 2.8rem; line-height: 1.5; font-weight: 700 } .xl .tr { font-size: 1.3rem }
@media (max-width: 520px) { .xl .fa { font-size: 2.2rem } .lg .fa { font-size: 1.6rem } }
.tok-wrap { position: relative; display: inline-block }
.tok { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; border-bottom: 2px dotted color-mix(in srgb, var(--lapis) 60%, transparent); line-height: inherit }
.tok:hover, .tok[aria-expanded="true"] { color: var(--lapis) }
.pop { position: absolute; top: calc(100% + 4px); left: 50%; transform: translateX(-50%); z-index: 6; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 12px; border-radius: 12px; background: var(--ink); color: var(--bg); font-family: var(--f-body); font-size: 0.9rem; font-weight: 500; line-height: 1.3; white-space: nowrap; box-shadow: var(--shadow) }
.pop-tr { font-weight: 700 }
</style>

<style>
html.mode-latin .fw.tap .tr { color: var(--ink); font-size: 1.05rem }
html.mode-latin .fw.tap.xl .tr, html.mode-latin .fw.tap.lg .tr { font-size: 1.7rem; font-weight: 500 }
</style>
