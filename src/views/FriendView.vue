<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { account } from '@/lib/account.ts'
import { follow, parseFriendCode, previewCode, type Preview } from '@/lib/friends.ts'
import AppIcon from '@/components/AppIcon.vue'
import AppMascot from '@/components/AppMascot.vue'
import { t } from '@/i18n/index.ts'

/** An invite link (/#/friend/<code>): when signed in, offers to follow the learner who shared it. */
const props = defineProps<{ code: string }>()
const code = computed(() => parseFriendCode(props.code))
const here = computed(() => `/friend/${encodeURIComponent(props.code)}`)

type State = 'checking' | 'ready' | 'none' | 'mine' | 'unavailable' | 'error'
const state = ref<State>('checking')
const who = ref<Preview | null>(null)
const busy = ref(false)
const done = ref(false)
const error = ref('')

async function look() {
  if (!account.user || !code.value) return
  state.value = 'checking'
  const r = await previewCode(code.value)
  if (r === 'unavailable' || r === 'error') { state.value = r; return }
  who.value = r
  state.value = !r ? 'none' : r.mine ? 'mine' : 'ready'
}
watch([() => account.user?.id, code], () => void look(), { immediate: true })

async function go() {
  if (!code.value) return
  busy.value = true
  error.value = ''
  const r = await follow(code.value)
  busy.value = false
  if (r.error) error.value = r.error
  else done.value = true
}
</script>

<template>
  <main class="wrap page friend">
    <div class="title-row">
      <h1>{{ t('A friend invited you') }}</h1>
      <AppMascot :mood="done ? 'cheer' : 'wave'" :size="64" />
    </div>

    <section v-if="!code" class="card block">
      <h2>{{ t('This invite link is not complete.') }}</h2>
      <p class="muted">{{ t('Ask your friend to send it again.') }}</p>
    </section>

    <section v-else-if="!account.ready" class="card block"><p class="muted">{{ t('Checking…') }}</p></section>

    <!-- Signed out: an account comes first, then this page again. -->
    <section v-else-if="!account.user" class="card block">
      <span class="big-ico"><AppIcon name="user" /></span>
      <h2>{{ t('Sign in to follow your friend') }}</h2>
      <p class="muted">{{ t('Learn together: see each other’s weekly XP and streak on the friends board.') }}</p>
      <RouterLink class="btn primary" :to="{ name: 'account', query: { next: here } }">{{ t('Sign in') }}</RouterLink>
    </section>

    <section v-else-if="state === 'checking'" class="card block"><p class="muted">{{ t('Checking…') }}</p></section>

    <section v-else-if="state === 'unavailable'" class="card block">
      <h2>{{ t('Friends open soon.') }}</h2>
      <p class="muted">{{ t('Keep learning: your XP this week already counts.') }}</p>
    </section>

    <section v-else-if="state === 'error'" class="card block">
      <h2>{{ t('Friends could not be loaded. Try again later.') }}</h2>
      <button type="button" class="btn ghost" @click="look">{{ t('Try again') }}</button>
    </section>

    <section v-else-if="state === 'none'" class="card block">
      <h2>{{ t('No one can be followed with this code. Ask your friend for a new link.') }}</h2>
    </section>

    <section v-else-if="state === 'mine'" class="card block">
      <h2>{{ t('This is your own invite link.') }}</h2>
      <p class="muted">{{ t('Send it to your friends so they can follow you.') }}</p>
      <RouterLink class="btn primary" :to="{ name: 'league', query: { tab: 'friends' } }">{{ t('Your friends') }}</RouterLink>
    </section>

    <section v-else class="card block">
      <span class="big-ico"><AppIcon name="trophy" /></span>
      <template v-if="done || who?.following">
        <h2 role="status">{{ t('You follow {name}.', { name: who?.nickname ?? '' }) }}</h2>
        <RouterLink class="btn primary" :to="{ name: 'league', query: { tab: 'friends' } }">{{ t('Your friends') }}</RouterLink>
      </template>
      <template v-else>
        <h2>{{ who?.nickname }}</h2>
        <p class="muted">{{ t('Follow them to see their weekly XP and streak on your friends board. They are not told who follows them.') }}</p>
        <button type="button" class="btn primary" :disabled="busy" @click="go">{{ t('Follow {name}', { name: who?.nickname ?? '' }) }}</button>
        <p v-if="error" class="err small" role="alert">{{ error }}</p>
      </template>
    </section>
  </main>
</template>

<style scoped>
h1 { font-size: 1.6rem; font-weight: 800 }
.friend { gap: 12px; padding-top: 12px }
.title-row { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.block { display: flex; flex-direction: column; gap: 10px; align-items: flex-start }
.block h2 { font-size: 1.15rem; font-weight: 800 }
.block .btn.primary { align-self: stretch }
.big-ico { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--saffron-soft); color: var(--saffron); font-size: 1.5rem }
.err { color: var(--bad); margin: 0 }
</style>
