# Level exams: an end-of-level exam and certificate for A1–B2
Branch: `feat/level-exams`.

The exam:
- 4 sections, each scored separately (about 30–40 items in total):
  - Vocabulary: unit words plus the "More words" vocab.
  - Grammar: both grammar points' checks, plus build-the-sentence items.
  - Reading.
  - Listening: skipped if there's no voice.
- No hearts and no hints; no Finglish from B1 up. The timer is shown but not enforced.
- Pass: ≥70% overall and ≥50% in every section.

Results and certificate:
- The result screen shows per-section scores and links to the weak units. Retakes are allowed after 24 hours.
- `passedExam[level] = { score, date }` is saved in progress and synced.
- A certificate card can be shared.

Entry points: at the end of each level group on home, unlocked at ≥80% of units done; also listed on the progress page. The A1 skip test stays. PR title: "Level exams: an end-of-level exam and certificate for A1–B2".
