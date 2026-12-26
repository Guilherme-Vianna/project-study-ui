@AGENTS.md

# CLAUDE.md

## Rules for the AI

- Keep this file accurate: update it in the same change that alters structure, stack, commands, conventions or design rules.
- Code, identifiers, docs and commit messages are in English. User-facing copy is in Brazilian Portuguese (pt-BR).
- No comments in code unless the reason is not obvious from the code itself.
- Every new environment variable goes into `.env.example`.
- Next.js 16 differs from older versions (Proxy instead of Middleware, Cache Components): read `node_modules/next/dist/docs/` before using an API.

## Project

Full-stack Next.js app: teachers create study plans, students follow them. There is no separate API; the old FastAPI
backend (`project-study-api`) was ported to `src/features/*/server` and keeps the same Postgres schema.

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4 (tokens in `src/app/globals.css` `@theme`)
- PostgreSQL via Drizzle ORM + `pg`; Zod validates every service input; Firebase Admin writes the role claim.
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
   re-verify via `loadCurrentAccount()` or the guards in `features/account/server/guards.ts`.
6. The role comes from the database (a row in `teachers` or `students`). Registration also writes the Firebase claim
   `role`, under an advisory lock, and undoes one side when the other fails (`writeWithClaims`).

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
  Proxy, which skips migrations on Vercel. A database
  created by the old API is adopted: the baseline is recorded as applied, only from Alembic revision `2c0f09dc408f`.
- AI question generation was removed for now. Databases from the old API still have `question_bank_items` (+ history) and
  the LangGraph checkpoint tables; they are not in the schema and must not be dropped.

## Tests

- **At most 100 tests in total**, and the suite must stay fast (about 10 s). To add one, merge or replace another.
- `tests/db` (50): services against real Postgres, called as a user with `as(user, () => …)`. Each test registers its own
  accounts, so nothing is truncated and files run in parallel. Firebase and storage are in-memory (`tests/db/world.ts`).
- `src/**/*.test.ts` (node) and `src/**/*.test.tsx` (jsdom), next to the code: pure rules, action messages, key flows.

## Onboarding and profiles

- `/inicio` sends users without a role to `/cadastro` (choose teacher or student; one role per account).
- `/cadastro/professor` and `/cadastro/aluno` → `registerProfile` via `RoleSignup`; `/perfil` shows the
  profile, `/perfil/editar` → `updateMyProfile`. Teacher and student share every profile field, so all profile code
  is role-generic (`features/account/`).
- Service rules mirrored in `fields.ts`: names ≤ 100/150 chars, birth date 1900..today, CEP 8 digits, BR mobile
  `DDD + 9 + 8 digits` (sent as digits; stored as E.164). UI requires first and last name; the rest is optional.
- Saved fields can't be cleared (`locked`); empty fields are omitted from payloads.
- `already_registered` → home; `other_role` → explain one role per account; 422 `issues[].path` → field errors.
- CEP shows the address from ViaCEP (browser fetch, non-blocking). Success → `/inicio?bem-vindo=<role>` or `/perfil?salvo=1`.
- Pass `today` from the server to client components; never call `new Date()` while rendering a client component.
- `loadCurrentAccount` is wrapped in React `cache()`, so header and page share one account query per request.

## Invites and students

- Teacher `/alunos` ("Seus alunos", never "turma"): student list (filtered client-side: accent-insensitive name/phone search,
  "Perfil incompleto" filter, A–Z/Z–A sort) + invite panel (validity 7/30 days or none, copy/share, revoke).
- Invite links are `<origin>/convite/<token>` (`features/enrollments/links.ts`).
- `/convite/[token]`: preview (404 not found, 410 expired/revoked) → student accepts; no role → `/cadastro/aluno?convite=`
  and back after signup; teacher → explanation. Logged-out visitors go to `/?next=…` and return after login (`safeNextPath`).
- "Remover" ends the enrollment (`removeStudent`), never deletes the account. Destructive actions
  always go through `ConfirmDialog` (native `<dialog>`), and mutations call `refresh()` from `next/cache`.
- Student home shows the active plan's week and their teachers; teacher home summarizes the class and pending reviews.

## Subjects

- Teacher `/assuntos`: subjects are study topics (Trigonometria, Inglês…). Cards with search (name/description),
  A–Z / recent sort, create/edit in a `Modal` form, delete via `ConfirmDialog`. Empty state offers suggestion chips;
  "no results" offers to create the searched name.
- Rules: name 1–100 chars, unique per teacher ignoring case (checked client-side too, 409 → name field error);
  description ≤ 2000 (empty → null). Delete 409 = subject used by a study plan.
- Teacher home shows overview cards (students, subjects); new teacher features add a card and a `MainNav` item.

## Exercises

- Teacher `/exercicios` (list: search title/statement, type chips, subject select incl. "Sem assunto", recent/A–Z),
  `/exercicios/novo` and `/exercicios/[id]` (full-page `ExerciseEditor`, sticky save bar, discard confirmation and
  `beforeunload` guard when dirty). Draft model, payload mapping and validation live in `features/exercises/`.
- An exercise has a title, an optional shared statement ("Enunciado geral"), images, subjects, skills, estimate and
  1–50 ordered questions (`QuestionEditor` per question: own type, statement, options or expected answer; move/remove,
  "Questão de múltipla escolha" / "Questão aberta" add buttons). Lists show `ExerciseKindBadge` (type, or "Misto", +
  question count); the type filter matches exercises having a question of that type (`questionTypes`).
- Limits (UI and Zod share the constants): title ≤ 200, texts ≤ 10000, hours 0 < h ≤ 168 (typed as "0,5"), ≤ 20 subjects, ≤ 20 skills
  (`SkillPicker` grouped by skill group), ≤ 20 images; multiple choice = 2–10 options, each with text or
  image, ≥ 1 correct, no expected answer; open answer = no options. Saving replaces the whole exercise, matching questions and options by position to keep their ids. Delete 409 =
  students already answered it. Cards show subject and skill chips.
- Images: browser → `POST /api/images` → `features/images/server/service.ts` (type detected from the bytes); referenced by id with placement `statement` | `attachment` or on an option.
  Images uploaded in the editor and then removed/discarded are deleted best-effort (`DELETE /api/images/[id]`).
  Render with `next/image` `unoptimized` (`ImageThumb`); `url` is null while there is no storage provider.
- Uploads are off unless `NEXT_PUBLIC_IMAGE_UPLOADS=true` (`IMAGE_UPLOADS_ENABLED`): the editors hide every upload
  control (existing images can still be removed) and `POST /api/images` answers 503.


## Study plans

- A plan is only subjects with weekly hours (+ optional weekdays). Students see every teacher exercise sharing any plan
  subject, computed live (`exercisesInPlan` mirrors it in the UI). No exercise list or allocated hours anymore.
- Teacher `/planos` (cards: weekly goal, subjects, available exercises, active students), `/planos/novo`,
  `/planos/[id]` (assign, per-student progress, end assignment, delete only if never assigned: 409 → edit instead),
  `/planos/[id]/editar`. Draft/payload/validation in `features/plans/`; edits affect every assigned student.
- `PlanEditor` shows which exercises join through the chosen subjects; "Novo assunto" opens `SubjectFormDialog`,
  "Criar exercício" opens `ExerciseEditor` in `embedded` mode (`saveExerciseAction(..., { stay: true })`).
- Limits (UI and Zod share the constants): title ≤ 200, description ≤ 5000, ≤ 50 subjects, weekly 0 < h ≤ 168, sum ≤ 168.
- Assigning: "Atribuir plano" modal with searchable multi-select; students on another plan are disabled; 409 explains.
- Progress (`PlanProgress`, weeks start Monday, `?semana=YYYY-MM-DD` on `/meu-plano`): week hours, per-subject goals,
  exercises attempted/available, attempts, pending reviews (links to `/correcoes`), approved.

## Attempts and reviews

- Student `/meu-plano` (plan + progress, 404 = no plan), `/praticar` (plan exercises: search, subject, type, to-do/done)
  and `/praticar/[id]` (`ExercisePractice`: statement, skills, `AttemptForm`, own history with review badge and feedback).
- `AttemptForm` answers every question at once (`answers[{questionId, …}]`). Open-only exercises: unlimited attempts.
  Any multiple choice question: once (`locked`, 409); afterwards `AttemptAnswers` shows each answer with correct options.
  `spentHours` is prefilled with the estimate, required without one.
- Teacher `/correcoes`: inbox filtered by URL (`status=pendentes|aprovadas|rejeitadas|todas`, `aluno`, `exercicio`,
  `pacote`, `pagina`; build links with `reviewsHref`). `/correcoes/[id]`: `AttemptAnswers` per question with expected
  answers, `ReviewForm` (feedback ≤ 20000,
  Aprovar / Rejeitar / back to pending), link to the next pending one.

## Exercise packages

- A package groups ordered exercises (e.g. "Pacote de Nivelamento"); students never see it until the teacher releases
  it to them. Teacher `/pacotes` (cards: exercise count, release status), `/pacotes/novo` and `/pacotes/[id]/editar`
  (`PackageEditor`: name ≤ 200, description ≤ 5000, 1–100 exercises picked by search and reordered), `/pacotes/[id]`
  (exercises, link to its answers in `/correcoes?pacote=`, `PackageReleasePanel`: "Liberar para alunos" modal with
  searchable multi-select of enrolled students, "Bloquear" per student via `ConfirmDialog`; delete 409 once answered).
- Student `/meus-pacotes` (released packages with progress), `/meus-pacotes/[id]` (`PracticeList` with `basePath`) and
  `/meus-pacotes/[id]/[exerciseId]` (`ExercisePractice` with `packageId`; attempts go to the package endpoints).

## Skills

- Teacher `/habilidades` (group cards), `/habilidades/novo`, `/habilidades/[id]` (`SkillGroupEditor`: name,
  description, ordered levels 1–20 lowest first, ≤ 100 skills; names ≤ 100, unique ignoring case). Saving keeps item
  `id`s; omitted items are deleted. 409 = removed level/skill in use or duplicate name.
- Teacher `/alunos/[id]`: `StudentSkillsPanel` (level per skill, notes ≤ 10000, remove, evolution from the history table via
  `loadSkillHistoryAction`), current plan progress, latest attempts. Student `/minhas-habilidades` is read-only.

## App shell

- Nav: teacher Início, Alunos, Planos, Correções, Exercícios, Pacotes, Habilidades, Assuntos; student Início, Meu plano,
  Exercícios (`/praticar`), Pacotes (`/meus-pacotes`), Habilidades (`/minhas-habilidades`). Role pages use `requireTeacherAccount`/`requireStudentAccount`.
- Authenticated pages: full-width sticky header (logo + role `MainNav` left, `AccountMenu` right; below `md` the nav
  drops to a scrollable second row: avatar initials, name, role;
  menu with "Meu perfil" and "Sair"), content in `max-w-7xl`, left-aligned. Never center the whole app in a narrow column.
- First-run tour (`ProductTour`, mounted next to `MainNav`): starts once on `/inicio` per account (seen flag in
  `localStorage`, `features/tour/steps.ts`), spotlights nav items via `data-tour` attributes, Escape/"Pular tour" skips.
  Replay via "Ver tour do sistema" in `AccountMenu`. New nav items get a step in `TOUR_STEPS`.
- Every page starts with `PageHeader` (optional back link, eyebrow, `h1`, description, actions on the right).
- Forms stay at `max-w-2xl` inside a `rounded-3xl` card; lists and dashboards may use the full width.
- Menus follow the ARIA menu pattern: `aria-haspopup`/`aria-expanded`, arrow keys, Escape returns focus, click outside closes.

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
                     skills, tour
  components/        shared UI: ui/ (reuse before creating new ones), app/ (shell: header, nav, page header), brand/
  lib/               small helpers for client and server: routes, dates (time zone), people, text, draft-keys
  server/            infrastructure: db/ (schema, versioned, unit-of-work, migrate), auth/, env, errors, input, log,
                     service, storage
  instrumentation.ts migrations on startup
  proxy.ts           optimistic redirects
drizzle/             SQL migrations (generated)
tests/               setup, stubs and db/ (integration tests)
docker/              Postgres init for docker-compose.yml
```

## Design system

Palette (60-30-10): 60% backgrounds, 30% text/structure, 10% action colors. Use the Tailwind tokens, never raw hex.

| Token | Hex | Use |
| --- | --- | --- |
| `primary` | #2563EB | Main actions, highlighted buttons, progress (`primary-hover` #1D4ED8, `primary-soft` #DBEAFE) |
| `success` | #10B981 | Completed tasks, correct answers, streaks. Fills only; text uses `success-strong` #047857 |
| `accent` | #F59E0B | Warnings, pomodoro/timer, pending reviews. Fills only; text uses `accent-strong` #B45309 |
| `canvas` | #F8FAFC | App background |
| `surface` | #FFFFFF | Cards, flashcards, modals, inputs |
| `ink` | #0F172A | Headings and long reading |
| `muted` | #64748B | Metadata, dates, placeholders, captions |
| `border` / `border-strong` | #E2E8F0 / #94A3B8 | Dividers / input borders |
| `danger` | #DC2626 | Errors only (`danger-soft` #FEF2F2 background) |

- Shapes: pill buttons and inputs (`rounded-full`, `h-12`), cards `rounded-3xl`, alerts `rounded-2xl`.
- Typography: Geist; one `h1` per page; headings `font-semibold tracking-tight`; body text `text-base`.
- One primary button per view; secondary actions use `variant="secondary"` or `variant="link"`. `Button` is
  full-width for primary/danger unless `block={false}`; never override width with conflicting classes.
- Light theme only for now. Layout must work at 375px with a 16px gutter (`px-4`) and no horizontal scroll.
- Decorative visuals are `aria-hidden` and hidden on small screens when they push the task below the fold.

## Usability rules (Nielsen's 10 heuristics)

1. Visibility of status: every async action shows a spinner and a verb label ("Entrando…"); disable the control meanwhile.
2. Match the real world: plain pt-BR, the user's words (plano, matéria, exercício), no error codes or jargon.
3. Control and freedom: always offer a way back (switch sign in / sign up, sign out, "tente de novo"); closing a popup is not an error.
4. Consistency: reuse `components/ui` primitives and tokens; same wording for the same action everywhere.
5. Error prevention: right `type`, `autoComplete`, `inputMode`; validate before sending; show requirements up front (hints).
6. Recognition over recall: visible labels above inputs (placeholders are examples, never labels); show/hide password.
7. Flexibility: keyboard works end to end (Enter submits, visible `focus-visible` outline), restore sessions automatically.
8. Minimalist design: only what the task needs; no links to pages that do not exist yet.
9. Recover from errors: say what happened and how to fix it, next to the field (`aria-invalid` + `aria-describedby`), keep typed values, focus the first invalid field. Auth errors never reveal whether an email exists.
10. Help: short contextual hints and recovery paths (e.g. "Esqueceu a senha?") instead of separate docs.

Accessibility baseline: WCAG AA contrast, `role="alert"` for errors and `role="status"` for progress, touch targets ≥ 40px,
`lang="pt-BR"`, respects `prefers-reduced-motion`.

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

`.github/workflows/ci.yml` runs tests + lint + types and the build in parallel. Deployment: `docs/deployment.md`.
