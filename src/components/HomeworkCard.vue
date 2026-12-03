<script setup lang="ts">
import { computed } from 'vue'
import { account } from '@/lib/account.ts'
import { classes, homeworkToShow, teacherName } from '@/lib/classes.ts'
import { P } from '@/lib/store.ts'
import AppIcon from '@/components/AppIcon.vue'
import { t } from '@/i18n/index.ts'

/** On the home page: homework from the learner's teachers, with a tick for every unit or lesson already done. */
const shown = computed(() => (account.enabled && account.user && !account.user.anon ? homeworkToShow(classes.homework, P.done).slice(0, 2) : []))
const dueText = (due: string | null) => (due ? t('Due {date}', { date: new Date(`${due}T12:00:00`).toLocaleDateString() }) : '')
</script>

<template>
  <section v-for="{ h, p } in shown" :key="h.id" class="hw" :aria-label="t('Homework from {teacher}', { teacher: teacherName(h.teacher_name) })">
    <div class="hw-head">
      <b class="hw-title">{{ t('Homework from {teacher}', { teacher: teacherName(h.teacher_name) }) }}</b>
      <span class="chip" :class="p.complete ? 'accent' : 'saffron'">{{ p.done }}/{{ p.total }}</span>
    </div>
    <p v-if="h.due" class="muted small">{{ dueText(h.due) }}</p>
    <ul class="items">
      <li v-for="i in p.list" :key="i.item">
        <RouterLink class="item" :class="{ done: i.done }" :to="{ name: 'unit', params: { id: i.unitId } }">
          <AppIcon :name="i.done ? 'check' : 'book'" class="tick" />
          <span>{{ i.label }}</span>
          <span class="sr-only">{{ i.done ? t('done') : t('to do') }}</span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.hw { flex: none; margin: 8px max(16px, env(safe-area-inset-left, 0px)) 0; padding: 8px 12px; border-radius: 14px; background: var(--lapis-soft); display: flex; flex-direction: column; gap: 4px }
.hw-head { display: flex; align-items: center; justify-content: space-between; gap: 8px }
.hw-title { font-size: 0.95rem; min-width: 0; overflow-wrap: anywhere }
.items { list-style: none; margin: 0; padding: 0 0 2px; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: thin }
.item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; text-decoration: none; color: var(--ink); background: var(--surface); border: 1.5px solid var(--line); border-radius: 999px; padding: 4px 10px; font-size: 0.85rem; font-weight: 600 }
.item.done { border-color: var(--accent); color: var(--accent) }
.tick { width: 15px; height: 15px; flex: none }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap }
</style>
