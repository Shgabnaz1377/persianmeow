import { expect, test, type Page } from '@playwright/test'

// Bego Ciao (dist-begociao, Persian interface, right to left), on a phone (Pixel 5). See playwright.config.ts.

function watchConsole(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push(`${msg.type()}: ${msg.text()}`)
  })
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`))
  return problems
}
const ignoreFonts = (p: string[]) => p.filter((x) => !/fonts\.(googleapis|gstatic)/.test(x))

/** Get past the first-visit welcome to the path. */
async function toPath(page: Page) {
  await page.goto('/#/')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'بعدی' }).click()
  await page.getByRole('button', { name: 'اول مسیر را نشانم بده' }).click()
}

test('the "Study and live in Italy" track opens next to the levels and starts its first lesson', async ({ page }) => {
  const problems = watchConsole(page)
  await toPath(page)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  const tab = page.getByRole('button', { name: 'زندگی و تحصیل در ایتالیا' })
  await tab.click()
  await expect(tab).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { name: /زندگی و تحصیل در ایتالیا/ })).toBeVisible()
  // Always open: the first unit is the current one.
  const current = page.locator('.node[aria-current="step"]')
  await expect(current).toHaveCount(1)
  await current.click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('heading', { name: 'در فرودگاه: رسیدن به ایتالیا' })).toBeVisible()
  await sheet.getByRole('button', { name: 'شروع' }).click()
  await expect(page).toHaveURL(/#\/lesson\?u=study-arrivo&k=words-1/)
  await expect(page.getByRole('heading', { name: 'کلمهٔ جدید' })).toBeVisible()
  // Nothing on the lesson screen runs off the side of the phone.
  expect(await page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')).toBe(true)
  expect(ignoreFonts(problems)).toEqual([])
})
