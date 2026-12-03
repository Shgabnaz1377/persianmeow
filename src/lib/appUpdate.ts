/**
 * Android app updates. The APK is not in a store, so nothing updates it by itself: on start and on return to the
 * app (at most every 6 hours) this asks GitHub which build the "app-latest" release holds, and if it is newer than
 * this one shows a banner whose button downloads the new APK. Android installs it over the old app (same signing key).
 * The release body has a line per app, written by .github/workflows/native.yml: `android-persianmeow: 123`.
 */
import { APP } from '@/app.ts'

const REPO = 'Shgabnaz1377/persianmeow'
const RELEASE_API = `https://api.github.com/repos/${REPO}/releases/tags/app-latest`
const APK = { persianmeow: 'PersianMeow.apk', begociao: 'BegoCiao.apk' } as const
export const apkUrl = (id: keyof typeof APK = APP.id) => `https://github.com/${REPO}/releases/download/app-latest/${APK[id]}`

/** This build's number (CI run number), or 0 for a local build, which never asks to update. */
export const CURRENT_BUILD = Number(import.meta.env.VITE_APP_BUILD) || 0

/** The newest Android build of this app named in the release body: its own line, else the shared `build:` line. */
export function remoteBuild(body: string | null | undefined, appId: string = APP.id): number {
  const line = (key: string) => {
    const m = new RegExp(`^\\s*${key}\\s*:\\s*(\\d+)\\s*$`, 'mi').exec(body ?? '')
    return m ? Number(m[1]) : 0
  }
  return line(`android-${appId}`) || line('build')
}

/** True when the release has a newer build than this one (a local build, 0, never updates). */
export const isNewer = (remote: number, current: number = CURRENT_BUILD) => current > 0 && remote > current

const DISMISS_KEY = `${APP.storage}:update-dismissed`
const SIX_HOURS = 6 * 60 * 60 * 1000
let lastCheck = 0
let shown = false

async function check() {
  if (shown || Date.now() - lastCheck < SIX_HOURS) return
  lastCheck = Date.now()
  try {
    const res = await fetch(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' } })
    if (!res.ok) return
    const build = remoteBuild(((await res.json()) as { body?: string }).body)
    if (!isNewer(build)) return
    try {
      if (Number(localStorage.getItem(DISMISS_KEY)) >= build) return
    } catch {
      /* storage blocked */
    }
    shown = true
    await showBanner(build)
  } catch {
    // Offline, or GitHub unreachable: try again next time.
  }
}

async function showBanner(build: number) {
  const [{ createApp }, { default: UpdateBanner }, { Browser }] = await Promise.all([
    import('vue'),
    import('@/components/UpdateBanner.vue'),
    import('@capacitor/browser'),
  ])
  const el = document.body.appendChild(document.createElement('div'))
  const banner = createApp(UpdateBanner, {
    onUpdate: () => void Browser.open({ url: apkUrl() }).catch(() => window.open(apkUrl(), '_blank')),
    onClose: () => {
      try {
        localStorage.setItem(DISMISS_KEY, String(build))
      } catch {
        /* storage blocked */
      }
      banner.unmount()
      el.remove()
    },
  })
  banner.mount(el)
}

/** Starts the checks (Android app only): now, and each time the app comes back to the front. */
export function startUpdateCheck(onResume: (cb: () => void) => void) {
  if (!CURRENT_BUILD) return
  void check()
  onResume(() => void check())
}
