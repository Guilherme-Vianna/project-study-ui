# project-study

Study plans, exercises and weekly progress for teachers and students. One full-stack Next.js 16 app: React 19, Tailwind CSS v4,
PostgreSQL with Drizzle ORM and Firebase Authentication.

## Getting started

Requires Node 22, pnpm 10 and Docker.

1. In the Firebase console, enable the **Google** and **Email/Password** sign-in providers and register a Web app.
   Check that `localhost` is under Authentication → Settings → Authorized domains.
2. Create a service account key (Project settings → Service accounts). The app uses it to write each user's role.
3. Configure and run:

   ```bash
   cp .env.example .env.local
   docker compose up -d db
   pnpm install
   pnpm dev
   ```

Open http://localhost:3000. Migrations are applied on startup.

## Environment

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL URL. Provider URLs (Neon) and `postgresql+asyncpg://` are accepted; remote hosts use verified TLS |
| `DB_POOL_SIZE` | Connections per instance (default 10) |
| `RUN_MIGRATIONS_ON_STARTUP` | Default `true` |
| `TEST_DATABASE_URL` | Database for `pnpm test` (default `app_test` on localhost) |
| `NEXT_PUBLIC_FIREBASE_*` | Firebase Web app config, read at build time |
| `FIREBASE_CREDENTIALS_BASE64` or `GOOGLE_APPLICATION_CREDENTIALS` | Service account: base64 of the JSON key, or its path. On Google Cloud the default account is used |
| `NEXT_PUBLIC_IMAGE_UPLOADS` | Keep `false`: there is no image storage provider yet (`src/server/storage.ts`), so uploads answer 503 (build time) |

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` / `pnpm build` / `pnpm start` | Development / production build / production server |
| `pnpm test` | The whole suite (at most 100 tests; needs Postgres) |
| `pnpm lint` / `pnpm typecheck` | ESLint / TypeScript |
| `pnpm db:generate` / `pnpm db:migrate` | Create a migration from the schema / apply pending ones |

Architecture and conventions: [CLAUDE.md](CLAUDE.md). Deployment and moving from the old API: [docs/deployment.md](docs/deployment.md).
