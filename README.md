# Prepify

Prepify is an adaptive technical placement preparation platform. Its core
research workflow connects accessible coding activity to four separate
competency dimensions, placement-tier benchmarks, skill gaps, and an
explainable learning roadmap. The broader initial release also covers
technical subjects, aptitude, assessments, interview preparation, private
resume file management, moderated resources, and administration.

The project is being implemented in the phases in
[`Prepify_Master_Plan.md`](Prepify_Master_Plan.md). Phases 1–13 have
implementation and verification notes; some acceptance checks and external
configuration remain open. Phase 14 provides the deployment and handover
runbook. See [`docs/deployment.md`](docs/deployment.md) before preparing a
hosted environment.

## Requirements

- Node.js 20.9 or later and npm
- MySQL 8

The scaffold was generated with Next.js 16.4.3, React 19.3.0, Tailwind CSS 4,
TypeScript 5, and ESLint 9. The Prisma 7 MySQL connection uses the official
MariaDB driver adapter and a custom generated-client path.

## Local setup

1. Install packages with `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` for a dedicated local
   Prepify database account. Do not use MySQL's root account.
3. Set `BETTER_AUTH_SECRET` to a unique random value of at least 32 characters
   and set `BETTER_AUTH_URL` to the app's local or deployed origin.
4. Generate the Prisma client with `npm run db:generate`.
5. Check the live MySQL connection with `npm run db:check`.
6. Set up the schema-scoped runtime and migration database permissions, then
   apply committed migrations with `npm run db:migrate`.
7. Start the app with `npm run dev` and open `http://localhost:3000`.

The connection URL uses the form
`mysql://user:password@127.0.0.1:3306/database_name`. Percent-encode reserved
characters in the username and password. Keep `.env` private; only the
placeholder `.env.example` belongs in Git.

The project does not create or alter MySQL users automatically. Create a
dedicated database and least-privilege account through your local MySQL
administrator. The runtime account needs table-scoped permissions on the
application tables it uses. For the Phase 2 auth tables, grant `SELECT`,
`INSERT`, `UPDATE`, and `DELETE` on `User`, `Session`, `Account`,
`Verification`, and `StudentProfile`; `AuditLog` needs `SELECT`, `INSERT`, and
`DELETE`. Apply migrations with a separate account limited to that schema and
set its URL as `DATABASE_MIGRATION_URL`; the migration account is never used
by the running application. When new tables are added, grant the runtime
account the required table permissions as part of that phase's setup.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve a production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the strict TypeScript check |
| `npm run db:generate` | Generate the Prisma Client from `prisma/schema.prisma` |
| `npm run db:check` | Execute a real `SELECT 1` against the configured MySQL database |
| `npm run db:migrate` | Apply committed Prisma migrations using `DATABASE_MIGRATION_URL` |
| `npm run auth:promote-admin -- --email user@example.com` | Promote one existing user from a trusted local terminal |

New registrations receive the `student` role on the server. The role cannot be
supplied in the registration form. Never expose the admin-promotion command
through an application route.

Password reset needs an email delivery provider. No provider is configured
yet, so account recovery is not enabled in this local phase.

Phase 3 adds student profile onboarding at `/onboarding`. See
[`docs/phase-3-verification.md`](docs/phase-3-verification.md) for the
implemented fields and verification results.

Phase 4 adds an admin overview, account directory, subject catalog and audit
history. See [`docs/phase-4-verification.md`](docs/phase-4-verification.md)
for its implementation and verification.

Phase 5 adds the DSA, DBMS, Operating Systems, and Computer Networks learning
catalog, admin-managed topic/resource structure, and student bookmarks and
topic progress. See [`docs/phase-5-verification.md`](docs/phase-5-verification.md)
for its migration, permissions, checks, and known limits.

Phase 6 adds aptitude taxonomy and practice, admin-authored versioned topic
quizzes and full-length mocks, timed or untimed attempts, private answer
records, server-side grading, post-submission explanations, topic performance
breakdowns, and attempt history. No sample questions are seeded; administrators
must add reviewed question content before students can start assessments. See
[`docs/phase-6-verification.md`](docs/phase-6-verification.md) for migration,
permissions, checks, and remaining manual verification.

Phase 7 adds a categorized interview-preparation library at `/interview`,
admin-authored question/reference content at `/admin/interview`, and student
bookmarks and preparation/revision statuses. Resume files are managed at
`/resumes` with role labels, metadata and immutable versions. Uploads are
limited to 10 MB and validated as PDF or DOCX; bytes are stored privately
outside `public` in `.private/resumes` by default. Set `RESUME_STORAGE_DIR` to
an appropriate private location when needed. Local filesystem storage is for
development only; production deployment must choose durable private storage
with access controls and backup/retention policies. No interview questions
are seeded, so administrators must add reviewed material before students see
content. See [`docs/phase-7-verification.md`](docs/phase-7-verification.md)
for migration, permissions, checks and remaining verification.

Phases 8–13 add platform activity and outbound practice links, competency
scoring, benchmarks and gaps, adaptive roadmaps and evaluation, and resource
moderation/operations workflows. See the matching files in `docs/` for the
scope, migration, verification and outstanding configuration for each phase.

The app has not been deployed to a hosted environment. Production hosting,
durable private resume storage, an external weekly scheduler, authorized
coding-platform integrations, and authenticated production-like QA still need
to be configured and verified. The deployment runbook documents these steps
without assuming a provider.

## Project structure

```text
src/app/             Next.js App Router pages and global styles
src/lib/db/          Centralized server-side database client
prisma/              Prisma schema; domain models and migrations begin in Phase 2
scripts/             Local operational checks
```

Prisma 7 reads the CLI connection URL from `prisma.config.ts` and requires a
driver adapter when the application creates `PrismaClient`. The adapter is
configured only on the server. Do not import the database module into client
components.

## Product boundaries

- Coding remains on external platforms; Prepify does not include a code
  editor, compiler, or judging engine.
- Resume functionality is private file/version management only.
- Competency scores use the documented four-dimensional, explainable model;
  unavailable evidence is not treated as zero.
- Quiz and mock-test results remain separate from those four coding
  dimensions.
- Student resource submissions require administrator review before shared
  publication.
- Benchmarks are configurable reference profiles, not hiring guarantees.
