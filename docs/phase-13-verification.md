# Phase 13: Integration, security, and operational verification

## Implemented

- Students can submit HTTPS learning-resource links with a title, optional notes, and an active learning topic; view their submission status and review notes; edit/resubmit pending or changes-requested submissions; and withdraw eligible submissions.
- Administrators can review pending submissions, approve/reject/request changes with a reason, and view recent decisions. Approval creates a real active `LearningResource` linked to its submission.
- Submission changes and review decisions are audited. The submitter receives an in-app notification after a review decision.
- An admin-only operations page summarizes recent adaptive evaluation runs and platform sync records.
- Student ownership and admin authorization are checked in server actions and pages.

## Schema and migration

Migration `20261207120000_phase13_moderation` adds `ResourceSubmission` and `ResourceSubmissionReview`, the submission status/decision enums, a notification type, and an optional unique link from `LearningResource` to its source submission. It was applied to local `prepify_dev` at `127.0.0.1:3306`. Migration status is up to date, and Prisma's datasource-to-schema diff reports no drift.

The `prepify_app` runtime account has the following table-scoped access:

- `ResourceSubmission`: SELECT, INSERT, UPDATE.
- `ResourceSubmissionReview`: SELECT, INSERT.
- `UserNotification`: SELECT, INSERT, UPDATE (also required by Phase 12).

These grants were confirmed with `SHOW GRANTS`, and read-only queries against
all four tables succeeded. `npm run db:check` later passed under the normal
Windows user context; an initial run in the restricted execution sandbox
failed before the script started because Node could not look up the sandbox
account.

## Verification

- Prisma format, validation, and client generation passed.
- The Phase 13 migration applied successfully; migration status is up to date.
- `npm run typecheck`, `npm run lint`, and `npm run build` passed after implementation.
- `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` reported no difference.
- `git diff --check` reported no whitespace errors; Git printed only line-ending conversion warnings.
- `.env` is ignored and is not tracked by Git.
- A final unauthenticated browser-route smoke check could not run because the local server was no longer listening on port 3013. Authenticated end-to-end moderation and ownership tests remain pending a browser walkthrough.

## Remaining limitations

- Submission currently supports HTTPS links and text notes; private file attachments with file-type, size, storage, and ownership validation are not implemented.
- Runtime grants for Phase 12/13 have been applied and verified.
- External coding-platform API access, scheduler secret/deployment configuration, and durable scheduler setup remain deployment/user configuration tasks documented in Phase 8 and Phase 12.
- Registry access failed during the dependency audit attempt, so current vulnerability audit status is unknown.
- Load/performance testing and authenticated responsive browser QA have not been performed.

Phase 13 implementation is present. Database grants are complete; authenticated browser, responsive, and load checks remain incomplete. Phase 14 documentation is in progress.
