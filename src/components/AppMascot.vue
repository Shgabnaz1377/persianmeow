<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { catSvg, type Mood } from '@/lib/cat.ts'
import { canSpeak, isSpeaking, speak } from '@/lib/speech.ts'
import { APP, APP_ID, NAMES } from '@/app.ts'
import { t } from '@/i18n/index.ts'

/**
 * The app's mascot. Decorative unless a label is given.
 * - PersianMeow: Pishi the Persian cat, drawn in code (src/lib/cat.ts).
 * - Bego Ciao: Pizzi the pizza-bird, small WebP drawings (public-begociao/pizzi/, scripts/make-bego-art.mjs).
 *   While his line is being said (or `talking` is set) his beak opens and closes.
 * APP_ID is a build-time constant, so each build only carries its own mascot.
 */
const props = withDefaults(defineProps<{ mood?: Mood; size?: number | string; face?: boolean; label?: string; bubble?: string; bubbleFa?: string; talking?: boolean }>(), {
  mood: 'idle', size: 96, face: false, label: '', bubble: '', bubbleFa: '', talking: false,
})
const svg = computed(() => (APP_ID === 'begociao' ? '' : catSvg(props.mood, { face: props.face, title: props.label || undefined, collar: 'persian' })))
const px = computed(() => (typeof props.size === 'number' ? `${props.size}px` : props.size))

/** Pizzi's drawing for each mood (he has no sleeping face: closed eyes, as when he smiles). */
const PIZZI: Record<Mood, string> = { idle: 'talk', happy: 'happy_no_wave', cheer: 'love', sad: 'sad', think: 'surprised', sleep: 'happy_no_wave', wave: 'happy' }
const base = import.meta.env.BASE_URL
const pizzi = (file: string) => `${base}pizzi/${props.face ? `face_${file === 'talking' ? 'talking' : 'talk'}` : file}.webp`
const speaking = computed(() => props.talking || (!!props.bubbleFa && isSpeaking(props.bubbleFa)))
const open = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
watch(speaking, (s) => {
  if (timer) clearInterval(timer)
  timer = undefined
  open.value = false
  const still = typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (s && APP_ID === 'begociao' && !still) timer = setInterval(() => { open.value = !open.value }, 140)
}, { immediate: true })
onBeforeUnmount(() => { if (timer) clearInterval(timer) })
const img = computed(() => (APP_ID === 'begociao' ? pizzi(open.value ? 'talking' : PIZZI[props.mood]) : ''))
const talkImg = computed(() => (APP_ID === 'begociao' ? pizzi('talking') : ''))
</script>

<template>
  <span class="mascot" :class="[`m-${mood}`, { 'has-bubble': bubble, speaking }]">
    <span v-if="img" class="art pic" :style="{ width: px, height: px }" :role="label ? 'img' : undefined" :aria-label="label || undefined" :aria-hidden="label ? undefined : 'true'">
      <img :src="img" alt="" decoding="async" />
      <!-- the open-beak drawing, loaded with the first so talking never blinks -->
      <img v-if="speaking" :src="talkImg" alt="" class="pre" />
    </span>
    <!-- eslint-disable-next-line vue/no-v-html -- our own generated SVG, no user content -->
    <span v-else class="art" :style="{ width: px, height: px }" v-html="svg"></span>
    <component
      :is="bubbleFa && canSpeak(bubbleFa) ? 'button' : 'span'"
      v-if="bubble"
      class="bubble"
      :type="bubbleFa && canSpeak(bubbleFa) ? 'button' : undefined"
      :aria-label="bubbleFa && canSpeak(bubbleFa) ? t('Hear {mascot} say: {text}', { ...NAMES, text: bubble }) : undefined"
      @click="bubbleFa && canSpeak(bubbleFa) && speak(bubbleFa)"
    >
      <span v-if="bubbleFa" class="fa keep b-fa" :lang="APP.target" :dir="APP.targetDir">{{ bubbleFa }}</span>
      <span class="b-tr">{{ bubble }}</span>
    </component>
  </span>
</template>

<style scoped>
.mascot { display: inline-flex; align-items: center; gap: 10px; flex: none }
.pic { position: relative }
.pic img { width: 100%; height: 100%; object-fit: contain; display: block }
.pic img.pre { position: absolute; width: 1px; height: 1px; opacity: 0 }
/* Pizzi: a hop when happy, a little flap of the whole bird while waving. */
.m-wave .pic img:first-child { transform-origin: 50% 100%; animation: flap 1.6s ease-in-out infinite }
@keyframes flap { 0%, 100% { transform: rotate(0) } 25% { transform: rotate(-4deg) } 75% { transform: rotate(4deg) } }
.art { display: inline-block; flex: none }
.art :deep(svg) { width: 100%; height: 100%; overflow: visible }
.bubble { font: inherit; color: var(--ink); text-align: start; position: relative; background: var(--surface); border: 2px solid var(--line); border-radius: 16px; padding: 8px 12px; display: flex; flex-direction: column; line-height: 1.3; box-shadow: var(--shadow) }
.bubble::before { content: ''; position: absolute; left: -9px; top: 50%; width: 14px; height: 14px; background: var(--surface); border-left: 2px solid var(--line); border-bottom: 2px solid var(--line); transform: translateY(-50%) rotate(45deg) }
button.bubble { cursor: pointer }
button.bubble:hover { border-color: var(--accent) }
.b-fa { font-size: 1.15rem; font-weight: 700 }
.b-tr { font-weight: 600; font-size: 0.95rem }

/* Life: blink, sway the tail, bounce when cheering, wave the paw, breathe while asleep. */
.art :deep(.eye) { transform-box: fill-box; transform-origin: center; animation: blink 5s infinite }
.art :deep(.tail) { transform-box: fill-box; transform-origin: 0% 90%; animation: sway 3.2s ease-in-out infinite }
.m-cheer .art { animation: bounce 0.9s ease-in-out infinite }
.m-cheer .art :deep(.sparkles) { animation: twinkle 1.2s ease-in-out infinite }
.m-wave .art :deep(.wave-paw) { transform-box: fill-box; transform-origin: 30% 100%; animation: wave 1.1s ease-in-out infinite }
.m-sleep .art { animation: breathe 3.6s ease-in-out infinite }
.m-sad .art :deep(.tear) { animation: drip 2.4s ease-in infinite }
.m-happy .art { animation: hop 0.6s ease-out 1 }
@keyframes blink { 0%, 94%, 100% { transform: scaleY(1) } 97% { transform: scaleY(0.1) } }
@keyframes sway { 0%, 100% { transform: rotate(0) } 50% { transform: rotate(-7deg) } }
@keyframes bounce { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-8%) } }
@keyframes twinkle { 0%, 100% { opacity: 1 } 50% { opacity: 0.35 } }
@keyframes wave { 0%, 100% { transform: rotate(0) } 50% { transform: rotate(-22deg) } }
@keyframes breathe { 0%, 100% { transform: scale(1) } 50% { transform: scale(1.03) } }
@keyframes drip { 0% { transform: translateY(0); opacity: 1 } 100% { transform: translateY(12px); opacity: 0 } }
@keyframes hop { 0% { transform: translateY(0) } 40% { transform: translateY(-10%) } 100% { transform: translateY(0) } }
@media (prefers-reduced-motion: reduce) { .art, .art :deep(*) { animation: none !important } }
</style>

<style>
/* Right-to-left interface: the bubble sits on the other side of the mascot, so its tail flips. Unscoped on purpose (needs <html dir>). */
[dir='rtl'] .mascot:not(.hero-cat) > .bubble::before { left: auto; right: -9px; transform: translateY(-50%) rotate(-135deg) }
</style>
