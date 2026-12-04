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

test('the first-visit welcome starts a lesson', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Learn to read, speak and understand Persian/ })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'English' })).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  // Why are you learning, and a daily goal: both saved to settings.
  await expect(page.getByRole('heading', { name: 'Why are you learning Persian?' })).toBeVisible()
  await page.getByRole('radio', { name: /Travel/ }).click()
  await expect(page.getByRole('radio', { name: /Travel/ })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: 'Pick a daily goal' })).toBeVisible()
  await page.getByRole('radio', { name: /Regular/ }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bale-farsi:v1') ?? '{}').settings)
  expect(saved).toMatchObject({ reason: 'travel', goal: 20 })
  await page.getByRole('button', { name: 'Start at A1' }).click()
  await expect(page).toHaveURL(/#\/lesson\?u=a1-greetings&k=words-1/)
  // New words are met on cards first (shown and played); a word is asked about only after the next card,
  // so the question never sits right under its own card.
  await expect(page.getByRole('heading', { name: 'New word' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'New word' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('button', { name: 'Check' })).toBeDisabled()
  await page.locator('.choice').first().click()
  await page.getByRole('button', { name: 'Check' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

/** Get past the first-visit welcome to the path. */
async function toPath(page: Page) {
  await page.goto('/#/')
  // Intro, why you learn, daily goal: the questions can be passed without an answer.
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Show me the path first' }).click()
}

test('the path map opens a unit sheet and starts the current unit', async ({ page }) => {
  const problems = watchConsole(page)
  await toPath(page)
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Practice' })).toBeVisible()
  await expect(page.getByRole('button', { name: /A1/ }).first()).toHaveAttribute('aria-pressed', 'true')
  const current = page.locator('.node[aria-current="step"]')
  await expect(current).toHaveCount(1)
  await current.click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('heading', { name: 'Greetings and politeness' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(current).toBeFocused()
  await current.click()
  await expect(sheet.getByRole('link', { name: 'Test out of A1' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Start' }).click()
  await expect(page).toHaveURL(/#\/lesson\?u=a1-greetings&k=words-1/)
  expect(ignoreFonts(problems)).toEqual([])
})

test('a locked unit can still be read from its sheet', async ({ page }) => {
  await toPath(page)
  await page.getByRole('button', { name: /Me and you, locked/ }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByText(/Finish the unit before this one/)).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Start|Continue/ })).toHaveCount(0)
  await sheet.getByRole('link', { name: 'Read the unit' }).click()
  await expect(page).toHaveURL(/#\/unit\/a1-me-and-you/)
})

test('the unit page folds its sections and keeps Start in reach', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/unit/a1-greetings')
  const words = page.getByRole('button', { name: /^Words/, expanded: false })
  await expect(words).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tip', expanded: true })).toBeVisible()
  await words.click()
  await expect(page.getByRole('button', { name: /^Words/, expanded: true })).toBeVisible()
  await page.getByRole('button', { name: /^Start/ }).click()
  await expect(page).toHaveURL(/#\/lesson\?u=a1-greetings&k=words-1/)
  expect(ignoreFonts(problems)).toEqual([])
})

test('the Practice tab gathers review, games and extras on one screen', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/practice')
  for (const name of [/Quick play/, /Did you know\?/, /Persian idioms/, /Alphabet/, /Persian is not Arabic/]) {
    await expect(page.getByRole('link', { name })).toBeVisible()
  }
  await expect(page.getByText('Word of the day')).toBeVisible()
  // No scrolling on a 390×844 phone (a string: the e2e tsconfig has no DOM types).
  expect(await page.evaluate('document.documentElement.scrollHeight <= innerHeight + 1')).toBe(true)
  await page.getByRole('link', { name: /Quick play/ }).click()
  await expect(page).toHaveURL(/#\/quick\?mode=guess/)
  expect(ignoreFonts(problems)).toEqual([])
})

for (const path of ['/practice', '/music', '/alphabet', '/words', '/progress', '/settings', '/unit/a1-family', '/unit/b1-travel', '/nope']) {
  test(`${path} renders without console errors`, async ({ page }) => {
    const problems = watchConsole(page)
    await page.goto('/#' + path)
    await expect(page.locator('main h1, main h2').first()).toBeVisible()
    expect(ignoreFonts(problems)).toEqual([])
  })
}

test('/songs opens Learn with music, hosted by Aseman', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/songs')
  await expect(page).toHaveURL(/#\/music$/)
  await expect(page.getByRole('heading', { name: /Learn with music/ })).toBeVisible()
  await expect(page.getByText('I learned English with songs')).toBeVisible()
  await expect(page.locator('.says .name', { hasText: 'Aseman' })).toBeVisible()
  // Her picks are on the page, with the other singers.
  await page.getByRole('radio', { name: /Kourosh Yaghmaei/ }).click()
  await expect(page.getByText('Ice flower')).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('alphabet lists all 32 letters', async ({ page }) => {
  await page.goto('/#/alphabet')
  await expect(page.getByRole('list', { name: 'All letters' }).getByRole('listitem')).toHaveCount(32)
})

test('a full lesson can be completed', async ({ page }) => {
  test.setTimeout(120_000)
  const problems = watchConsole(page)
  await page.goto('/#/settings')
  await page.getByRole('button', { name: 'Lessons', expanded: false }).click()
  await page.getByLabel(/Relaxed mode/).check()
  await page.goto('/#/lesson?alpha=0')
  // Learn from mistakes: after a wrong answer the right option is highlighted, so remember it.
  const known = new Map<string, string>()
  const keyOf = async () => {
    const prompt = page.locator('.ex .prompt, .ex .passage-wrap')
    return (await page.locator('.kicker').innerText()) + '|' + ((await prompt.count()) ? await prompt.first().innerText() : '')
  }
  for (let step = 0; step < 300; step++) {
    if (await page.getByRole('heading', { name: 'Lesson complete' }).isVisible()) break
    const cont = page.getByRole('button', { name: 'Continue' })
    if (await cont.isVisible()) {
      const right = page.locator('.choice.right')
      if (await right.count()) known.set(await keyOf(), (await right.innerText()).replace(/^\d+\s*/, ''))
      await cont.click()
      continue
    }
    const choices = page.locator('.choice:not([disabled])')
    if (await choices.count()) {
      const want = known.get(await keyOf())
      const target = want ? choices.filter({ hasText: want }).first() : choices.first()
      await ((await target.count()) ? target : choices.first()).click()
      await page.getByRole('button', { name: 'Check' }).click()
      continue
    }
    const tiles = page.locator('.mt:not([disabled])')
    if (await tiles.count()) {
      // Brute-force the matching pairs: try each left tile against each right tile.
      const left = page.locator('.match .col').first().locator('.mt:not([disabled])')
      const right = page.locator('.match .col').nth(1).locator('.mt:not([disabled])')
      outer: for (let i = 0; i < (await left.count()); i++) {
        for (let j = 0; j < (await right.count()); j++) {
          const before = await right.count()
          await left.nth(i).click()
          await right.nth(j).click()
          await page.waitForTimeout(80)
          if ((await right.count()) < before) break outer
        }
      }
      continue
    }
  }
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible()
  // Fish for Pishi, the streak flame and a share button on the summary.
  await expect(page.getByText(/\+\d+ fish for Pishi/)).toBeVisible()
  await expect(page.getByRole('status', { name: 'Streak: 1 day.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Share' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/#\/alphabet/)
  expect(ignoreFonts(problems)).toEqual([])
})

/** The browser's service worker container (typed here because the e2e tsconfig has no DOM lib). */
type SW = { serviceWorker: { ready: Promise<unknown>; controller: unknown } }

test('works offline after the first visit', async ({ page, context }) => {
  const problems = watchConsole(page)
  await page.goto('/')
  await page.evaluate(async () => { await (navigator as unknown as SW).serviceWorker.ready })
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!(navigator as unknown as SW).serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: /Learn to read, speak and understand Persian/ })).toBeVisible()
  await page.goto('/#/unit/b2-news')
  await expect(page.locator('main h1').first()).toBeVisible()
  await page.goto('/#/lesson?u=a1-food&k=words-1')
  // Two new-word cards come before the first question about the first word.
  await expect(page.getByRole('heading', { name: 'New word' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'New word' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible()
  await context.setOffline(false)
  expect(ignoreFonts(problems).filter((p) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(p))).toEqual([])
})

test('has a valid web app manifest', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest')
  expect(res.ok()).toBe(true)
  const m = await res.json()
  expect(m.name).toContain('PersianMeow')
  expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
})

test('the 3-second challenge runs out and reveals the answer', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/quick?mode=guess')
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.opt')).toHaveCount(3)
  await expect(page.getByText('Time is up!')).toBeVisible({ timeout: 6000 })
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText(/^2 of 10/)).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('visitors from Instagram get the "Comment MEOW" welcome, once dismissed it stays hidden', async ({ page }) => {
  await page.goto('/?from=instagram#/')
  await expect(page.getByText('“Comment MEOW” brought you here 🐱')).toBeVisible()
  await page.getByRole('button', { name: 'Hide this' }).click()
  await page.goto('/#/')
  await expect(page.getByText('“Comment MEOW” brought you here 🐱')).toHaveCount(0)
})

test('the dialogue player toggles the script and lets you take a part', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/unit/a2-home')
  await page.getByRole('button', { name: 'Dialogue', expanded: false }).click()
  const dlg = page.locator('.dlg').first()
  await expect(dlg.locator('.cast-avatar, .avatar').first()).toBeVisible()
  await dlg.getByLabel('Persian script').uncheck()
  await expect(dlg.locator('.tr-only').first()).toBeVisible()
  await dlg.getByLabel('Persian script').check()
  const part = dlg.getByLabel('Your part')
  if (await part.count()) await expect(part.locator('option')).not.toHaveCount(1)
  expect(ignoreFonts(problems)).toEqual([])
})

test('the skip link moves focus to the page content', async ({ page }) => {
  await page.goto('/#/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
  await expect(page).toHaveURL(/#\/$/)
})

test('the Culture and For-couples tracks are open from the start', async ({ page }) => {
  const problems = watchConsole(page)
  await toPath(page)
  await page.getByRole('button', { name: 'Culture' }).click()
  await expect(page.getByRole('heading', { name: /Culture/ })).toBeVisible()
  await expect(page.locator('.node[aria-current="step"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'For couples' }).click()
  await expect(page.getByRole('heading', { name: /For couples/ })).toBeVisible()
  await page.getByRole('button', { name: /Meeting your partner's family/ }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Read the unit' }).click()
  await expect(page).toHaveURL(/#\/unit\/couples-meet-family/)
  await page.getByRole('button', { name: 'Dialogue', expanded: false }).click()
  await expect(page.locator('.dlg .cast-avatar, .dlg .avatar').first()).toBeVisible()
  await page.goto('/#/persian-not-arabic')
  await expect(page.getByRole('heading', { name: 'Persian is not Arabic' })).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('with hearts off (the default) the top bar shows no hearts and a new fact earns XP', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/practice')
  await expect(page.getByRole('link', { name: /Did you know\?/ })).toBeVisible()
  await expect(page.locator('.stat.hearts')).toHaveCount(0)
  await page.getByRole('link', { name: /Did you know\?/ }).click()
  await expect(page.getByRole('heading', { name: 'Did you know?' })).toBeVisible()
  await expect(page.getByText('+2 XP! Thanks for reading.')).toBeVisible({ timeout: 8000 })
  await expect(page.getByText('Hearts are full, so you get +2 XP instead.')).toHaveCount(0)
  expect(ignoreFonts(problems)).toEqual([])
})

test('reading a new "Did you know?" fact earns a heart', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/')
  // Hearts switched on (they are off by default) and two to win back; reload so the app starts from this save.
  await page.evaluate(() => {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5)
    localStorage.setItem('bale-farsi:v1', JSON.stringify({ v: 1, hearts: 2, heartsDay: day, settings: { relaxed: false, relaxedV2: true } }))
  })
  await page.goto('/#/practice')
  await page.reload()
  await page.getByRole('link', { name: /Did you know\?/ }).click()
  await expect(page).toHaveURL(/#\/did-you-know/)
  await expect(page.getByRole('heading', { name: 'Did you know?' })).toBeVisible()
  await expect(page.getByText('+1 heart!')).toBeVisible({ timeout: 8000 })
  await page.getByRole('button', { name: 'Next fact' }).click()
  await expect(page.getByText(/1 of \d+ read/)).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('daily quests open from Practice and a finished one can be claimed', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/')
  // Today's XP already meets the daily goal, with hearts switched on and a heart to win back.
  await page.evaluate(() => {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5)
    localStorage.setItem('bale-farsi:v1', JSON.stringify({ v: 1, hearts: 2, heartsDay: day, days: { [day]: 40 }, xp: 40, lastDay: day, streak: 1, settings: { relaxed: false, relaxedV2: true } }))
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/practice')
  await page.reload()
  await expect(page.getByText('A reward is waiting.')).toBeVisible()
  await page.getByRole('button', { name: /Daily quests, 1 of 3 done/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Daily quests' })
  await expect(sheet.getByRole('listitem')).toHaveCount(3)
  await expect(sheet.getByText('Earn 30 XP')).toBeVisible()
  await sheet.getByRole('button', { name: 'Claim' }).click()
  await expect(sheet.getByText('+1 heart')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Claim' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(page.getByText('A reward is waiting.')).toBeHidden()
  expect(ignoreFonts(problems)).toEqual([])
})

test('Pishi acts out an idiom and learning it earns a heart', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/')
  // Hearts switched on (they are off by default) and two to win back; reload so the app starts from this save.
  await page.evaluate(() => {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5)
    localStorage.setItem('bale-farsi:v1', JSON.stringify({ v: 1, hearts: 2, heartsDay: day, settings: { relaxed: false, relaxedV2: true } }))
  })
  await page.goto('/#/practice')
  await page.reload()
  await page.getByRole('link', { name: /Persian idioms/ }).click()
  await expect(page.getByRole('heading', { name: 'Persian idioms' })).toBeVisible()
  await page.getByRole('button', { name: 'Play' }).click()
  await expect(page.getByRole('heading', { name: /Word for word/ })).toBeVisible({ timeout: 8000 })
  await page.getByRole('button', { name: 'Skip to the meaning' }).click()
  await expect(page.getByRole('heading', { name: /What it really means/ })).toBeVisible()
  await expect(page.getByText('+1 heart!')).toBeVisible()
  await expect(page.getByText(/1 of \d+ learned/)).toBeVisible()
  await expect(page.getByText('Rude: only with close friends.')).toHaveCount(0)
  expect(ignoreFonts(problems)).toEqual([])
})

/** True when the page needs no scrolling on the current viewport (a string: the e2e tsconfig has no DOM types). */
const fitsScreen = (page: Page) => page.evaluate('document.documentElement.scrollHeight <= innerHeight + 1')

test('Words fits one phone screen: search and levels stay put, the list scrolls inside', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/words')
  await expect(page.getByText(/The dictionary adds \d+ common words/)).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  const list = page.getByRole('region', { name: 'Word list' })
  await expect(list).toBeVisible()
  expect(await page.evaluate('(() => { const el = document.querySelector(".scroller"); return el.scrollHeight > el.clientHeight + 100 })()')).toBe(true)
  await page.getByLabel('Search words').fill('water')
  await expect(list.getByText(/^water\b/).first()).toBeVisible()
  await page.locator('label[for="lvl-A1"]').click()
  await expect(page.getByRole('radio', { name: 'A1' })).toBeChecked()
  await expect(page.getByLabel('Search words')).toBeInViewport()
  expect(await fitsScreen(page)).toBe(true)
  expect(ignoreFonts(problems)).toEqual([])
})

test('Progress fits one phone screen with its sections folding', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/progress')
  await expect(page.getByRole('button', { name: /^Levels/, expanded: true })).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  await page.getByRole('button', { name: /^Last 12 weeks/ }).click()
  await expect(page.getByRole('button', { name: /^Last 12 weeks/, expanded: false })).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('the weekly league asks guests to sign in and fits one phone screen', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/league')
  await expect(page.getByRole('heading', { name: 'Weekly league' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sign in to join the league' })).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  await page.getByRole('link', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/#\/account\?next=(\/|%2F)league/)
  expect(ignoreFonts(problems)).toEqual([])
})

test('a friend invite asks guests to sign in first, then comes back to it', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/friend/abcd-2345')
  await expect(page.getByRole('heading', { name: 'A friend invited you' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sign in to follow your friend' })).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  await page.getByRole('link', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/#\/account\?next=(\/|%2F)friend(\/|%2F)abcd-2345/)
  expect(ignoreFonts(problems)).toEqual([])
})

test('a broken invite link says so', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/friend/nope')
  await expect(page.getByRole('heading', { name: 'This invite link is not complete.' })).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('the league and invite pages stay quiet when every server call fails', async ({ page }) => {
  const problems = watchConsole(page)
  // Nothing outside the app answers (Supabase, if this build has it, included).
  await page.route((url) => !/^https?:\/\/localhost(:\d+)?\//.test(url.href), (route) => route.abort())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/friend/ABCD2345')
  await expect(page.getByRole('heading', { name: 'A friend invited you' })).toBeVisible()
  await page.goto('/#/league')
  await expect(page.getByRole('heading', { name: 'Weekly league' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Friends' })).toHaveCount(0)
  expect(await fitsScreen(page)).toBe(true)
  expect(ignoreFonts(problems).filter((p) => !/net::ERR_FAILED/.test(p))).toEqual([])
})

test('Alphabet fits one phone screen: the path, letter tabs, and a sheet for each letter', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/alphabet')
  await expect(page.getByRole('button', { name: /^Letters ا ب پ ت ث/ })).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  await page.getByRole('button', { name: 'be, b' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('heading', { name: 'be' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Next letter' }).click()
  await expect(sheet.getByRole('heading', { name: 'pe' })).toBeVisible()
  await expect(sheet.getByText('Persian only')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(page.getByRole('button', { name: 'be, b' })).toBeFocused()
  // The tabs follow the arrow keys.
  await page.getByRole('tab', { name: 'Letters' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Vowels' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tab', { name: 'Vowels' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Vowels lesson' })).toBeVisible()
  await page.getByRole('tab', { name: 'How it works' }).click()
  await expect(page.getByRole('link', { name: /Persian is not Arabic/ })).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('Persian is not Arabic fits one phone screen and opens one section at a time', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/persian-not-arabic')
  await expect(page.getByRole('heading', { name: 'Persian is not Arabic' })).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  const family = page.getByRole('button', { name: /^Family words you already know/ })
  await expect(family).toHaveAttribute('aria-expanded', 'false')
  await family.click()
  await expect(family).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText('Same old roots, thousands of years apart.')).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

/** Save a progress document before the app starts (accounts are off in these builds). */
async function seed(page: Page, progress: Record<string, unknown>) {
  const settings = page.getByRole('heading', { name: 'Settings', level: 1 })
  await page.goto('/#/settings')
  // Wait for the app to start: it saves its own fresh progress on start, which must not overwrite the seed.
  await expect(settings).toBeVisible()
  await page.evaluate((p) => {
    localStorage.setItem('bale-farsi:v1', JSON.stringify({ v: 1, ...p }))
    localStorage.setItem('bale-farsi:welcome-seen', '1')
  }, progress)
  await page.reload()
  await expect(settings).toBeVisible()
}
const finished = (unit: string) => Object.fromEntries(['words-1', 'words-2', 'grammar', 'sentences', 'dialogue', 'reading'].map((k) => [`${unit}/${k}`, true]))

test('a finished unit offers a checkpoint review and a hard-mode replay', async ({ page }) => {
  const problems = watchConsole(page)
  await seed(page, { done: finished('a1-greetings'), gold: { 'a1-greetings': true } })
  await page.goto('/#/unit/a1-greetings')
  await expect(page.getByText('Gold', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Checkpoint review' }).click()
  await expect(page).toHaveURL(/#\/lesson\?u=a1-greetings&check=1/)
  await expect(page.getByText('Greetings and politeness · Checkpoint')).toBeVisible()
  await page.goto('/#/unit/a1-greetings')
  await page.getByRole('button', { name: 'Hard mode again' }).click()
  await expect(page).toHaveURL(/#\/lesson\?u=a1-greetings&hard=1/)
  // The first exercise is on screen (a random one: a matching exercise has no Check button, so wait for its title).
  await expect(page.locator('.ex .kicker')).toBeVisible()
  // No Finglish anywhere in hard mode.
  await expect(page.locator('.ex .tr:visible')).toHaveCount(0)
  expect(ignoreFonts(problems)).toEqual([])
})

test('recent mistakes open from the Review tile, and Practice still fits one screen', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await seed(page, { done: { 'a1-greetings/words-1': true }, cards: { 'a1-greetings:سلام': { box: 1, due: 1e9, seen: 1, missed: 1 } }, mistakes: { 'a1-greetings:سلام': Date.now() } })
  await page.goto('/#/practice')
  await expect(page.getByText('Word of the day')).toBeVisible()
  expect(await fitsScreen(page)).toBe(true)
  await page.getByRole('button', { name: /Practice/ }).first().click()
  const sheet = page.getByRole('dialog', { name: 'Practice' })
  await sheet.getByRole('link', { name: /Your mistakes/ }).click()
  await expect(page).toHaveURL(/#\/lesson\?mistakes=1/)
  await expect(page.getByText('Your mistakes')).toBeVisible()
  expect(ignoreFonts(problems)).toEqual([])
})

test('"Can\'t listen now" can be switched on in Settings for an hour', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#/settings')
  await page.getByRole('button', { name: 'Lessons', expanded: false }).click()
  await page.getByLabel(/Can't listen now/).check()
  await expect(page.getByText(/Listening exercises come back at/)).toBeVisible()
  await page.getByLabel(/Can't listen now/).uncheck()
  await expect(page.getByText(/Listening exercises come back at/)).toBeHidden()
  expect(ignoreFonts(problems)).toEqual([])
})

test('the talking lessons open: an A1 dialogue, and ta’ârof call and response at phone size', async ({ page }) => {
  const problems = watchConsole(page)
  await page.setViewportSize({ width: 390, height: 844 })
  // Every A1 unit now ends with a conversation.
  await page.goto('/#/unit/a1-food')
  await expect(page.getByText('Dialogue', { exact: true }).first()).toBeAttached()
  await page.goto('/#/lesson?u=a1-food&k=dialogue')
  await expect(page.getByText('Read the conversation')).toBeVisible()
  // Ta'ârof: a card with the offers and their answers, then the learner answers.
  await page.goto('/#/lesson?u=culture-taarof&k=calls')
  await expect(page.getByText('Ta’ârof: every polite phrase has its answer')).toBeVisible()
  await expect(page.getByText('بفرمایید چای.').first()).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.choice').first().or(page.locator('textarea#type-answer'))).toBeVisible()
  expect(await page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')).toBe(true)
  expect(ignoreFonts(problems)).toEqual([])
})
