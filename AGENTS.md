# AGENTS.md --- Prepify Development Instructions

These instructions apply to all work in this repository. Read
`PREPIFY_MASTER_PLAN.md` before implementing features. The master plan
is the product and requirements source of truth; this file defines how
contributors and Codex must work.

If a task prompt conflicts with the master plan, stop and identify the
conflict instead of silently choosing one. A deliberate, approved scope
change must be reflected in `PREPIFY_MASTER_PLAN.md`.

------------------------------------------------------------------------

## 1. Project identity and product boundaries

Prepify is an adaptive and personalized technical placement preparation
platform.

Its defining research workflow is:

1.  Ingest and normalize available coding activity from external
    platforms.
2.  Calculate a learner's four-dimensional competency profile.
3.  Compare the profile against the learner's selected placement-tier
    benchmark.
4.  Identify and prioritize competency gaps.
5.  Generate a personalized, prerequisite-aware roadmap.
6.  Re-evaluate the learner and adapt recommendations when meaningful
    new activity arrives.

The four research competency dimensions are:

-   Data Structures and Algorithms (DSA).
-   Problem-Solving Consistency.
-   Coding Practice Depth.
-   Topic Coverage Breadth.

Do not replace these dimensions with a generic readiness score or
silently change their meaning.

The approved initial release also includes DSA, DBMS, Operating Systems,
Computer Networks, aptitude, quizzes, full-length mock tests, interview
preparation, resume file management, a moderated learning resource
library and a full admin panel.

### Explicit initial-release boundaries

-   Coding is performed on external platforms. Do not build an internal
    code editor, compiler or judging engine.
-   Resume functionality is file/version management only. Do not add a
    resume builder or ATS scoring without approval.
-   Use an explainable, rule-based competency and roadmap approach. Do
    not claim machine-learning or knowledge-graph capabilities.
-   Do not claim company-specific validated hiring thresholds or
    guaranteed placement prediction.
-   Quiz/mock-test results must not silently alter the research paper's
    four coding competency dimensions.
-   Student-submitted learning resources require administrator approval
    before shared publication.

------------------------------------------------------------------------

## 2. Technology and architecture rules

The approved direction is a single full-stack Next.js application.

-   TypeScript.
-   Next.js App Router and React.
-   Tailwind CSS.
-   shadcn/ui and Lucide React.
-   MySQL 8.
-   Prisma 7 with the MySQL driver adapter configuration.
-   Better Auth, after verifying compatibility with the actual
    Prisma/MySQL setup.
-   Zod for runtime validation.
-   React Hook Form for complex forms where useful.
-   TanStack Table for data-heavy tables where useful.
-   Recharts for charts where useful.
-   Sonner for toast notifications.
-   date-fns for date utilities.

### Architecture rules

-   Keep one application and one repository unless the master plan is
    deliberately revised.
-   Do not introduce a separate Fastify backend, monorepo or workspace.
-   Do not add Docker, Redis or other infrastructure without a concrete
    requirement and approval.
-   Prefer server components. Use client components only when browser
    interaction or client state requires them.
-   Use server actions or route handlers where appropriate; select one
    approach consistently for each type of operation.
-   Keep business logic out of React presentation components.
-   Organize code by clear domain responsibilities.
-   Centralize database connection/configuration.
-   Keep secrets and privileged operations server-side.
-   Use background processing for scheduled synchronization and
    re-evaluation. Do not rely on an in-memory timer as a durable
    production scheduler.
-   Do not add dependencies speculatively. Explain why a dependency is
    needed and check compatibility before installation.

Do not assume package versions from old project attempts. Inspect the
current `package.json`, lockfile and installed toolchain before changing
versions.

------------------------------------------------------------------------

## 3. Mandatory workflow before making changes

For every task:

1.  Read the relevant parts of `PREPIFY_MASTER_PLAN.md` and this file.
2.  Inspect the existing repository structure and related
    implementation.
3.  Identify existing patterns and reuse them where appropriate.
4.  State the task scope and acceptance criteria before substantial
    changes.
5.  Make the smallest coherent set of changes that completes the task.
6.  Do not rewrite unrelated modules or perform broad refactors without
    approval.
7.  Run relevant checks and report their actual results.
8.  Summarize files changed, behavior implemented, commands run, results
    and remaining limitations.

Never assume a file, package, environment variable, database table, API
or feature exists. Inspect it first.

If the task is ambiguous in a way that affects architecture, data
integrity, security or user-visible behavior, ask one focused
clarification instead of inventing a requirement.

------------------------------------------------------------------------

## 4. Code quality and TypeScript

-   Use strict TypeScript.
-   Prefer explicit domain types and inferred types from validated
    schemas.
-   Avoid `any`. If unavoidable, isolate it and explain why.
-   Do not suppress TypeScript or ESLint errors merely to make checks
    pass.
-   Do not leave unused imports, dead code, debug statements or
    abandoned implementations.
-   Use clear names that communicate domain meaning.
-   Keep functions and components focused.
-   Extract shared logic when it is genuinely reused.
-   Avoid premature abstraction and over-engineering.
-   Handle nullable and unavailable data explicitly.
-   Do not use type assertions to conceal uncertain data shapes.
-   Keep formatting consistent with the repository's configured
    formatter and lint rules.

------------------------------------------------------------------------

## 5. UI and user experience

-   Build a consistent, responsive application for desktop, tablet and
    mobile.
-   Reuse the established design system and shadcn/ui components.
-   Use Lucide icons consistently.
-   Prefer accessible semantic HTML and keyboard-operable controls.
-   Label form controls and provide useful validation messages.
-   Every data-driven screen must have appropriate loading, empty, error
    and success states.
-   Tables and lists should support useful search/filter/sort behavior
    where required.
-   Destructive actions require clear confirmation.
-   Avoid decorative controls that do nothing.
-   Do not use hardcoded mock data in a feature presented as connected
    to the real database or an external service.
-   If a temporary placeholder is explicitly authorized, label it
    clearly and record it as incomplete.
-   Never show a fake synchronization success, fake assessment result or
    fabricated competency score.

------------------------------------------------------------------------

## 6. Validation, forms and error handling

-   Validate all untrusted input on the server using Zod or an
    established equivalent.
-   Client-side validation may improve usability but never replaces
    server validation.
-   Reuse schemas where appropriate without coupling browser code to
    privileged server modules.
-   Validate identifiers, ownership, allowed status transitions and file
    metadata.
-   Return safe, actionable error messages to users.
-   Do not expose stack traces, SQL errors, secrets, tokens or internal
    infrastructure details.
-   Log diagnostic information on the server without logging passwords,
    tokens, private resume contents or unnecessary personal data.
-   Handle expected failures explicitly: invalid input, unauthenticated
    access, forbidden access, missing records, conflicts, rate limits,
    unavailable integrations and transient failures.

------------------------------------------------------------------------

## 7. Database and Prisma rules

-   MySQL is the approved database.
-   Prisma 7 is the approved ORM direction.
-   Verify the installed Prisma version and official configuration
    requirements before editing Prisma setup.
-   Use the correct Prisma 7 generator and datasource configuration for
    the installed version.
-   Configure the MySQL driver adapter correctly; do not copy
    configuration from an incompatible Prisma major version.
-   Keep schema changes in Prisma migrations.
-   Do not use `db push` as a substitute for the migration workflow once
    migrations are established.
-   Review generated migration SQL for destructive or unintended
    changes.
-   Do not edit an already-applied migration to change database history.
-   Use transactions for operations that must be atomic.
-   Add unique constraints and indexes based on real query and integrity
    needs.
-   Define foreign-key deletion behavior deliberately.
-   Preserve historical snapshots needed to explain past competency,
    benchmark and roadmap results.
-   Use decimal/integer representations deliberately for scores and
    weights; document precision and rounding.
-   Never store plaintext passwords.
-   Do not use broad global database grants. Use a dedicated local
    application database and least-privilege database user.
-   Do not place real credentials in source files or committed
    configuration.

Before running a migration, state which schema change is being made and
verify the target database/environment.

------------------------------------------------------------------------

## 8. Authentication, authorization and privacy

-   Use the selected authentication library's supported integration
    rather than hand-rolling password/session security.
-   Enforce authentication and authorization on the server for every
    protected operation.
-   Check record ownership for student-specific data.
-   Check administrator role/permission for administrative operations.
-   Never trust a role, student ID or owner ID supplied by the client.
-   Prevent insecure direct object reference.
-   Keep secrets out of client bundles and logs.
-   Do not expose external platform credentials or private tokens to the
    browser.
-   Obtain appropriate consent before connecting or synchronizing
    external platform data.
-   Allow students to disconnect integrations.
-   Keep resume files private and enforce ownership on every
    read/download/delete.
-   Respect account deletion and data-retention rules defined by the
    product.
-   Record important administrative changes in an audit log.

Hiding a navigation item is not a security control.

------------------------------------------------------------------------

## 9. Research model invariants

These rules are mandatory.

### 9.1 Source activity

-   Initial platform scope: LeetCode, CodeChef, HackerRank and
    GeeksforGeeks.
-   Use authorized APIs or accessible profile data in accordance with
    platform permissions and terms.
-   Do not assume an API exists or exposes every field.
-   Each platform must have a separate adapter.
-   Preserve source/platform identity and retrieval timestamps.
-   Make ingestion safe to retry.
-   Deduplicate within a platform using stable source identifiers where
    possible.
-   The same problem on two different platforms must retain its source
    provenance.
-   Missing topic, difficulty, status or timestamp data must remain
    unavailable rather than being invented.

### 9.2 Competency scoring

The four dimensions remain separate:

1.  DSA.
2.  Problem-Solving Consistency.
3.  Coding Practice Depth.
4.  Topic Coverage Breadth.

-   Do not score solely by raw solved-problem count.
-   Keep scoring weights configurable and versioned.
-   Make calculations deterministic and explainable.
-   Follow the master plan's weighted rubric and missing-data handling.
-   Missing attributes are not zero.
-   Exclude unavailable attributes and renormalize available weights as
    specified.
-   Mark insufficient evidence as unavailable.
-   Store the scoring configuration/version with each snapshot.
-   Do not claim empirical validation without actual expert evaluation.

### 9.3 Benchmarks and skill gaps

-   Initial placement tiers: Service-based SDE, Product-based SDE and
    Core/Analyst.
-   Each benchmark has four target competency values.
-   Benchmarks are configurable reference profiles, not guaranteed
    hiring cut-offs.
-   Preserve benchmark versions.
-   Calculate each dimension's gap as target minus learner score.
-   Positive gaps indicate areas below target.
-   Do not fabricate gaps for unavailable competency dimensions.

### 9.4 Roadmaps

-   Use a transparent rule-based engine for the initial release.
-   Prioritize based on the selected goal and competency gaps.
-   Respect configured prerequisites.
-   Link recommendations to relevant learning resources and practice
    tasks.
-   Explain why recommendations exist or change.
-   Preserve roadmap versions/history.
-   Avoid creating a new version when no meaningful input changed.

------------------------------------------------------------------------

## 10. Learning modules and assessments

### Learning content

The initial release includes DSA, DBMS, Operating Systems, Computer
Networks, aptitude and interview preparation.

-   Use a maintainable subject/unit/topic/subtopic hierarchy.
-   Associate resources and questions with relevant topics.
-   Track student progress independently from external coding activity.
-   Support bookmarks and revision status where defined by the master
    plan.

### Quizzes and mock tests

Both topic-wise quizzes and full-length mock tests are required.

-   Preserve the questions and version presented in each attempt.
-   Store student responses, score, timestamps and timing information.
-   Enforce attempt and submission rules on the server.
-   Do not expose answer keys before the permitted review stage.
-   Provide explanations at the appropriate review stage.
-   Keep assessment results separate from the four coding competency
    dimensions.

### Student-submitted resources

-   New student submissions must start in a pending-review state.
-   Only authorized administrators can approve, reject or request
    changes.
-   Only approved submissions are visible in the shared library.
-   Preserve reviewer, decision, timestamp and reason.
-   Validate links, file type, size and ownership.
-   Students may edit or withdraw pending submissions as permitted by
    the implemented workflow.

### Resume management

-   Initial release supports upload, private storage, listing, version
    management, download and deletion.
-   Maximum initial file size is 10 MB.
-   Validate file type and size on the server.
-   Enforce owner checks on every file operation.
-   Do not add a resume builder or ATS scoring without approval.

------------------------------------------------------------------------

## 11. External integrations and background jobs

-   Treat third-party platforms as unreliable dependencies.
-   Use timeouts, bounded retries and rate-limit handling.
-   Do not retry permanent errors indefinitely.
-   Record job state, timestamps and safe diagnostic details.
-   Make jobs idempotent.
-   Prevent conflicting concurrent synchronization for the same
    connection where necessary.
-   Do not let a failed integration block unrelated features.
-   Report only verified synchronization status.
-   Use a durable scheduler/worker strategy appropriate to deployment;
    document the choice.
-   Scheduled re-evaluation follows the weekly cadence in the research
    design, with manual refresh where supported.

------------------------------------------------------------------------

## 12. Testing and verification policy

The initial project preference is to avoid introducing a dedicated
automated API testing framework.

Required checks include:

-   Production build.
-   Type checking.
-   Linting.
-   Migration validation/application in the intended environment.
-   Manual end-to-end workflow verification.
-   Manual authorization and ownership checks.
-   Responsive UI checks.
-   Error, loading and empty-state checks.
-   Synthetic learner-profile verification for scoring and roadmap
    rules.

Do not claim a check passed unless it was actually run and its result
inspected.

For research-model validation, use synthetic profiles covering
narrow-topic/high-volume activity, low-frequency activity, easy-only
activity, balanced activity, stale activity and missing platform fields.
Synthetic validation verifies implementation behavior; it does not prove
real-world predictive accuracy.

------------------------------------------------------------------------

## 13. Git and repository hygiene

-   Initialize and use Git.
-   Commit stable milestones after each completed phase.
-   Use meaningful commit messages.
-   Keep `.env` and secrets out of Git.
-   Maintain `.env.example` with placeholder values and descriptions
    only.
-   Do not commit private resumes, personal data dumps, database
    credentials or local-only artifacts.
-   Keep migrations and safe seed scripts in version control.
-   Do not reset, force-push, delete branches or discard user changes
    without explicit approval.
-   Inspect `git status` before destructive or broad changes.

------------------------------------------------------------------------

## 14. Completion and reporting requirements

A task is not complete merely because code was generated.

Before declaring a task complete:

1.  Confirm all requested behavior is implemented.
2.  Confirm no relevant control is inert.
3.  Confirm database-backed features use real persisted data.
4.  Confirm external integrations report truthful status.
5.  Confirm authorization and ownership checks.
6.  Run applicable build/type/lint/migration checks.
7.  Manually verify the relevant workflow.
8.  Report any untested behavior or known limitation.

Every Codex completion summary should include:

-   What was implemented.
-   Important design decisions.
-   Files created or modified.
-   Database/schema/migration changes.
-   Commands executed and actual outcomes.
-   Manual checks performed.
-   Known limitations or follow-up work.

Do not claim the entire application is production-ready merely because
one phase builds successfully.

------------------------------------------------------------------------

## 15. Working with the master plan

`PREPIFY_MASTER_PLAN.md` is authoritative for product requirements and
phase boundaries.

When implementing a phase:

-   Read the relevant sections.
-   Implement only the approved scope for that phase.
-   Preserve already-working behavior.
-   Do not silently remove requirements.
-   If the master plan is incomplete or contradictory, identify the
    issue and ask for a decision.
-   If an approved change is made, update the master plan and this file
    where needed.
-   Keep phase work incremental and reviewable.

**Guiding principle:** Build Prepify as a complete, maintainable
preparation platform whose central differentiator is an explainable,
goal-specific and adaptive competency-to-roadmap pipeline. Be truthful
about what is implemented, what data is available, what has been tested
and what remains limited.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
