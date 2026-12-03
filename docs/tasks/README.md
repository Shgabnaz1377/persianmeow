# Cloud tasks for PersianMeow

Each file is one job for a Claude Code session on the web (claude.ai/code, repo Shgabnaz1377/persianmeow).
Start a session on the branch named in the file and say: **"Do docs/tasks/<file> from branch docs/cloud-tasks."**

Rules for every task:
- Work only on the task's branch. Several branches start with a commit called "WIP (unreviewed…)": an interrupted helper's partial work. Review it critically, keep what is good, and rebase onto origin/main.
- Before pushing, run all of these and get them passing: `npm ci`, `npx vitest run`, `npx vitest run --mode begociao`, `npx vue-tsc --build --force`, `npx eslint .`, `npm run build`, `npm run build:bego`, `npx playwright install --with-deps chromium && npx playwright test`. For content changes also run `npm run check:content`, `check:italian`, `check:readings` and `check:vowels` (no new unalignable texts). Never weaken or delete a check to make it pass.
- Every UI string goes through `t()`, with Italian in `src/i18n/it.ts` and Persian-UI in `src/i18n/fa-bego.ts` (tests/i18n.test.ts enforces this).
- Persian must be natural and correct. Finglish follows the rules at the top of `src/content/types.ts` and matches how the course already writes each word.
- **Audio:** the Azure key is not in the cloud. Don't record clips. Report the count from `node scripts/gen-audio.ts --dry`; the owner records them with the "Record audio" GitHub workflow (PR #85).
- **Bego Ciao:** don't design new characters or icons. The owner will provide Bego Ciao's own characters and icon.
- Open or update the PR and don't merge it. Squash the WIP commits into clear ones.
