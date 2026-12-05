import { expect, test } from '@playwright/test'

// Bego Ciao's move from the old address to the new one, in Persian (see e2e/move.spec.ts for how the two
// addresses are played: localhost is the old one through the test hook, http://new-address.test/ the new one).
const NEW = 'http://new-address.test/'

test('Bego Ciao: «انتقال به آدرس جدید» carries the progress to the new address', async ({ page, context, baseURL }) => {
  const problems: string[] = []
  page.on('pageerror', (err) => problems.push(err.message))
  page.on('console', (msg) => { if (msg.type() === 'error') problems.push(msg.text()) })
  await context.route(`${NEW}**`, async (route) => {
    await route.fulfill({ response: await route.fetch({ url: route.request().url().replace(NEW, baseURL!.replace(/\/?$/, '/')) }) })
  })
  await context.addInitScript((target) => {
    const page = globalThis as unknown as { location: { hostname: string }; __moveTest?: unknown }
    if (page.location.hostname === 'localhost') page.__moveTest = { oldHost: true, target }
  }, NEW)

  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('bego-ciao:v1', JSON.stringify({ v: 1, xp: 77, done: { 'a1-greetings/words-1': true, 'a1-greetings/words-2': true } }))
    localStorage.setItem('bego-ciao:welcome-seen', '1')
  })
  await page.reload()
  const card = page.getByRole('region', { name: 'آدرس جدید' })
  await expect(card.getByText('Bego Ciao آدرس جدید دارد')).toBeVisible()
  await card.getByRole('button', { name: 'انتقال به آدرس جدید' }).click()

  await page.waitForURL(`${NEW}#/`)
  await expect(page.getByRole('status').filter({ hasText: 'پیشرفتت منتقل شد ✓' })).toBeVisible()
  const moved = await page.evaluate(() => JSON.parse(localStorage.getItem('bego-ciao:v1') ?? '{}'))
  expect(moved.xp).toBe(77)
  expect(Object.keys(moved.done)).toHaveLength(2)

  await page.goto(`${baseURL}/#/`)
  await expect(page.getByRole('region', { name: 'آدرس جدید' }).getByText('به آدرس جدید منتقل شدی')).toBeVisible()
  expect(problems).toEqual([])
})
