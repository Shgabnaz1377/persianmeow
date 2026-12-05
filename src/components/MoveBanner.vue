<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { HIDDEN_KEY, HIDE_FOR, MOVED_KEY, moveLink, newAddress, onOldAddress, takeMoveResult } from '@/lib/move.ts'
import { isDesktopApp, isNative } from '@/lib/platform.ts'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'

/**
 * The move to the app's own address (lib/move.ts).
 * - Old address (web only, never in the phone or desktop apps): a card saying the app has a new address, with a
 *   button that opens it carrying the learner's progress. Once moved, it says so and offers to open the new
 *   address (no automatic redirect: a learner may still want the old one). It can be closed for a week.
 * - New address: a short note after a move link was imported.
 */
/** card: false while a lesson or the first-visit welcome fills the screen (the note still shows). */
defineProps<{ card: boolean }>()

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* storage blocked */ } }

const onOld = !isNative && !isDesktopApp && onOldAddress()
const moved = ref(onOld && !!read(MOVED_KEY))
const hidden = ref(Date.now() - Number(read(HIDDEN_KEY) ?? 0) < HIDE_FOR)
const busy = ref(false)
const host = newAddress().replace(/^https?:\/\//, '').replace(/\/$/, '')

async function move() {
  busy.value = true
  try {
    const link = await moveLink()
    write(MOVED_KEY, String(Date.now()))
    location.assign(link)
  } finally {
    busy.value = false
  }
}
function hide() {
  hidden.value = true
  write(HIDDEN_KEY, String(Date.now()))
}

const moveResult = takeMoveResult()
const toast = ref(moveResult === 'moved' ? t('Your progress moved ✓') : moveResult === 'kept' ? t('You already had more progress here, so it was kept.') : moveResult === 'failed' ? t('That move link could not be read. Open the old address and try again.') : '')
onMounted(() => { if (toast.value) setTimeout(() => { toast.value = '' }, 6000) })
</script>

<template>
  <section v-if="card && onOld && !hidden" class="card move" :aria-label="t('New address')">
    <div class="body">
      <b v-if="moved">{{ t('You moved to the new address') }}</b>
      <b v-else>{{ t('{app} has a new address', { app: APP.fullName }) }}</b>
      <p v-if="moved" class="muted small">{{ t('Your progress is there now. Open the new address to keep learning.') }}</p>
      <p v-else class="muted small">{{ t('Move there in one tap: your lessons, XP and streak come with you.') }}</p>
      <span class="small addr" dir="ltr">{{ host }}</span>
    </div>
    <div class="acts">
      <button type="button" class="btn primary sm" :disabled="busy" @click="move">{{ moved ? t('Open the new address') : t('Move to the new address') }}</button>
      <button type="button" class="icon-btn" :aria-label="t('Hide this')" @click="hide"><AppIcon name="x" /></button>
    </div>
  </section>
  <p v-if="toast" class="move-toast" :class="{ bad: moveResult === 'failed' }" role="status" @click="toast = ''">{{ toast }}</p>
</template>

<style scoped>
.move { display: flex; align-items: center; gap: 12px; max-width: 960px; margin: 10px auto 0; width: calc(100% - 24px); border-color: var(--accent); background: var(--accent-soft) }
.body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px }
.addr { color: var(--accent); font-weight: 600 }
.acts { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; justify-content: flex-end }
@media (max-width: 520px) { .move { flex-wrap: wrap } .acts { width: 100% } .acts .btn { flex: 1 } }
.move-toast { position: fixed; z-index: 90; inset-inline: 0; bottom: 88px; margin: 0 auto; width: max-content; max-width: calc(100% - 32px); background: var(--good); color: var(--good-ink); padding: 10px 18px; border-radius: 14px; font-weight: 600; box-shadow: var(--shadow); text-align: center; cursor: pointer }
.move-toast.bad { background: var(--bad); color: var(--bad-ink) }
</style>
