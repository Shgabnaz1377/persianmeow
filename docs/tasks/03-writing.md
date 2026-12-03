# Writing practice: a free-writing task in every A2–B2 unit
Branch: `feat/writing`. PersianMeow only.

Content: each unit gets `writing?: WritingTask`:
- an English prompt and minWords
- mustUse: 3–5 items from the unit (fa + tr)
- a model answer (fa + tr + en)
- Italian translations in `src/content/i18n/it/<level>.ts`

Lesson `'writing'`, named "Write" (an extra lesson):
- a textarea that accepts script or Finglish, with a live word count
- a mustUse checklist that ticks as items appear (normalised like the existing answer checks)
- "Compare with a model answer", then a self-rating: I did it / Almost / Not yet
- XP for finishing
- the learner's text is saved in progress (merged safely in parseProgress) and can be reread on the unit page

Add tests, plus an e2e at a phone viewport. PR title: "Writing practice: a free-writing task in every A2–B2 unit".
