import { APP } from '@/app.ts'
import { ALL_WORDS } from '@/content/course.ts'
import { t } from '@/i18n/index.ts'
import { mulberry32 } from './random.ts'
import { dayNumber } from './srs.ts'
import { shareData, shareText, type ShareResult } from './share.ts'

/** Today's word (the same all day, for everyone): Practice shows it, the share card prints it. */
export function wordOfTheDay(day = dayNumber()) {
  const r = mulberry32(day)
  return ALL_WORDS[Math.floor(r() * ALL_WORDS.length)]
}

/** What the share card says. */
export interface CardData {
  app: string
  streak: number
  xp: number
  word: { fa: string; tr: string; en: string }
}

export const cardData = (streak: number, xp: number, day = dayNumber()): CardData => {
  const w = wordOfTheDay(day).word
  return { app: APP.fullName, streak, xp, word: { fa: w.fa, tr: w.tr, en: w.en } }
}

/** The text on the card, top to bottom: [label, value] rows and the word (kept apart so it can be tested). */
export function cardLines(d: CardData) {
  return {
    title: d.app,
    stats: [[t('Day streak'), `🔥 ${d.streak}`], [t('Total XP'), `⚡ ${d.xp}`]] as [string, string][],
    wordLabel: t('Word of the day'),
    word: d.word,
    footer: APP.webUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''),
  }
}

const SIZE = 600

/** A 600×600 canvas with the app's colours and fonts, once its fonts are loaded; null where there is no canvas. */
async function prepare(doc: Document) {
  const canvas = doc.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  try { await doc.fonts?.ready } catch { /* draw with what is there */ }
  const css = getComputedStyle(doc.documentElement)
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  const c = { bg: v('--bg', '#eef3f6'), surface: v('--surface', '#ffffff'), ink: v('--ink', '#13213a'), muted: v('--muted', '#55667e'), accent: v('--accent', '#0a7b7a'), accentInk: v('--accent-ink', '#ffffff'), saffron: v('--saffron', '#c98a12') }
  const f = { display: v('--f-display', 'sans-serif'), body: v('--f-body', 'sans-serif'), fa: v('--f-fa', 'sans-serif') }
  return { canvas, ctx, c, f }
}

/** Draw the card (600×600 PNG) in the app's own colours and fonts. Null where there is no canvas. */
export async function drawCard(d: CardData, doc: Document = document): Promise<Blob | null> {
  const kit = await prepare(doc)
  if (!kit) return null
  const { canvas, ctx, c, f } = kit
  const L = cardLines(d)
  const target = APP.target === 'fa' ? f.fa : f.body

  ctx.fillStyle = c.bg
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.fillStyle = c.accent
  ctx.fillRect(0, 0, SIZE, 120)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = c.accentInk
  ctx.font = `800 52px ${f.display}`
  ctx.fillText(L.title, SIZE / 2, 62)

  // Two stat boxes.
  L.stats.forEach(([label, value], i) => {
    const x = 40 + i * 270
    ctx.fillStyle = c.surface
    roundRect(ctx, x, 150, 250, 130, 22)
    ctx.fillStyle = c.ink
    ctx.font = `800 46px ${f.display}`
    ctx.fillText(value, x + 125, 200)
    ctx.fillStyle = c.muted
    ctx.font = `600 22px ${f.body}`
    ctx.fillText(label, x + 125, 250)
  })

  // The word of the day.
  ctx.fillStyle = c.surface
  roundRect(ctx, 40, 310, 520, 210, 22)
  ctx.fillStyle = c.muted
  ctx.font = `600 22px ${f.body}`
  ctx.fillText(L.wordLabel, SIZE / 2, 345)
  ctx.fillStyle = c.ink
  ctx.direction = APP.targetDir
  ctx.font = `700 ${fit(ctx, L.word.fa, 64, 480, (px) => `700 ${px}px ${target}`)}px ${target}`
  ctx.fillText(L.word.fa, SIZE / 2, 410)
  ctx.direction = 'ltr'
  ctx.fillStyle = c.accent
  ctx.font = `italic 600 26px ${APP.target === 'fa' ? f.body : f.fa}`
  ctx.fillText(L.word.tr, SIZE / 2, 462)
  ctx.direction = APP.uiDir
  ctx.fillStyle = c.muted
  ctx.font = `500 22px ${f.body}`
  ctx.fillText(L.word.en, SIZE / 2, 496, 480)
  ctx.direction = 'ltr'

  ctx.fillStyle = c.muted
  ctx.font = `600 20px ${f.body}`
  ctx.fillText(L.footer, SIZE / 2, 562)

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'))
}

/** What an exam certificate says: the app, the level passed, the score, the date and (if known) the learner's name. */
export interface CertData {
  app: string
  level: string
  /** The level's name ("Elementary"). */
  levelName: string
  score: number
  /** Already written out for the reader ("3 Dec 2026"). */
  date: string
  name?: string
}

/** The certificate in one line: "PersianMeow · A2 passed · 84% · 3 Dec 2026". */
export const certLine = (d: CertData) => [d.app, t('{level} passed', { level: d.level }), `${d.score}%`, d.date].join(' · ')

/** The text on the certificate picture, top to bottom. */
export function certLines(d: CertData) {
  return {
    title: d.app,
    kicker: t('Certificate'),
    name: d.name?.trim() || '',
    level: d.level,
    passed: t('{level} passed', { level: d.level }),
    levelName: d.levelName,
    score: t('Score: {pct}%', { pct: d.score }),
    date: d.date,
    footer: APP.webUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''),
  }
}

/** Draw an exam certificate (600×600 PNG). Null where there is no canvas. */
export async function drawCertificate(d: CertData, doc: Document = document): Promise<Blob | null> {
  const kit = await prepare(doc)
  if (!kit) return null
  const { canvas, ctx, c, f } = kit
  const L = certLines(d)
  ctx.fillStyle = c.bg
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.fillStyle = c.accent
  ctx.fillRect(0, 0, SIZE, 110)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.direction = APP.uiDir
  ctx.fillStyle = c.accentInk
  ctx.font = `800 48px ${f.display}`
  ctx.fillText(L.title, SIZE / 2, 58)

  ctx.fillStyle = c.surface
  roundRect(ctx, 40, 140, 520, 360, 26)
  ctx.strokeStyle = c.saffron
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fillStyle = c.muted
  ctx.font = `700 22px ${f.body}`
  ctx.fillText(L.kicker.toUpperCase(), SIZE / 2, 180)
  let y = 222
  if (L.name) {
    ctx.fillStyle = c.ink
    ctx.font = `700 ${fit(ctx, L.name, 34, 460, (px) => `700 ${px}px ${f.body}`)}px ${f.body}`
    ctx.fillText(L.name, SIZE / 2, y, 460)
    y += 52
  }
  ctx.fillStyle = c.accent
  ctx.font = `800 96px ${f.display}`
  ctx.fillText(L.level, SIZE / 2, y + 50)
  ctx.fillStyle = c.ink
  ctx.font = `800 34px ${f.display}`
  ctx.fillText(L.passed, SIZE / 2, y + 128, 460)
  ctx.fillStyle = c.muted
  ctx.font = `600 22px ${f.body}`
  ctx.fillText(L.levelName, SIZE / 2, y + 166, 460)
  ctx.fillStyle = c.saffron
  ctx.font = `800 30px ${f.display}`
  ctx.fillText(`${L.score} · ${L.date}`, SIZE / 2, 470, 480)

  ctx.direction = 'ltr'
  ctx.fillStyle = c.muted
  ctx.font = `600 20px ${f.body}`
  ctx.fillText(L.footer, SIZE / 2, 556)
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'))
}

/** Save a picture to the device (a download). False where it cannot be done. */
export function savePicture(blob: Blob, name: string, doc: Document = document): boolean {
  try {
    const url = URL.createObjectURL(blob)
    const a = doc.createElement('a')
    a.href = url
    a.download = name
    doc.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    return true
  } catch {
    return false
  }
}

/** The biggest font size (down to half) at which the text fits the width. */
function fit(ctx: CanvasRenderingContext2D, text: string, px: number, width: number, font: (px: number) => string): number {
  let size = px
  for (; size > px / 2; size -= 4) {
    ctx.font = font(size)
    if (ctx.measureText(text).width <= width) break
  }
  return size
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
  ctx.fill()
}

interface FileShareNav {
  share?: (d: { title?: string; text?: string; url?: string; files?: File[] }) => Promise<void>
  canShare?: (d: { files?: File[] }) => boolean
  clipboard?: { writeText: (s: string) => Promise<void> }
}

/**
 * Share the progress card as a picture with the line and the link, where the phone can share files;
 * otherwise (or when the picture cannot be made) share the text as before.
 */
export async function shareCard(text: string, make: () => Promise<Blob | null>, nav: FileShareNav = globalThis.navigator as FileShareNav): Promise<ShareResult> {
  if (nav?.share && nav.canShare && typeof File !== 'undefined') {
    let file: File | null = null
    try {
      const blob = await make()
      if (blob) file = new File([blob], `${APP.id}.png`, { type: 'image/png' })
    } catch { /* no picture: fall back to text */ }
    if (file && nav.canShare({ files: [file] })) {
      const data = shareData(text)
      try {
        // Some share targets drop `url` next to a file, so the link goes in the text too.
        await nav.share({ files: [file], title: data.title, text: `${text} ${data.url}` })
        return 'shared'
      } catch (e) {
        if ((e as { name?: string })?.name === 'AbortError') return 'cancelled'
      }
    }
  }
  return shareText(text, nav)
}
