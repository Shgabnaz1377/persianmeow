// Packs the built web app into the desktop app.  Usage (after `npm run build` or `npm run build:bego` in the repo root):
//   APP=persianmeow node build.mjs            → installer for this computer's system
//   APP=begociao node build.mjs --mac         → any electron-builder target flags pass through
// Output: desktop/out/<Name>-Setup.exe | <Name>.dmg | <Name>.AppImage (fixed names: the download page links to them),
// plus the update files <app>.yml (Windows), <app>-linux.yml, <app>-mac.yml and *.blockmap for the in-app updater.
import { cpSync, existsSync, rmSync } from 'node:fs'
import { build } from 'electron-builder'

const APPS = {
  persianmeow: { name: 'PersianMeow', appId: 'com.shabnazghaffari.persianmeow', dist: '../dist', icon: '../public/icon-512.png' },
  begociao: { name: 'BegoCiao', productName: 'Bego Ciao', appId: 'com.shabnazghaffari.begociao', dist: '../dist-begociao', icon: '../public-begociao/icon-512.png' },
}
const a = APPS[process.env.APP ?? 'persianmeow']
if (!a) throw new Error(`APP must be one of: ${Object.keys(APPS).join(', ')}`)
if (!existsSync(`${a.dist}/index.html`)) throw new Error(`${a.dist} is missing: build the web app first`)

rmSync('web', { recursive: true, force: true })
cpSync(a.dist, 'web', { recursive: true })
// The website's offline cache is not needed on the desktop: every file is already on disk.
for (const f of ['sw.js', 'registerSW.js']) rmSync(`web/${f}`, { force: true })

// CI passes its run number, so every build has a higher version than the one people have installed:
// that is what the in-app updater (main.mjs) compares.
const version = `1.0.${Number(process.env.BUILD_NUMBER) || 0}`
const flags = process.argv.slice(2)
const pick = (f) => flags.includes(f)
const targets = pick('--win') || pick('--mac') || pick('--linux')
  ? { win: pick('--win') ? ['nsis'] : undefined, mac: pick('--mac') ? ['dmg'] : undefined, linux: pick('--linux') ? ['AppImage'] : undefined }
  : {}

await build({
  ...Object.fromEntries(Object.entries(targets).filter(([, v]) => v)),
  publish: 'never',
  config: {
    appId: a.appId,
    productName: a.productName ?? a.name,
    extraMetadata: { name: a.name.toLowerCase(), version, productName: a.productName ?? a.name },
    directories: { output: 'out' },
    // Where installed apps look for updates (main.mjs): the app-latest release, which CI refreshes on every push.
    // Each app has its own channel, so the two apps' update files (persianmeow.yml, begociao-linux.yml, …) never
    // overwrite each other there. Nothing is uploaded from here (publish: 'never' above); CI uploads the files.
    publish: { provider: 'generic', url: 'https://github.com/Shgabnaz1377/persianmeow/releases/download/app-latest/', channel: process.env.APP ?? 'persianmeow' },
    files: ['main.mjs', 'web/**/*', 'package.json'],
    icon: a.icon,
    win: { target: 'nsis', artifactName: `${a.name}-Setup.\${ext}` },
    nsis: { oneClick: true, perMachine: false, createDesktopShortcut: true, createStartMenuShortcut: true, shortcutName: a.productName ?? a.name },
    mac: { target: { target: 'dmg', arch: ['universal'] }, category: 'public.app-category.education', artifactName: `${a.name}.\${ext}`, identity: null },
    dmg: { artifactName: `${a.name}.\${ext}` },
    linux: { target: 'AppImage', category: 'Education', artifactName: `${a.name}.\${ext}` },
  },
})
