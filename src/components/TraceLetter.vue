<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Letter } from '@/content/alphabet.ts'
import { letterForms } from '@/content/alphabet.ts'
import { alphaOf, scoreTrace, type TraceScore } from '@/lib/trace.ts'
import AppIcon from './AppIcon.vue'
import { t } from '@/i18n/index.ts'

/**
 * Write a letter by tracing it with a finger, pen or mouse. The letter is drawn large and faint under a
 * drawing canvas; "Done" renders the letter and the strokes into small offscreen masks and scores how much
 * of the letter was covered (src/lib/trace.ts). "Write from memory" hides the guide until Done.
 */
const props = defineProps<{ letter: Letter }>()

const forms = computed(() => letterForms(props.letter))
const formIdx = ref(0)
const text = computed(() => forms.value[formIdx.value]?.text ?? props.letter.fa)
const memory = ref(false)
const result = ref<TraceScore | null>(null)
const showGuide = computed(() => !memory.value || result.value !== null)

const pad = ref<HTMLDivElement>()
const guide = ref<HTMLCanvasElement>()
const ink = ref<HTMLCanvasElement>()
/** Strokes as lists of points, in 0–1 coordinates of the square pad, so they survive a resize. */
let strokes: [number, number][][] = []
let current: [number, number][] | null = null
const hasInk = ref(false)
let size = 0 // CSS pixels
let dpr = 1

const MASK = 128
const INK_WIDTH = 0.05 // of the pad's side
const FILL = 0.7 // the letter fills this much of the pad

function fontOf(el: HTMLElement) {
  const cs = getComputedStyle(el)
  return { family: cs.fontFamily, weight: cs.fontWeight }
}

/** Font size and position that centre the letter's drawn shape (not its text box) in a square of side s. */
function placeGlyph(ctx: CanvasRenderingContext2D, s: number, el: HTMLElement) {
  const { family, weight } = fontOf(el)
  ctx.direction = 'rtl'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `${weight} 100px ${family}`
  const m = ctx.measureText(text.value)
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 60
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 60
  const k = (s * FILL) / Math.max(w, h)
  ctx.font = `${weight} ${100 * k}px ${family}`
  const x = s / 2 - ((m.actualBoundingBoxRight - m.actualBoundingBoxLeft) * k) / 2
  const y = s / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * k) / 2
  return { x, y }
}

function drawStrokes(ctx: CanvasRenderingContext2D, s: number, color: string) {
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = s * INK_WIDTH
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const st of strokes) drawStroke(ctx, st, s)
}
function drawStroke(ctx: CanvasRenderingContext2D, st: [number, number][], s: number, from = 0) {
  if (!st.length) return
  if (st.length === 1) {
    ctx.beginPath()
    ctx.arc(st[0][0] * s, st[0][1] * s, ctx.lineWidth / 2, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  ctx.beginPath()
  const a = st[Math.max(0, from - 1)]
  ctx.moveTo(a[0] * s, a[1] * s)
  for (let i = Math.max(1, from); i < st.length; i++) ctx.lineTo(st[i][0] * s, st[i][1] * s)
  ctx.stroke()
}

const inkColor = () => (ink.value ? getComputedStyle(ink.value).color : '#000')

function paintGuide() {
  const c = guide.value
  const ctx = c?.getContext('2d')
  if (!c || !ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, c.width, c.height)
  const s = size * dpr
  ctx.fillStyle = getComputedStyle(c).color
  const { x, y } = placeGlyph(ctx, s, c)
  ctx.fillText(text.value, x, y)
}
function paintInk() {
  const c = ink.value
  const ctx = c?.getContext('2d')
  if (!c || !ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, c.width, c.height)
  drawStrokes(ctx, size * dpr, inkColor())
}

function resize() {
  const el = pad.value
  if (!el || !guide.value || !ink.value) return
  size = el.clientWidth
  dpr = window.devicePixelRatio || 1
  for (const c of [guide.value, ink.value]) {
    c.width = Math.round(size * dpr)
    c.height = Math.round(size * dpr)
  }
  paintGuide()
  paintInk()
}

async function fontsReady() {
  if (!guide.value) return
  const { family, weight } = fontOf(guide.value)
  try {
    await document.fonts?.load(`${weight} 100px ${family}`, text.value)
  } catch { /* draw with whatever font is there */ }
}

/* Pointer drawing */
function point(e: PointerEvent): [number, number] {
  const r = ink.value!.getBoundingClientRect()
  return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
}
function onDown(e: PointerEvent) {
  if (e.button > 0) return
  ink.value?.setPointerCapture?.(e.pointerId)
  result.value = null
  current = [point(e)]
  strokes.push(current)
  hasInk.value = true
  const ctx = ink.value?.getContext('2d')
  if (ctx) {
    ctx.fillStyle = inkColor()
    ctx.lineWidth = size * dpr * INK_WIDTH
    drawStroke(ctx, current, size * dpr)
  }
}
function onMove(e: PointerEvent) {
  if (!current) return
  const from = current.length
  const evs = e.getCoalescedEvents?.() ?? []
  for (const ev of evs.length ? evs : [e]) current.push(point(ev))
  const ctx = ink.value?.getContext('2d')
  if (!ctx) return
  ctx.strokeStyle = inkColor()
  ctx.lineWidth = size * dpr * INK_WIDTH
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  drawStroke(ctx, current, size * dpr, from)
}
function onUp() {
  current = null
}

function clear() {
  strokes = []
  current = null
  hasInk.value = false
  result.value = null
  paintInk()
}

/** Renders the letter and the strokes into small masks and scores them. */
function done() {
  if (!guide.value) return
  const mk = () => {
    const c = document.createElement('canvas')
    c.width = MASK
    c.height = MASK
    return c.getContext('2d', { willReadFrequently: true })
  }
  const g = mk()
  const k = mk()
  if (!g || !k) return
  g.fillStyle = '#000'
  const { x, y } = placeGlyph(g, MASK, guide.value)
  g.fillText(text.value, x, y)
  drawStrokes(k, MASK, '#000')
  const glyphMask = { width: MASK, height: MASK, data: alphaOf(g.getImageData(0, 0, MASK, MASK).data) }
  const inkMask = { width: MASK, height: MASK, data: alphaOf(k.getImageData(0, 0, MASK, MASK).data) }
  result.value = scoreTrace(glyphMask, inkMask)
}

const feedback = computed(() => {
  const r = result.value
  if (!r) return ''
  if (r.verdict === 'empty') return t('Draw the letter first.')
  if (r.verdict === 'great') return t('Great! That looks like the letter.')
  if (r.verdict === 'close') return t('Nearly. Go over the whole letter.')
  return t('Try again: follow the shape of the letter.')
})
const pct = computed(() => Math.round((result.value?.coverage ?? 0) * 100))

/* Repaint in the right colours when the theme changes. */
let ro: ResizeObserver | null = null
let mo: MutationObserver | null = null
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null
const repaint = () => { paintGuide(); paintInk() }

onMounted(async () => {
  await fontsReady()
  resize()
  if (typeof ResizeObserver === 'function' && pad.value) {
    ro = new ResizeObserver(() => { if (pad.value && pad.value.clientWidth !== size) resize() })
    ro.observe(pad.value)
  }
  mo = new MutationObserver(repaint)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
  mq?.addEventListener('change', repaint)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  mo?.disconnect()
  mq?.removeEventListener('change', repaint)
})

watch(() => props.letter, () => { formIdx.value = 0 })
watch(text, async () => {
  clear()
  await nextTick()
  await fontsReady()
  paintGuide()
})
watch(showGuide, () => nextTick(paintGuide))
</script>

<template>
  <div class="trace">
    <div class="forms-pick" role="group" :aria-label="t('Letter shape')">
      <button
        v-for="(f, i) in forms" :key="f.label" type="button" class="chip-btn" :class="{ on: formIdx === i }"
        :aria-pressed="formIdx === i" @click="formIdx = i"
      >
        <span class="fa keep" lang="fa">{{ f.text }}</span> {{ t(f.label) }}
      </button>
    </div>

    <div ref="pad" class="pad">
      <canvas ref="guide" class="guide fa" :class="{ hide: !showGuide }" aria-hidden="true"></canvas>
      <canvas
        ref="ink" class="ink" role="img" :aria-label="t('Drawing area: write {name}', { name: letter.name })"
        @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @lostpointercapture="onUp"
      ></canvas>
    </div>

    <p class="muted small hint">
      {{ memory ? t('Write the letter from memory, then press Done.') : t('Trace the letter with your finger or mouse, then press Done.') }}
    </p>

    <label class="memory">
      <input v-model="memory" type="checkbox" @change="clear" />
      {{ t('Write from memory') }}
    </label>

    <div class="actions">
      <button type="button" class="btn ghost sm" :disabled="!hasInk" @click="clear">
        <AppIcon name="review" /> {{ t('Clear') }}
      </button>
      <button type="button" class="btn primary sm" @click="done">
        <AppIcon name="check" /> {{ t('Done') }}
      </button>
    </div>

    <p class="result" :class="result?.verdict" aria-live="polite">
      <template v-if="result">
        <b>{{ feedback }}</b>
        <span v-if="result.verdict !== 'empty'" class="muted small"> {{ t('{pct}% of the letter covered', { pct }) }}</span>
      </template>
    </p>
  </div>
</template>

<style scoped>
.trace { display: flex; flex-direction: column; gap: 10px; align-items: center }
.forms-pick { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center }
.forms-pick .fa { font-size: 1.1rem; line-height: 1 }
.pad { position: relative; width: min(100%, 320px); aspect-ratio: 1; border-radius: 18px; background: var(--sunk); border: 1.5px dashed var(--line); touch-action: none; user-select: none; -webkit-user-select: none; overflow: hidden }
.pad canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block }
/* Canvas colours come from the theme tokens: the guide reads `color`, so it is faint in light and dark. */
.guide { color: var(--muted); opacity: 0.35; transition: opacity 0.2s }
.guide.hide { opacity: 0 }
.ink { color: var(--accent); cursor: crosshair; touch-action: none }
.hint { text-align: center }
.memory { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; font-size: 0.92rem; cursor: pointer }
.memory input { width: 18px; height: 18px; accent-color: var(--accent) }
.actions { display: flex; gap: 10px; justify-content: center }
.result { min-height: 1.6em; text-align: center; border-radius: 12px; padding: 0 12px }
.result .small { display: block; margin-top: 2px }
.result.great { background: var(--good-bg); color: var(--good); padding: 8px 12px }
.result.close { background: var(--saffron-soft); color: var(--saffron); padding: 8px 12px }
.result.retry, .result.empty { background: var(--bad-bg); color: var(--bad); padding: 8px 12px }
</style>
