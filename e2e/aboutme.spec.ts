import { expect, test, type Page } from '@playwright/test'

/** Console errors and failed requests (fonts aside: they may be blocked offline). */
function watchConsole(page: Page) {
  const problems: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()) })
  page.on('pageerror', (e) => problems.push(String(e)))
  return problems
}
const ignoreFonts = (p: string[]) => p.filter((x) => !/fonts\.(googleapis|gstatic)/.test(x))
const fitsScreen = (page: Page) => page.evaluate('document.documentElement.scrollHeight <= innerHeight + 1')

/** Save a progress document before the app starts. */
async function seed(page: Page, progress: Record<string, unknown>) {
  const settings = page.getByRole('heading', { name: 'Settings', level: 1 })
  await page.goto('/#/settings')
  await expect(settings).toBeVisible()
  await page.evaluate((p) => {
    localStorage.setItem('bale-farsi:v1', JSON.stringify({ v: 1, ...p }))
    localStorage.setItem('bale-farsi:welcome-seen', '1')
  }, progress)
  await page.reload()
  await expect(settings).toBeVisible()
}

test('Talk about yourself opens from the Speaking sheet, builds a paragraph and practises it', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await seed(page, { xp: 10 })
  await page.goto('/#/practice')
  await expect(page.getByText('Word of the day')).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  await page.getByRole('button', { name: /Speaking/ }).click()
  await page.getByRole('dialog', { name: 'Speaking' }).getByRole('link', { name: /Talk about yourself/ }).click()
  await expect(page).toHaveURL(/#\/me-in-persian/)
  await expect(page.getByRole('heading', { name: 'Talk about yourself', level: 1 })).toBeVisible()

  // Later levels are locked for a beginner.
  await expect(page.getByText('Opens when you reach B2.')).toBeVisible()
  await page.getByLabel('Your name', { exact: true }).fill('Anna')
  await page.getByLabel('Where are you from?').selectOption('germany')
  await page.getByRole('button', { name: 'football' }).click()
  await page.getByRole('button', { name: 'See your paragraph' }).click()

  const read = page.getByRole('tabpanel', { name: 'Your paragraph' })
  await expect(read.getByText('man ahl-e Âlmân hastam.')).toBeVisible()
  await expect(read.getByText('I like football.')).toBeVisible()
  await read.getByRole('radio', { name: 'Spoken' }).click()
  await expect(read.locator('.whole')).toContainText('من اهل آلمانم.')

  await page.getByRole('tab', { name: 'Practise' }).click()
  const practise = page.getByRole('tabpanel', { name: 'Practise' })
  await expect(practise.getByText('1 of 4')).toBeVisible()
  await practise.getByRole('button', { name: 'Hide it and say it' }).click()
  await practise.getByLabel(/type it/i).fill('salam esme man Anna ast')
  await practise.getByRole('button', { name: 'Check' }).click()
  await expect(practise.getByText('Yes, that’s it!')).toBeVisible()
  await practise.getByRole('button', { name: 'Next' }).click()
  await expect(practise.getByText('2 of 4')).toBeVisible()

  // The choices are saved.
  await page.reload()
  await page.getByRole('tab', { name: 'Choose' }).click()
  await expect(page.getByLabel('Where are you from?')).toHaveValue('germany')
  expect(ignoreFonts(problems)).toEqual([])
})

test('Progress opens a can-do checklist per level and still fits one phone screen', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  const done = Object.fromEntries(['words-1', 'words-2', 'grammar', 'sentences'].map((k) => [`a1-greetings/${k}`, true]))
  await seed(page, { done })
  await page.goto('/#/progress')
  await expect(page.getByRole('button', { name: /^Levels/, expanded: true })).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  await page.getByRole('button', { name: 'A1: what you can do' }).click()
  const sheet = page.getByRole('dialog', { name: 'A1: what you can do' })
  await expect(sheet.getByText('Greet people, say thank you and goodbye.')).toBeVisible()
  await expect(sheet.getByText('Done: all its units are finished.')).toBeVisible()
  await sheet.getByRole('checkbox', { name: 'I can do this' }).first().check()
  await expect(sheet.getByText(/2 of \d+\./)).toBeVisible()
  await sheet.getByRole('link', { name: 'Talk about yourself' }).first().click()
  await expect(page).toHaveURL(/#\/me-in-persian/)
  expect(ignoreFonts(problems)).toEqual([])
})

test('the league sign-in comes back to the Friends tab', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/league?tab=friends')
  await expect(page.getByText('Friends are part of the league: sign in, choose a nickname, then follow your friends.')).toBeVisible()
  await page.getByRole('link', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/#\/account\?next=(\/|%2F)league(\?|%3F)tab(=|%3D)friends/)
  expect(ignoreFonts(problems)).toEqual([])
})
