# Phase 9 verification — competency scoring

## Implemented

- Separate deterministic rule-based calculations for DSA, Problem-Solving
  Consistency, Coding Practice Depth, and Topic Coverage Breadth.
- Same-platform activity deduplication by external problem ID, with activity
  ID fallback and source platform preserved.
- Missing statuses, difficulty, topics, and timestamps stay unavailable. Each
  score stores the available feature weights after renormalization, input
  evidence, an explanation, status, and nullable 0–100 score.
- A saved snapshot records the immutable weight-version reference, ruleset
  version, as-of date, activity count, and stable input fingerprint. Repeated
  calculations with unchanged inputs/configuration are idempotent; timestamped
  activity is recalculated at most once per UTC day as recency changes.
- Student `/competency` page and dashboard link. Calculating with no imported
  activity saves an explicit insufficient-evidence snapshot with null scores.
- Admin `/admin/competency` page creates immutable weight versions, validates
  each dimension's 1000-basis-point total, preserves prior versions, and writes
  audit events.

## Provisional rule-v1

The master plan and workspace do not contain the paper's numeric weight table.
The initial configuration is clearly labeled provisional and unvalidated.
It is stored in the database and exposed for later admin versioning. The
weights, normalizers, and per-dimension minimum evidence are documented in
`Prepify_Master_Plan.md` §5.5. This implementation does not claim empirical
accuracy or predict placement outcomes.

## Database

Migration `20261126150000_phase9_competency_scoring` adds
`CompetencyWeightVersion`, `CompetencySnapshot`, and `CompetencyScore`, plus
the seeded provisional v1 configuration. It was applied to local
`prepify_dev`. The runtime account has `SELECT, INSERT, UPDATE` on
`CompetencyWeightVersion` and `SELECT, INSERT` on both snapshot tables.

## Checks performed

- `npx prisma format` — passed.
- `npx prisma validate` — passed.
- `npm run db:generate` — passed (Prisma Client 7.10.1).
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run build` — passed; `/competency` and `/admin/competency` compiled as
  dynamic routes.
- `npx prisma migrate status` — passed; all nine migrations are applied.
- Runtime account grant checks passed; the seeded v1 row is the single active
  configuration and the runtime account can query all three new tables.
- A temporary direct verification run covered balanced activity, narrow topic
  coverage, missing fields, duplicate activity across/same platforms, stale
  practice, and available-weight renormalization. All assertions passed; no
  dedicated test framework or permanent test file was added.
- The authenticated UI was not manually walked through in a browser.

## Limitations

- The source platform adapters currently do not import any activity because
  authorized API access is not configured.
- The initial weights and thresholds are provisional domain judgments and
  require research-paper or expert review before scientific interpretation.
- Benchmark gaps are Phase 10 scope; this phase only produces the four
  competency values and evidence snapshots.
- Durable scheduled recalculation remains Phase 12 scope. Students can request
  a manual snapshot from the competency page.
