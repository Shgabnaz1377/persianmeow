# Trace the letter: a handwriting game for all 32 letters
Branch: `feat/trace-game`. PersianMeow only. Follow the owner's full spec, which the WIP commit message and the PR body should quote. Summary:

Screen:
- Landscape and full screen, with a "rotate your phone" hint.
- Only a grid picker, a restart arrow, and a forms card.
- A watercolour background made in code; the letter is a thick white "road".

Tracing:
- Stroke by stroke, starting at a blue dot, with a ghost finger showing the direction.
- Ink only inside the road (≈25% tolerance); leaving it makes the road shake.
- Dots are tapped one by one, with a pop.
- Writing order is body, then dots, bars and madda.

Finishing:
- The letter bounces, then confetti of coloured letters and stars, and the letter's clip plays.
- Then a full-screen word picture drawn in code, with its clip.

Data and behaviour:
- `src/content/tracing.ts` has all 32 letters with correct Persian naskh shapes.
- Hit testing uses getPointAtLength; a stroke counts as done at about 90% coverage.
- WebAudio sounds, respecting the sfx setting.
- +5 XP per letter on first completion.
- A Skip button; reduced motion gets a fade instead.
- Routes /trace and /trace/:letter, with buttons on the Alphabet page and the Practice tab.
- Pishi cheers «آفرین!».
- Reuse `src/components/TraceLetter.vue` where it fits.

Tests:
- A unit test for each letter's strokes, dots and example word.
- A Playwright test that traces پ at a phone landscape viewport, plus a desktop mouse run.
- Take screenshots and look at them. Commit 2–3 to docs/screens/.
