<script setup lang="ts">
import { ref } from 'vue'
import { t } from '@/i18n/index.ts'

/**
 * A password field with a show / hide eye. It stays a real type="password" input with name and autocomplete,
 * so browsers and password managers offer to save and fill it.
 */
defineProps<{ id: string; autocomplete: 'current-password' | 'new-password' }>()
const model = defineModel<string>({ required: true })
const shown = ref(false)
</script>

<template>
  <span class="pw">
    <input
      :id="id" v-model="model" :type="shown ? 'text' : 'password'" name="password" :autocomplete="autocomplete"
      minlength="8" required autocapitalize="off" spellcheck="false"
    />
    <button
      type="button" class="eye" :aria-pressed="shown" :aria-controls="id"
      :aria-label="shown ? t('Hide password') : t('Show password')" :title="shown ? t('Hide password') : t('Show password')"
      @click="shown = !shown"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        <path v-if="shown" d="M4 4l16 16" />
      </svg>
    </button>
  </span>
</template>

<style scoped>
.pw { position: relative; display: flex }
.pw input { flex: 1; min-width: 0; padding-inline-end: 48px }
.eye {
  position: absolute; inset-block: 0; inset-inline-end: 4px; width: 42px; display: grid; place-items: center;
  background: none; border: 0; color: var(--muted); cursor: pointer; border-radius: 10px;
}
.eye:hover, .eye[aria-pressed='true'] { color: var(--ink) }
.eye:focus-visible { outline: 2px solid var(--lapis); outline-offset: -4px }
</style>
