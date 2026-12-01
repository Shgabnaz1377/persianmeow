import { APP } from '@/app.ts'

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

/** What a share sends: the message and a link (the app, or another page of it such as an invite; the share sheet takes them apart). */
export const shareData = (text: string, url = APP.webUrl) => ({ title: APP.fullName, text, url })

interface ShareNav {
  share?: (d: { title?: string; text?: string; url?: string }) => Promise<void>
  clipboard?: { writeText: (s: string) => Promise<void> }
}

/**
 * Share a line about the learner's progress with a link to the app: the system share sheet where there is one
 * (phones), otherwise the text and link are copied to the clipboard. Closing the share sheet is not a failure.
 */
export async function shareText(text: string, nav: ShareNav = globalThis.navigator as ShareNav, url?: string): Promise<ShareResult> {
  const data = shareData(text, url)
  if (nav?.share) {
    try {
      await nav.share(data)
      return 'shared'
    } catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') return 'cancelled'
      // Not allowed here (an iframe, no user gesture…): fall back to the clipboard.
    }
  }
  try {
    if (!nav?.clipboard) return 'failed'
    await nav.clipboard.writeText(`${text} ${data.url}`)
    return 'copied'
  } catch {
    return 'failed'
  }
}
