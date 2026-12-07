# Phase 7: Interview preparation and resume management

## Implemented

- Interview categories are seeded for DSA, DBMS, Operating Systems, Computer
  Networks, programming fundamentals, OOP, projects, HR/self-introduction,
  behavioral/situational prompts, and company/role research.
- Administrators can create interview questions as drafts and publish or
  unpublish them at `/admin/interview`.
- Authenticated students can browse published material at `/interview`,
  filter by category/difficulty/search, bookmark questions, and track
  not-started, in-progress, prepared, and to-revise statuses.
- Students can upload PDF or DOCX resumes, maintain metadata and target-role
  labels, add immutable file versions, download their own versions, and
  permanently delete an obsolete version. Server operations and download
  routes enforce ownership. Uploads are capped at 10 MB, checked by file
  signature and DOCX package entries, stored outside `public`, and served with
  private/no-store and attachment headers.
- Resume metadata changes and version upload/deletion, plus interview
  publication changes, are recorded in the audit log.

## Database change

Migration `20261105170000_phase7_interview_resumes` adds six tables:
`InterviewCategory`, `InterviewQuestion`, `InterviewQuestionProgress`,
`InterviewQuestionBookmark`, `Resume`, and `ResumeVersion`. It seeds only the
category taxonomy, not question content. The migration is additive and keeps
each resume version as a separate record.

The runtime account requires these table-scoped permissions in `prepify_dev`:

| Table | Permissions |
| --- | --- |
| `InterviewCategory` | SELECT |
| `InterviewQuestion` | SELECT, INSERT, UPDATE |
| `InterviewQuestionProgress` | SELECT, INSERT, UPDATE |
| `InterviewQuestionBookmark` | SELECT, INSERT, DELETE |
| `Resume` | SELECT, INSERT, UPDATE, DELETE |
| `ResumeVersion` | SELECT, INSERT, DELETE |

## Storage and operational limits

The default local storage directory is `.private/resumes` and is ignored by
Git. `RESUME_STORAGE_DIR` can point to another private local directory. The
implementation restricts generated storage keys to UUIDs, checks the
resolved directory against the public directory, and uses restrictive file
permissions where the platform supports them. This local filesystem is not a
durable production storage service. Before deployment, select private object
storage or an equivalent durable service and define backup, retention,
malware-scanning, and operational recovery policies. No resume contents are
logged. There is no resume builder or ATS scoring.

No interview question/answer content is fabricated or seeded; administrators
must add reviewed content before the student library has questions. This
phase does not include an external interview-content provider.

## Verification

- Prisma schema formatting, validation, and client generation: passed during
  implementation.
- Migration deployment to the configured local `prepify_dev`: passed. Final
  `prisma migrate status` reports the schema up to date and
  `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma
  --exit-code` reports no difference.
- The six approved table grants were applied using Workbench. `SHOW GRANTS`
  confirms the requested privileges.
- `npm run typecheck`, `npm run lint`, and `npm run build`: passed. The build
  generated the interview, resume, admin, and private download routes.
- A direct Node/MariaDB driver query with the configured runtime credentials
  connected successfully and read 10 categories and 0 interview questions.
  `npm run db:check` itself could not start because `tsx` hit
  `uv_os_get_passwd returned ENOMEM` under Node 24.13.0; this is a local tool
  startup failure, not a MySQL authentication response.
- Authenticated browser workflows, ownership denial for another student's
  resume, and responsive/error-state walkthrough: not yet manually verified.
- Synthetic binary validation and storage path behavior have not received a
  dedicated automated test suite.
