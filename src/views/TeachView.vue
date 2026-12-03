<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { account } from '@/lib/account.ts'
import { createClass, teacherClasses, type TeacherClass } from '@/lib/classes.ts'
import AppIcon from '@/components/AppIcon.vue'
import MeowCat from '@/components/MeowCat.vue'
import { t, tn } from '@/i18n/index.ts'

/** A teacher's classes: start a new one, open one to see its students and set homework. */
const router = useRouter()
const list = ref<TeacherClass[]>([])
const loaded = ref(false)
const error = ref('')
const name = ref('')
const busy = ref(false)
const showArchived = ref(false)

const canTeach = computed(() => !!account.user && !account.user.anon)
const open = computed(() => list.value.filter((c) => !c.archived))
const archived = computed(() => list.value.filter((c) => c.archived))

async function load() {
  if (!canTeach.value) return
  const r = await teacherClasses()
  list.value = r.list
  error.value = r.error ?? ''
  loaded.value = true
}
watch(() => [account.user?.id, account.user?.anon], () => void load(), { immediate: true })

async function create() {
  error.value = ''
  busy.value = true
  const r = await createClass(name.value)
  busy.value = false
  if (r.error || !r.id) { error.value = r.error ?? ''; return }
  name.value = ''
  void router.push({ name: 'class', params: { id: r.id } })
}
</script>

<template>
  <main class="wrap page teach">
    <div class="title-row">
      <h1>{{ t('Your classes') }}</h1>
      <MeowCat mood="happy" :size="64" />
    </div>

    <section v-if="!account.enabled" class="card block">
      <p>{{ t('Classes need accounts, and accounts are not switched on for this copy of the app.') }}</p>
    </section>
    <section v-else-if="!account.ready" class="card block"><p class="muted">{{ t('Checking…') }}</p></section>
    <section v-else-if="!canTeach" class="card block">
      <h2>{{ t('Teach for free') }}</h2>
      <p class="muted">{{ t('To start a class, sign in with an email or Google (a name-only guest cannot teach yet).') }}</p>
      <RouterLink class="btn primary" :to="{ name: 'account', query: { next: '/teach' } }">{{ t('Go to your account') }}</RouterLink>
    </section>

    <template v-else>
      <section class="card block">
        <h2>{{ t('Start a class') }}</h2>
        <p class="muted small">{{ t('You get a short code and a link to send your students. They join with a free account; you see their progress and can set homework.') }}</p>
        <form class="inline" @submit.prevent="create">
          <label for="class-name" class="sr-only">{{ t('Class name') }}</label>
          <input id="class-name" v-model="name" maxlength="60" :placeholder="t('Class name, e.g. Persian on Tuesdays')" />
          <button type="submit" class="btn primary sm" :disabled="busy || !name.trim()">{{ t('Create') }}</button>
        </form>
        <p v-if="error" class="err small" role="alert">{{ error }}</p>
      </section>

      <p v-if="!loaded" class="muted">{{ t('Checking…') }}</p>
      <p v-else-if="!list.length && !error" class="muted">{{ t('No classes yet.') }}</p>

      <ul v-if="open.length" class="classes">
        <li v-for="c in open" :key="c.id">
          <RouterLink class="card cls" :to="{ name: 'class', params: { id: c.id } }">
            <span class="cls-ico"><AppIcon name="book" /></span>
            <span class="cls-text">
              <b>{{ c.name }}</b>
              <span class="muted small">{{ tn(c.students, '{n} student', '{n} students') }} · <span class="code">{{ c.code }}</span></span>
            </span>
            <AppIcon name="chev" class="go" />
          </RouterLink>
        </li>
      </ul>

      <template v-if="archived.length">
        <button type="button" class="btn ghost sm" :aria-expanded="showArchived" @click="showArchived = !showArchived">
          {{ t('Archived classes ({n})', { n: archived.length }) }}
        </button>
        <ul v-if="showArchived" class="classes">
          <li v-for="c in archived" :key="c.id">
            <RouterLink class="card cls archived" :to="{ name: 'class', params: { id: c.id } }">
              <span class="cls-text"><b>{{ c.name }}</b><span class="muted small">{{ tn(c.students, '{n} student', '{n} students') }}</span></span>
              <AppIcon name="chev" class="go" />
            </RouterLink>
          </li>
        </ul>
      </template>
    </template>
  </main>
</template>

<style scoped>
h1 { font-size: 1.6rem; font-weight: 800 }
.teach { gap: 12px; padding-top: 12px }
.title-row { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.block { display: flex; flex-direction: column; gap: 10px }
.block h2 { font-size: 1.15rem; font-weight: 800 }
.inline { display: flex; gap: 8px }
.inline input { flex: 1; min-width: 0; padding: 10px 12px; border-radius: 12px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font-size: 1rem }
.inline input:focus { border-color: var(--lapis); outline: none }
.classes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px }
.cls { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--ink); padding: 12px 14px }
.cls.archived { opacity: 0.75 }
.cls-ico { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: var(--lapis-soft); color: var(--lapis); flex: none }
.cls-text { display: flex; flex-direction: column; min-width: 0; flex: 1; overflow-wrap: anywhere }
.go { transform: rotate(-90deg); color: var(--muted); flex: none }
:global([dir='rtl']) .go { transform: rotate(90deg) }
.code { font-family: ui-monospace, monospace; letter-spacing: 0.08em }
.err { color: var(--bad); margin: 0 }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap }
</style>
