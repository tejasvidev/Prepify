# Prepify

Prepify is an adaptive technical placement preparation platform. Its core
research workflow connects accessible coding activity to four separate
competency dimensions, placement-tier benchmarks, skill gaps, and an
explainable learning roadmap. The broader initial release also covers
technical subjects, aptitude, assessments, interview preparation, private
resume file management, moderated resources, and administration.

The project is being implemented in the phases in
[`Prepify_Master_Plan.md`](Prepify_Master_Plan.md). The current milestone is
Phase 1: the application foundation. Authentication and learner workflows
are not implemented yet.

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
3. Generate the Prisma client with `npm run db:generate`.
4. Check the live MySQL connection with `npm run db:check`.
5. Start the app with `npm run dev` and open `http://localhost:3000`.

The connection URL uses the form
`mysql://user:password@127.0.0.1:3306/database_name`. Percent-encode reserved
characters in the username and password. Keep `.env` private; only the
placeholder `.env.example` belongs in Git.

The project does not create or alter MySQL users automatically. Create a
dedicated database and least-privilege account through your local MySQL
administrator. Phase 2 will establish the schema and migration workflow.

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
