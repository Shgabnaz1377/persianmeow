<script setup lang="ts">
// Shown by src/lib/appUpdate.ts in the Android app when a newer APK is out.
import AppIcon from './AppIcon.vue'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'

defineEmits<{ update: []; close: [] }>()
</script>

<template>
  <section class="update card" role="status" :dir="APP.uiDir">
    <b class="msg">{{ t('A new version of {app} is ready', { app: APP.fullName }) }}</b>
    <button type="button" class="btn primary sm" @click="$emit('update')">{{ t('Update') }}</button>
    <button type="button" class="icon-btn" :aria-label="t('Hide this')" @click="$emit('close')"><AppIcon name="x" /></button>
  </section>
</template>

<style scoped>
.update {
  position: fixed;
  z-index: 1000;
  left: 12px;
  right: 12px;
  top: calc(env(safe-area-inset-top, 0px) + 10px);
  max-width: 560px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: 10px;
  box-shadow: 0 6px 24px rgb(0 0 0 / 0.18);
}
.msg { flex: 1; min-width: 0 }
</style>
