// Fails when Bego Ciao's build (dist-begociao/) still carries PersianMeow's mascot or cast: Pishi (پیشی), the coach
// Khorshid (خورشید), meowing, or the Persian cast's names and drawings. Bego Ciao has Pizzi and its own cast.
// Run after `vite build --mode begociao` (npm run build:bego does). Usage: node scripts/check-bego-brand.mjs [dir]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = process.argv[2] ?? 'dist-begociao'
if (!existsSync(join(DIST, 'index.html'))) throw new Error(`${DIST} is missing: run npm run build:bego first`)

const TEXT = /\.(js|mjs|css|html|json|webmanifest|xml|txt|svg)$/
const files = []
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f)
    if (statSync(p).isDirectory()) { if (relative(DIST, p) !== 'audio') walk(p) } else files.push(p)
  }
}
walk(DIST)

// Persian letters around a match mean it is part of another word (کاپیشی = capisci, خورشیدی = solar).
const FA = '\\u0600-\\u06FF'
const word = (w) => new RegExp(`(?<![${FA}])${w}(?![${FA}])`, 'g')
/** The sun is still «خورشید» in Bego Ciao's own vocabulary (il sole): those exact places are allowed. */
const SUN = ['آفتاب; خورشید', '["خورشید"]', 'alt:[`خورشید`]', '"خورشید=sun"']
const RULES = [
  ['the mascot Pishi', /pishi/gi],
  ['the mascot Pishi in Persian', word('پیشی')],
  ['the coach Khorshid', /khorshid/gi],
  ['the coach Khorshid in Persian', word('خورشید')],
  // (Italian cats say «miao»: Bego Ciao's own animal-sounds lesson may say it.)
  ['a meow', /\bmeow\b|میو؟/gi],
  ["PersianMeow's cast drawings", /characters\/|_avatar\.png|_happy_wave\.svg|_idle(_talk)?\.svg/g],
  // PersianMeow's cast (src/content/castPersian.ts), the names Bego Ciao's courses never use
  ["PersianMeow's cast", /\b(Artemis|Hasti|Roya|Sahel|Nika|Sheyda|Venus|Ziba|Sasan|Arshia|Dariush|Kourosh)\b/g],
]

const errs = []
for (const f of files) {
  const rel = relative(DIST, f).replace(/\\/g, '/')
  if (/^characters\//.test(rel) || /pishi|meow/i.test(rel)) errs.push(`${rel}: a PersianMeow file`)
  if (!TEXT.test(f)) continue
  let s = readFileSync(f, 'utf8')
  for (const ok of SUN) s = s.split(ok).join('')
  for (const [what, re] of RULES) {
    for (const m of s.matchAll(re)) {
      errs.push(`${rel}: ${what}: …${s.slice(Math.max(0, m.index - 50), m.index + m[0].length + 30).replace(/\s+/g, ' ')}…`)
      if (errs.length > 40) break
    }
  }
}

// And Bego Ciao's own: Pizzi's drawings and the cast's, the icons, and Pizzi saying hello.
for (const f of ['pizzi/talk.webp', 'pizzi/talking.webp', 'cast/teacher_f/avatar.webp', 'cast/yasi/talking.webp', 'favicon.ico', 'icon-512.png', 'og-image.png', 'learn-italian/logo.webp']) {
  if (!existsSync(join(DIST, f))) errs.push(`${f} is missing`)
}
const js = files.filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')).join('\n')
if (!js.includes('Ciao! Sono Pizzi.')) errs.push('Pizzi does not say hello (Ciao! Sono Pizzi.)')
if (!js.includes('استاد مارتا')) errs.push('Prof. Marta (استاد مارتا) is not the coach')
// The service worker precaches the cast's 21 small round avatars (faces at once, offline) and nothing else of the
// cast: its moods and poses (about 1.5 MB) are cached as they are seen.
const sw = readFileSync(join(DIST, 'sw.js'), 'utf8')
const precachedCast = sw.replace(/begociao-cast|\/cast\//g, '').match(/cast\/[^"']*/g) ?? []
for (const url of precachedCast.filter((u) => !/^cast\/\w+\/avatar\.webp$/.test(u))) errs.push(`the service worker precaches ${url} (only the avatars are precached; the rest is cached as it is seen)`)
const castIds = readdirSync(join(DIST, 'cast')).filter((d) => statSync(join(DIST, 'cast', d)).isDirectory())
for (const id of castIds) if (!precachedCast.includes(`cast/${id}/avatar.webp`)) errs.push(`the service worker does not precache cast/${id}/avatar.webp`)
if (castIds.length !== 21) errs.push(`the cast has ${castIds.length} people, expected 21`)

if (errs.length) {
  console.error(`Bego Ciao build still has PersianMeow's mascot or cast (${errs.length}):\n  ${errs.slice(0, 40).join('\n  ')}`)
  process.exitCode = 1
} else console.log(`Bego Ciao brand: ${files.length} files checked, no Pishi, Khorshid or PersianMeow cast; Pizzi and the new cast are there`)
