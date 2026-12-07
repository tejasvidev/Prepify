# Phase 10: Placement benchmarks and skill-gap analysis

## Implemented

- Admins can create versioned four-dimension benchmarks for the existing placement tiers. Each version records its label, source/rationale, effective date, creator, targets, and audit event.
- Creating a version deactivates the previous active version for that tier. Admins can also deactivate the current version. Prior versions remain stored for historical comparisons.
- Students compare their latest competency snapshot against the active benchmark for their saved placement goal.
- Each comparison stores the exact competency snapshot and benchmark version. Positive target-minus-learner gaps receive descending priority ranks; equal values use stable research dimension order.
- Missing or insufficient competency evidence is marked unavailable and does not receive a numeric learner value or delta.
- The dashboard and admin overview link to the new experiences.

## Deliberate data policy

No numeric target vectors are seeded. The approved master plan names the three tiers but does not provide sourced target values. Admins must provide the four values and document their source before students can see a comparison. These targets are configurable reference profiles, not validated hiring cutoffs or placement predictions.

## Schema changes

Migration `20261128100000_phase10_benchmarks_skill_gaps` adds `BenchmarkVersion`, `CompetencyBenchmark`, `SkillGapSnapshot`, and `SkillGap`. Historical snapshots restrict deletion of referenced benchmark/scoring versions.

## Verification

- `npx prisma format`, `npx prisma validate`, and `npx prisma generate`: passed (Prisma 7.10.1).
- `npx prisma migrate status`: schema up to date for `prepify_dev` after `20261128100000_phase10_benchmarks_skill_gaps` applied.
- `npm run db:check`: passed with `MySQL connection verified` (a temporary Node `os.userInfo` compatibility shim was used because Node 24.13.0 returned `uv_os_get_passwd ENOMEM`; the shim was removed afterward).
- `npm run typecheck`, `npm run lint`, and `npm run build`: passed.
- Runtime account verification: `prepify_app@127.0.0.1` read all four new tables; `SHOW GRANTS` confirmed the approved table-scoped permissions.
- Synthetic gap checks passed for descending positive-gap ranking, deterministic ties, on-target and strength states, unavailable learner evidence, incomplete benchmark vectors, missing form values, and two-decimal input validation.
- No authenticated browser workflow was performed. No numeric target vectors are seeded, so a meaningful learner comparison requires an admin to enter documented target values and the learner to have a competency snapshot.
