# December 26, 2026 | Reader profile language isolation

ChatGPT checked available access. GitHub and isolated Node execution were connected. Live desktop, Claude tab and physical device controls were unavailable. No production or account changes.

1. Reviewed open draft heads #32 0143e11, #33 0c48b50, #34 110f4b0, #35 102567f and #36 b691f02. #33 reports 118 named controls checked on six screens. Device verification remains open.
2. Assembled an isolated combination of #34 profile sources with #32 language and save logic and #33 game logic. Ran node --test tests/*.ts in this limited source set. All 23 initial tests passed. The #35 observer self-test also passed. Synthetic checks only.
3. Reviewed profile filters. Added mixed English and Spanish records for one fictional reader. The new test failed because English vocabulary included both pond and lago.
4. Changed the profile to select sessions, practice rounds and vocabulary by reader and reading language. Scoped existing English paper notes to English, including the empty-profile check. Preserved untagged English history. No saved-data mutation.
5. All 24 focused tests passed after correction. Pushed f6a0ef7 and 762b46f to fix/bilingual-profile-evidence. Opened [draft #37](https://github.com/stevelouisjean0-byte/sprout-reading/pull/37) against #34's feature branch to isolate the two-file change. No merge or release.
6. Still needed: confirm the UI supplies the active reading language separately from translated directions, validate Spanish copy and optional speech word storage, run full integration checks and observe real device use. This fix does not establish full Spanish readiness.
