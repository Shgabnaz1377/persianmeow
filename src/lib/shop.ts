import { ref } from 'vue'
import { MAX_FREEZES, MAX_HEARTS, P, today } from './store.ts'
import { PRICES, boostLeft, canRepair, fishOf, repairStreak, startBoost, type ShopItem } from './motivation.ts'

/** The fish shop: open from the fish counter in the top bar (or a "repair" / "refill" offer elsewhere). */
export const shopOpen = ref(false)
export const openShop = () => { shopOpen.value = true }

/** Why an item cannot be bought right now, or null when it can. */
export type Blocked = 'fish' | 'full' | 'relaxed' | 'nothing' | null

export function blocked(item: ShopItem): Blocked {
  if (item === 'freeze' && P.freezes >= MAX_FREEZES) return 'full'
  if (item === 'hearts') {
    if (P.settings.relaxed) return 'relaxed'
    if (P.hearts >= MAX_HEARTS) return 'full'
  }
  if (item === 'repair' && !canRepair(P, today())) return 'nothing'
  if (fishOf(P) < PRICES[item]) return 'fish'
  return null
}

/** Spend fish on an item. Returns false (and changes nothing) when it cannot be bought. */
export function buy(item: ShopItem, now = Date.now()): boolean {
  if (blocked(item)) return false
  const t = today()
  if (item === 'freeze') P.freezes += 1
  else if (item === 'hearts') { P.hearts = MAX_HEARTS; P.heartsDay = t }
  else if (item === 'repair') repairStreak(P, t)
  else { startBoost(P, now); nowMs.value = now }
  P.fishSpent += PRICES[item]
  return true
}

/** The current time, ticking each second while a double-XP boost runs (for the countdown in the top bar). */
export const nowMs = ref(Date.now())
if (typeof window !== 'undefined') {
  window.setInterval(() => { if (P.boostUntil > nowMs.value - 1000) nowMs.value = Date.now() }, 1000)
}
/** Milliseconds of double XP left (reactive). */
export const boostMs = () => boostLeft(P, nowMs.value)
