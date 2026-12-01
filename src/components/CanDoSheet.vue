<script setup lang="ts">
import { computed } from 'vue'
import type { Level } from '@/content/types.ts'
import { unitById } from '@/content/course.ts'
import { P, unitDone } from '@/lib/store.ts'
import { canDosFor } from '@/lib/canDo.ts'
import { canShadow } from '@/lib/shadow.ts'
import { t } from '@/i18n/index.ts'
import AppIcon from './AppIcon.vue'
import BottomSheet from './BottomSheet.vue'

/**
 * A level's can-do checklist: each statement is ticked when its units are finished, links to where it is
 * practised, and has the learner's own "I can do this".
 */
const props = defineProps<{ level: Level | null }>()
defineEmits<{ close: [] }>()

const rows = computed(() => {
  if (!props.level) return []
  return canDosFor().filter((c) => c.level === props.level).map((c) => {
    const units = c.unitIds.map((id) => unitById.get(id)).filter((u) => !!u)
    const done = units.filter(unitDone).length
    const next = units.find((u) => !unitDone(u)) ?? units[0]
    // Speaking practice on these units: a role-play (on the unit page, after its dialogue) and shadowing (B1–B2).
    const talk = units.find((u) => new Set((u.dialogue ?? []).map((l) => l.who)).size >= 2)
    const shadow = units.find(canShadow)
    return {
      id: c.id, text: c.text(), done, total: units.length, auto: units.length > 0 && done === units.length, next, extra: c.extraRoute,
      self: !!P.canSelf[c.id]?.on, talk, shadow,
    }
  })
})
const ticked = computed(() => rows.value.filter((r) => r.auto || r.self).length)

function toggle(id: string, on: boolean) {
  P.canSelf[id] = { on, at: Date.now() }
}
</script>

<template>
  <BottomSheet :open="!!level" labelledby="cando-title" @close="$emit('close')">
    <h2 id="cando-title" class="c-title">{{ t('{level}: what you can do', { level: level ?? '' }) }}</h2>
    <p class="muted small">{{ t('Ticked by itself when you finish the units, or tick it yourself when you feel sure. {n} of {total}.', { n: ticked, total: rows.length }) }}</p>
    <ul class="cando">
      <li v-for="r in rows" :key="r.id" class="row" :class="{ yes: r.auto || r.self }">
        <span class="mark" :class="{ on: r.auto || r.self }" aria-hidden="true"><AppIcon v-if="r.auto || r.self" name="check" /></span>
        <div class="main">
          <b>{{ r.text }}</b>
          <span class="small muted">
            {{ r.auto ? t('Done: all its units are finished.') : t('{n} of {total} units finished', { n: r.done, total: r.total }) }}
          </span>
          <span class="links">
            <RouterLink v-if="r.next" class="small" :to="{ name: 'unit', params: { id: r.next.id } }">{{ r.next.title }}</RouterLink>
            <RouterLink v-if="r.extra" class="small" :to="{ name: r.extra }">{{ t('Talk about yourself') }}</RouterLink>
            <RouterLink v-if="r.talk" class="small" :to="{ name: 'unit', params: { id: r.talk.id } }">{{ t('Role-play') }}</RouterLink>
            <RouterLink v-if="r.shadow" class="small" :to="{ name: 'shadow', params: { id: r.shadow.id } }">{{ t('Shadowing') }}</RouterLink>
          </span>
          <label v-if="!r.auto" class="self small"><input type="checkbox" :checked="r.self" @change="toggle(r.id, ($event.target as HTMLInputElement).checked)" /> {{ t('I can do this') }}</label>
        </div>
      </li>
    </ul>
  </BottomSheet>
</template>

<style scoped>
.c-title { font-family: var(--f-display); font-size: 1.3rem; padding-inline-end: 40px }
.cando { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px }
.row { display: flex; gap: 12px; align-items: flex-start }
.mark { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--sunk); color: var(--muted) }
.mark .ico { width: 16px; height: 16px }
.mark.on { background: var(--accent); color: var(--accent-ink) }
.main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px }
.main b { font-size: 0.95rem; line-height: 1.3 }
.links { display: flex; gap: 12px; flex-wrap: wrap }
.links a { color: var(--accent); font-weight: 600 }
.self { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; align-self: flex-start }
.self input { accent-color: var(--accent); width: 16px; height: 16px }
</style>
