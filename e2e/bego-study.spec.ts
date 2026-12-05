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

test('a learner who came to study picks «تحصیل» and the path opens on the study track', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/')
  await page.getByRole('button', { name: 'بعدی' }).click()
  await page.getByRole('radio', { name: /تحصیل/ }).click()
  await expect(page.getByRole('radio', { name: /تحصیل/ })).toHaveAttribute('aria-checked', 'true')
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'بعدی' }).click()
  await page.getByRole('button', { name: 'اول مسیر را نشانم بده' }).click()
  await expect(page.getByRole('button', { name: 'زندگی و تحصیل در ایتالیا' })).toHaveAttribute('aria-pressed', 'true')
  expect(ignoreFonts(problems)).toEqual([])
})

test('Pizzi, Prof. Marta and the new cast, with nothing left of Pishi', async ({ page }) => {
  const problems = watchConsole(page)
  await toPath(page)
  await expect(page.locator('img[src*="pizzi/"]').first()).toBeVisible()
  await page.goto('/#/characters')
  await expect(page.getByText('استاد مارتا').first()).toBeVisible()
  await expect(page.locator('img[src*="cast/teacher_f/"]').first()).toBeVisible()
  for (const path of ['/#/', '/#/practice', '/#/settings', '/#/characters']) {
    await page.goto(path)
    await page.waitForTimeout(300)
    const text = await page.locator('body').innerText()
    expect(text, path).not.toMatch(/pishi|پیشی|khorshid|خورشید|meow/i)
  }
  expect(ignoreFonts(problems)).toEqual([])
})

test('the first unit opens on a real conversation (Yasi and Luca, with their faces); a unit with none says so', async ({ page }) => {
  const problems = watchConsole(page)
  await toPath(page)
  await page.goto('/#/lesson?u=a1-greetings&k=dialogue')
  await expect(page.getByText('Ciao, Luca! Buongiorno!').first()).toBeVisible()
  await expect(page.getByText('Bene, grazie. E tu?').first()).toBeVisible()
  await expect(page.locator('img[src*="cast/yasi/"]').first()).toBeVisible()
  await expect(page.locator('img[src*="cast/luca/"]').first()).toBeVisible()
  // An old link to the dialogue of a unit without one: a clear message and the way back, not an empty screen.
  await page.goto('/#/lesson?u=a1-me-and-you&k=dialogue')
  await expect(page.getByRole('heading', { name: 'این واحد هنوز گفت‌وگو ندارد' })).toBeVisible()
  await page.getByRole('link', { name: 'بازگشت به واحد' }).click()
  await expect(page).toHaveURL(/#\/unit\/a1-me-and-you/)
  expect(ignoreFonts(problems)).toEqual([])
})
