import { expect, test, type BrowserContext, type Page } from '@playwright/test'

/**
 * The move from the old address to the new one (src/lib/move.ts, src/components/MoveBanner.vue).
 * The preview server (localhost) plays the old address through the test hook window.__moveTest; the new address is
 * http://new-address.test/, a different origin (so its own, empty storage) served from the same build.
 */
const NEW = 'http://new-address.test/'

function watchConsole(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push(`${msg.type()}: ${msg.text()}`)
  })
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`))
  return problems
}

async function twoAddresses(context: BrowserContext, baseURL: string) {
  // The new address: the same files, fetched from the preview server.
  await context.route(`${NEW}**`, async (route) => {
    const response = await route.fetch({ url: route.request().url().replace(NEW, baseURL.replace(/\/?$/, '/')) })
    await route.fulfill({ response })
  })
  // Only localhost is "the old address".
  await context.addInitScript((target) => {
    // (The page's globals: the e2e files are typed for Node, without the DOM.)
    const page = globalThis as unknown as { location: { hostname: string }; __moveTest?: unknown }
    if (page.location.hostname === 'localhost') page.__moveTest = { oldHost: true, target }
  }, NEW)
}

const progress = (lessons: number, xp: number) => ({
  v: 1,
  xp,
  done: Object.fromEntries(Array.from({ length: lessons }, (_, i) => [`a1-greetings/lesson-${i}`, true])),
  cards: { 'a1-greetings:salam': { box: 2, due: 20000, seen: 3, missed: 0 } },
})

test('a learner on the old address moves to the new one with their progress', async ({ page, context, baseURL }) => {
  const problems = watchConsole(page)
  await twoAddresses(context, baseURL!)

  // Old address, with progress.
  await page.goto('/')
  await page.evaluate((p) => {
    localStorage.setItem('bale-farsi:v1', JSON.stringify(p))
    localStorage.setItem('bale-farsi:welcome-seen', '1')
    localStorage.setItem('bale-farsi:auth', '{"access_token":"never-moves"}')
  }, progress(4, 321))
  await page.reload()
  const card = page.getByRole('region', { name: 'New address' })
  await expect(card.getByText('PersianMeow has a new address')).toBeVisible()
  await card.getByRole('button', { name: 'Move to the new address' }).click()

  // New address: the progress is there, the link is gone from the address bar, a note says so.
  await page.waitForURL(`${NEW}#/`)
  await expect(page.getByRole('status').filter({ hasText: 'Your progress moved ✓' })).toBeVisible()
  await expect(page.locator('.stat.xp')).toContainText('321')
  const moved = await page.evaluate(() => ({
    done: Object.keys(JSON.parse(localStorage.getItem('bale-farsi:v1') ?? '{}').done ?? {}).length,
    welcome: localStorage.getItem('bale-farsi:welcome-seen'),
    auth: localStorage.getItem('bale-farsi:auth'),
    hash: (globalThis as unknown as { location: { hash: string } }).location.hash,
  }))
  expect(moved).toEqual({ done: 4, welcome: '1', auth: null, hash: '#/' })
  // No banner on the new address.
  await expect(page.getByRole('region', { name: 'New address' })).toHaveCount(0)

  // Back on the old address: it remembers the move, and does not redirect.
  await page.goto(`${baseURL}/#/`)
  await expect(page.getByRole('region', { name: 'New address' }).getByText('You moved to the new address')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open the new address' })).toBeVisible()
  expect(page.url()).toContain('localhost')
  expect(problems.filter((p) => !/fonts\.(googleapis|gstatic)/.test(p))).toEqual([])
})

test('the new address keeps its own progress when it already has more', async ({ page, context, baseURL }) => {
  await twoAddresses(context, baseURL!)
  // The new address already has more progress.
  await page.goto(NEW)
  await page.evaluate((p) => {
    localStorage.setItem('bale-farsi:v1', JSON.stringify(p))
    localStorage.setItem('bale-farsi:welcome-seen', '1')
  }, progress(9, 800))
  // The old address has less.
  await page.goto('/')
  await page.evaluate((p) => {
    localStorage.setItem('bale-farsi:v1', JSON.stringify(p))
    localStorage.setItem('bale-farsi:welcome-seen', '1')
  }, progress(2, 50))
  await page.reload()
  await page.getByRole('button', { name: 'Move to the new address' }).click()
  await page.waitForURL(`${NEW}#/`)
  await expect(page.getByRole('status').filter({ hasText: 'You already had more progress here' })).toBeVisible()
  await expect(page.locator('.stat.xp')).toContainText('800')
  // The smaller copy is kept aside, not thrown away.
  const backup = await page.evaluate(() => JSON.parse(localStorage.getItem('bale-farsi:move-backup') ?? 'null'))
  expect(backup.kept).toBe('local')
  expect(JSON.parse(backup.data).xp).toBe(50)
})

test('the card can be closed, and a damaged link changes nothing', async ({ page, context, baseURL }) => {
  await twoAddresses(context, baseURL!)
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('bale-farsi:welcome-seen', '1'))
  await page.reload()
  const card = page.getByRole('region', { name: 'New address' })
  await card.getByRole('button', { name: 'Hide this' }).click()
  await expect(card).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('region', { name: 'New address' })).toHaveCount(0)

  await page.goto(`${NEW}#move=1.z.AAAAbroken`)
  await expect(page.getByRole('status').filter({ hasText: 'could not be read' })).toBeVisible()
  const after = await page.evaluate(() => ({ hash: (globalThis as unknown as { location: { hash: string } }).location.hash, p: JSON.parse(localStorage.getItem('bale-farsi:v1') ?? '{}') }))
  expect(after.hash).toBe('#/')
  expect(after.p.xp ?? 0).toBe(0)
  expect(Object.keys(after.p.done ?? {})).toEqual([])
})
