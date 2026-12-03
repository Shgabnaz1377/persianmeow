<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Level } from '@/content/types.ts'
import { LEVELS } from '@/content/course.ts'
import { P } from '@/lib/store.ts'
import { account } from '@/lib/account.ts'
import { certDate, type ExamPass } from '@/lib/exam.ts'
import { certLine, drawCertificate, savePicture, type CertData } from '@/lib/shareCard.ts'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'
import AppIcon from './AppIcon.vue'
import ShareButton from './ShareButton.vue'

/** The certificate for a passed end-of-level exam: shown as a card, shared or saved as a picture. */
const props = defineProps<{ level: Level; pass: ExamPass; compact?: boolean }>()

const data = computed<CertData>(() => ({
  app: APP.fullName,
  level: props.level,
  levelName: LEVELS.find((l) => l.level === props.level)?.name ?? '',
  score: props.pass.score,
  date: certDate(props.pass.date, P.settings.lang),
  name: account.profile?.name || P.me.name || P.me.nameFa || undefined,
}))
const line = computed(() => certLine(data.value))
const shareText = computed(() => t('I passed the {level} exam on {app} with {pct}%!', { level: props.level, app: APP.fullName, pct: props.pass.score }))
const picture = () => drawCertificate(data.value)
const note = ref('')
async function save() {
  const blob = await picture().catch(() => null)
  note.value = blob && savePicture(blob, `${APP.id}-${props.level}.png`) ? '' : t('Saving is not available here.')
}
</script>

<template>
  <div class="cert" :class="{ compact }">
    <div class="c-card" role="img" :aria-label="line">
      <span class="c-kicker">{{ t('Certificate') }}</span>
      <b v-if="data.name" class="c-name">{{ data.name }}</b>
      <span class="c-level">{{ level }}</span>
      <span class="c-passed">{{ t('{level} passed', { level }) }}</span>
      <span class="c-line">{{ line }}</span>
    </div>
    <div class="c-acts">
      <ShareButton card :picture="picture" :text="shareText" />
      <button type="button" class="btn ghost sm" @click="save"><AppIcon name="arrow" class="dl" /> {{ t('Save image') }}</button>
    </div>
    <p v-if="note" class="small muted" role="status">{{ note }}</p>
  </div>
</template>

<style scoped>
.cert { display: flex; flex-direction: column; align-items: center; gap: 10px; width: 100%; max-width: 420px }
.c-card { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 18px 16px; border-radius: 20px; border: 3px solid var(--saffron); background: var(--surface); text-align: center }
.c-kicker { font-size: 0.75rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); font-weight: 700 }
.c-name { font-size: 1.15rem }
.c-level { font-family: var(--f-display); font-size: 3rem; font-weight: 800; color: var(--accent); line-height: 1.1 }
.c-passed { font-weight: 800; font-size: 1.15rem }
.c-line { font-size: 0.85rem; color: var(--muted); margin-top: 4px }
.compact .c-card { padding: 12px }
.compact .c-level { font-size: 2.2rem }
.c-acts { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; align-items: flex-start }
.dl { width: 16px; height: 16px; transform: rotate(-90deg) }
[dir='rtl'] .dl { transform: rotate(-90deg) }
</style>
