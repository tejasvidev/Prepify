# Phase 1 — Application foundation

## Scope and acceptance criteria

- A single Next.js App Router application starts and produces a production
  build.
- TypeScript, Tailwind CSS, ESLint, and the visual design tokens are in place.
- Environment variables are documented without committing credentials.
- Prisma 7 is configured with the approved MySQL driver adapter.
- A local command performs a real database connectivity query.

## Implementation notes

- Next.js 16.4.3, React 19.3.0, Tailwind CSS 4, TypeScript 5, ESLint 9.
- Prisma 7.10.1 with `@prisma/adapter-mariadb` and MariaDB driver.
- No authentication or domain schema models are included; those belong to
  Phase 2.
- The landing screen shows the four documented competencies without sample
  scores or simulated external activity.

## Verification results

| Check | Result | Evidence |
| --- | --- | --- |
| Prisma client generation | Pass | `npm run db:generate` generated Prisma Client 7.10.1. |
| TypeScript | Pass | `npm run typecheck` exited successfully. |
| ESLint | Pass | `npm run lint` exited successfully after fixing one escaped apostrophe. |
| Production build | Pass | `npm run build` completed; `/` and `/_not-found` were prerendered. |
| Server startup and route | Pass | `npm run dev` became ready at `http://localhost:3000`; Chrome loaded `/` and the server logged `GET / 200`. |
| Responsive visual check | Pass, limited | Chrome showed the page at its default width and at 200% zoom (a narrow effective CSS viewport); the single-column content remained visible without horizontal overflow in the captured view. |
| MySQL connection | Pass | `prepify_app`@`127.0.0.1` connects to `prepify_dev`; Workbench shows only `SELECT` on that schema. `npm run db:check` printed `MySQL connection verified.` A direct `mariadb` probe showed the connector returns the `SELECT 1` value as a bigint, so the check accepts bigint as well as numeric and string representations. |
| Production dependency audit | Pass | `npm audit --omit=dev --audit-level=moderate` reported 0 vulnerabilities. |
| Full dependency audit | Fail, dev-only | `npm audit --audit-level=moderate` reported 16 moderate `minimatch` advisories in ESLint/TypeScript ESLint tooling. `npm audit fix` made no changes; npm's forced fix would downgrade ESLint to 4.0.0, so it was not applied. |

The Phase 1 completion gate is met. The configured application account
successfully connects and executes the real connectivity query. No schema
migration was run; the empty development schema is ready for Phase 2.

## Known local toolchain limitation

In this execution environment, launching `tsx` intermittently failed before
the script ran because Node's `os.userInfo()` returned `ENOMEM`. The successful
`npm run db:check` verification used a temporary process-local preload shim to
work around that host issue; the shim was removed afterward and no runtime
configuration was added to the repository. The configured database account,
password and schema permission were verified by a successful connection.
