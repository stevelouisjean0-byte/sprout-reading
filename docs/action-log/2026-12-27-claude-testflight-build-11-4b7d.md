# December 27, 2026, 6:22 to about 6:35 PM Eastern | Claude | Build 1.0.1 (11) is in TestFlight

This entry follows `2026-12-27-claude-fits-the-window-9c2e.md`, which ended with the build not pushed. It changes none of that record.

Claude worked from a cloud workspace and the owner's Chrome browser, which was connected and already signed in to Expo. The owner's computer was still not reachable through the desktop app. No code was changed. No price, payment setting or privacy setting was changed, and nothing was bought. Nothing was sent to App Review.

The owner said to proceed, after hearing that the build had to be started from his side and that he could tell Claude to push it. On December 26 the owner had said to push the build once the layout work was done.

## Steps

1. Confirmed on GitHub that `release/testflight-v9` was still at `a5331f3`.
2. Tried the owner's computer. Not connected. Found one connected Chrome browser on Windows.
3. Opened the Expo project's Builds page and chose **Build from GitHub** with: iOS, Git ref `release/testflight-v9`, build profile `testflight`, environment left at Default, **Expo Submit** on, submit profile `testflight`. These are the settings the December 23 handoff records for building from GitHub. The finished build's page shows its environment as production.
4. Expo built the app and uploaded it to App Store Connect.
5. Opened App Store Connect to read the build's status. Chrome was signed out there, and Claude does not sign in, so the status was read from Apple's email in the owner's Gmail.
6. Closed the browser tab Claude had opened.

## Result

| Item | Value |
| --- | --- |
| Build | Sprout Reading **1.0.1 (11)**, iOS App Store build |
| Expo build | `d60e30a9-9581-4037-b2f9-6a099ba6cae5`, succeeded. Started December 27, 2026 at 6:24 PM, build time 3 minutes 47 seconds |
| Source | `release/testflight-v9` at `a5331f3` |
| Expo submission | `09ffa750-3865-478b-9ee9-2310abae97fd`, succeeded |
| Apple | Email from TestFlight at 6:31 PM Eastern: "Sprout Reading 1.0.1 (11) for iOS is now available to test." |
| Tests on the built code | Type check and 363 of 363 unit tests at `03bacc8`. `a5331f3` differs from it by one documentation line and was not run again |

Build 10, from December 23, was at `9dcdfc5`, the merge of #29. Build 11 is the first build that holds what was merged after it: #30 and #31 on December 25, #32, #33, #34, #37, #38, #39, #40 and #41 on December 26, and #42 and #43 on December 27.

## Failed attempts

| What failed | What was done |
| --- | --- |
| The owner's computer could not be reached through the desktop app | The build was started from Expo's website in the owner's Chrome instead |
| The build page still read "Build in progress" at six minutes, after every step had finished | The page was stale. Reloading it showed Succeeded |
| App Store Connect was signed out in Chrome | Apple's status was read from the TestFlight email instead. The App Store Connect pages were not seen |

## Unresolved

1. Nothing in build 11 has been seen on a physical iPhone or iPad. Every layout result so far is from a browser.
2. Version 1.0.1 has not been submitted for review. Which build is attached to it in App Store Connect was not checked, because Chrome was signed out there.
3. The items still open in the earlier entry stand: the story question after a miss, long pages of Growing and Stretching stories on a phone, the length of Family settings, recordings for 18 learning lines and five worked examples, fluent Spanish review of 64 lines, and drafts #35 and #36.

## Next actions

1. Owner: install 1.0.1 (11) from TestFlight on an iPhone and an iPad. Read one story, do one practice activity and one word lesson, buy each plan in the sandbox, and tap Restore purchases.
2. Owner: record the screen of the app on the phone for Apple.
3. Owner: sign in to App Store Connect, attach build 11 to version 1.0.1 and submit it for review. Release stays manual. Claude can prepare the page once the owner is signed in and says to.
