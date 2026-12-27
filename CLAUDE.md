@AGENTS.md

# CLAUDE.md

## Rules for the AI

- Keep this file accurate: update it in the same change that alters structure, stack, commands, conventions or design rules.
- **This file has at most 150 lines.** Keep only what the code does not show.
- Workflow: the user's description is the spec. Check it against the project's structure and existing code, then implement
  it. No spec files, approval step or review; ask only when it conflicts with the project or a decision is missing.
- Code, identifiers, docs and commit messages are in English. User-facing copy is in Brazilian Portuguese (pt-BR).
- Always prefer a ready-made library over hand-written code. Research the options first (maintenance, React 19 support,
  accessibility, size, license). Hand-write only when none fits or the platform or an installed dependency already does it.
- No comments in code unless the reason is not obvious from it. New environment variables go into `.env.example`.
- Next.js 16 differs from older versions (Proxy instead of Middleware, Cache Components): read `node_modules/next/dist/docs/` before using an API.

## Project

Full-stack Next.js app: teachers create study plans, students follow them. There is no separate API; the old FastAPI
backend (`project-study-api`) was ported to `src/features/*/server` and extends the same Postgres schema.

- Next.js 16 App Router, React 19, TypeScript, Material UI 9 (theme in `src/components/ui/theme.ts`), Tailwind CSS v4 for layout
- PostgreSQL via Drizzle ORM + `pg`; Zod validates every service input.
  Image storage has no provider for now: the next one goes behind the three functions of `src/server/storage.ts`
- pnpm is the only package manager (`packageManager` + `preinstall: only-allow pnpm`); never use npm or yarn
- Cache Components and Partial Prefetching are on: anything reading `cookies()` must be inside `<Suspense>`
- Firebase Auth (client SDK) for Google and email/password; `jose` verifies ID tokens on the server

## Auth flow

1. The client signs in with Firebase (`signInWithPopup` Google or email/password), then POSTs the ID token to `/api/session`.
2. `/api/session` verifies it (Google JWKS, issuer/audience = project id) and stores it in the httpOnly `session` cookie,
   expiring with the token. `DELETE /api/session` clears it.
3. Services identify the caller themselves with `requireUser`/`requireTeacher`/`requireStudent`
   (`src/server/auth/current-user.ts`, memoized per request). Never pass a user id from the client.
4. `SessionRefresher` (on authenticated pages) posts refreshed tokens from `onIdTokenChanged`; the login page restores a
   persisted Firebase user without asking for credentials again.
5. `src/proxy.ts` only does optimistic redirects by cookie presence (`PROTECTED_PATHS`; keep its `matcher` in sync); pages
   re-verify via `loadCurrentAccount()` or the guards. A rejected session goes to `REJECTED_SESSION_PATH`, which drops the cookie.
6. The role comes from the database (a row in `teachers` or `students`); an advisory lock keeps one role per account.
7. In development only, `ActingAs` floats on every page and stores a uid in the `acting-as` cookie: `getSessionUser` returns that
   person, `getSignedInUser` the real one. `canActAs()` (`NODE_ENV`) is the gate; writes and history belong to the acted person.

## Server layers

- Page or server action → `features/<domain>/server/service.ts` → Drizzle. Pages never import `@/server/db`.
- Every exported service function is wrapped in `service()`: Zod errors become a 422 `AppError`, unexpected errors are
  logged once. Expected failures throw `AppError(status, code)`; the UI branches on `status`/`code`, never on the message.
- Ownership: content of another teacher is 404, the wrong role is 403.
- All writes go through `write(actorUid, (uow) => …)` (`src/server/db/unit-of-work.ts`), which versions every change in
  `<table>_history` (SCD Type 4: `operation`, `valid_from`, `valid_to`, `changed_by`). Never call `db().insert/update/delete`.
- Check permissions before opening the transaction, and use only `uow.tx` inside it.
- Services return the DTOs in `features/<domain>/types.ts` (dates as ISO strings). `toStudentExercise` picks fields one by
  one because students must never receive `isCorrect` or `expectedAnswer`.
- Concurrency rules live in the database (partial unique indexes, advisory lock); map the violation with `isUniqueViolation`.

## Database

- `src/server/db/schema.ts` declares each table with `versioned()`, which also creates its history table.
- Change the schema → `pnpm db:generate --name <what>` → review the SQL in `drizzle/` → commit both.
- Migrations run on startup (`src/instrumentation.ts`, `RUN_MIGRATIONS_ON_STARTUP`) or with `pnpm db:migrate`, one instance
  at a time (advisory lock). `outputFileTracingIncludes` ships `drizzle/` with every server function except the
  Proxy, which skips migrations on Vercel. A database created by the old API is adopted: the baseline is recorded as
  applied, only from Alembic revision `2c0f09dc408f`.
- AI question generation was removed. Databases from the old API still have `question_bank_items` (+ history) and
  the LangGraph checkpoint tables; they are not in the schema and must not be dropped.

## Tests

- **At most 100 tests in total**, and the suite must stay fast (about 10 s). To add one, merge or replace another. CI also builds.
- `tests/db` (53): services against real Postgres, called as a user with `as(user, () => …)`. Each test registers its own
  accounts, so nothing is truncated and files run in parallel. Firebase and storage are in-memory (`tests/db/world.ts`).
- `src/**/*.test.ts` (node) and `src/**/*.test.tsx` (jsdom), next to the code: pure rules, action messages, key flows.

## Domain rules

- One role per account. "Remover" a student ends the enrollment, never the account. Say "Seus alunos", never "turma".
- A plan is only subjects with weekly hours; students see every teacher exercise sharing a plan subject, computed live.
- Exercises with any multiple choice question accept one attempt; open-only ones are unlimited.
- Students never see a package until the teacher releases it to them. Learning paths (one subject, linear steps: theory,
  exercises or a reusable mock exam with optional minimum score, 1–100 %) are teacher-only for now.
  They travel as JSON (`server/transfer.ts`): refs instead of ids, no images or skills; importing reuses equal content.
- Content in use answers 409 on delete. UI and Zod share the limit constants of each feature.
- Destructive actions go through `ConfirmDialog`; mutations call `refresh()` from `next/cache`.
- Pass `today` from the server to client components; never call `new Date()` while rendering one.

## Design

- Blue and white, with a dark theme (`AccountMenu`). The reference is the user's `meeting-scheduler`: soft rounded cards on a tinted
  background, pill buttons, labels above fields, Jakarta and Bricolage fonts, lucide icons. Home shows what to do now (`Hero`).
- Colors live in `theme.ts` and the Tailwind tokens (`globals.css`), light and dark; never raw colors in components.
- Look in `components/ui` before importing MUI: lists are `LinkRow` in `RowList` or `SearchableRows`, status is `StatusText`.
- One contained button per view. Two columns only from `xl`. Editors: `FormSection`, `SortableList` + `OrderControls`, `EditorFooter`.
- Works at 375px without horizontal scroll, WCAG AA, touch targets ≥ 40px, full keyboard use, visible labels.
- Async actions show a spinner and a verb label; errors say how to fix them, next to the field, in plain pt-BR.

## App shell

- Nav: teacher Início, Alunos, Planos, Correções, Trilhas, Simulados, Exercícios, Pacotes, Assuntos, Habilidades; student Início, Meu plano,
  Exercícios (`/praticar`), Pacotes (`/meus-pacotes`), Habilidades (`/minhas-habilidades`). Role pages use `requireTeacherAccount`/`requireStudentAccount`.
- `MainNav`: sidebar from `lg`; below it a bottom bar with the `primary` items (5 slots, counting "Mais"). `Correções` shows a count.
- First-run tour (`ProductTour`, mounted next to `MainNav`): starts once on `/inicio` per account (seen flag in
  `localStorage`, `features/tour/steps.ts`), spotlights nav items via `data-tour` attributes, Escape/"Pular tour" skips.
  Replay in `AccountMenu`. New nav items get a step in `TOUR_STEPS`; on small screens steps point at the bottom bar.
- Every page starts with `PageHeader`. Forms stay at `max-w-3xl`.

## Forms

- Controlled inputs, `noValidate`, own pt-BR messages; on error focus the first invalid field (or the form alert).
- Masks format while typing (`formatMobilePhone`, `formatPostalCode`); mark optional fields with `optional`.
- Server Actions start with `requireSession()` and return `{ fieldErrors, formError }`; call `redirect()` outside `try`/`catch`.

## Layout

```
src/
  app/               routes only: page.tsx (login), (app)/ (authenticated pages), api/ (session, images, health)
  features/<domain>/ one folder per domain, everything about it together:
                       components/        UI of the domain
                       actions.ts         server actions (validate, call the service, translate errors to pt-BR)
                       model.ts, validation.ts, …  drafts, limits and rules shared by client and server
                       types.ts           DTOs returned by the services
                       mappers.ts         DTO → draft/options for the forms
                       server/service.ts  business rules and queries (server-only)
                     account (profile, roles, guards, unregister), auth (login, session refresh), enrollments (invites,
                     students), subjects, exercises, images, plans, attempts (answers, reviews, practice), packages,
                     mock-exams, learning-paths, skills, tour, acting-as (development only)
  components/        shared UI: ui/ (MUI wrappers), app/ (shell, nav, page header, editor footer), brand/
  lib/               small helpers for client and server: routes, dates (time zone), people, text, url, draft-keys
  server/            infrastructure: db/ (schema, versioned, unit-of-work, migrate), auth/, env, errors, input, log,
                     service, storage
  instrumentation.ts migrations on startup
  proxy.ts           optimistic redirects
drizzle/             SQL migrations (generated)
tests/               setup, stubs and db/ (integration tests)
docker/              Postgres init for docker-compose.yml
```

## Commands

```bash
docker compose up -d db
cp .env.example .env.local
pnpm install
pnpm dev                 # migrates the database, then serves http://localhost:3000
pnpm test                # needs the db container
pnpm lint && pnpm typecheck
pnpm build
pnpm db:generate --name <what>
```
