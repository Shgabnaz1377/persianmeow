// Bego Ciao's art, from the owner's asset pack (BegoCiao_assets.zip: brand/, pizzi/, characters/, avatars/).
// Usage: node scripts/make-bego-art.mjs <path to the unzipped BegoCiao_assets folder>
//
// Users are mostly in Iran on slow, filtered connections, so the app ships small WebP files at the size they are
// drawn (2× for sharp screens), and only the moods it uses:
//   public-begociao/pizzi/<mood>.webp       Pizzi, the mascot (src/components/AppMascot.vue), 360 px tall
//   public-begociao/cast/<id>/<mood>.webp   the 21 characters' busts (src/courses/begociao/cast.ts), 420 px tall
//   public-begociao/cast/<id>/avatar.webp   their round portraits, 160 px
// plus the web icons, favicon and sharing image, and the native app icon / splash sources in assets-begociao/
// (then: npm run icons:bego). PersianMeow's art (public/, assets/) is never touched.
import sharp from 'sharp'
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const SRC = process.argv[2]
if (!SRC) throw new Error('usage: node scripts/make-bego-art.mjs <BegoCiao_assets folder>')
const P = 'public-begociao'
const A = 'assets-begociao'
const CREAM = '#FFF4E0'
const INK = '#2B2B2B'
const webp = { quality: 82, alphaQuality: 90, effort: 6 }

/** The drawings the app shows (src/components/AppMascot.vue PIZZI, src/courses/begociao/cast.ts begoFaceUrl). */
export const PIZZI_FILES = ['happy_no_wave', 'happy', 'love', 'sad', 'surprised', 'talk', 'talking']
// A character's `talk` drawing is the same as `talking` (mouth open), so only `talking` ships.
export const CAST_FILES = ['happy', 'talking', 'wink', 'sad', 'surprised', 'pose_wave']

rmSync(`${P}/pizzi`, { recursive: true, force: true })
rmSync(`${P}/cast`, { recursive: true, force: true })
mkdirSync(`${P}/pizzi`, { recursive: true })

// Pizzi: the drawing sits in (77,78)–(746,961) of an 800×1200 canvas; crop the empty margins, then 360 px tall.
for (const f of PIZZI_FILES) {
  await sharp(join(SRC, 'pizzi', `${f}.png`)).extract({ left: 60, top: 60, width: 700, height: 920 }).resize({ height: 360 }).webp(webp).toFile(`${P}/pizzi/${f}.webp`)
}
// His face (crust, eyes and beak) for the small spots: the logo mark in the header, the coach bubble.
for (const f of ['talk', 'talking']) {
  await sharp(join(SRC, 'pizzi', `${f}.png`)).extract({ left: 60, top: 60, width: 700, height: 700 }).resize(128, 128).webp(webp).toFile(`${P}/pizzi/face_${f}.webp`)
}

const cast = JSON.parse(readFileSync(join(SRC, 'characters', 'characters.json'), 'utf8'))
for (const id of Object.keys(cast)) {
  mkdirSync(`${P}/cast/${id}`, { recursive: true })
  for (const f of CAST_FILES) {
    await sharp(join(SRC, 'characters', id, `${f}.png`)).resize({ height: 420 }).webp(webp).toFile(`${P}/cast/${id}/${f}.webp`)
  }
  await sharp(join(SRC, 'avatars', `${id}.png`)).resize(160, 160).webp(webp).toFile(`${P}/cast/${id}/avatar.webp`)
}

// Web icons: the full-bleed icon (the manifest also uses icon-512 as the maskable icon), favicon, sharing image.
const icon = join(SRC, 'brand', 'app_icon_1024_fullbleed.png')
const png = { compressionLevel: 9, palette: true, quality: 95, effort: 10 }
await sharp(icon).resize(512, 512).png(png).toFile(`${P}/icon-512.png`)
await sharp(icon).resize(192, 192).png(png).toFile(`${P}/icon-192.png`)
await sharp(icon).resize(180, 180).png(png).toFile(`${P}/apple-touch-icon.png`)
copyFileSync(join(SRC, 'brand', 'favicon.ico'), `${P}/favicon.ico`)
rmSync(`${P}/favicon.svg`, { force: true })
// 1200×630 sharing image: the horizontal logo (1800×600) on its cream background.
const logo = await sharp(join(SRC, 'brand', 'logo_horizontal.png')).resize({ width: 1200 }).toBuffer()
await sharp({ create: { width: 1200, height: 630, channels: 3, background: CREAM } }).composite([{ input: logo, top: 115, left: 0 }]).png(png).toFile(`${P}/og-image.png`)
// The landing page header logo.
await sharp(join(SRC, 'brand', 'logo_horizontal.png')).resize({ height: 160 }).webp(webp).toFile(`${P}/learn-italian/logo.webp`)

// Native sources for @capacitor/assets (npm run icons:bego): the full-bleed icon for iOS and the legacy Android
// icons; for Android's adaptive icon, Pizzi inside the safe middle 66% on a cream layer; splash with the logo mark.
mkdirSync(A, { recursive: true })
for (const f of ['icon.svg', 'icon-background.svg', 'splash.svg', 'splash-dark.svg']) rmSync(`${A}/${f}`, { force: true })
await sharp(icon).png().toFile(`${A}/icon-only.png`)
const fg = await sharp(join(SRC, 'pizzi', 'talking.png')).extract({ left: 60, top: 60, width: 700, height: 920 }).resize({ height: 620 }).toBuffer()
const fgMeta = await sharp(fg).metadata()
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: fg, top: Math.round((1024 - fgMeta.height) / 2), left: Math.round((1024 - fgMeta.width) / 2) }]).png().toFile(`${A}/icon-foreground.png`)
await sharp({ create: { width: 1024, height: 1024, channels: 3, background: CREAM } }).png().toFile(`${A}/icon-background.png`)
const mark = await sharp(join(SRC, 'brand', 'logo_mark.png')).resize(1000, 1000).toBuffer()
for (const [out, bg] of [[`${A}/splash.png`, CREAM], [`${A}/splash-dark.png`, INK]]) {
  await sharp({ create: { width: 2732, height: 2732, channels: 3, background: bg } }).composite([{ input: mark, top: 866, left: 866 }]).png().toFile(out)
}
console.log('Bego Ciao art written')
