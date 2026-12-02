<script setup lang="ts">
import { onMounted } from 'vue'
import type { CardEx } from '@/lib/exercises.ts'
import type { Phrase } from '@/content/types.ts'
import { sentenceSpeaker } from '@/content/sentenceSpeakers.ts'
import FaText from '../FaText.vue'
import SpeakButton from '../SpeakButton.vue'
import PassageText from '../PassageText.vue'
import DialogueList from '../DialogueList.vue'
import RichText from '../RichText.vue'
import CastSays from '../CastSays.vue'
import PromptBox from './PromptBox.vue'
import { speak } from '@/lib/speech.ts'
import { P, paused } from '@/lib/store.ts'

const props = defineProps<{ ex: CardEx }>()
// A new word is played as it appears (unless autoplay is off or the learner can't listen now).
onMounted(() => {
  if (props.ex.word?.fa && P.settings.autoplay && !paused('listen')) speak(props.ex.word.fa)
})
// Grammar examples are said by a cast member; the alphabet card (no unit) stays with the narrator.
const speaker = (e: Phrase) => (props.ex.unitId && !props.ex.dialogue ? sentenceSpeaker(e, props.ex.unitId) : undefined)
</script>

<template>
  <div v-if="ex.word" class="word">
    <span v-if="ex.word.emoji" class="pic" aria-hidden="true">{{ ex.word.emoji }}</span>
    <PromptBox :prompt="{ fa: ex.word.fa, tr: ex.word.tr, en: ex.word.en, audio: ex.word.fa }" />
  </div>
  <div v-else class="card body">
    <RichText v-if="ex.html" :html="ex.html" class="lead" />
    <ul v-if="ex.examples?.length" class="examples">
      <li v-for="(e, i) in ex.examples" :key="i">
        <CastSays v-if="speaker(e)" :name="speaker(e)!.name" :text="e.fa" :voice="speaker(e)!.gender" size="sm">
          <SpeakButton :text="e.fa" :voice="speaker(e)!.gender" />
          <div class="ex-text">
            <FaText :fa="e.fa" :tr="e.tr" inline keep-tr />
            <span class="muted">{{ e.en }}</span>
          </div>
        </CastSays>
        <template v-else>
          <SpeakButton v-if="e.fa.includes('·')" :text="e.fa.split('·')[0].trim()" />
          <SpeakButton :text="e.fa.split('·').pop()!.trim()" />
          <div class="ex-text">
            <FaText :fa="e.fa" :tr="e.tr" inline keep-tr />
            <span class="muted">{{ e.en }}</span>
          </div>
        </template>
      </li>
    </ul>
    <PassageText v-if="ex.passage" :paragraphs="ex.passage" />
    <DialogueList v-if="ex.dialogue" :lines="ex.dialogue" :unit-id="ex.unitId" />
  </div>
</template>

<style scoped>
.body { display: flex; flex-direction: column; gap: 16px }
.word { display: flex; flex-direction: column; align-items: center; gap: 10px }
.word > :deep(.prompt) { width: 100% }
.pic { font-size: 4rem; line-height: 1 }
.lead { font-size: 1.02rem }
.examples { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px }
.examples li { display: flex; gap: 12px; align-items: center }
.ex-text { display: flex; flex-direction: column; min-width: 0 }
</style>
