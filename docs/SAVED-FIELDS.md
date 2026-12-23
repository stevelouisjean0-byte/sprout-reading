# New saved fields, released before anything writes them

An older version of Sprout opens a save that has these fields, but drops them the next time it saves. After a rollback, a reader's stars, practice words or grade would be gone. Build 1.0 (6) and `main` were both checked this way. Merge and release this change first, so every later version keeps the fields. Release the screens that write them after it.

| Field | Where | Written later by |
| --- | --- | --- |
| `readWithMe` | Reader | The grown-up switch for Read With Me and sight words read aloud. Absent means on, and `false` means a grown-up turned it off |
| `practiceWords` | Reader | Read With Me. Printed words to visit again, with the story, page, reason, day and count. 200 at most |
| `sightSets` | Reader | Sight words read aloud. The words in a finished set and when. No score. 400 at most |
| `stars` | Reader | The star balance. Finished stories, finished sessions and learned words. 2,500 words at most |
| `grade` | Reader | The school grade a grown-up chooses, K to 5 |
| `sentence`, `own` | Saved word | The word bank. The line the reader met the word in, and whether the reader chose the word |

Each field has the three edits the project requires: the type in `src/types.ts`, the check in `validateAppData` and the copy in `copyAppData`. Older saves keep their exact contents and gain no new keys. Damaged values are refused, not repaired. Nothing here stores audio, speech text or a score from listening.

Every field is optional and the storage key and schema number are unchanged. No screen changes in this release.

`tests/saved-fields.test.ts` covers a round trip, separate copies, older saves, damaged values, extra keys and the size of eight full readers.
