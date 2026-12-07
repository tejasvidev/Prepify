# Phase 6 verification

## Implemented

- Added aptitude categories and the master-plan topic list: 10 quantitative,
  8 logical-reasoning, and 6 verbal-ability topics.
- Administrators can create drafts for aptitude practice, topic quizzes, and
  full-length mocks; add four-option questions, answers, explanations,
  difficulty and topic associations; set duration, question limit and
  difficulty filter; and publish/unpublish assessments. Published content is
  locked against question edits. Admin actions are recorded in `AuditLog`.
- Mock questions can be associated with different active subject topics or
  aptitude topics, allowing one mock to cover multiple configured areas.
- Students can browse published practice by aptitude category, topic quiz, or
  mock, with empty states when there is no published content.
- Starting an assessment stores an immutable question/options/answer-key
  snapshot and the assessment content version. Answer keys and explanations
  are only returned after submission.
- Answers are saved per question and checked against the signed-in owner.
  Submission is idempotent, serialized against answer saves, timed on the
  server, and auto-finalizes when the browser timer expires. Unanswered
  questions are scored incorrect.
- Review shows score, correct/attempted counts, elapsed time, explanations,
  and topic breakdowns/weak areas. Student history is scoped to the signed-in
  account. Assessment results remain separate from coding competencies.
- The dashboard now links to `/assessments`; admin navigation links to
  `/admin/assessments`.

## Database changes

- Migration `20261105110000_phase6_assessments` creates aptitude taxonomy,
  versioned assessment/question tables, attempt records and historical item
  snapshots. It seeds only taxonomy, never questions or results.
- Migration `20261105113000_phase6_question_topics` adds optional question
  subject-topic association for mixed mocks and the configured difficulty
  filter. Both migrations are additive and applied to local `prepify_dev`.
- The app role has table-scoped grants: SELECT on `AptitudeCategory` and
  `AptitudeTopic`; SELECT/INSERT/UPDATE on `Assessment`, `AssessmentAttempt`,
  and `AssessmentAttemptItem`; SELECT/INSERT on `AssessmentQuestion`. Workbench
  `SHOW GRANTS` returned the app account's grant list; no global privileges were
  added.

## Verification results

| Check | Result |
| --- | --- |
| `npx prisma format`, `npx prisma validate`, `npm run db:generate` | Passed with Prisma 7.10.1. |
| Migration SQL review | Compared the additive DDL to `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`; table/index/foreign-key definitions matched. |
| `npm run db:migrate` | Passed; both Phase 6 migrations applied to `prepify_dev`. |
| `npx prisma migrate status` | Passed; database schema is up to date. |
| Runtime app-account DB check | Passed through the MariaDB driver: read 3 categories and 24 topics, then inserted assessment, question, user, attempt and answer snapshot records and updated submission inside a transaction that was rolled back. |
| Workbench grants | Passed; all six approved table-scoped grants applied and visible in `SHOW GRANTS`. |
| Local route smoke | `/` returned 200; unauthenticated `/assessments` and `/admin/assessments` redirected with 307 as expected. |
| `npm run typecheck` | Passed after the final action and topic-association changes. |
| `npm run lint` | Passed after the final source edits. |
| `npm run build` | Passed after the final source edits; Next.js listed the new admin, assessment, attempt, and result routes. |
| `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` | Passed; no difference between the migrated database and Prisma schema. |
| `git diff --check` | Passed; only existing working-copy line-ending warnings were reported. |
| `npm run db:check` | Blocked by the local Node 24 `uv_os_get_passwd returned ENOMEM` issue in `tsx`; direct database connectivity and DML were verified separately. |

## Remaining / limits

- No aptitude or assessment question bank is seeded. An administrator must
  author and review actual content before student practice is available.
- Authenticated browser walkthroughs for authoring, starting, timing,
  submitting and reviewing assessments have not been completed yet.
- The local `tsx` connection-check command still needs a machine-level
  workaround for the Node `os.userInfo()` failure.
- Assessment scores are practice analytics only. They do not modify the four
  coding competency dimensions.
