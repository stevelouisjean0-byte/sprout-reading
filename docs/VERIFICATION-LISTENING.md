# Optional listening and family practice

December 22, 2026 · Task 2 · Base `integration/sprout-v9` at `d425d4e`

## What families will see

A child can finish every page with the microphone off. On mobile, a grown-up enables the option and the reader taps **Listen to me**. Matching words can light up. All other words keep the usual story style. Only **Guide me** places a manual underline. Story stars and saved scores come from the same first answers to the story questions.

| Situation | What happens |
| --- | --- |
| A few words match | Sprout follows along without showing guesses from the speech service. |
| The device hears mostly unrelated words or stops finding new matches | **Try again** starts fresh. **Hear the word** uses a recording of the next story word. **Keep going** advances to the next sentence, page or questions. All three choices have equal weight. |
| A family story has no recording for that word | A written prompt invites the reader and a grown-up to try it together. |
| Permission is denied, the service is interrupted or there is silence | A short message says the reader can continue. The page stays usable. |

The check-in suggests one skill to practice together. Two readers who each answer one of two questions correctly can receive different prompts about locating a detail or understanding a character’s goal. A grown-up still chooses the reading group. The weekly card pairs the selected reader’s suggested story with a question. When the activity needs a word, it gives a page number or lets the reader choose a word. Neither feature adds a saved field.

## Privacy and timing

- `WEB_LISTENING_ENABLED` stays false pending privacy review. Older settings cannot start browser recognition. The web reader keeps recorded narration and word help.
- The native speech service may process speech online. The app uses `en-US` with recording persistence disabled. It matches each result synchronously, retaining only temporary book positions, counts and timing. Sprout does not display, log, store or export speech text.
- A completed story retains the existing `usedListening` yes/no field in local progress and CSV. Word matches never reach the score, weekly report, learning plan, paper checks or groups.
- The default help prompt appears after five seconds without a fresh match on an unfinished passage, or sooner when fewer than a third of words match a final result or a partial result of at least three words. Short partial guesses can change. After twelve seconds without a speech result, Sprout asks the microphone to stop. A device may stop earlier. These are adjustable interface timings.
- A final mismatch followed immediately by a normal end keeps the choices available with the microphone off. An error clears highlights. Moving on, pausing, changing reader or leaving the app cancels pending work. Playback waits for the microphone to release.

## Verification

Node 24.24.0 with a clean dependency install. The following commands passed on the Task 2 branch.

```sh
npm ci
npm run typecheck
npm test
npm run build
npx expo export --platform ios --platform android --output-dir /tmp/sprout-export
```

- 121 tests passed. A separate checkout with this change applied over Task 1 at `0647599` passed type checking, 144 tests and a web export. The privacy guard also scanned the Task 1 paper and grouping modules there.
- Local React component simulations used the real reader and hook with simulated native speech, audio and time. All 88 scenarios passed, including permission delays, interruptions, an immediate final result and end, stale events, retries, sentence focus and both saved browser switch values.
- Across 61 stories and 303 pages, silent reading and unrelated speech on each page produced identical answers, stars and praise with fixed quiz choices in 244 simulated iOS and Android runs. Separate runs covered repeated words, accent-like substitutions, self-corrections, denial, silence and network errors. These simulations used invented inputs and ran separately from the repository test command.
- Local Chromium and WebKit completed all five pages of *A Light on the Path*, its three questions and a reload. Tests included no sound, recorded narration, keyboard-only navigation, reduced motion and story text at 34 points instead of 26. Instrumentation recorded zero browser speech API reads or microphone requests. Two-profile checks covered the family prompts, adult group choice, stored sessions and the downloaded CSV in Chromium and in WebKit with Task 1 applied.

[Simulated phone choices](screenshots/listening-simulation-390x844.jpg) · [Phone web reader](screenshots/listening-web-390x844.jpg) · [Desktop web narration](screenshots/listening-web-1366x768.jpg) · [Weekly activity](screenshots/family-activity-390x844.jpg)

## Physical checks still needed

1. On an iPhone, iPad and Android device, try permission allowed, denied and revoked. Pause for twelve seconds, disconnect and return from the background. Check that the microphone never restarts on its own.
2. Repeat a word, correct it, read unrelated words and try all three controls with VoiceOver or TalkBack and large text. Check that recorded help, narration and the microphone never overlap.
3. Complete a story twice with the same answers, once silently and once with interruptions. Compare the stars, the encouraging message and the weekly suggestion. Repeat on a Chromebook with the keyboard and microphone access blocked.
4. Confirm real speaker and headphone output, native sharing and the privacy wording before release. No physical devices, participant study, speech accuracy measurement or store submission were part of this check.

The 10-minute routine, verified paper practice, small groups and reviewed Spanish and Haitian Creole family materials remain separate tasks. No pricing, account or website changes are included.
