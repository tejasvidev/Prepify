# Phase 11: Personalized roadmap engine

## Implemented

- Admins can explicitly map learning topics/subtopics to one of the four research competency dimensions. Unmapped topics are omitted from recommendations. Mapping changes are audited.
- Students generate a rule-based roadmap from the latest competency and active goal-specific gap snapshots, their saved placement goal, mapped active topics, prerequisite relationships, active catalog resources, and current topic progress.
- Positive gap ranks order target topics. Required incomplete prerequisites are inserted before advanced topics. Missing or cyclic prerequisites stop generation with a safe message.
- Each version stores its exact goal, competency snapshot, skill-gap snapshot, input fingerprint, item sequence, rationale, prerequisite/resource snapshots, progress state, timestamp, and a change summary.
- Unchanged inputs do not create a duplicate active version. Prior roadmap versions remain available for history.
- Progress changes update both the current roadmap item and the learner's topic progress. Starting or completing a topic is blocked until its prerequisites are complete.
- No static problem list or fabricated learning material is inserted. Practice tasks are active admin-managed `LearningResource` records marked `external_problem`.

## Deliberate data policy

No topic-to-dimension mappings are inferred. Admins must map existing topics in `/admin/learning`. Roadmap generation requires a current competency snapshot and skill-gap snapshot for the learner's saved placement goal and an active benchmark. Since Phase 10 seeds no numeric benchmarks, those inputs must be configured before a real learner roadmap can be generated.

## Schema changes

Migration `20261128120000_phase11_personalized_roadmaps` adds nullable `LearningTopic.competencyDimension`, and tables `RoadmapVersion` and `RoadmapItem`. Roadmap versions restrict deletion of the competency/gap snapshots they cite; roadmap items restrict deletion of referenced topics.

## Verification

- `npx prisma format`, `npx prisma validate`, and `npx prisma generate` passed.
- Migration `20261128120000_phase11_personalized_roadmaps` was applied to `prepify_dev`; `npx prisma migrate status` reports the database is up to date.
- The approved table-scoped grants succeeded in MySQL Workbench. Using the runtime account, SELECT queries against both roadmap tables succeeded.
- `npm run typecheck`, `npm run lint`, and `npm run build` passed.
- Synthetic engine checks passed for gap ordering, unmapped/completed-topic exclusion, prerequisite ordering, rationale, missing/cyclic prerequisite rejection, and the no-gap case. The synthetic runner was temporary and removed.
- An authenticated browser walkthrough was not performed in this verification. A complete real-data run also requires an admin to map topics, configure a benchmark, and create competency/gap snapshots for the learner.
