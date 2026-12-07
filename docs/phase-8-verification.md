# Phase 8 verification — platform activity foundation

## Implemented

- Student-owned platform profile records for LeetCode, CodeChef, HackerRank,
  and GeeksforGeeks, with explicit consent, HTTPS profile URL validation,
  one profile per platform, and soft disconnect.
- Persistent synchronization history and source-preserving normalized coding
  activity fields. Optional source values remain nullable; duplicate imported
  activity can be keyed by connection and stable external activity ID.
- Authenticated `/platforms` management page linked from the student dashboard.
- Authenticated `/practice/coding` catalog linked from the dashboard, with 15
  curated outbound problem links grouped under LeetCode, CodeChef and
  HackerEarth. HackerEarth is only a problem-link destination, not a connected
  activity source.
- Entries point to official platform-hosted problem pages and were curated
  from the platforms' public practice listings/pages.
- Separate adapter dispatch entries for each source. Until authorized API
  access is configured, the adapters make no outbound requests and manual sync
  records an `UNAVAILABLE` result with zero imported activities.

## Database

Migration `20261126120000_phase8_platform_activity` creates
`ConnectedPlatform`, `PlatformSync`, and `CodingActivity` in the local
`prepify_dev` database. It was reviewed and applied through Prisma migration
deploy. The first attempt failed before executing the first SQL statement
because the migration file had a UTF-8 BOM; the file was corrected, the failed
attempt was marked rolled back, and the unchanged migration then applied.

The runtime account has table-scoped `SELECT, INSERT, UPDATE` on
`ConnectedPlatform`, `SELECT, INSERT` on `PlatformSync`, and
`SELECT, INSERT, UPDATE` on `CodingActivity`.

## Checks performed

- `npx prisma format` — passed.
- `npx prisma validate` — passed.
- `npm run db:generate` — passed (Prisma Client 7.10.1).
- `npm run typecheck` — passed.
- `npm run lint` — passed after removing one unused-parameter warning.
- `npm run build` — passed; `/platforms` compiled as a dynamic route.
- `npm run db:migrate` — passed after correcting the BOM.
- `npx prisma migrate status` — passed; database schema is up to date.
- Runtime-account SQL checks confirmed the three new table grants and
  successful `SELECT COUNT(*)` access to each table.
- `npm run db:check` could not start because the installed `tsx` runner failed
  in this environment with `uv_os_get_passwd returned ENOMEM`; the equivalent
  database connectivity and table-access checks were performed directly with
  the MariaDB driver.

## Remaining for Phase 8

- No authorized personal-practice API access is configured for the four
  platforms. The user's decision is to use authorized APIs only and defer
  unsupported sources. Therefore there is no activity import or external sync
  provider enabled yet, and no coding activity is claimed as imported.
- Add a provider only after its official API, permission, credentials and
  available fields are verified. Then implement and manually verify profile
  lookup, bounded/retry-safe retrieval, normalization, and idempotent upsert.
- Add learner filters over real imported activity when a provider is enabled.
- Durable scheduled synchronization and re-evaluation are Phase 12 scope;
  Phase 8 currently exposes only a manual status/history flow.
- The static practice catalog does not track completion or submissions and
  requires manual curation when links change.
