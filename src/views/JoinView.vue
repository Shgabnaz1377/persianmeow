<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { account } from '@/lib/account.ts'
import { joinClass, joinState, parseClassCode, previewClass, teacherName, type Lookup } from '@/lib/classes.ts'
import { rememberReturn } from '@/lib/returnTo.ts'
import AppIcon from '@/components/AppIcon.vue'
import MeowCat from '@/components/MeowCat.vue'
import { t } from '@/i18n/index.ts'

/** A class join link (/#/join/<code>): with a saved account, join the class; a guest is asked to save their progress first. */
const props = defineProps<{ code: string }>()
const code = computed(() => parseClassCode(props.code))
const here = computed(() => `/join/${encodeURIComponent(props.code)}`)

const look = ref<Lookup>('checking')
const joined = ref(false)
const busy = ref(false)
const error = ref('')
const state = computed(() => joinState(account, code.value, look.value, joined.value))
const preview = computed(() => (look.value && typeof look.value === 'object' ? look.value : null))
const teacher = computed(() => teacherName(preview.value?.teacher_name))

async function check() {
  if (!account.user || account.user.anon || !code.value) return
  look.value = 'checking'
  look.value = await previewClass(code.value)
}
watch([() => account.user?.id, () => account.user?.anon, code], () => void check(), { immediate: true })

/** Leaving for the account page (and maybe Google): come back here afterwards. */
const toAccount = () => rememberReturn(here.value)

async function join() {
  if (!code.value) return
  busy.value = true
  error.value = ''
  const r = await joinClass(code.value)
  busy.value = false
  if (r.error) error.value = r.error
  else joined.value = true
}
</script>

<template>
  <main class="wrap page join">
    <div class="title-row">
      <h1>{{ t('Join a class') }}</h1>
      <MeowCat :mood="state === 'joined' || state === 'member' ? 'cheer' : 'wave'" :size="64" />
    </div>

    <section v-if="state === 'off'" class="card block">
      <p>{{ t('Classes need accounts, and accounts are not switched on for this copy of the app.') }}</p>
    </section>

    <section v-else-if="state === 'bad-code'" class="card block">
      <h2>{{ t('This class link is not complete.') }}</h2>
      <p class="muted">{{ t('Ask your teacher to send it again.') }}</p>
    </section>

    <section v-else-if="state === 'checking'" class="card block"><p class="muted">{{ t('Checking…') }}</p></section>

    <section v-else-if="state === 'signed-out' || state === 'guest'" class="card block">
      <span class="big-ico"><AppIcon name="user" /></span>
      <h2>{{ state === 'guest' ? t('Save your progress to join the class') : t('Create a free account to join the class') }}</h2>
      <p class="muted">{{ t('Your teacher needs to know it is you. Everything you learned so far comes with you.') }}</p>
      <RouterLink class="btn primary" :to="{ name: 'account', query: { next: here } }" @click="toAccount">
        {{ state === 'guest' ? t('Save my progress') : t('Create account or sign in') }}
      </RouterLink>
    </section>

    <section v-else-if="state === 'unavailable'" class="card block">
      <h2>{{ t('Classes open soon.') }}</h2>
      <p class="muted">{{ t('Keep learning: everything you do now will show in your class.') }}</p>
    </section>

    <section v-else-if="state === 'error'" class="card block">
      <h2>{{ t('Classes could not be loaded. Try again later.') }}</h2>
      <button type="button" class="btn ghost" @click="check">{{ t('Try again') }}</button>
    </section>

    <section v-else-if="state === 'none'" class="card block">
      <h2>{{ t('No class has this code. Ask your teacher for the link again.') }}</h2>
    </section>

    <section v-else-if="state === 'own'" class="card block">
      <h2>{{ t('This is your own class.') }}</h2>
      <p class="muted">{{ t('Send this link to your students so they can join.') }}</p>
      <RouterLink class="btn primary" :to="{ name: 'teach' }">{{ t('Your classes') }}</RouterLink>
    </section>

    <section v-else-if="state === 'joined' || state === 'member'" class="card block">
      <span class="big-ico"><AppIcon name="check" /></span>
      <h2 role="status">{{ t('You are in {name}.', { name: preview?.class_name ?? '' }) }}</h2>
      <p class="muted">{{ t('Homework from {teacher} will show on your home page.', { teacher }) }}</p>
      <RouterLink class="btn primary" :to="{ name: 'home' }">{{ t('Start learning') }}</RouterLink>
    </section>

    <section v-else class="card block">
      <span class="big-ico"><AppIcon name="book" /></span>
      <h2>{{ preview?.class_name }}</h2>
      <p>{{ t('Teacher: {teacher}', { teacher }) }}</p>
      <p class="muted small">{{ t('Your teacher will see your name and your learning: last active day, streak, XP, lessons done, words learned, words you miss most and level tests. Not your email. You can leave the class any time on your account page.') }}</p>
      <button type="button" class="btn primary" :disabled="busy" @click="join">{{ t('Join {name}', { name: preview?.class_name ?? '' }) }}</button>
      <p v-if="error" class="err small" role="alert">{{ error }}</p>
    </section>
  </main>
</template>

<style scoped>
h1 { font-size: 1.6rem; font-weight: 800 }
.join { gap: 12px; padding-top: 12px }
.title-row { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.block { display: flex; flex-direction: column; gap: 10px; align-items: flex-start }
.block h2 { font-size: 1.15rem; font-weight: 800; overflow-wrap: anywhere }
.block .btn.primary { align-self: stretch }
.big-ico { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--saffron-soft); color: var(--saffron); font-size: 1.5rem }
.err { color: var(--bad); margin: 0 }
</style>
