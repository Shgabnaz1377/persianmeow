import { expect, test, type Page } from '@playwright/test'

/** Collect console errors/warnings and uncaught exceptions for the lifetime of the page. */
function watchConsole(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push(`${msg.type()}: ${msg.text()}`)
  })
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`))
  return problems
}
const ignoreFonts = (p: string[]) => p.filter((x) => !/fonts\.(googleapis|gstatic)/.test(x))
/** No sideways scrolling (a string: the e2e tsconfig has no DOM types). */
const fitsWidth = (page: Page) => page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')

test('a role-play: the other part is shown, the learner types their lines and sees the model and what differed', async ({ page }) => {
  test.setTimeout(90_000)
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/lesson?u=a2-home&k=roleplay&role=Sara')
  await expect(page.getByRole('heading', { name: 'Role-play: you are Sara' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  let turns = 0
  for (let step = 0; step < 30; step++) {
    if (await page.getByRole('heading', { name: 'Lesson complete' }).isVisible()) break
    const box = page.getByLabel('Your answer, in Persian script or Finglish')
    if (await box.isVisible()) {
      turns++
      await expect(page.getByText('You are Sara')).toBeVisible()
      // A wrong answer: no heart lost, the model line and the word diff are shown, and the lesson goes on.
      await box.fill('salam')
      await page.getByRole('button', { name: 'Check' }).click()
      await expect(page.getByText('Not quite. The answer is:')).toBeVisible()
      await expect(page.locator('.foot .ans')).toBeVisible()
      await expect(page.locator('.foot .diff ins').first()).toBeVisible()
      expect(await fitsWidth(page)).toBe(true)
    }
    await page.getByRole('button', { name: 'Continue' }).click()
  }
  expect(turns).toBeGreaterThan(1)
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('the unit page offers role-play after the dialogue, and shadowing at B1', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/unit/b1-travel')
  await expect(page.getByText('Role-play opens after the Dialogue lesson.')).toBeVisible()
  expect(await fitsWidth(page)).toBe(true)
  await page.getByRole('link', { name: 'Shadowing' }).click()
  await expect(page).toHaveURL(/#\/shadow\/b1-travel/)
  await expect(page.getByRole('heading', { name: 'Shadowing' })).toBeVisible()
  await expect(page.getByRole('button', { name: '1. Listen' })).toBeVisible()
  await expect(page.getByRole('button', { name: '2. Speak along' })).toBeVisible()
  // No slow button anywhere: shadowing is at natural speed.
  await expect(page.getByRole('button', { name: 'Play slowly' })).toHaveCount(0)
  expect(await page.locator('.lines li').count()).toBeGreaterThan(3)
  expect(await fitsWidth(page)).toBe(true)
  expect(ignoreFonts(problems)).toEqual([])
})

test('A2 units have no shadowing; a finished dialogue opens role-play', async ({ page }) => {
  await page.goto('/#/unit/a2-home')
  await expect(page.locator('main h1').first()).toBeVisible()
  await page.evaluate(() => {
    localStorage.setItem('bale-farsi:v1', JSON.stringify({ v: 1, passed: { A1: true }, done: { 'a2-home/dialogue': true } }))
  })
  // Reload so the app starts from the saved progress.
  await page.reload()
  await expect(page.locator('main h1').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Shadowing' })).toHaveCount(0)
  await page.getByRole('button', { name: /Role-play as/ }).first().click()
  await expect(page).toHaveURL(/k=roleplay&role=/)
})
