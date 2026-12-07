# Phase 12: Adaptive synchronization, re-evaluation, and notifications

## Implemented

- Student initiated full re-evaluation recalculates the four separate coding competency dimensions from imported source activity, compares the latest result with the student's active goal benchmark, saves the resulting gap snapshot, and refreshes the prerequisite-aware roadmap when its stored inputs change.
- Each manual or weekly run is persisted with an idempotency key, trigger, attempt count, start/end times, final status, safe summary/error code, and links to its resulting competency, gap, and roadmap snapshots.
- Meaningful competency score, gap, or active benchmark changes create a deduplicated notification. Students can read and mark their own notifications as read.
- `POST /api/jobs/weekly-evaluation` is protected by a bearer `SCHEDULER_SECRET`. It queues a per-student UTC-week job, checks connected authorized-source adapters, evaluates saved activity, prevents overlapping claims, requeues runs left running for over 30 minutes, and retries failures at most three times.
- The scheduled route processes up to 25 learners per invocation and returns a `queuedRemaining` count. A deployment scheduler should call it repeatedly until that count reaches zero, then continue periodic calls so later failures can retry.
- Current platform adapters have no authorized data access configured. Weekly runs record `UNAVAILABLE` (or a safe failure) in sync history and continue evaluating already imported activity; they do not invent activity or report a successful fetch.

## Schema and migration

Migration `20261129100000_phase12_adaptive_evaluation` adds `AdaptiveEvaluationRun` and `UserNotification`, with unique per-user idempotency/deduplication keys and ownership/history indexes. It was applied to local `prepify_dev` at `127.0.0.1:3306`; migration status reports the database is up to date.

The runtime database account still needs table-scoped access to the two new tables before these flows can run against MySQL:

- `AdaptiveEvaluationRun`: SELECT, INSERT, UPDATE.
- `UserNotification`: SELECT, INSERT, UPDATE.

## Configuration and operations

Set a private random `SCHEDULER_SECRET` in `.env` and the deployment environment. Configure the deployment's durable scheduler to make an authenticated POST to `/api/jobs/weekly-evaluation`; the application does not use an in-memory timer. Do not expose the secret to the browser.

## Verification

- `npx prisma format`, `npx prisma validate`, and `npx prisma generate` passed.
- Migration `20261129100000_phase12_adaptive_evaluation` applied successfully; `npx prisma migrate status` reports the database is up to date.
- `npm run typecheck`, `npm run lint`, and `npm run build` passed.
- Synthetic change-detection checks passed for unchanged evidence, changed dimension score, changed gap, new benchmark, and first gap evaluation.
- A production server smoke request without a bearer token returned HTTP 401.
- Runtime grants are pending. Authenticated evaluation/history/notification workflows cannot be verified until `prepify_app` receives the scoped access listed above.
- Deployment scheduler configuration is not present in this repository/environment. Set `SCHEDULER_SECRET` and configure a durable external scheduler before weekly evaluations will run.
