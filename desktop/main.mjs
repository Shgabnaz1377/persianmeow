// The PersianMeow / Bego Ciao desktop app (Windows, Mac, Linux): a window around the built web app in web/.
// Files are served from an app:// address rather than file://, so saved progress, audio and the hash
// router work exactly as on the website. Built by .github/workflows/native.yml (job "desktop").
import { app, BrowserWindow, Menu, net, protocol, shell } from 'electron'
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
  app.on('activate', () => { if (!win) createWindow() })
})

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
