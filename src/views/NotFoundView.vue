<script setup lang="ts">
import AppMascot from '@/components/AppMascot.vue'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'
import { onMounted, ref } from 'vue'

/**
 * A page added in a newer version can land here while this device still runs the cached older app
 * (the offline copy updates in the background). Look for a newer version once; if one comes in, load it.
 */
const KEY = `${APP.storage}:nf-update`
const checking = ref(false)
onMounted(async () => {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  let tried = ''
  try { tried = sessionStorage.getItem(KEY) ?? '' } catch { /* storage blocked */ }
  if (tried === location.hash) return // already reloaded for this address: it really does not exist
  const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined)
  if (!reg) return
  checking.value = true
  await reg.update().catch(() => {})
  const next = reg.installing ?? reg.waiting
  if (!next) { checking.value = false; return }
  try { sessionStorage.setItem(KEY, location.hash) } catch { /* storage blocked */ }
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
  next.postMessage({ type: 'SKIP_WAITING' })
  // Some browsers skip controllerchange: reload when the new version is active either way.
  next.addEventListener('statechange', () => { if (next.state === 'activated') location.reload() })
})
</script>

<template>
  <main class="wrap page nf">
    <AppMascot mood="think" :size="140" />
    <p class="fa keep big" :lang="APP.target" :dir="APP.targetDir">{{ APP.mascot.lines.notFound.fa }}</p>
    <p class="muted">{{ APP.mascot.lines.notFound.tr }} {{ t('(not found)') }}</p>
    <h1>{{ t('This page does not exist') }}</h1>
    <p v-if="checking" class="muted small" role="status">{{ t('Checking for a newer version of the app…') }}</p>
    <RouterLink class="btn primary" to="/">{{ t('Back to the course') }}</RouterLink>
  </main>
</template>

<style scoped>
.nf { align-items: center; text-align: center; padding-top: 64px }
.big { font-size: 3rem; font-weight: 700; color: var(--accent) }
h1 { font-size: 1.6rem; font-weight: 800 }
</style>
