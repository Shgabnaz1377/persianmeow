/**
 * The learner's recent mistakes, for the "Your mistakes" practice round.
 * Each key (a word's review key, or a sentence key from sentenceKey) maps to a time in ms:
 * positive = when it was last missed, negative = when it was put right (minus that time).
 * Keeping the "put right" time lets two devices merge without bringing back a fixed mistake:
 * per key, the later event wins.
 */
export type Mistakes = Record<string, number>

/** How many open mistakes are kept (the oldest drop off). */
export const MAX_MISTAKES = 50

/** The key of a lesson sentence, for mistakes ('s:<unit id>:<persian>'). */
export const sentenceKey = (unitId: string, fa: string) => `s:${unitId}:${fa}`

export function noteMistake(m: Mistakes, key: string, now = Date.now()) {
  if (!key) return
  m[key] = Math.max(1, now)
  trim(m)
}

export function clearMistake(m: Mistakes, key: string, now = Date.now()) {
  if (key && (m[key] ?? 0) > 0) m[key] = -Math.max(1, now)
}

/** Open mistakes, most recent first. */
export const mistakeKeys = (m: Mistakes): string[] =>
  Object.entries(m).filter(([, at]) => at > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k)

/** Keep the newest MAX_MISTAKES open mistakes and as many "put right" marks. */
function trim(m: Mistakes) {
  const open = Object.entries(m).filter(([, at]) => at > 0).sort((a, b) => b[1] - a[1])
  const fixed = Object.entries(m).filter(([, at]) => at < 0).sort((a, b) => a[1] - b[1])
  for (const [k] of open.slice(MAX_MISTAKES)) delete m[k]
  for (const [k] of fixed.slice(MAX_MISTAKES)) delete m[k]
}

/** A saved mistakes object made safe (older saves have none). */
export function cleanMistakes(raw: unknown): Mistakes {
  const out: Mistakes = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (k && typeof v === 'number' && Number.isFinite(v) && v !== 0) out[k] = v
  }
  trim(out)
  return out
}

/** Two devices' mistakes: per key, the later event (missed or put right) wins. */
export function mergeMistakes(a: unknown, b: unknown): Mistakes {
  const x = cleanMistakes(a)
  const y = cleanMistakes(b)
  const out: Mistakes = { ...x }
  for (const [k, v] of Object.entries(y)) if (out[k] === undefined || Math.abs(v) > Math.abs(out[k])) out[k] = v
  trim(out)
  return out
}
