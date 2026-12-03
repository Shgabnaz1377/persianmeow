# Quick fixes: get PR #84 green
Branch: `feat/quick-fixes` (PR #84).
The PR does the following:
- 5 guest lessons
- hearts off by default, with a one-time migration via `settings.relaxedV2`
- no hearts badge when relaxed
- 2 answers per row on phones
- each word's first question comes after the NEXT word's card
- unit audio saved for offline use (`src/lib/offlineAudio.ts`)
- Finglish fades on well-known words
- a mic privacy note, and no mic in the desktop app

The CI's Playwright tests still assume the old behaviour: smoke "first-visit welcome", "works offline after the first visit", "daily quests … claimed"; motivation "fish shop refills hearts"; speak "a words lesson…". Update the tests to the new behaviour:
- Hearts tests seed `settings: { relaxed: false, relaxedV2: true }`.
- Lesson-flow tests click through the extra New word card.

Change app code only for a real bug, and explain it. The newest commit is an unreviewed WIP.
