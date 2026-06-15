# TaskBoard — Code Review

Issues prioritized by business impact.

## 1. SQL Injection in task search — CRITICAL (Security)

**File:** src/app/api/projects/[id]/tasks/route.ts (GET handler, ~lines 27–34)
User-supplied `q` and `projectId` are interpolated directly into a raw SQL string
passed to `prisma.$queryRawUnsafe`, allowing arbitrary SQL injection — data
exfiltration, modification, or deletion.
**Fix:** Use parameterized `prisma.$queryRaw` tagged templates, or `prisma.task.findMany`
with a `contains` filter. Never interpolate user input into raw SQL.

## 2. Missing authorization on task update — CRITICAL (Security / Access Control)

**File:** src/app/api/tasks/[id]/route.ts (PATCH handler)
PATCH never checks project membership or role, so any authenticated user can edit any
task by id. The DELETE handler below it does check — PATCH simply omits the guard.
**Fix:** Resolve the caller's membership on task.projectId and reject if not a member
or if canEditTasks(role) is false.

## 3. No unique constraint on User.email — HIGH (Data Integrity)

**File:** prisma/schema.prisma (User model)
`email` is a plain String with no @unique. Registration's findFirst guard is racy, and
login's findFirst makes auth non-deterministic with duplicates.
**Fix:** Add @unique to email and migrate.

## 4. Over-fetching on project list — MEDIUM (Performance)

**File:** src/app/api/projects/route.ts (GET handler)
Loads full `tasks: true` for every project just to compute tasks.length.
**Fix:** Use Prisma \_count aggregation instead of loading task rows.
