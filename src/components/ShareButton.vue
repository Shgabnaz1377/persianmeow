<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { shareText } from '@/lib/share.ts'
import { cardData, drawCard, shareCard } from '@/lib/shareCard.ts'
import { P } from '@/lib/store.ts'
import { t } from '@/i18n/index.ts'

/**
 * Share a line about the learner's progress with a link to the app: the phone's share sheet, or a copy to the
 * clipboard where there is none. `small` makes it a plain text link (where space is tight). With `card`, a
 * picture of the progress (streak, XP, the word of the day) goes with it where the phone can share files.
 * `url` links somewhere other than the app's home (an invite link). `picture` draws another picture instead (a certificate).
 */
const props = defineProps<{ text: string; small?: boolean; label?: string; card?: boolean; url?: string; picture?: () => Promise<Blob | null> }>()
const note = ref('')
let timer = 0
// Drawn ahead, so the share sheet opens straight from the tap (browsers want it close to the gesture).
let picture: Promise<Blob | null> | null = null
const draw = () => (props.picture ? props.picture() : drawCard(cardData(P.streak, P.xp))).catch(() => null)
onMounted(() => { if (props.card) picture = draw() })

async function go() {
  const r = props.card ? await shareCard(props.text, () => (picture ??= draw())) : await shareText(props.text, undefined, props.url)
  note.value = r === 'copied' ? t('Copied. Paste it anywhere to share.') : r === 'failed' ? t('Sharing is not available here.') : ''
  window.clearTimeout(timer)
  if (note.value) timer = window.setTimeout(() => { note.value = '' }, 3500)
}
</script>

<template>
  <span class="share" :class="{ small }">
    <button type="button" :class="small ? 'share-link' : 'btn ghost sm'" @click="go">
      <svg viewBox="0 0 24 24" aria-hidden="true" class="s-ico"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5" /><path d="M5 12v7.5h14V12" /></g></svg>
      {{ label || t('Share') }}
    </button>
    <span v-if="note" class="s-note small" role="status">{{ note }}</span>
  </span>
</template>

<style scoped>
.share { display: inline-flex; flex-direction: column; align-items: center; gap: 4px; position: relative }
.share .btn { display: inline-flex; align-items: center; gap: 6px }
.s-ico { width: 18px; height: 18px; flex: none }
.share-link { display: inline-flex; align-items: center; gap: 3px; padding: 0; border: 0; background: none; font: inherit; color: var(--accent); font-weight: 700; cursor: pointer; text-align: start }
.share-link .s-ico { width: 14px; height: 14px }
.small { align-items: flex-start }
/* As a link the note floats, so it never makes the page taller. */
.small .s-note { position: absolute; top: 100%; inset-inline-start: 0; z-index: 5; white-space: nowrap; background: var(--ink); color: var(--bg); padding: 4px 8px; border-radius: 8px }
.s-note { color: var(--accent); font-weight: 600 }
</style>
