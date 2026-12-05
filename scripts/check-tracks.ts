// Checks the extra tracks (Culture, For couples; Bego Ciao: Culture, Study and live in Italy): content rules, Italian translation, speaker voices.
// Usage: node scripts/check-tracks.ts   (Bego Ciao's Italian Culture track: APP=begociao node scripts/check-tracks.ts)
import { validateUnits } from '../src/content/validate.ts'
import { validateTranslation } from '../src/content/i18n/validate.ts'
import { TRACKS, type Track } from '../src/content/tracks/index.ts'
import { IT_CULTURE } from '../src/content/i18n/it/culture.ts'
import { IT_COUPLES } from '../src/content/i18n/it/couples.ts'
import { genderOf } from '../src/content/speakers.ts'
import { APP_ID } from '../src/app.ts'

const IT: Partial<Record<Track['id'], typeof IT_CULTURE>> = { culture: IT_CULTURE, couples: IT_COUPLES }
const bego = APP_ID === 'begociao'
let bad = 0
for (const t of TRACKS) {
  const errs: string[] = []
  for (const u of t.units) {
    // Bego Ciao's units are Italian with Persian meanings (src/courses/begociao/SPEC.md), checked like its course.
    errs.push(...(bego ? validateUnits([u], u.level, 'it') : validateUnits([u], u.level)))
    for (const d of u.dialogue ?? []) if (!genderOf(d.who, u.id)) errs.push(`${u.id}: speaker "${d.who}" has no gender (use a name from src/content/speakers.ts or Mr/Mrs + surname)`)
  }
  // PersianMeow's tracks also have an Italian translation; Bego Ciao's are already in the learner's language.
  if (!bego) errs.push(...validateTranslation(t.units, IT[t.id] ?? {}).map((e) => 'italian: ' + e))
  const words = t.units.reduce((n, u) => n + u.words.length, 0)
  console.log(`${t.id}: ${t.units.length} units, ${words} words, ${errs.length} problems`)
  errs.forEach((e) => console.log('  - ' + e))
  bad += errs.length
}
process.exitCode = bad ? 1 : 0
