<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { castMember, faceUrl, avatarUrl, waveUrl, type Mood } from '@/content/cast.ts'
import { castReaction, reactionTick } from '@/lib/castMood.ts'
import type { VoiceId } from '@/content/speakers.ts'
import { isSpeaking } from '@/lib/speech.ts'

/**
 * A cast member's face.
 * - kind 'avatar': the round picture next to a dialogue line.
 * - kind 'bust': the drawing that talks; while `text` is being said (in `voice`, when given) the mouth
 *   opens and closes about 7 times a second (idle ↔ _talk). With prefers-reduced-motion it stays still.
 * - The bust also reacts to the learner (src/lib/castMood.ts): it waves hello, cheers after a right answer and
 *   looks sad or puzzled after a wrong one, talking with the matching face, and it breathes gently while idle.
 * The drawings are static files of each app (src/content/cast.ts): PersianMeow's in public/characters/, Bego Ciao's in
 * public-begociao/cast/, where a speaker name gets its face by name and voice.
 */
const props = withDefaults(defineProps<{
  name: string
  kind?: 'avatar' | 'bust'
  /** The line this face says: its mouth moves while that line plays. */
  text?: string
  voice?: VoiceId
  /** Force talking (e.g. for a line that is playing in a mode the face cannot see). */
  talking?: boolean
  /** Follow the lesson's reactions (cheer, sad, wave). Off: always the plain face. */
  reacts?: boolean
}>(), { kind: 'bust', text: undefined, voice: undefined, talking: false, reacts: true })

const c = computed(() => castMember(props.name, props.voice))
const base = import.meta.env.BASE_URL

const reduced = ref(false)
let mq: MediaQueryList | null = null
const onMq = () => { reduced.value = !!mq?.matches }
if (typeof window !== 'undefined' && window.matchMedia) {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  onMq()
  mq.addEventListener?.('change', onMq)
}

const speaking = computed(() => props.talking || (!!props.text && isSpeaking(props.text, props.voice)))
const open = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
function stopTimer() {
  if (timer) clearInterval(timer)
  timer = undefined
  open.value = false
}
watch([speaking, reduced, () => props.kind], ([s, r, k]) => {
  stopTimer()
  if (s && !r && k === 'bust') timer = setInterval(() => { open.value = !open.value }, 140)
}, { immediate: true })
/** The drawing for the current reaction: still face, and the talking frame (waving has none: it talks happy). */
const reaction = computed(() => (props.reacts ? castReaction.value : 'idle'))
const mood = computed<Mood>(() => (reaction.value === 'wave' ? 'happy' : reaction.value))
const stillUrl = computed(() => {
  if (!c.value) return ''
  return reaction.value === 'wave' && !speaking.value ? waveUrl(base, c.value.id) : faceUrl(base, c.value.id, mood.value)
})
const talkUrl = computed(() => (c.value ? faceUrl(base, c.value.id, mood.value, true) : ''))

// Load every face of this character once, so switching mood never shows a blank frame.
watch(() => (props.kind === 'bust' && props.reacts ? c.value?.id : undefined), (id) => {
  if (!id || typeof Image === 'undefined') return
  for (const m of ['happy', 'sad', 'confused'] as const) {
    new Image().src = faceUrl(base, id, m)
    new Image().src = faceUrl(base, id, m, true)
  }
  new Image().src = waveUrl(base, id)
}, { immediate: true })

// A short movement for each reaction (Web Animations, so the gentle idle breathing in CSS keeps going after).
const bust = ref<HTMLElement | null>(null)
const MOVES: Partial<Record<string, Keyframe[]>> = {
  happy: [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-9%) scale(1.04)', offset: 0.35 }, { transform: 'translateY(0) scale(1)', offset: 0.7 }, { transform: 'translateY(-3%)', offset: 0.85 }, { transform: 'translateY(0)' }],
  sad: [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(4%) rotate(-3deg)', offset: 0.4 }, { transform: 'translateY(3%) rotate(2deg)', offset: 0.75 }, { transform: 'translateY(0) rotate(0)' }],
  confused: [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)', offset: 0.3 }, { transform: 'rotate(5deg)', offset: 0.6 }, { transform: 'rotate(0)' }],
  wave: [{ transform: 'translateY(0)' }, { transform: 'translateY(-5%)', offset: 0.3 }, { transform: 'translateY(0)', offset: 0.6 }, { transform: 'translateY(-2%)', offset: 0.8 }, { transform: 'translateY(0)' }],
}
watch(reactionTick, () => {
  const move = MOVES[reaction.value]
  if (!props.reacts || reduced.value || !move || !bust.value?.animate) return
  bust.value.animate(move, { duration: reaction.value === 'happy' ? 650 : 750, easing: 'ease-out' })
})

onBeforeUnmount(() => {
  stopTimer()
  mq?.removeEventListener?.('change', onMq)
})
</script>

<template>
  <img
    v-if="c && kind === 'avatar'"
    class="cast-avatar"
    :class="{ speaking }"
    :src="avatarUrl(base, c.id)"
    :alt="name"
    loading="lazy"
    decoding="async"
    width="64"
    height="64"
  />
  <span v-else-if="c" ref="bust" class="cast-bust" :class="[{ speaking }, 'r-' + reaction]" role="img" :aria-label="name">
    <img :src="stillUrl" alt="" decoding="async" :class="{ off: open }" />
    <img :src="talkUrl" alt="" decoding="async" class="talk" :class="{ off: !open }" />
  </span>
</template>

<style scoped>
.cast-avatar { display: block; width: 32px; height: 32px; border-radius: 50%; object-fit: cover; background: var(--sunk); flex: none; box-shadow: 0 0 0 2px var(--surface) }
.cast-avatar.speaking { box-shadow: 0 0 0 3px var(--saffron-bright) }
.cast-bust { position: relative; display: block; width: 100%; aspect-ratio: 400 / 540; flex: none }
.cast-bust img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain }
.cast-bust img.off { visibility: hidden }
/* Idle: a slow breath from the shoulders, so the face never looks frozen. */
.cast-bust { transform-origin: 50% 100% }
.cast-bust img { animation: breathe 3.8s ease-in-out infinite; transform-origin: 50% 100% }
.cast-bust.speaking img { animation-duration: 1.2s }
@keyframes breathe { 0%, 100% { transform: scale(1, 1) } 50% { transform: scale(1.012, 1.022) } }
@media (prefers-reduced-motion: reduce) { .cast-bust img { animation: none } }
</style>
