# Backend architecture proposal

Planning only. Nothing here is built, deployed or paid for. It answers owner decision 2 of December 26, 2026: architecture, migration, security assessment and monthly cost before any production infrastructure.

## Recommendation

Add sync in two stages, and keep the app fully usable with no account.

| Stage | What a family gets | Where children's data lives | Server run by Sprout |
| --- | --- | --- | --- |
| A. Family backup | Nicknames and progress follow the family across their own Apple devices and survive a new phone | The family's own iCloud | None |
| B. Parent account | The same progress on the web and Android, a parent dashboard anywhere, account recovery and deletion | A managed Postgres database with one row set per family | Yes |

Stage A matches the owner's December 26 choice of the family's own iCloud. It needs no parent account and puts no child data on a Sprout server. Stage B is needed only for the web version, Android, and later school roles.

## Stage B design

| Part | Proposal | Why |
| --- | --- | --- |
| Sign-in | Parent email with a one-time code, plus Sign in with Apple. No child sign-in | A child never holds credentials. Apple requires its own sign-in beside other providers |
| Database | Managed Postgres with row-level security. One `family` row owns `readers`, `sessions`, `practices`, `words` | The app's saved shape maps onto these tables one to one. The December 22 handoff package already holds starter SQL and policy tests for this |
| Sync | The device stays the source of truth. Finished stories and practice rounds never change, so two devices merge by keeping every record once | `src/cloud-merge.ts` already implements this merge and unique reader ids. It is not wired to anything yet |
| Subscriptions | Apple stays the seller on iOS. The server stores only "this family is entitled until this date" | No card data on a Sprout server |
| Voice | Never stored and never sent in this design | Decision 3 controls any change |
| Reports | Built on the device from synced records, as today | No analytics pipeline is needed |

## Migration

1. Ship the new saved fields one release before anything writes them (`docs/SAVED-FIELDS.md`).
2. On first sign-in, give each reader a permanent unique id, then upload. Every install starts with the same id, `reader-1`, so this must come first.
3. Merge by record id. Never overwrite a device's save with the server's.
4. Keep the local save after upload. Signing out leaves the family's progress on the device.
5. Test with saves from every released build, using made-up records only.

## Security and privacy assessment

| Risk | Control | State |
| --- | --- | --- |
| One family reading another's rows | Row-level security on every table, with a test per policy | Starter tests exist. Not run against a live project |
| A child's personal information on a server | Store nicknames only. No birth date, school, photo or voice | By design |
| Parental consent | Verifiable consent before a child's record is uploaded | **Needs an attorney.** COPPA, FERPA and state law are not assessed here |
| Account takeover | One-time codes, short sessions, no passwords to leak | Proposed |
| Deletion | One control removes the family on the server and offers to clear the device | Proposed. The device already has Reset this device |
| Breach of the provider | Minimal data, encryption at rest and in transit from the provider | Depends on the provider's terms, which need review |
| Secrets in the app | Only public keys in the bundle. Service keys stay server-side | Proposed |

## Estimated monthly cost

| Item | Price found | Source |
| --- | --- | --- |
| Managed Postgres, auth and storage (Supabase Pro) | $25 a month, with 100,000 monthly active users, 8 GB disk and 250 GB bandwidth included. More users are $0.00325 each | supabase.com/pricing, read December 26, 2026 |
| A second project for staging | From $10 a month | Same page |
| Stage A, the family's iCloud | No cost to Sprout | Assumption. Apple's developer terms were not rechecked |
| Static website | Already hosted | Not rechecked |

At these prices the fixed cost is about $25 to $35 a month until usage passes the included amounts. The subscriber projections are in `COST-PROJECTIONS.md`.

## Before production

An attorney's review, a signed data processing agreement with the provider, the consent flow, the row-level security tests passing on a staging project, and the owner's approval.
