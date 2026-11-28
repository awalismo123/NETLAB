# NETLAB Database Design

**Status:** Proposed initial schema; no migration has been applied
**Date:** 2026-11-28
**Database:** Supabase Postgres for the inspected `NETLAB` project, pending approval

## 1. Design goals

- Keep published educational content readable without an account.
- Keep learner data private and owner-scoped with Row Level Security.
- Make lab results reproducible by storing engine and evaluator versions.
- Keep hidden lab checks separate from public scenario data.
- Prefer normalized relationships for ordering and ownership, with JSONB only for versioned domain payloads.
- Make content searchable without introducing a paid search service for MVP.
- Apply all changes through reviewed, idempotent migrations.
- Avoid storing data that can be derived, unbounded, or unnecessarily sensitive.

This document is a schema plan, not executable SQL. The first migration must be written, reviewed, tested against a disposable database, and explicitly approved before it is run against the selected project.

## 2. Conventions

- UUID primary keys generated with a Postgres-supported random UUID function.
- `timestamptz` in UTC with database defaults for `created_at` and `updated_at`.
- `text` slugs with unique indexes; lower-case slug validation at the application and database boundary.
- Explicit status/visibility check constraints or controlled Postgres enums; no free-form values for authorization decisions.
- Foreign keys use restrictive deletion by default. A user's private rows may use a deliberate cascade from the profile, while published content should not disappear accidentally.
- JSONB is validated by application schemas and constrained by maximum payload sizes at the API boundary. JSONB is not a substitute for relationships or authorization.
- Database functions used in RLS must set a safe `search_path`, avoid dynamic SQL, and be reviewed like application code.
- Every public read query explicitly filters to `status = 'published'`; RLS is the backstop, not the only filter.

Recommended controlled values:

```text
content_status: draft | published | archived
user_role: student | author | admin
lesson_progress_status: not_started | in_progress | completed
attempt_status: in_progress | passed | failed | abandoned
visibility: private | unlisted | public
level: beginner | intermediate | advanced | professional
```

## 3. Entity relationship overview

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    PROFILES ||--o{ LESSON_PROGRESS : records
    PROFILES ||--o{ LAB_ATTEMPTS : makes
    PROFILES ||--o{ SAVED_TOPOLOGIES : owns
    PROFILES ||--o{ USER_ACHIEVEMENTS : earns

    LEARNING_PATHS ||--o{ PATH_LESSONS : orders
    LESSONS ||--o{ PATH_LESSONS : appears_in
    LESSONS ||--o{ LESSON_BLOCKS : contains
    LESSONS ||--o{ LESSON_LABS : links
    LABS ||--o{ LESSON_LABS : linked_from
    LABS ||--|| LAB_CHECK_SPECS : evaluates
    LESSONS ||--o{ LESSON_TAGS : tagged
    TAGS ||--o{ LESSON_TAGS : labels
    LESSONS ||--o{ LESSON_PROGRESS : tracked
    LABS ||--o{ LAB_ATTEMPTS : attempted
    ACHIEVEMENTS ||--o{ USER_ACHIEVEMENTS : awarded
```

`AUTH_USERS` is Supabase Auth's managed table and is shown only to describe the relationship. Application code should use `auth.uid()` and `profiles`, not read `auth.users` directly through the public API.

## 4. Initial table catalog

### 4.1 `profiles`

One application profile per authenticated user.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | `uuid` primary key, FK to `auth.users(id)` | Same value as the Auth user ID |
| `handle` | nullable unique text | Optional public handle; normalize and reserve system names |
| `display_name` | nullable text | User-editable display value |
| `avatar_path` | nullable text | Storage object path, not an arbitrary URL |
| `role` | controlled text, default `student` | Server-managed; never writable by a normal user |
| `created_at`, `updated_at` | `timestamptz` | Updated through a controlled trigger or use case |

Do not place secrets, provider tokens, or private settings in this table.

### 4.2 `learning_paths`

Published curriculum containers.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | |
| `slug` | unique text | Stable URL identifier |
| `title` | text | Required |
| `summary` | text | Public description |
| `level` | controlled value | Beginner through professional |
| `status` | content status | Anonymous policy permits only `published` |
| `sort_order` | integer | Ordering in discovery |
| `cover_asset_path` | nullable text | Storage path, not arbitrary remote content |
| `published_at` | nullable `timestamptz` | Set only when published |
| `created_by`, `updated_by` | nullable UUID FKs to profiles | Auditing; protected from student writes |
| timestamps | `timestamptz` | |

### 4.3 `lessons`

The stable identity and searchable metadata for a lesson.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | |
| `slug` | unique text | Stable lesson URL |
| `title` | text | Required |
| `summary` | text | Searchable public summary |
| `body_markdown` | nullable text | Optional prose source for simple lessons |
| `level` | controlled value | |
| `estimated_minutes` | positive integer | Learner planning hint |
| `status` | content status | |
| `version` | positive integer | Increments on a published content revision |
| `search_vector` | `tsvector` or maintained search column | Index with GIN if used |
| `published_at` | nullable `timestamptz` | |
| `created_by`, `updated_by` | nullable profile FKs | Admin/author audit |
| timestamps | `timestamptz` | |

A later release may add `content_revisions` for full history. MVP can use Git-reviewed seed content and a simple version field, but should not overwrite published content without recording who changed it.

### 4.4 `path_lessons`

Ordered many-to-many relationship between paths and lessons.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `path_id` | FK to `learning_paths` | Composite primary key component |
| `lesson_id` | FK to `lessons` | Composite primary key component |
| `position` | nonnegative integer | Unique per path |
| `is_required` | boolean default true | Supports optional enrichment later |

Use a unique constraint on `(path_id, position)` and a primary key on `(path_id, lesson_id)`.

### 4.5 `lesson_blocks`

Typed, ordered interactive/content blocks.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Stable block reference for progress if needed |
| `lesson_id` | FK to lessons | |
| `position` | nonnegative integer | Unique within a lesson |
| `block_type` | controlled application value | e.g. `prose`, `diagram`, `simulation`, `knowledge_check`, `code` |
| `data` | JSONB | Validated by the content-schema package |
| `schema_version` | positive integer | Supports block migrations |
| timestamps | `timestamptz` | |

The `data` field must not contain private lab check specifications or secrets.

### 4.6 `labs`

Public scenario metadata and the safe portion of a lab definition.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | |
| `slug` | unique text | Stable URL |
| `title` | text | |
| `summary` | text | |
| `level` | controlled value | |
| `status` | content status | |
| `public_definition` | JSONB | Initial topology, objectives, allowed actions, and hints safe to expose |
| `definition_version` | positive integer | Version of the public scenario contract |
| `engine_version` | text | Version required to run the scenario |
| `time_limit_seconds` | positive integer | UI/evaluator bound |
| `published_at` | nullable `timestamptz` | |
| `created_by`, `updated_by` | nullable profile FKs | |
| timestamps | `timestamptz` | |

`public_definition` must never include expected answers, hidden checks, or privileged connection data.

### 4.7 `lab_check_specs`

Trusted evaluation data separated from the public lab row.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `lab_id` | primary/foreign key to labs | One specification per lab version in MVP |
| `spec_version` | positive integer | Evaluator contract version |
| `checks` | JSONB | Hidden assertions/rubric validated by the evaluator package |
| `evaluator_version` | text | Allows reproducible scoring |
| `updated_by` | nullable profile FK | Admin-only audit |
| timestamps | `timestamptz` | |

Students and anonymous users must not be able to select this table. The trusted evaluator may use a server-only privileged path, or the checks may be packaged with reviewed server content. This choice must be settled before implementing lab submissions.

### 4.8 `lesson_labs`

Ordered links between lessons and labs.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `lesson_id` | FK | |
| `lab_id` | FK | |
| `position` | nonnegative integer | |
| `relationship` | controlled value | e.g. `practice`, `assessment`, `challenge` |

### 4.9 `tags` and `lesson_tags`

Small, normalized taxonomy for filters and search.

- `tags`: `id`, unique `slug`, `label`, timestamps.
- `lesson_tags`: `lesson_id`, `tag_id`, composite primary key.

A later release can add lab/path tags without changing the search contract.

### 4.10 `lesson_progress`

Private, per-user lesson progress.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `user_id` | FK to profiles | Composite identity component |
| `lesson_id` | FK to lessons | Composite identity component |
| `status` | progress status | |
| `percent_complete` | numeric constrained 0–100 | Server-normalized |
| `current_block_position` | nullable nonnegative integer | Resume point; not an authorization field |
| `started_at` | nullable `timestamptz` | |
| `completed_at` | nullable `timestamptz` | |
| `updated_at` | `timestamptz` | |

Primary key `(user_id, lesson_id)`. A student may update only their own progress; completion rules should be enforced by a use case, not by trusting a client boolean.

### 4.11 `lab_attempts`

Private attempt records and bounded submission evidence.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Attempt identifier |
| `user_id` | FK to profiles | Owner |
| `lab_id` | FK to labs | |
| `status` | attempt status | |
| `score` | nullable numeric constrained 0–100 | Set by trusted evaluator |
| `submitted_topology` | JSONB, bounded | Canonical snapshot or minimal submission input |
| `feedback` | nullable JSONB, bounded | Safe learner feedback, not hidden rubric |
| `lab_definition_version` | positive integer | Public scenario version used for the attempt |
| `engine_version` | text | Version used for replay |
| `evaluator_version` | text | Version used for scoring |
| `started_at`, `submitted_at`, `completed_at` | nullable timestamps | |
| `last_activity_at` | timestamp | Cleanup/UX support |

Do not store every event for every run by default. Keep traces local or store a bounded diagnostic summary only when needed. Student-facing writes must not be a broad update policy: a student may create an attempt and update only an allowed in-progress submission, while score, final status, feedback, and version fields are written by the trusted evaluator path.

### 4.12 `saved_topologies`

Private learner workspaces, optionally shareable.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Use opaque IDs in URLs |
| `user_id` | FK to profiles | Owner |
| `name` | text | Required, bounded length |
| `description` | nullable text | |
| `topology` | JSONB, bounded | Canonical versioned snapshot |
| `engine_version` | text | Required for migration/replay |
| `visibility` | controlled value, default `private` | Private is the safe default |
| `last_opened_at` | nullable timestamp | UX only |
| timestamps | `timestamptz` | |

If public sharing is enabled, the public read policy must expose only rows with `visibility = 'public'`; unlisted sharing should require an opaque link and a documented privacy warning.

### 4.13 `achievements` and `user_achievements`

- `achievements`: public catalog fields (`slug`, `title`, `description`, `icon_key`, `criteria_version`, `is_active`). Criteria that could be abused should not be treated as client instructions.
- `user_achievements`: `(user_id, achievement_id)` primary key, `awarded_at`, and bounded metadata.

Awarding is server-side and idempotent. Students may read their own awards but cannot insert or update them.

### 4.14 `audit_events`

Admin/content/security audit trail.

| Column | Type/constraint | Notes |
| --- | --- | --- |
| `id` | UUID primary key | |
| `actor_id` | nullable profile FK | Null for carefully defined system actions |
| `action` | controlled text | e.g. `content_published`, `role_changed` |
| `entity_type`, `entity_id` | text/UUID | Target |
| `metadata` | bounded JSONB | No secrets or raw private payloads |
| `created_at` | timestamp | Append-only |

Students cannot read or write this table. Avoid using it as a general event stream without retention and privacy decisions.

## 5. Indexes and query patterns

Initial indexes should cover actual access patterns:

- Unique indexes for all slugs and handles.
- `(status, sort_order)` on learning paths and `(status, published_at)` on lessons/labs.
- `(path_id, position)` and `(lesson_id, position)` for ordered content.
- GIN index for `search_vector` if PostgreSQL full-text search is selected.
- `(user_id, updated_at desc)` on progress, attempts, and saved topologies.
- `(lab_id, user_id, created_at desc)` for attempt history.
- Optional partial index for `saved_topologies` where `visibility = 'public'` if sharing is approved.

All list endpoints use explicit columns, pagination, and an upper limit. Avoid exposing arbitrary filter/order clauses directly to SQL.

## 6. Row Level Security plan

Enable RLS on every application table. The following is the intended policy matrix, not a substitute for policy tests:

| Table | Anonymous | Authenticated student | Author/admin |
| --- | --- | --- | --- |
| `profiles` | No read by default | Read/update own allowed profile fields | Admin can manage through server path |
| `learning_paths`, `lessons`, `lesson_blocks`, `lesson_labs`, `tags` | Select published content only | Same | Author/admin draft and publish according to role |
| `labs` | Select published public definition only | Same | Author/admin manage public content |
| `lab_check_specs` | No access | No direct access | Trusted evaluator/admin only |
| `path_lessons` | Through published path/lesson relationship | Same | Author/admin manage |
| `lesson_progress` | No access | Select/insert/update/delete own rows | Admin support access only if explicitly approved and audited |
| `lab_attempts` | No access | Select/insert/update own in-progress data; final result set by server | Admin read/support path only |
| `saved_topologies` | Public select only when explicitly `public` | Full CRUD own; public read for public rows | Admin support path only if approved |
| `achievements` | Select active catalog | Same | Admin manage |
| `user_achievements` | No access or no personal data | Select own | Server awards; admin read/support |
| `audit_events` | No access | No access | Admin/server append/read |

For complex policies, use small, tested helper functions such as `is_admin()` rather than duplicating claim parsing. Any `SECURITY DEFINER` helper must be locked to a safe schema/search path and must not permit role escalation.

## 7. Storage plan

Storage is not needed to complete the first text-only vertical slice. When enabled, use separate buckets and policies:

- `content-assets`: public read only for published content paths; admin/author write through a server-controlled workflow.
- `avatars`: read policy based on the intended privacy model; users write only under their own `{user_id}/` prefix.
- `topology-exports`: private, user-owned objects under `{user_id}/`; signed URLs for downloads.

Never accept a user-provided bucket name or unrestricted object path as authority. Validate MIME type, file size, and ownership both in the app and in Storage policies.

## 8. Search design

MVP search should use PostgreSQL full-text search over published paths, lessons, and labs. Search documents can be maintained by a trigger or by a reviewed application/migration process. The query must:

- Include only published records.
- Return a type, title, slug, summary, and highlighted safe excerpt.
- Paginate and cap result counts.
- Avoid returning private progress, attempts, topology names, or hidden lab checks.

If relevance or scale is inadequate, evaluate a separate search service later; do not add one preemptively.

## 9. Migration and seed strategy

Proposed sequence:

1. `0001_extensions_types_helpers.sql`: approved extensions, controlled values, and safe timestamp/helper functions.
2. `0002_profiles_content.sql`: profiles, paths, lessons, blocks, relationships, tags, and content indexes.
3. `0003_learning_data.sql`: progress, labs, protected check specs, attempts, topologies, achievements, and audit events.
4. `0004_rls_policies.sql`: RLS enablement and policies with negative/positive tests.
5. `0005_search_indexes_and_storage_policies.sql`: only the approved search indexes and, if storage is enabled, the corresponding Storage policies.
6. Seed content: a small, reviewed curriculum slice with no production secrets and no hidden checks in public fixtures.

Migrations are immutable after application. Corrections are new migrations. Destructive operations require explicit approval, a backup/restore plan, and a data impact review. The migration workflow must be replayable from an empty database and have a documented recovery procedure; do not assume every migration can be automatically rolled back.

## 10. Privacy, retention, and quotas

The product should retain only what is needed for learning and support:

- Progress and attempt summaries are durable product data.
- Full event traces remain local by default and are not retained indefinitely.
- Abandoned/in-progress attempts need a documented retention policy.
- Audit events need a retention and export decision before launch.
- Account deletion must define how progress, topology snapshots, attempts, and public shared work are handled.

Supabase free-tier quotas and limits can change. Do not hard-code a quota claim into product logic. Before launch, verify the selected plan's database size, storage, bandwidth/egress, Auth limits, Edge Function limits, Realtime limits, inactivity/pause behavior, backups, and support constraints. Design mitigations now: cache public reads, paginate, cap JSON, avoid unnecessary Realtime, avoid storing traces, and expose basic usage/error signals.

## 11. Database acceptance checks before implementation

- Every table has an owner/status policy decision documented.
- RLS is enabled before any application query is merged.
- Anonymous tests cannot read drafts, private rows, attempts, topologies, or lab check specs.
- A student cannot read or mutate another student's rows or change their role/score.
- Admin operations are server-only and audited.
- Hidden lab checks cannot appear in public API responses, search results, lesson blocks, or seed fixtures.
- Topology and feedback payloads have enforced size/schema limits.
- Migrations can be replayed from an empty database and the chosen recovery procedure is documented.
- No migration has been applied to the inspected project without explicit approval.
