# Prepify deployment and operations runbook

This runbook describes the repository's current deployment requirements. No
hosting provider, production database, object store, or scheduler is configured
in the repository. Choose services that meet these requirements before
launch; do not deploy this app as a static export.

## Application shape

Prepify is a server-rendered Next.js App Router application using Prisma 7 and
MySQL 8. Use a Node.js server deployment that runs `npm run build` and
`npm run start`. Next.js static export is incompatible with its server actions,
authentication, database access, protected resume downloads, and job route.

Keep the app reachable only over HTTPS through the host's supported reverse
proxy or ingress. Restrict database network access to the application and
migration environments. Use separate production credentials; never copy local
`.env` values into deployment configuration.

## Required environment

Set these in the hosting provider's secret/environment configuration:

| Variable | Required value |
| --- | --- |
| `DATABASE_URL` | MySQL URL for the runtime account, with only the table permissions the app needs. Percent-encode reserved characters. |
| `BETTER_AUTH_SECRET` | Unique random secret with at least 32 characters; keep stable across app restarts and instances. |
| `BETTER_AUTH_URL` | The canonical public origin, for example `https://prepify.example.edu`, with no path suffix. |
| `RESUME_STORAGE_DIR` | Persistent private storage root outside the served `public` directory. |
| `DATABASE_MIGRATION_URL` | Separate schema-scoped migration account URL. Supply only to the release/migration step when possible. |
| `SCHEDULER_SECRET` | Unique random secret with at least 32 characters for the weekly evaluation endpoint. |

Generate random secrets locally with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Use separate values for authentication and scheduler access. Never prefix
these variables with `NEXT_PUBLIC_`. `.env.example` contains placeholders only.

## Build and release

1. Provision MySQL 8 and a dedicated production schema. Apply the production
   network allowlist and TLS settings required by the database host.
2. Provision the runtime account with the table-scoped grants recorded in the
   phase verification notes. Do not use the migration account at runtime.
3. Configure the environment variables above and provision the private resume
   storage path with access limited to the app process.
4. From a clean checkout, use the lockfile and run:

   ```powershell
   npm ci
   npm run db:generate
   npm run typecheck
   npm run lint
   npm run build
   ```

5. Before switching traffic, back up the target database and deploy migrations
   with `DATABASE_MIGRATION_URL` set:

   ```powershell
   npm run db:migrate
   ```

   Confirm the target hostname and schema before applying migrations. Review
   migration SQL for destructive changes. Do not use `prisma db push` in a
   deployed environment.
6. Start the production server with `npm run start` using the provider's
   assigned port and process supervision. Run one app instance until shared
   cache behavior, file storage, and multi-instance operation have been
   explicitly configured and verified.
7. Check database connectivity from the deployed runtime, then perform the
   authenticated smoke checks below before opening access to learners.

## Private resume storage

Resume bytes are written to the local filesystem by `src/lib/resume-storage.ts`.
The directory must be durable, private, and outside `public`. The default
`.private/resumes` path is intended for local development; an ephemeral
container filesystem will lose files on replacement. Use a host-provided
persistent private volume for a single instance, with encryption and backups.
Do not expose storage through a public static path.

The current implementation uses local filesystem calls and is not a shared
object-storage adapter. Multi-instance/serverless deployment requires a
durable shared private-storage implementation and ownership/access validation
before it is suitable for that topology. Restore resume files together with a
consistent database backup because database rows reference stored file keys.

## Weekly evaluation scheduler

The app has no durable scheduler process. Configure a provider scheduler or
external job runner to send an HTTPS `POST` to:

```text
https://<your-host>/api/jobs/weekly-evaluation
```

Set request header `Authorization: Bearer <SCHEDULER_SECRET>`. Do not put the
secret in a URL or client bundle. Schedule recurring calls at the intended
weekly cadence. Each response includes `queuedRemaining`; invoke again soon
when it is greater than zero, then let the regular schedule handle retries.
Monitor the admin Operations page and server logs for failures. Never treat
`UNAVAILABLE` platform syncs as successful imports; platform adapters currently
need authorized data access configured.

## Backup and recovery

- Enable encrypted, automated MySQL backups with retention appropriate to the
  institution's data policy. Restrict backup access as carefully as database
  access.
- Back up the private resume volume using encryption and access controls.
- Test restoration into a non-production environment and verify application
  reads before relying on a backup. A backup that has never been restored is
  not a verified recovery plan.
- Coordinate database and resume-file recovery so records and files refer to
  the same recovery point. Document the selected recovery point objective and
  recovery time objective with the hosting operator.
- Prefer forward corrective migrations for application changes. If a release
  fails, stop traffic or roll back the application artifact only when it is
  compatible with the current schema; otherwise restore a verified backup and
  use the reviewed recovery procedure.

## Production smoke and security checklist

Perform these checks in a staging environment first, using synthetic accounts
and data:

- Register and sign in as a student; verify onboarding and persisted profile.
- Confirm a student cannot open admin pages/actions or another student's
  records, assessment attempts, notifications, or resume files.
- As an administrator, manage content and review a student resource submission;
  confirm only approved resources appear in the shared catalog.
- Attempt an assessment, submit it, and confirm answer keys are unavailable
  before submission.
- Upload, download, replace, and delete a test resume; verify another account
  cannot access it and the file is not served from `public`.
- Check the weekly evaluation route without a bearer token; it must reject the
  request. Then run an authorized staging job and confirm truthful status in
  the Operations page.
- Confirm unavailable platform integrations remain marked unavailable and no
  activity is fabricated.
- Check loading, empty, error, responsive, and success states on supported
  screen sizes.
- Review logs for exposed passwords, secrets, resume contents, or SQL details.

This checklist is not a claim that production QA has already passed. The
authenticated browser walkthrough, deployment, scheduler, persistent-storage,
restore, and load checks remain release gates.

## Handover notes

- Local requirements, migrations, and commands are in the root `README.md`.
- Product boundaries and phase ordering are in `Prepify_Master_Plan.md`.
- Each implementation phase has a `docs/phase-*-verification.md` note.
- Current known blockers include authorized platform API/data access,
  production services and secrets, durable scheduling, authenticated
  end-to-end QA, performance/load validation, and private resource attachments
  for student submissions.
