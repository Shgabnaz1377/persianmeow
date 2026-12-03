import { expect, test, type Page } from '@playwright/test'

// The test build has no Supabase keys, so accounts are off: everything about classes must stay hidden,
// and a class link must explain itself instead of breaking.

function watchConsole(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push(`${msg.type()}: ${msg.text()}`)
  })
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`))
  return problems
}
const ignoreFonts = (p: string[]) => p.filter((x) => !/fonts\.(googleapis|gstatic)/.test(x))

test('a class link explains that accounts are off', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/join/abc-234')
  await expect(page.getByRole('heading', { name: 'Join a class' })).toBeVisible()
  await expect(page.getByText('Classes need accounts, and accounts are not switched on for this copy of the app.')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Join / })).toHaveCount(0)
  expect(ignoreFonts(problems)).toEqual([])
})

test('the teacher pages say the same, and nothing about classes shows elsewhere', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/teach')
  await expect(page.getByText('Classes need accounts, and accounts are not switched on for this copy of the app.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create' })).toHaveCount(0)
  await page.goto('/#/class/00000000-0000-0000-0000-000000000000')
  await expect(page.getByText('Classes need accounts, and accounts are not switched on for this copy of the app.')).toBeVisible()
  await page.goto('/#/account')
  await expect(page.getByText('I teach: create a class')).toHaveCount(0)
  await page.goto('/#/')
  await expect(page.getByText(/Homework from/)).toHaveCount(0)
  expect(ignoreFonts(problems)).toEqual([])
})
