<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { lessonsOf, levelOf, unitById } from '@/content/course.ts'
import { P, lessonUnlocked, unitDone, unitProgress, unitUnlocked } from '@/lib/store.ts'
import AppIcon from '@/components/AppIcon.vue'
import FaText from '@/components/FaText.vue'
import SpeakButton from '@/components/SpeakButton.vue'
import StarNode from '@/components/StarNode.vue'
import MeowCat from '@/components/MeowCat.vue'
import { t } from '@/i18n/index.ts'
import RichText from '@/components/RichText.vue'
import DialogueList from '@/components/DialogueList.vue'
import PassageText from '@/components/PassageText.vue'
import { provideFaLevel } from '@/lib/vowelMarks.ts'
import CastFace from '@/components/CastFace.vue'
import FoldSection from '@/components/FoldSection.vue'
import { sentenceSpeaker } from '@/content/sentenceSpeakers.ts'
import type { Phrase, Sentence } from '@/content/types.ts'
import BottomSheet from '@/components/BottomSheet.vue'
import RepeatAfterMe from '@/components/RepeatAfterMe.vue'
import { rolesOf } from '@/lib/exercises.ts'
import { canShadow } from '@/lib/shadow.ts'
import type { SelfRating } from '@/lib/writing.ts'

const props = defineProps<{ id: string }>()
const router = useRouter()
const unit = computed(() => unitById.get(props.id))
provideFaLevel(computed(() => unit.value?.level))
// Who says each grammar example and sentence (the same speaker and voice as in the lessons).
const said = (p: Phrase) => (unit.value ? sentenceSpeaker(p, unit.value.id) : undefined)
/** The sentence open in "Repeat after me", if any. */
const repeating = ref<Sentence | null>(null)
const lessons = computed(() => (unit.value ? lessonsOf(unit.value) : []))
const faNum = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

const firstOpen = computed(() => lessons.value.find((l) => !P.done[l.key] && unit.value && lessonUnlocked(unit.value, l.key))?.key)
function state(key: string) {
  if (P.done[key]) return 'done' as const
  if (!unit.value || !lessonUnlocked(unit.value, key)) return 'locked' as const
  return key === firstOpen.value ? 'current' as const : 'open' as const
}
/** The sticky button: the first open lesson, or the first one again once the unit is done. */
const startKey = computed(() => firstOpen.value ?? (unit.value && unitDone(unit.value) ? lessons.value[0]?.key : undefined))
const startLabel = computed(() => {
  if (!unit.value) return ''
  if (unitDone(unit.value)) return t('Practise again')
  return unitProgress(unit.value) > 0 ? t('Continue') : t('Start')
})
/** After the unit: a checkpoint review, or the hard-mode replay that turns it gold. */
function goExtra(which: 'check' | 'hard') {
  if (unit.value) router.push({ name: 'lesson', query: { u: unit.value.id, [which]: '1' } })
}
/**
 * Role-play: optional practice after the Dialogue lesson. It gives XP but is not one of the unit's lessons,
 * so units already finished stay finished and nothing new is locked behind it.
 */
const roles = computed(() => (unit.value ? rolesOf(unit.value) : []))
const roleplayOpen = computed(() => !!unit.value && unitUnlocked(unit.value) && (!!P.done[`${unit.value.id}/dialogue`] || unitDone(unit.value)))
function roleplay(who: string) {
  if (unit.value) router.push({ name: 'lesson', query: { u: unit.value.id, k: 'roleplay', role: who } })
}
const shadowing = computed(() => !!unit.value && canShadow(unit.value))
/** The unit's free-writing task (when it has a Write lesson) and what the learner wrote for it. */
const writeLesson = computed(() => lessons.value.find((l) => l.kind === 'writing'))
const written = computed(() => (unit.value ? P.writing[unit.value.id] : undefined))
const RATED: Record<SelfRating, () => string> = { yes: () => t('I did it'), almost: () => t('Almost'), 'not-yet': () => t('Not yet') }
const writtenOn = (at: number) => new Date(at).toLocaleDateString()
function go(key: string) {
  const [u, k] = key.split('/')
  router.push({ name: 'lesson', query: { u, k } })
}
</script>

<template>
  <main v-if="unit" class="wrap page unit-page">
    <RouterLink to="/" class="back"><AppIcon name="arrow" /> {{ unit.level }} · {{ levelOf(unit).name }}</RouterLink>

    <section class="card head">
      <div class="head-row">
        <div class="head-text">
          <h1>{{ unit.title }} <FaText :fa="unit.fa" :tr="unit.tr" size="sm" inline keep-tr class="u-fa" /> <span v-if="P.gold[unit.id]" class="chip gold-chip"><AppIcon name="trophy" />{{ t('Gold') }}</span></h1>
          <p class="muted small">{{ unit.can }}</p>
        </div>
        <span class="head-side">
          <MeowCat :mood="unitDone(unit) ? 'cheer' : unitUnlocked(unit) ? 'wave' : 'sleep'" :size="56" />
        </span>
      </div>
      <p v-if="!unitUnlocked(unit)" class="tip"><b>{{ t('Locked.') }}</b> {{ t('Finish the unit before this one, or pass the {level} level test. You can still read everything below.', { level: unit.level }) }}</p>
      <ol class="nodes">
        <StarNode v-for="(l, i) in lessons" :key="l.key" :state="state(l.key)" :number="faNum(i + 1)" :label="P.done[l.key] ? t('{name}, finished', { name: l.name }) : l.name" @go="go(l.key)">{{ l.name }}</StarNode>
      </ol>
      <div v-if="roles.length >= 2 || shadowing" class="after speak-more">
        <template v-if="roles.length >= 2">
          <template v-if="roleplayOpen">
            <button v-for="r in roles" :key="r" type="button" class="chip-btn" @click="roleplay(r)">
              <AppIcon name="mic" /> {{ t('Role-play as {who}', { who: r }) }}
              <AppIcon v-if="P.done[`${unit.id}/roleplay`]" name="check" class="done-mark" />
            </button>
          </template>
          <p v-else class="small muted">{{ t('Role-play opens after the Dialogue lesson.') }}</p>
        </template>
        <RouterLink v-if="shadowing" class="chip-btn" :to="{ name: 'shadow', params: { id: unit.id } }"><AppIcon name="speaker" /> {{ t('Shadowing') }}</RouterLink>
      </div>
      <div v-if="unitDone(unit)" class="after">
        <button type="button" class="chip-btn" @click="goExtra('check')"><AppIcon name="review" /> {{ t('Checkpoint review') }}</button>
        <button type="button" class="chip-btn hard" :class="{ won: P.gold[unit.id] }" @click="goExtra('hard')"><AppIcon name="trophy" /> {{ P.gold[unit.id] ? t('Hard mode again') : t('Hard mode: go for gold') }}</button>
      </div>
    </section>

    <FoldSection :title="t('Tip')" open>
      <RichText :html="unit.tip" class="tip-text" />
    </FoldSection>

    <FoldSection v-for="(g, gi) in [unit.grammar, ...(unit.grammar2 ? [unit.grammar2] : [])]" :key="gi">
      <template #title>{{ t('Grammar') }}: {{ g.title }}</template>
      <RichText :html="g.body" />
      <ul class="list">
        <li v-for="(e, i) in g.examples" :key="i">
          <CastFace v-if="said(e)" :name="said(e)!.name" kind="avatar" :text="e.fa" :voice="said(e)!.gender" />
          <SpeakButton :text="e.fa" :voice="said(e)?.gender" />
          <span class="col"><FaText :fa="e.fa" :tr="e.tr" inline keep-tr /><span class="muted small">{{ e.en }}</span></span>
        </li>
      </ul>
    </FoldSection>

    <FoldSection :title="t('Words')" :badge="unit.words.length">
      <ul class="words">
        <li v-for="w in unit.words" :key="w.fa">
          <span class="btns"><SpeakButton :text="w.fa" /><SpeakButton :text="w.fa" slow /></span>
          <span class="col">
            <FaText :fa="w.fa" :tr="w.tr" inline keep-tr size="sm" />
            <span class="small">{{ w.en }}<span v-if="w.digit" class="fa keep digit" lang="fa"> {{ w.digit }}</span></span>
          </span>
        </li>
      </ul>
    </FoldSection>

    <FoldSection :title="t('Sentences')" :badge="unit.sentences.length">
      <ul class="list">
        <li v-for="(s, i) in unit.sentences" :key="i">
          <CastFace v-if="said(s)" :name="said(s)!.name" kind="avatar" :text="s.fa" :voice="said(s)!.gender" />
          <SpeakButton :text="s.fa" :voice="said(s)?.gender" />
          <span class="col"><FaText :fa="s.fa" :tr="s.tr" inline keep-tr /><span class="muted small">{{ s.en }}</span></span>
          <button v-if="s.tiles.length > 1" type="button" class="chip-btn rep" @click="repeating = s">{{ t('Repeat after me') }}</button>
        </li>
      </ul>
    </FoldSection>
    <BottomSheet :open="!!repeating" labelledby="ram-title" @close="repeating = null">
      <h2 id="ram-title" class="ram-title">{{ repeating && said(repeating) ? t('{name}: repeat after me', { name: said(repeating)!.name }) : t('Repeat after me') }}</h2>
      <RepeatAfterMe v-if="repeating" :key="repeating.fa" :sentence="repeating" :name="said(repeating)?.name" :voice="said(repeating)?.gender" />
    </BottomSheet>

    <FoldSection v-if="unit.dialogue?.length" :title="t('Dialogue')">
      <DialogueList :lines="unit.dialogue" :unit-id="unit.id" />
    </FoldSection>

    <FoldSection v-if="unit.reading">
      <template #title>{{ t('Reading') }}: {{ unit.reading.title }}</template>
      <PassageText :paragraphs="unit.reading.paragraphs" />
    </FoldSection>

    <FoldSection v-if="unit.writing && writeLesson" :open="!!written">
      <template #title>{{ t('Your writing') }}</template>
      <p class="small">{{ unit.writing.prompt }}</p>
      <template v-if="written">
        <p class="my-text fa keep" dir="auto" lang="fa">{{ written.text }}</p>
        <p class="small muted">{{ t('Written on {date}. You said: {rating}.', { date: writtenOn(written.at), rating: RATED[written.rating]() }) }}</p>
        <details class="model">
          <summary class="small">{{ t('A model answer') }}</summary>
          <FaText :fa="unit.writing.model.fa" :tr="unit.writing.model.tr" keep-fa class="model-fa" />
          <p class="muted small">{{ unit.writing.model.en }}</p>
        </details>
      </template>
      <p v-else class="small muted">{{ t('You have not written this one yet.') }}</p>
      <button v-if="state(writeLesson.key) !== 'locked'" type="button" class="chip-btn write-again" @click="go(writeLesson.key)">
        {{ written ? t('Write it again') : t('Start writing') }}
      </button>
    </FoldSection>

    <div v-if="unitUnlocked(unit) && startKey" class="start-bar">
      <button type="button" class="btn primary start" @click="go(startKey)">{{ startLabel }} <span class="start-sub">{{ lessons.find((l) => l.key === startKey)?.name }}</span></button>
    </div>
  </main>
  <main v-else class="wrap page">
    <h1>{{ t('Unit not found') }}</h1>
    <RouterLink to="/">{{ t('Back to the course') }}</RouterLink>
  </main>
</template>

<style scoped>
.unit-page { gap: 10px; padding-top: 12px; padding-bottom: calc(var(--tab-h) + 16px) }
.back { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); text-decoration: none; font-weight: 500; font-size: 0.92rem }
.back:hover { color: var(--ink) }
.head { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px }
.head-row { display: flex; justify-content: space-between; gap: 10px; align-items: flex-start }
.head-text { min-width: 0 }
.head h1 { font-size: 1.5rem; font-weight: 800; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px }
.u-fa :deep(.fa) { color: var(--accent) }
.head-side { display: flex; align-items: center; gap: 8px; flex: none }
.after { display: flex; flex-wrap: wrap; gap: 8px }
.after .chip-btn { display: inline-flex; align-items: center; gap: 6px; font-size: 0.85rem }
.after .ico { width: 16px; height: 16px }
.speak-more .chip-btn { text-decoration: none }
.speak-more p { margin: 0 }
.done-mark { color: var(--accent) }
.after .hard { border-color: var(--saffron); color: var(--ink); background: var(--saffron-soft) }
.gold-chip { display: inline-flex; align-items: center; gap: 4px; background: var(--saffron-bright); color: #3a2600; font-size: 0.8rem; font-weight: 800 }
.gold-chip .ico { width: 14px; height: 14px }
.nodes { list-style: none; margin: 0; padding: 4px 0 0; display: flex; justify-content: space-between; gap: 4px }
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px }
.list li, .words li { display: flex; align-items: center; gap: 12px }
.col { display: flex; flex-direction: column; min-width: 0 }
.words { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px 16px }
.words :deep(.spk), .list :deep(.spk) { width: 36px; height: 36px; border-radius: 10px }
.digit { font-size: 1.05em }
.rep { margin-inline-start: auto; flex: none; font-size: 0.78rem; padding: 4px 10px }
.ram-title { font-size: 1.1rem; margin: 0; padding-inline-end: 40px }
.tip-text { font-size: 0.95rem; color: var(--muted) }
.my-text { white-space: pre-wrap; font-size: 1.1rem; line-height: 1.8; margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk) }
.model summary { cursor: pointer; font-weight: 600 }
.model-fa { align-items: flex-start; margin-top: 6px }
.write-again { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px }
.write-again .ico { width: 16px; height: 16px }
.tip-text :deep(i), .tip-text :deep(b) { color: var(--ink) }
.btns { display: flex; flex-direction: column; gap: 4px }
.btns :deep(.spk + .spk) { width: 36px; height: 26px; border-radius: 8px; opacity: 0.85 }
/* Start / Continue stays in reach at the bottom of the screen, above the tab bar. */
.start-bar { position: sticky; bottom: calc(var(--tab-h) + 10px); z-index: 5; margin-top: 4px; padding-top: 6px }
.start { width: 100%; box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.18), 0 10px 24px -10px rgba(10, 123, 122, 0.6) }
.start-sub { font-weight: 500; opacity: 0.85 }
.start-sub::before { content: '· ' }
@media (max-width: 520px) {
  .head h1 { font-size: 1.3rem }
}
</style>
