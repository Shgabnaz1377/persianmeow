// The PersianMeow / Bego Ciao desktop app (Windows, Mac, Linux): a window around the built web app in web/.
// Files are served from an app:// address rather than file://, so saved progress, audio and the hash
// router work exactly as on the website. Built by .github/workflows/native.yml (job "desktop").
import { app, BrowserWindow, dialog, Menu, net, protocol, shell } from 'electron'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'web')
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
])

// One window only: opening the app again focuses it.
if (!app.requestSingleInstanceLock()) app.quit()

let win = null
function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 360,
    minHeight: 520,
    title: app.getName(),
    backgroundColor: '#eef3f6',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  })
  win.loadURL('app://local/index.html')
  // Links to other sites (privacy policy sources, GitHub, Ko-fi, sign-in emails) open in the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('app://')) return
    e.preventDefault()
    if (/^https?:/i.test(url)) void shell.openExternal(url)
  })
  win.on('closed', () => { win = null })
}

app.on('second-instance', () => {
  if (!win) return
  if (win.isMinimized()) win.restore()
  win.focus()
})

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const { pathname } = new URL(req.url)
    const file = path.normalize(path.join(WEB, decodeURIComponent(pathname)))
    if (!file.startsWith(WEB)) return new Response('Not found', { status: 404 })
    return net.fetch(pathToFileURL(file).toString())
  })
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null)
  createWindow()
  startUpdates().catch(() => {})
  app.on('activate', () => { if (!win) createWindow() })
})

// Updates. Installed apps check the app-latest release (see build.mjs, publish) at start and every 6 hours.
// Windows and Linux: the new version downloads quietly and installs when the app is closed.
// Mac: an unsigned app cannot replace itself, so it asks and opens the new .dmg in the browser instead.
// Offline, or anything else going wrong, is ignored: the next check tries again.
const UPDATES = 'https://github.com/Shgabnaz1377/persianmeow/releases/download/app-latest/'
const SIX_HOURS = 6 * 60 * 60 * 1000
const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => String(v).split('.').map((n) => parseInt(n, 10) || 0))
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)
  return false
}
async function startUpdates() {
  if (!app.isPackaged) return
  // The packed package.json is named after the app (build.mjs): persianmeow or begociao, also its update channel.
  const channel = JSON.parse(readFileSync(path.join(app.getAppPath(), 'package.json'), 'utf8')).name
  if (process.platform === 'darwin') {
    let asked = false
    const checkMac = async () => {
      if (asked) return
      try {
        const res = await net.fetch(`${UPDATES}${channel}.yml`, { cache: 'no-store' })
        if (!res.ok) return
        const latest = /^version:\s*(\S+)/m.exec(await res.text())?.[1]
        if (!latest || !newer(latest, app.getVersion())) return
        asked = true
        const { response } = await dialog.showMessageBox({
          type: 'info',
          buttons: ['Download', 'Later'],
          defaultId: 0,
          cancelId: 1,
          message: `A new version of ${app.getName()} is available`,
          detail: `Version ${latest} (you have ${app.getVersion()}). Download it, then drag it to Applications to replace this one.`,
        })
        if (response === 0) void shell.openExternal(`${UPDATES}${channel === 'begociao' ? 'BegoCiao' : 'PersianMeow'}.dmg`)
      } catch {
        /* offline */
      }
    }
    void checkMac()
    setInterval(() => void checkMac(), SIX_HOURS)
    return
  }
  try {
    const { autoUpdater } = (await import('electron-updater')).default
    autoUpdater.autoDownload = true
    autoUpdater.autoInstallOnAppQuit = true
    autoUpdater.on('error', () => {})
    const check = () => autoUpdater.checkForUpdatesAndNotify().catch(() => {})
    void check()
    setInterval(check, SIX_HOURS)
  } catch {
    /* updater missing or broken: the app still works */
  }
}

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
