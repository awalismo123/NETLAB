# NETLAB Database Design

**Status:** Refined minimal MVP schema; no migration has been applied
**Date:** 2026-11-28
**Database:** Supabase Postgres for the inspected `NETLAB` project, pending final approval

## 1. Revised design goals

The first schema should support the actual MVP without creating a premature CMS, search service, achievement system, or external-lab platform.

It must clearly separate:

1. **Public educational content** — published paths, localized lessons, typed experience blocks, and public browser-lab definitions.
2. **Private student information** — profiles, progress, saved two-PC/switch workspaces, submissions, and results.
3. **Lab definitions** — safe scenario data shown to the learner.
4. **Hidden evaluation rules** — evaluator-only checks never exposed through the public API.
5. **Student submissions and results** — a student-owned submission record and a separately protected evaluator result.

Other capabilities are explicitly deferred until the learning loop proves useful.

This document is a schema plan, not executable SQL. The first migration must be written, reviewed, tested against a disposable database, and explicitly approved before it is run against the selected project.

## 2. MVP versus deferred data model

### MVP tables

| Boundary | Tables | Purpose |
| --- | --- | --- |
| Public educational content | `learning_paths`, `path_lessons`, `lessons`, `lesson_blocks` | Localized curriculum and the full concept experience |
| Public lab definition | `labs`, `lesson_labs` | The safe two-PC/switch scenario and lesson relationship |
| Hidden evaluator data | `lab_check_specs` | Rules used only by the trusted evaluator |
| Private student data | `profiles`, `lesson_progress`, `saved_topologies` | Identity metadata, progress, and learner-owned work |
| Private lab lifecycle | `lab_attempts`, `lab_results` | Student submission versus evaluator-owned result |

### Deferred tables/features

Do not create these in the first MVP migration unless a specific approved requirement requires them:

- `tags` and `lesson_tags` for advanced filtering.
- PostgreSQL full-text search vectors/search documents; search is P1.
- `achievements` and `user_achievements`.
- `audit_events` for a database-backed authoring/admin history; required before a broad admin editor or role-management workflow.
- `content_revisions`; initial English content is reviewed and versioned in Git.
- Storage buckets for content assets, avatars, or exports.
- Public/unlisted topology sharing.
- Translation glossary tables; the initial glossary is version-controlled with `packages/content-schema`.
- Any table for GNS3, Containerlab, virtual machines, containers, or external lab jobs.

Deferring these is intentional. The schema can add them through later migrations after usage and product decisions justify the storage and policy surface.

## 3. Conventions

- UUID primary keys generated with a Postgres-supported random UUID function.
- `timestamptz` in UTC with database defaults for `created_at` and `updated_at`.
- BCP-47-compatible locale strings. `en` is the only published locale for MVP; `so` is a future locale.
- Stable logical keys are separate from localized slugs. A translated record retains the same logical key but has its own locale-specific title, summary, blocks, and slug.
- Slugs are lower-case and unique per locale, not globally across all languages.
- Explicit status/visibility check constraints or controlled Postgres enums; no free-form values for authorization decisions.
- Foreign keys use restrictive deletion by default. A user's private rows may use deliberate cascade from the profile after account-deletion policy is approved.
- JSONB is validated by the shared content-schema package and bounded at the API boundary. JSONB is not a substitute for relationships or authorization.
- Database functions used in RLS must set a safe `search_path`, avoid dynamic SQL, and be reviewed like application code.
- Public reads explicitly filter to `status = 'published'`; RLS is the backstop, not the only filter.

Recommended controlled values for the MVP:

```text
content_status: draft | published | archived
user_role: student | author | admin
lesson_progress_status: not_started | in_progress | completed
attempt_status: draft | submitted | evaluating | completed | rejected
result_status: passed | failed | error
visibility: private
execution_type: browser_simulation
level: beginner | intermediate | advanced | professional
```

The MVP supports only `execution_type = browser_simulation` and `visibility = private`. Future values must be introduced with a threat-model and policy review.

## 4. Entity relationship overview

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    PROFILES ||--o{ LESSON_PROGRESS : records
    PROFILES ||--o{ SAVED_TOPOLOGIES : owns
    PROFILES ||--o{ LAB_ATTEMPTS : submits
    LAB_ATTEMPTS ||--|| LAB_RESULTS : receives

    LEARNING_PATHS ||--o{ PATH_LESSONS : orders
    LESSONS ||--o{ PATH_LESSONS : appears_in
    LESSONS ||--o{ LESSON_BLOCKS : contains
    LESSONS ||--o{ LESSON_LABS : links
    LABS ||--o{ LESSON_LABS : linked_from
    LABS ||--o{ LAB_CHECK_SPECS : evaluated_by
    LESSON_PROGRESS }o--|| LESSONS : tracks
    LAB_ATTEMPTS }o--|| LABS : targets
```

`AUTH_USERS` is Supabase Auth's managed table and is shown only to describe the relationship. Application code should use `auth.uid()` and `profiles`, not read `auth.users` directly through the public API.

`LAB_CHECK_SPECS` is keyed by a stable lab key and definition version so translations share the same language-neutral evaluator rules. The public localized lab record and the hidden rule record have separate access paths.

## 5. MVP table catalog

### 5.1 `profiles` — private student information

One application profile per authenticated user. Email, password, and provider credentials remain in Supabase Auth, not this table.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key, FK to `auth.users(id)` | Same value as the Auth user ID |
| `handle` | nullable unique text | Optional public handle; normalize and reserve system names |
| `display_name` | nullable text | User-editable display value |
| `avatar_path` | nullable text | Deferred until Storage is approved |
| `role` | controlled text, default `student` | Server-managed; never writable by a normal user |
| `created_at`, `updated_at` | `timestamptz` | |

Do not place secrets, provider tokens, or private lab data in this table.

### 5.2 `learning_paths` — public educational content

A localized curriculum container.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Row identity |
| `path_key` | stable text | Same logical key across translations |
| `locale` | BCP-47 text, initially `en` | Future example: `so` |
| `slug` | unique with `locale` | Stable locale-specific URL identifier |
| `title` | text | Localized title |
| `summary` | text | Localized public description |
| `level` | controlled value | Beginner through professional |
| `status` | content status | Anonymous policy permits only `published` |
| `content_version` | positive integer | Version of this localized presentation |
| `sort_order` | integer | Ordering in discovery |
| `published_at` | nullable timestamp | Set when this locale is published |
| timestamps | `timestamptz` | |

Unique constraint: `(path_key, locale)` and `(locale, slug)`. A later authoring system may add reviewer/owner columns; initial seed ownership lives in Git review metadata.

### 5.3 `lessons` — public educational content

The localized identity and metadata for a concept lesson.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Row identity |
| `concept_key` | stable text | Same logical networking concept across translations |
| `locale` | BCP-47 text, initially `en` | Translation identity |
| `slug` | unique with `locale` | Stable locale-specific lesson URL |
| `title` | text | Localized title |
| `summary` | text | Localized summary |
| `level` | controlled value | |
| `estimated_minutes` | positive integer | Planning hint |
| `experience_contract_version` | positive integer | Ensures required learning roles are present |
| `content_version` | positive integer | Version of the localized presentation |
| `status` | content status | |
| `prerequisite_keys` | bounded JSONB array | Stable concept keys, not localized slugs |
| `technical_reviewed_at` | nullable timestamp | Review metadata; reviewer identity can begin in Git |
| `published_at` | nullable timestamp | |
| timestamps | `timestamptz` | |

Unique constraint: `(concept_key, locale)` and `(locale, slug)`. The lesson's public data may reference terminology IDs and source-ledger IDs, but must not contain hidden lab rules.

### 5.4 `path_lessons` — ordered public relationship

Ordered relationship between localized paths and localized lessons.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `path_id` | FK to `learning_paths` | Composite key component |
| `lesson_id` | FK to `lessons` | Composite key component |
| `position` | nonnegative integer | Unique per path |
| `is_required` | boolean default true | Optional enrichment later |

Primary key `(path_id, lesson_id)` and unique constraint `(path_id, position)`. Seed content should link path and lesson rows with the same locale.

### 5.5 `lesson_blocks` — public educational experience

Typed, ordered blocks for the full concept experience.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Stable block reference |
| `lesson_id` | FK to lessons | The locale-specific lesson owns its blocks |
| `position` | nonnegative integer | Unique within a lesson |
| `block_type` | controlled application value | `orientation`, `simple_explanation`, `technical_explanation`, `analogy`, `visual_diagram`, `animated_demonstration`, `interactive_experiment`, `practical_lab`, `troubleshooting_challenge`, `knowledge_assessment`, `reflection_and_next_step` |
| `data` | bounded JSONB | Validated by `content-schema`; localized where text appears |
| `accessible_text` | nullable text | Required for visual/animated blocks before publication |
| `schema_version` | positive integer | Supports block migrations |
| timestamps | `timestamptz` | |

The `data` field must not contain private lab check specifications, service credentials, or answer keys. The `experience_contract_version` on the lesson and validation in the content package enforce that the first concept has the required learning roles.

### 5.6 `labs` — public lab definitions

A localized, browser-only lab scenario. The MVP contains one two-PC/one-switch scenario.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Localized public lab row |
| `lab_key` | stable text | Same logical lab across languages |
| `locale` | BCP-47 text, initially `en` | Hidden checks are language-neutral |
| `slug` | unique with `locale` | Stable locale-specific lab URL |
| `title` | text | Localized lab title |
| `summary` | text | Localized objective/description |
| `level` | controlled value | |
| `status` | content status | |
| `execution_type` | `browser_simulation` for MVP | No external lab runtime in MVP |
| `public_definition` | bounded JSONB | Fixed two PCs, one switch, objectives, safe hints, allowed actions |
| `definition_version` | positive integer | Public scenario contract |
| `engine_version` | text | Required engine behavior |
| `time_limit_seconds` | positive integer | UI/evaluator bound |
| `published_at` | nullable timestamp | |
| timestamps | `timestamptz` | |

`public_definition` must never include expected answers, hidden checks, privileged connection data, or a real network endpoint.

### 5.7 `lesson_labs` — public relationship

Ordered relationship between a localized lesson and a localized lab.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `lesson_id` | FK to lessons | |
| `lab_id` | FK to labs | |
| `position` | nonnegative integer | |
| `relationship` | controlled value | `practice`, `assessment`, or `challenge` |

This small join table is retained in MVP because the educational model distinguishes experiments, labs, and challenges and may attach more than one activity to a concept without changing lesson rows.

### 5.8 `lab_check_specs` — hidden evaluator rules

Trusted, language-neutral evaluation data. This table is never selected by anonymous users or students.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `lab_key` | stable text | Logical lab identity |
| `definition_version` | positive integer | Must match the public scenario version |
| `checks` | bounded JSONB | Hidden assertions/rubric validated by the evaluator package |
| `evaluator_version` | text | Reproducible scoring contract |
| `updated_at` | timestamp | |

Primary key `(lab_key, definition_version)`. The hidden checks can assert observable outcomes such as valid IPv4 configuration, ARP completion, correct switch forwarding, and successful ICMP echo. They must not be returned in public lab data or learner feedback.

The trusted evaluator may access this table through a server-only path, or the rules may be packaged with reviewed server content. That choice must be settled before implementation. A service-role key, if used, never reaches the browser.

### 5.9 `lesson_progress` — private student information

One progress row per authenticated student and localized lesson.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `user_id` | FK to profiles | Composite identity component |
| `lesson_id` | FK to lessons | Locale-specific lesson |
| `status` | progress status | |
| `percent_complete` | numeric constrained 0–100 | Server-normalized |
| `current_block_position` | nullable nonnegative integer | Resume point |
| `started_at` | nullable timestamp | |
| `completed_at` | nullable timestamp | |
| `updated_at` | timestamp | |

Primary key `(user_id, lesson_id)`. Students may update only their own progress; completion rules are enforced by a use case, not a trusted client boolean.

### 5.10 `saved_topologies` — private student workspaces

The MVP stores only bounded two-PC/switch workspaces. Public sharing is deferred.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Opaque URL identity |
| `user_id` | FK to profiles | Owner |
| `name` | bounded text | Required |
| `description` | nullable bounded text | |
| `topology` | bounded JSONB | Canonical two-PC/switch snapshot |
| `engine_version` | text | Required for replay/migration |
| `topology_schema_version` | positive integer | Serialized shape version |
| `visibility` | `private` for MVP | No public/unlisted policy yet |
| `last_opened_at` | nullable timestamp | UX only |
| timestamps | `timestamptz` | |

The server validates that the snapshot contains only the permitted MVP device/link types and size. RLS gives the owner full CRUD and no other student access.

### 5.11 `lab_attempts` — private student submissions

This table records what the student submitted. It does not store the evaluator's score or pass/fail authority.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Attempt identifier |
| `user_id` | FK to profiles | Owner |
| `lab_id` | FK to localized labs | Public scenario presented to the learner |
| `lab_key` | stable text | Language-neutral evaluator identity |
| `lab_definition_version` | positive integer | Scenario version used |
| `submitted_topology` | bounded JSONB | Canonical learner submission |
| `submitted_commands` | bounded JSONB array | Optional replay commands, if the scenario uses them |
| `status` | attempt status | Student can submit; evaluator controls evaluation states |
| `submitted_at` | timestamp | |
| `created_at` | timestamp | |

A student may create and read their own submissions. They must not be able to alter an evaluated submission's scenario, engine version, status, or result fields through a broad update policy. An immutable submission after submit is preferred.

### 5.12 `lab_results` — private evaluator results

Separate from submissions so student writes cannot modify the score or result authority.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `attempt_id` | primary/foreign key to lab_attempts | One result per evaluated attempt in MVP |
| `status` | result status | `passed`, `failed`, or `error` |
| `score` | numeric constrained 0–100 | Evaluator-owned |
| `feedback` | bounded JSONB | Safe learner feedback, not hidden rules |
| `check_summary` | bounded JSONB | Safe pass/fail evidence, not the complete rubric |
| `engine_version` | text | Version used for replay |
| `evaluator_version` | text | Version used for scoring |
| `evaluated_at` | timestamp | |

Students can read the result for their own attempt through an owner-scoped policy. Only the trusted evaluator/admin path can insert or update result rows.

## 6. Localization and terminology storage

The MVP avoids a separate translation database and still supports future Somali content:

- `path_key`, `concept_key`, and `lab_key` are stable logical identities.
- `locale` is stored on localized public rows; MVP publishes only `en`.
- `lesson_blocks` store translated presentation data under the locale-specific lesson.
- `prerequisite_keys`, lab objectives, assessment intent, and evaluator checks use stable keys rather than translated strings.
- Technical terminology is version-controlled in `packages/content-schema/terminology`, with a stable term ID, canonical English term, definition, approved Somali translation when available, and usage notes.
- A database-backed terminology table is considered only when an approved authoring workflow needs non-code editing.
- Locale fallback is explicit and observable; a missing Somali translation must not be silently marked as Somali content.

## 7. Row Level Security plan

Enable RLS on every MVP application table before the application reads/writes it.

| Table | Anonymous | Authenticated student | Trusted evaluator/admin |
| --- | --- | --- | --- |
| `profiles` | No read by default | Read/update own allowed display fields | Server-managed role path |
| `learning_paths`, `lessons`, `lesson_blocks`, `path_lessons`, `labs`, `lesson_labs` | Select published rows for the requested locale | Same | Seed/admin workflow manages content |
| `lab_check_specs` | No access | No access | Trusted evaluator/admin only |
| `lesson_progress` | No access | Select/insert/update/delete own rows | Support access only if explicitly approved |
| `saved_topologies` | No access in MVP | Full CRUD own private rows | Support access only if explicitly approved |
| `lab_attempts` | No access | Insert/read own; submit path controls immutability | Evaluator may read/reconcile through trusted path |
| `lab_results` | No access | Select only when the related attempt belongs to the user | Evaluator-only insert/update; admin support if approved |

For complex policies, use small tested helpers such as `is_admin()` rather than duplicating claim parsing. Any `SECURITY DEFINER` helper must use a safe schema/search path and must not permit role escalation.

The database must not rely only on the UI to hide fields. A student who calls Supabase directly must still be unable to read hidden checks or mutate result authority.

## 8. Indexes and query patterns

MVP indexes should be limited to actual access patterns:

- Unique `(path_key, locale)`, `(concept_key, locale)`, `(lab_key, locale)`, and locale-specific slugs.
- `(path_id, position)` and `(lesson_id, position)` for ordered content.
- `(user_id, updated_at desc)` on progress and saved topologies.
- `(lab_id, user_id, submitted_at desc)` on attempts.
- A unique index on `lab_results.attempt_id` through its primary key.

Do not create full-text search indexes, tag indexes, achievement indexes, or public-sharing indexes until those features are approved. All list queries use explicit columns, pagination, and an upper limit.

## 9. Storage and external-lab policy

Storage is not needed for the first text/diagram/browser-simulation slice. If later approved:

- `content-assets` may hold reviewed public assets.
- `avatars` may hold user-owned profile assets.
- `topology-exports` may hold private exports under a user prefix.

No external-lab table or bucket is needed for MVP. Future GNS3/Containerlab jobs should be isolated behind server-side adapters and a separately reviewed job/data model.

## 10. Migration and seed strategy

No migration is to be created or applied until final approval. The minimal future sequence is:

1. `0001_profiles_and_public_content.sql`: profiles, localized paths/lessons/blocks, ordering, labs, and lesson links.
2. `0002_hidden_rules_and_student_data.sql`: protected check specs, progress, saved topologies, attempts, and results.
3. `0003_rls_and_indexes.sql`: RLS, policies, safe helper functions, and only MVP indexes.
4. Seed content: reviewed English concept experience and the two-PC/switch browser lab, with no production secrets and no hidden checks in public fixtures.

Migrations are immutable after application; corrections are new migrations. Destructive operations require explicit approval, backup/recovery planning, and a data-impact review. The workflow must be replayable from an empty database.

## 11. Privacy, retention, and free-tier discipline

- Supabase Auth owns credentials; application tables do not duplicate them.
- Progress, saved work, submissions, and results are durable learner data and require an account-deletion policy.
- Full simulation traces remain local by default; only bounded feedback/evidence is stored.
- Abandoned submissions need a retention policy before launch.
- No search, achievements, Realtime, storage assets, or external lab jobs are stored until those features are approved.
- Exact Supabase quotas can change and were not assumed here. Before launch, verify the selected plan's database, storage, bandwidth/egress, Auth, Edge Function, Realtime, inactivity/pause, backups, and support limits.
- Mitigations are public-content caching, pagination, bounded JSON, fixed simulation size, limited evaluator writes, and no unbounded trace retention.

## 12. Database acceptance checks before implementation

- Only published rows in the requested locale are readable anonymously.
- A student cannot read another student's profile, progress, workspace, submission, or result.
- No student or anonymous caller can select `lab_check_specs`.
- A student cannot alter a score, result status, evaluator version, or hidden check summary.
- Public lab data contains exactly the approved two-PC/switch scenario and no external endpoint.
- Localized rows share stable logical keys; rules and assessments do not fork by language.
- The first content unit cannot publish without its required experience blocks and accessible text for visual/animated blocks.
- Topology/submission/feedback payloads have schema and size limits.
- Migrations replay from an empty database and no migration is applied to the inspected project without explicit approval.
