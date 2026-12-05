<script setup lang="ts">
import { APP, NAMES } from '@/app.ts'
import { computed, ref } from 'vue'
import { MAX_FREEZES, MAX_HEARTS, P, today } from '@/lib/store.ts'
import { BOOST_MS, FISH, PRICES, canRepair, clock, fishOf, type ShopItem } from '@/lib/motivation.ts'
import { blocked, boostMs, buy, shopOpen } from '@/lib/shop.ts'
import { t } from '@/i18n/index.ts'
import BottomSheet from './BottomSheet.vue'
import AppMascot from './AppMascot.vue'

/** Pishi's fish shop: spend fish earned by learning (never money) on a freeze, hearts, a streak repair or a boost. */
const done = ref<ShopItem | null>(null)
const fish = computed(() => fishOf(P))

const items = computed(() => {
  const list: { id: ShopItem; icon: string; name: string; text: string }[] = [
    { id: 'freeze', icon: '❄️', name: t('Streak freeze'), text: t('Covers one missed day. You can hold {max}; you have {n}.', { max: MAX_FREEZES, n: P.freezes }) },
    { id: 'hearts', icon: '❤️', name: t('Refill hearts'), text: t('Back to {max} hearts right away.', { max: MAX_HEARTS }) },
    { id: 'repair', icon: '🩹', name: t('Streak repair'), text: canRepair(P, today()) ? t('Bring back your lost {n}-day streak.', { n: P.lostStreak }) : t('Brings back a streak lost in the last 2 days.') },
    { id: 'boost', icon: '⚡', name: t('Double XP'), text: t('Every XP counts twice for {min} minutes.', { min: BOOST_MS / 60000 }) },
  ]
  return list.map((i) => ({ ...i, why: blocked(i.id) }))
})

const why = (b: ReturnType<typeof blocked>) =>
  b === 'full' ? t('Full') : b === 'relaxed' ? t('Not needed in relaxed mode') : b === 'nothing' ? t('No lost streak to repair') : b === 'fish' ? t('Not enough fish') : ''

function get(id: ShopItem) {
  if (buy(id)) done.value = id
}
function close() {
  shopOpen.value = false
  done.value = null
}
</script>

<template>
  <BottomSheet :open="shopOpen" labelledby="shop-title" @close="close">
    <template v-if="shopOpen">
      <div class="shop-head">
        <AppMascot mood="happy" :size="56" />
        <div>
          <h2 id="shop-title" class="s-title">{{ t('Fish shop') }}</h2>
          <p class="balance"><span aria-hidden="true">{{ APP.coin }}</span> {{ t('You have {n} fish', { n: fish }) }}</p>
        </div>
      </div>
      <p class="muted small">{{ t('{mascot} loves fish. Catch them by learning: {lesson} a lesson, {perfect} more with no mistakes, {quest} a daily quest, and more for streak milestones.', { ...NAMES, lesson: FISH.lesson, perfect: FISH.perfect, quest: FISH.quest }) }}</p>
      <p v-if="boostMs() > 0" class="boost small" role="status"><span aria-hidden="true">⚡</span> {{ t('Double XP is on: {time} left.', { time: clock(boostMs()) }) }}</p>
      <ul class="items">
        <li v-for="i in items" :key="i.id" class="item">
          <span class="i-ico" aria-hidden="true">{{ i.icon }}</span>
          <div class="i-main">
            <b>{{ i.name }}</b>
            <span class="small muted">{{ i.text }}</span>
            <span v-if="done === i.id" class="small got" role="status">{{ t('Done!') }}</span>
            <span v-else-if="i.why && i.why !== 'fish'" class="small muted">{{ why(i.why) }}</span>
          </div>
          <button type="button" class="btn primary buy" :disabled="!!i.why" :aria-label="t('Buy {item} for {n} fish', { item: i.name, n: PRICES[i.id] })" @click="get(i.id)">
            <span aria-hidden="true">{{ APP.coin }}</span> {{ PRICES[i.id] }}
          </button>
        </li>
      </ul>
    </template>
  </BottomSheet>
</template>

<style scoped>
.shop-head { display: flex; align-items: center; gap: 12px; padding-inline-end: 40px }
.s-title { font-family: var(--f-display); font-size: 1.3rem }
.balance { margin: 0; font-weight: 700; color: var(--accent) }
.boost { margin: 0; padding: 6px 10px; border-radius: 10px; background: var(--saffron-soft); font-weight: 700 }
.items { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px }
.item { display: flex; align-items: center; gap: 12px }
.i-ico { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex: none; font-size: 1.2rem; background: var(--accent-soft) }
.i-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; line-height: 1.3 }
.got { color: var(--accent); font-weight: 700 }
.buy { flex: none; padding: 8px 12px; min-height: 0; font-variant-numeric: tabular-nums }
</style>
