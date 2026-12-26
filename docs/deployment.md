# Deployment

The `Dockerfile` builds a standalone server that listens on `$PORT` (default 3000). It replaces both the old UI and
`project-study-api`.

`NEXT_PUBLIC_*` values are fixed at build time, so pass them as build arguments:

```bash
docker build -t project-study \
  --build-arg NEXT_PUBLIC_FIREBASE_API_KEY=... \
  --build-arg NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=... \
  --build-arg NEXT_PUBLIC_FIREBASE_PROJECT_ID=... \
  --build-arg NEXT_PUBLIC_FIREBASE_APP_ID=... .
```

At runtime set `DATABASE_URL`. No Firebase service account is needed. See the table in the README.

- Health checks: `GET /api/health` (process) and `GET /api/health/ready` (database).
- Pending migrations run before the server accepts requests; if one fails, the new revision does not become ready.

## Moving from project-study-api

1. Make sure the database is at the API's last Alembic revision (`2c0f09dc408f`); deploying its current `main` does that.
   The app refuses to start from an older one.
2. Back up the database.
3. Deploy this app with the same `DATABASE_URL`. On the first start it records the existing schema as its baseline and
   changes no table.
4. Check `/api/health/ready` and sign in. Until the first new migration, the old API can still run on the same database, so
   rolling back is only a matter of routing traffic back.
   Exception: the old API reads the role from a Firebase claim that this app does not write, so accounts registered here have
   no role there.
5. Turn the API service and its Redis off. `API_BASE_URL`, `INVITE_BASE_URL`, `CORS_ORIGINS`, `REDIS_URL`, `CACHE_*` and
   `LLM_*` are no longer used.
