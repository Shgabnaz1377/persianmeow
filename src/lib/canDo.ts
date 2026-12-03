import type { Level } from '@/content/types.ts'
import { APP_ID, type AppId } from '@/app.ts'
import { t } from '@/i18n/index.ts'

/**
 * "What you can do": the CEFR can-do statements of each level, each tied to the units that teach it.
 * A statement is ticked by itself once all its units are finished; the learner can also tick it themselves
 * ("I can do this"), which is saved in Progress.canSelf and synced (lib/merge.ts).
 */
export interface CanDo {
  id: string
  level: Level
  text: () => string
  /** Unit ids per app; a statement an app has no units for is not shown in that app. */
  units: Partial<Record<AppId, string[]>>
  /** Another place to practise it (a route name), shown beside the units. */
  extra?: Partial<Record<AppId, string>>
}

export const CAN_DOS: CanDo[] = [
  // A1
  { id: 'a1-greet', level: 'A1', text: () => t('Greet people, say thank you and goodbye.'), units: { persianmeow: ['a1-greetings'], begociao: ['a1-greetings'] } },
  { id: 'a1-introduce', level: 'A1', text: () => t('Introduce yourself: your name, where you are from, what you do.'), units: { persianmeow: ['a1-me-and-you', 'a1-countries-languages', 'a1-jobs'], begociao: ['a1-me-and-you'] }, extra: { persianmeow: 'me', begociao: 'me' } },
  { id: 'a1-questions', level: 'A1', text: () => t('Ask and answer simple personal questions.'), units: { persianmeow: ['a1-me-and-you', 'a1-questions'], begociao: ['a1-me-and-you'] } },
  { id: 'a1-family', level: 'A1', text: () => t('Talk about your family.'), units: { persianmeow: ['a1-family'], begociao: ['a1-family'] }, extra: { persianmeow: 'me', begociao: 'me' } },
  { id: 'a1-numbers', level: 'A1', text: () => t('Count, say your age and tell the time.'), units: { persianmeow: ['a1-numbers', 'a1-time'], begociao: ['a1-numbers'] } },
  { id: 'a1-cafe', level: 'A1', text: () => t('Order food and drink in a café.'), units: { persianmeow: ['a1-food'], begociao: ['a1-food'] } },
  { id: 'a1-day', level: 'A1', text: () => t('Say what you do every day and what you like doing.'), units: { persianmeow: ['a1-daily-life', 'a1-games-hobbies'], begociao: ['a1-daily-life'] } },
  // A2
  { id: 'a2-shopping', level: 'A2', text: () => t('Go shopping: ask prices and sizes, and bargain a little.'), units: { persianmeow: ['a2-shopping'], begociao: ['a2-shopping'] } },
  { id: 'a2-restaurant', level: 'A2', text: () => t('Order in a restaurant and pay the bill.'), units: { persianmeow: ['a2-restaurant'] } },
  { id: 'a2-directions', level: 'A2', text: () => t('Ask for and follow directions, and get around town.'), units: { persianmeow: ['a2-city', 'a2-transport'], begociao: ['a2-city'] } },
  { id: 'a2-past', level: 'A2', text: () => t('Say what you did yesterday and at the weekend.'), units: { persianmeow: ['a2-past', 'a2-past-questions'], begociao: ['a2-past'] }, extra: { persianmeow: 'me', begociao: 'me' } },
  { id: 'a2-plans', level: 'A2', text: () => t('Talk about your plans.'), units: { persianmeow: ['a2-future'] }, extra: { persianmeow: 'me' } },
  { id: 'a2-home', level: 'A2', text: () => t('Describe your home and your daily routine.'), units: { persianmeow: ['a2-home', 'a2-routine'], begociao: ['a2-home'] } },
  { id: 'a2-health', level: 'A2', text: () => t('Say how you feel and what hurts.'), units: { persianmeow: ['a2-feelings', 'a2-health'], begociao: ['a2-health'] } },
  { id: 'a2-phone', level: 'A2', text: () => t('Make a phone call, invite someone and answer an invitation.'), units: { persianmeow: ['a2-phone', 'a2-invitations'] } },
  { id: 'a2-weather', level: 'A2', text: () => t('Talk about the weather and the seasons.'), units: { persianmeow: ['a2-weather'], begociao: ['a2-weather'] } },
  // B1
  { id: 'b1-travel', level: 'B1', text: () => t('Deal with travel and everyday problems: a hotel, a bank, a landlord.'), units: { persianmeow: ['b1-travel', 'b1-services', 'b1-housing'], begociao: ['b1-travel'] } },
  { id: 'b1-narrate', level: 'B1', text: () => t('Tell a story about the past and how life used to be.'), units: { persianmeow: ['b1-stories', 'b1-used-to', 'b1-time-clauses'], begociao: ['b1-stories'] } },
  { id: 'b1-opinions', level: 'B1', text: () => t('Give your opinion, agree and disagree.'), units: { persianmeow: ['b1-opinions', 'b1-cinema-music'], begociao: ['b1-opinions'] }, extra: { persianmeow: 'me', begociao: 'me' } },
  { id: 'b1-reasons', level: 'B1', text: () => t('Explain why you do things and what you are aiming for.'), units: { persianmeow: ['b1-purpose'] }, extra: { persianmeow: 'me' } },
  { id: 'b1-work', level: 'B1', text: () => t('Talk about your work and studies, and answer interview questions.'), units: { persianmeow: ['b1-work-study', 'b1-job-interview'], begociao: ['b1-work-study'] } },
  { id: 'b1-polite', level: 'B1', text: () => t('Be a polite guest or host.'), units: { persianmeow: ['b1-taarof', 'b1-persian-food-culture'], begociao: ['b1-italian-culture'] } },
  { id: 'b1-media', level: 'B1', text: () => t('Talk about phones, the internet and the media.'), units: { persianmeow: ['b1-tech-media'], begociao: ['b1-tech-media'] } },
  { id: 'b1-messages', level: 'B1', text: () => t('Pass on a message and say what someone asked you to do.'), units: { persianmeow: ['b1-reported-requests'] } },
  // B2
  { id: 'b2-argue', level: 'B2', text: () => t('Argue a point, admit the other side and still disagree.'), units: { persianmeow: ['b2-debate', 'b2-workplace'], begociao: ['b2-connectors'] } },
  { id: 'b2-if', level: 'B2', text: () => t('Talk about imagined situations and regrets.'), units: { persianmeow: ['b2-conditionals', 'b2-past-subjunctive'], begociao: ['b2-conditionals'] }, extra: { persianmeow: 'me', begociao: 'me' } },
  { id: 'b2-register', level: 'B2', text: () => t('Switch between formal and everyday language, and write a formal letter.'), units: { persianmeow: ['b2-registers', 'b2-formal-letters', 'b2-youth-slang'], begociao: ['b2-registers'] } },
  { id: 'b2-news', level: 'B2', text: () => t('Follow the news and report what others said.'), units: { persianmeow: ['b2-news', 'b2-environment'], begociao: ['b2-news', 'b2-environment'] } },
  { id: 'b2-idioms', level: 'B2', text: () => t('Understand idioms, proverbs and famous lines of poetry.'), units: { persianmeow: ['b2-everyday-idioms', 'b2-literature'], begociao: ['b2-literature'] } },
  { id: 'b2-society', level: 'B2', text: () => t('Discuss money, science and society.'), units: { persianmeow: ['b2-economy', 'b2-science-tech'] } },
]

/** The statements this app shows, with their units for this app. */
export const canDosFor = (app: AppId = APP_ID) =>
  CAN_DOS.filter((c) => c.units[app]?.length).map((c) => ({ ...c, unitIds: c.units[app]!, extraRoute: c.extra?.[app] }))

/* ---------- The learner's own ticks ---------- */

/** "I can do this", per statement: on or off and when it was last changed (ms), so the later change wins a sync. */
export type CanSelf = Record<string, { on: boolean; at: number }>

export function cleanCanSelf(raw: unknown): CanSelf {
  const out: CanSelf = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue
    const { on, at } = v as { on?: unknown; at?: unknown }
    if (typeof on === 'boolean' && typeof at === 'number' && Number.isFinite(at) && at > 0) out[id] = { on, at: Math.floor(at) }
  }
  return out
}

/** Two devices' ticks: per statement, the later change wins (so un-ticking also carries over). */
export function mergeCanSelf(a: unknown, b: unknown): CanSelf {
  const out = cleanCanSelf(b)
  for (const [id, v] of Object.entries(cleanCanSelf(a))) if (!out[id] || v.at >= out[id].at) out[id] = v
  return out
}
