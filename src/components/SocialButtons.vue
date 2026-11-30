<script setup lang="ts">
import type { Provider } from '@/lib/account.ts'
import { t } from '@/i18n/index.ts'

/** "Continue with Google / Apple / Facebook" buttons, for the providers switched on (VITE_AUTH_PROVIDERS). */
defineProps<{ providers: Provider[]; busy?: boolean }>()
defineEmits<{ pick: [Provider] }>()

const NAME: Record<Provider, string> = { google: 'Google', apple: 'Apple', facebook: 'Facebook' }
</script>

<template>
  <div class="social">
    <button v-for="p in providers" :key="p" type="button" class="sbtn" :class="p" :disabled="busy" @click="$emit('pick', p)">
      <svg v-if="p === 'google'" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.4-4.6 7l7.4 5.8c4.3-4 6.9-9.9 6.9-17.3z" />
        <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
      </svg>
      <svg v-else-if="p === 'apple'" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
        <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9c-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8 2.2-1.3 3.1-2.5c1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 .1-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z" />
      </svg>
      <svg v-else viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
        <path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z" />
      </svg>
      <span>{{ t('Continue with {provider}', { provider: NAME[p] }) }}</span>
    </button>
  </div>
</template>

<style scoped>
.social { display: flex; flex-direction: column; gap: 8px }
.sbtn {
  display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%;
  font: inherit; font-weight: 700; padding: 11px 14px; border-radius: 12px; cursor: pointer;
  border: 2px solid var(--line); background: var(--surface); color: var(--ink);
}
.sbtn:hover:not(:disabled) { border-color: var(--lapis) }
.sbtn:disabled { opacity: 0.6; cursor: default }
.sbtn.apple { background: #000; color: #fff; border-color: #000 }
.sbtn.facebook { background: #1877f2; color: #fff; border-color: #1877f2 }
</style>
