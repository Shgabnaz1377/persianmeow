import { computed } from 'vue'
import { P } from '@/lib/store.ts'

/** Box from which a word counts as well known (srs.ts: box 3 = it has been recalled correctly at 1-, 2- and 4-day gaps). */
export const KNOWN_BOX = 3

/** Persian texts of the words the learner knows well, from their spaced-review cards (keys `unit:fa` or `v:dictKey`). */
const knownFa = computed(() => {
  const out = new Set<string>()
  for (const [key, card] of Object.entries(P.cards)) {
    if (card.box < KNOWN_BOX || key.startsWith('v:')) continue
    const i = key.indexOf(':')
    if (i > 0) out.add(key.slice(i + 1))
  }
  return out
})

/** Should this text's Finglish fade (Settings: "Hide the Finglish of words I know")? Only with both scripts shown. */
export const fadesTr = (fa: string) => P.settings.fadeTr && P.settings.mode === 'both' && knownFa.value.has(fa.trim())
