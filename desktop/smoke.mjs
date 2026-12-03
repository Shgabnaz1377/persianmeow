// Starts the desktop app (after build.mjs has copied the web app into web/) and checks the home page and the
// Download page load, with no errors. Run in CI on Linux: xvfb-run node desktop/smoke.mjs
import { _electron as electron } from 'playwright'
import electronPath from 'electron'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('.', import.meta.url))
const app = await electron.launch({ executablePath: electronPath, args: [dir], cwd: dir })
const page = await app.firstWindow()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))
await page.waitForSelector('main', { timeout: 30_000 })
await page.evaluate(() => { location.hash = '#/download' })
await page.waitForSelector('h1', { timeout: 15_000 })
const info = await page.evaluate(async () => ({
  url: location.href,
  title: document.querySelector('h1')?.textContent,
  installButton: !!document.querySelector('.stat.install'),
  icon: (await fetch('icon-192.png')).status,
}))
await app.close()
console.log(info)
const bad = [
  !info.url.startsWith('app://') && `loaded from ${info.url}`,
  info.icon !== 200 && `app files not served (${info.icon})`,
  info.installButton && 'the Install button shows inside the installed app',
  ...errors,
].filter(Boolean)
if (bad.length) { console.error('Desktop smoke test failed:\n- ' + bad.join('\n- ')); process.exit(1) }
console.log('Desktop app OK')
