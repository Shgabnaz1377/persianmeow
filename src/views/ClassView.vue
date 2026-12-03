<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { account } from '@/lib/account.ts'
import {
  activeLabel, addHomework, classHomework, classProgress, daysSinceActive, deleteHomework, homeworkProgress, joinLink,
  levelSummary, removeMember, setArchived, teacherClasses, weakWords, type Homework, type StudentRow, type TeacherClass,
} from '@/lib/classes.ts'
import { LEVELS, lessonsOf } from '@/content/course.ts'
import type { Level } from '@/content/types.ts'
import { shareText } from '@/lib/share.ts'
import { today } from '@/lib/store.ts'
import AppIcon from '@/components/AppIcon.vue'
import { APP } from '@/app.ts'
import { t, tn } from '@/i18n/index.ts'

/** The teacher's class page: the join code, homework (and who finished it) and each student's progress. */
const props = defineProps<{ id: string }>()

const cls = ref<TeacherClass | null>(null)
const rows = ref<StudentRow[]>([])
const homework = ref<Homework[]>([])
const loaded = ref(false)
const error = ref('')
const notice = ref('')

async function load() {
  if (!account.user || account.user.anon) return
  const [c, p, h] = await Promise.all([teacherClasses(), classProgress(props.id), classHomework(props.id)])
  cls.value = c.list.find((x) => x.id === props.id) ?? null
  rows.value = p.rows
  homework.value = h.list
  error.value = c.error ?? p.error ?? h.error ?? ''
  loaded.value = true
}
watch([() => account.user?.id, () => props.id], () => void load(), { immediate: true })

const link = computed(() => (cls.value ? joinLink(cls.value.code) : ''))
async function share() {
  if (!cls.value) return
  const r = await shareText(t('Join my class “{name}” on {app}:', { name: cls.value.name, app: APP.fullName }), undefined, link.value)
  notice.value = r === 'copied' ? t('Link copied.') : r === 'failed' ? link.value : ''
}

async function archive(value: boolean) {
  if (!cls.value) return
  const e = await setArchived(cls.value.id, value)
  if (e) error.value = e
  else cls.value.archived = value
}

/* ---------- Students ---------- */

const todayN = today()
const nameOf = (r: StudentRow, i: number) => r.name.trim() || t('Student {n}', { n: i + 1 })
const students = computed(() => rows.value.map((r, i) => ({
  r,
  name: nameOf(r, i),
  active: activeLabel(daysSinceActive(r, todayN)),
  levels: levelSummary(r.done).filter((l) => l.lessonsDone > 0),
  passed: LEVELS.map((l) => l.level).filter((l) => r.passed?.[l] === true),
  weak: weakWords(r.weak).slice(0, 5),
})))
const removing = ref('')
async function remove(userId: string) {
  const e = await removeMember(props.id, userId)
  removing.value = ''
  if (e) { error.value = e; return }
  rows.value = rows.value.filter((r) => r.user_id !== userId)
}

/* ---------- Homework ---------- */

const hwRows = computed(() => homework.value.map((h) => {
  const per = students.value.map((s) => ({ id: s.r.user_id, name: s.name, p: homeworkProgress(h.items, s.r.done) }))
  return {
    h,
    labels: homeworkProgress(h.items, {}).list.map((i) => i.label),
    finished: per.filter((x) => x.p.complete),
    open: per.filter((x) => !x.p.complete),
  }
}))
const dueText = (due: string | null) => (due ? t('Due {date}', { date: new Date(`${due}T12:00:00`).toLocaleDateString() }) : '')
async function dropHomework(id: number) {
  const e = await deleteHomework(id)
  if (e) error.value = e
  else homework.value = homework.value.filter((h) => h.id !== id)
}

const adding = ref(false)
const level = ref<Level>(LEVELS[0].level)
const picked = reactive(new Set<string>())
const due = ref('')
const busy = ref(false)
const units = computed(() => LEVELS.find((l) => l.level === level.value)?.units ?? [])
const toggle = (item: string) => { if (picked.has(item)) picked.delete(item); else picked.add(item) }
const pickedLabels = computed(() => homeworkProgress([...picked], {}).list.map((i) => i.label))
async function saveHomework() {
  busy.value = true
  const e = await addHomework(props.id, [...picked], due.value || null)
  busy.value = false
  if (e) { error.value = e; return }
  picked.clear()
  due.value = ''
  adding.value = false
  homework.value = (await classHomework(props.id)).list
}
</script>

<template>
  <main class="wrap page klass">
    <p><RouterLink class="back" :to="{ name: 'teach' }"><AppIcon name="arrow" /> {{ t('Your classes') }}</RouterLink></p>

    <section v-if="!account.enabled" class="card block">
      <p>{{ t('Classes need accounts, and accounts are not switched on for this copy of the app.') }}</p>
    </section>
    <section v-else-if="!account.ready || (account.user && !account.user.anon && !loaded)" class="card block"><p class="muted">{{ t('Checking…') }}</p></section>
    <section v-else-if="!account.user || account.user.anon || !cls" class="card block">
      <h2>{{ t('This class is not one of yours.') }}</h2>
      <p v-if="error" class="err small" role="alert">{{ error }}</p>
    </section>

    <template v-else>
      <header class="card block head">
        <div class="head-row">
          <h1>{{ cls.name }}</h1>
          <span v-if="cls.archived" class="chip">{{ t('Archived') }}</span>
        </div>
        <template v-if="!cls.archived">
          <p class="muted small">{{ t('Students join with this code, or with the link:') }}</p>
          <p class="code" :aria-label="t('Class code')">{{ cls.code }}</p>
          <p class="link small">{{ link }}</p>
          <div class="row">
            <button type="button" class="btn primary sm" @click="share">{{ t('Share the link') }}</button>
            <button type="button" class="btn ghost sm" @click="archive(true)">{{ t('Archive class') }}</button>
          </div>
        </template>
        <template v-else>
          <p class="muted small">{{ t('An archived class takes no new students, and its homework no longer shows to students.') }}</p>
          <div class="row"><button type="button" class="btn ghost sm" @click="archive(false)">{{ t('Bring the class back') }}</button></div>
        </template>
        <p v-if="notice" class="small" role="status">{{ notice }}</p>
        <p v-if="error" class="err small" role="alert">{{ error }}</p>
      </header>

      <section class="card block">
        <div class="head-row">
          <h2>{{ t('Homework') }}</h2>
          <button v-if="!cls.archived && !adding" type="button" class="btn ghost sm" @click="adding = true">{{ t('Set homework') }}</button>
        </div>

        <form v-if="adding" class="hw-form" @submit.prevent="saveHomework">
          <div class="levels" role="radiogroup" :aria-label="t('Level')">
            <button
              v-for="l in LEVELS" :key="l.level" type="button" role="radio" class="chip-btn"
              :class="{ on: level === l.level }" :aria-checked="level === l.level" @click="level = l.level"
            >
              {{ l.level }}
            </button>
          </div>
          <ul class="pick">
            <li v-for="u in units" :key="u.id">
              <label class="check"><input type="checkbox" :checked="picked.has(u.id)" @change="toggle(u.id)" /> <b>{{ u.title }}</b></label>
              <details v-if="!picked.has(u.id)" class="lessons">
                <summary class="small muted">{{ t('Single lessons') }}</summary>
                <label v-for="l in lessonsOf(u)" :key="l.key" class="check small">
                  <input type="checkbox" :checked="picked.has(l.key)" @change="toggle(l.key)" /> {{ l.name }}
                </label>
              </details>
            </li>
          </ul>
          <p v-if="pickedLabels.length" class="small"><b>{{ t('Picked:') }}</b> {{ pickedLabels.join(', ') }}</p>
          <label class="small due">{{ t('Due date (optional)') }} <input v-model="due" type="date" /></label>
          <div class="row">
            <button type="submit" class="btn primary sm" :disabled="busy || !picked.size">{{ t('Give homework') }}</button>
            <button type="button" class="btn ghost sm" @click="adding = false; picked.clear()">{{ t('Cancel') }}</button>
          </div>
        </form>

        <p v-if="!homework.length && !adding" class="muted small">{{ t('No homework yet.') }}</p>
        <article v-for="x in hwRows" :key="x.h.id" class="hw">
          <p class="hw-items">{{ x.labels.join(', ') }}</p>
          <p class="muted small">
            <template v-if="x.h.due">{{ dueText(x.h.due) }} · </template>{{ t('{done} of {total} finished', { done: x.finished.length, total: students.length }) }}
          </p>
          <details v-if="students.length" class="small">
            <summary>{{ t('Who finished') }}</summary>
            <ul class="who">
              <li v-for="s in x.finished" :key="'f' + s.id"><AppIcon name="check" class="ok" /> {{ s.name }}</li>
              <li v-for="s in x.open" :key="'o' + s.id" class="muted">{{ s.name }} · {{ s.p.done }}/{{ s.p.total }}</li>
            </ul>
          </details>
          <button type="button" class="linkish small" @click="dropHomework(x.h.id)">{{ t('Delete homework') }}</button>
        </article>
      </section>

      <section class="block">
        <h2>{{ tn(students.length, '{n} student', '{n} students') }}</h2>
        <p v-if="!students.length" class="muted small">{{ t('No students yet. Send them the link above.') }}</p>
        <article v-for="s in students" :key="s.r.user_id" class="card student">
          <div class="head-row">
            <h3>{{ s.name }}</h3>
            <span class="muted small">{{ t('Last active: {when}', { when: s.active }) }}</span>
          </div>
          <dl class="stats">
            <div><dt>{{ t('Streak') }}</dt><dd><AppIcon name="flame" class="flame" /> {{ s.r.streak }}</dd></div>
            <div><dt>{{ t('XP this week') }}</dt><dd>{{ s.r.week_xp }}</dd></div>
            <div><dt>{{ t('Words learned') }}</dt><dd>{{ s.r.learned }}</dd></div>
          </dl>
          <p v-for="l in s.levels" :key="l.level" class="small">
            <b>{{ l.level }}</b> · {{ t('{done}/{total} units', { done: l.unitsDone, total: l.units }) }} · {{ tn(l.lessonsDone, '{n} lesson', '{n} lessons') }}
          </p>
          <p v-if="!s.levels.length" class="muted small">{{ t('No lessons finished yet.') }}</p>
          <p v-if="s.passed.length" class="small"><AppIcon name="trophy" class="trophy" /> {{ t('Level tests passed: {levels}', { levels: s.passed.join(', ') }) }}</p>
          <div v-if="s.weak.length" class="weak">
            <span class="small muted">{{ t('Missed most:') }}</span>
            <span v-for="w in s.weak" :key="w.fa" class="chip" :title="w.en"><span lang="fa" dir="auto">{{ w.fa }}</span> · {{ w.en }} ×{{ w.missed }}</span>
          </div>
          <div class="row">
            <button v-if="removing !== s.r.user_id" type="button" class="linkish small" @click="removing = s.r.user_id">{{ t('Remove from class') }}</button>
            <template v-else>
              <span class="small">{{ t('Remove {name} from this class?', { name: s.name }) }}</span>
              <button type="button" class="btn danger sm" @click="remove(s.r.user_id)">{{ t('Remove') }}</button>
              <button type="button" class="btn ghost sm" @click="removing = ''">{{ t('Keep') }}</button>
            </template>
          </div>
        </article>
      </section>
    </template>
  </main>
</template>

<style scoped>
.klass { gap: 12px; padding-top: 12px }
h1 { font-size: 1.4rem; font-weight: 800; overflow-wrap: anywhere }
h2 { font-size: 1.15rem; font-weight: 800 }
h3 { font-size: 1.05rem; font-weight: 800; overflow-wrap: anywhere }
.back { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; color: var(--muted); font-weight: 600 }
:global([dir='rtl']) .back .ico { transform: scaleX(-1) }
.block { display: flex; flex-direction: column; gap: 10px }
.head-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap }
.code { font-family: ui-monospace, monospace; font-size: 2rem; font-weight: 800; letter-spacing: 0.18em; color: var(--accent) }
.link { overflow-wrap: anywhere; color: var(--muted) }
.row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center }
.levels { display: flex; gap: 6px; flex-wrap: wrap }
.hw-form { display: flex; flex-direction: column; gap: 10px }
.pick { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; max-height: 50dvh; overflow-y: auto; border: 1px solid var(--line); border-radius: 12px; padding: 8px 10px }
.lessons { padding-inline-start: 26px; display: flex; flex-direction: column }
.lessons .check { display: flex; margin-top: 4px }
.check { display: inline-flex; gap: 8px; align-items: flex-start; cursor: pointer }
.check input { accent-color: var(--accent); width: 17px; height: 17px; flex: none; margin-top: 2px }
.due { display: flex; flex-direction: column; gap: 4px; font-weight: 600 }
.due input { padding: 8px 10px; border-radius: 10px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font: inherit; max-width: 220px }
.hw { border-top: 1px solid var(--line); padding-top: 10px; display: flex; flex-direction: column; gap: 4px; align-items: flex-start }
.hw-items { font-weight: 600 }
.who { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 3px }
.ok { color: var(--accent) }
.student { display: flex; flex-direction: column; gap: 8px }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0 }
.stats div { background: var(--sunk); border-radius: 10px; padding: 6px 8px; min-width: 0 }
.stats dt { font-size: 0.72rem; color: var(--muted) }
.stats dd { margin: 0; font-weight: 800; display: flex; align-items: center; gap: 4px }
.flame { color: var(--saffron); width: 16px; height: 16px }
.trophy { color: var(--saffron); width: 16px; height: 16px; vertical-align: -3px }
.weak { display: flex; gap: 6px; flex-wrap: wrap; align-items: center }
.weak .chip { text-transform: none; letter-spacing: 0; font-size: 0.8rem; white-space: normal }
.linkish { font: inherit; background: none; border: 0; padding: 0; color: var(--accent); text-decoration: underline; cursor: pointer }
.err { color: var(--bad); margin: 0 }
</style>
