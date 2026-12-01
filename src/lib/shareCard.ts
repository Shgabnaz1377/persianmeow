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

/** Draw the card (600×600 PNG) in the app's own colours and fonts. Null where there is no canvas. */
export async function drawCard(d: CardData, doc: Document = document): Promise<Blob | null> {
  const canvas = doc.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  try { await doc.fonts?.ready } catch { /* draw with what is there */ }
  const css = getComputedStyle(doc.documentElement)
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  const c = { bg: v('--bg', '#eef3f6'), surface: v('--surface', '#ffffff'), ink: v('--ink', '#13213a'), muted: v('--muted', '#55667e'), accent: v('--accent', '#0a7b7a'), accentInk: v('--accent-ink', '#ffffff') }
  const f = { display: v('--f-display', 'sans-serif'), body: v('--f-body', 'sans-serif'), fa: v('--f-fa', 'sans-serif') }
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
