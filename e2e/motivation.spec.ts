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
/** True when the page needs no scrolling on the current viewport (a string: the e2e tsconfig has no DOM types). */
const fitsScreen = (page: Page) => page.evaluate('document.documentElement.scrollHeight <= innerHeight + 1')

/** Save a progress object (merged onto a learner who has finished a lesson, so the welcome stays away). */
async function seed(page: Page, extra: (day: number) => Record<string, unknown>, path: string) {
  // Today's day number as the app counts it (the browser runs on this machine, in the same time zone).
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5)
  const settings = page.getByRole('heading', { name: 'Settings', level: 1 })
  await page.goto('/#/settings')
  await expect(settings).toBeVisible()
  await page.evaluate((more) => {
    localStorage.setItem('bale-farsi:v1', JSON.stringify({ v: 1, done: { 'a1-greetings/words-1': true }, ...more }))
  }, extra(day))
  // Reload so the app starts from the saved progress, and let it settle before moving on (or the router could
  // still be finishing its first navigation and put the old address back).
  await page.reload()
  await expect(settings).toBeVisible()
  await page.goto(path)
  await expect(page).toHaveURL((u) => u.hash === path.slice(path.indexOf('#')))
}

test('the fish shop refills hearts, repairs a lost streak and starts double XP; Practice and Progress still fit', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  // A 12-day streak that broke two days ago (one day missed), 300 fish, 1 heart left.
  await seed(page, (day) => ({ xp: 400, streak: 12, bestStreak: 12, lastDay: day - 2, hearts: 1, heartsDay: day, fishGot: 300, fishSpent: 0, settings: { relaxed: false, relaxedV2: true } }), '/#/practice')
  await expect(page.getByText(/Your 12-day streak broke/)).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  await page.goto('/#/progress')
  await expect(page.getByRole('button', { name: /Repair: 100 fish/ })).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)

  await page.getByRole('button', { name: /300 fish: open the fish shop/ }).click()
  const shop = page.getByRole('dialog', { name: 'Fish shop' })
  await expect(shop.getByText('You have 300 fish')).toBeVisible()
  await shop.getByRole('button', { name: /Buy Refill hearts/ }).click()
  await expect(shop.getByText('You have 270 fish')).toBeVisible()
  await shop.getByRole('button', { name: /Buy Streak repair/ }).click()
  await expect(shop.getByText('You have 170 fish')).toBeVisible()
  await expect(shop.getByRole('button', { name: /Buy Streak repair/ })).toBeDisabled()
  await shop.getByRole('button', { name: /Buy Double XP/ }).click()
  await expect(shop.getByText(/Double XP is on: 1[45]:\d\d left/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(shop).toBeHidden()
  await expect(page.getByRole('timer')).toContainText(/1[45]:\d\d/)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bale-farsi:v1') ?? '{}'))
  expect(saved).toMatchObject({ hearts: 5, streak: 12, lostStreak: 0, fishSpent: 170 })
  // Still one screen with the boost timer in the top bar.
  expect(await fitsScreen(page)).toBe(true)
  await page.goto('/#/practice')
  expect(await fitsScreen(page)).toBe(true)
  expect(await page.evaluate('document.querySelector(".top-in").scrollWidth <= document.querySelector(".top-in").clientWidth')).toBe(true)
  expect(ignoreFonts(problems)).toEqual([])
})

test('reaching a 7-day streak opens the celebration with Pishi, unless motivational messages are off', async ({ page }) => {
  const problems = watchConsole(page)
  // Reading a new fact without hearts (the default) earns XP: the first XP today moves the streak to 7.
  await seed(page, (day) => ({ xp: 100, streak: 6, bestStreak: 6, lastDay: day - 1, hearts: 5, heartsDay: day }), '/#/did-you-know')
  const party = page.getByRole('dialog', { name: '7-day streak!' })
  await expect(party).toBeVisible({ timeout: 8000 })
  await expect(party.getByText('+25 fish for Pishi')).toBeVisible()
  await expect(party.getByRole('button', { name: 'Share' })).toBeVisible()
  await party.getByRole('button', { name: 'Continue' }).click()
  await expect(party).toBeHidden()

  await seed(page, (day) => ({ xp: 100, streak: 6, bestStreak: 6, lastDay: day - 1, hearts: 5, heartsDay: day, settings: { motivation: false } }), '/#/did-you-know')
  await expect(page.getByText('+2 XP! Thanks for reading.')).toBeVisible({ timeout: 8000 })
  await expect(page.getByRole('dialog', { name: '7-day streak!' })).toHaveCount(0)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bale-farsi:v1') ?? '{}'))
  expect(saved).toMatchObject({ streak: 7, fishGot: 25 })
  expect(ignoreFonts(problems)).toEqual([])
})

test('motivational messages can be switched off in Settings', async ({ page }) => {
  const problems = watchConsole(page)
  await seed(page, () => ({ xp: 20 }), '/#/practice')
  await expect(page.getByRole('region', { name: 'Your coach' })).toBeVisible()
  await page.goto('/#/settings')
  await page.getByRole('button', { name: 'Lessons', expanded: false }).click()
  const box = page.getByLabel('Motivational messages')
  await expect(box).toBeChecked()
  await box.uncheck()
  await page.locator('label[for="reason-heritage"]').click()
  await expect(page.getByRole('radio', { name: /Heritage/ })).toBeChecked()
  await page.goto('/#/practice')
  await expect(page.getByText('Word of the day')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Your coach' })).toHaveCount(0)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bale-farsi:v1') ?? '{}').settings)
  expect(saved).toMatchObject({ motivation: false, reason: 'heritage' })
  expect(ignoreFonts(problems)).toEqual([])
})

test('the daily quests sheet shows the fish bonus and this month’s challenge', async ({ page }) => {
  const problems = watchConsole(page)
  await seed(page, (day) => ({ xp: 40, days: { [day]: 40 }, lastDay: day, streak: 1, hearts: 5, heartsDay: day }), '/#/practice')
  await page.getByRole('button', { name: /Daily quests/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Daily quests' })
  await expect(sheet.getByRole('heading', { name: / challenge$/ })).toBeVisible()
  await sheet.getByRole('button', { name: 'Claim' }).click()
  await expect(sheet.getByText(`+5 XP`)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /^5 fish: open the fish shop/ })).toBeVisible()
  await page.goto('/#/progress')
  await page.getByRole('button', { name: /^Badges/ }).click()
  await expect(page.getByText(/ challenge$/).first()).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})
