# IMAS Production Operations Runbook

## 1. Required Environment Variables

Copy `.env.production.example` to `.env.production` (ignored by `.gitignore` so secrets are never committed) and set strong, unique values before starting:

- `NODE_ENV=production`
- `PORT=3000`, `TRUST_PROXY=1` (adjust hop count/CIDR for your reverse proxy)
- `FRONTEND_URL`, `FRONTEND_URLS` (comma-separated allowed CORS origins; no localhost fallback in production)
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (non-default strong password)
- `STORAGE_DRIVER=minio`, `MINIO_ENDPOINT`, `MINIO_PORT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_USE_SSL`, `MINIO_BUCKET`, optional `MINIO_TIMEOUT_MS` (default `10000`)
- `JWT_SECRET` (at least 32 random characters; startup fails if missing or placeholder)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (or `MAIL_FROM`), optional `SMTP_IGNORE_TLS` (forced `false` in `NODE_ENV=production`), `SMTP_CONNECTION_TIMEOUT_MS`, `SMTP_GREETING_TIMEOUT_MS`, `SMTP_SOCKET_TIMEOUT_MS`
- `SEED=false`, `SEED_ADMIN=false` (demo seeding is disabled in `NODE_ENV=production`)

Pinned container build artifacts:
- Backend Docker images (`backend/Dockerfile`, `backend/Dockerfile.prod`) pin Typst `v0.15.1` with `amd64`/`arm64` architecture detection and SHA-256 verification.
- MinIO is pinned to `minio/minio:RELEASE.2025-10-15T17-29-55Z` in `docker-compose.yml` and `docker-compose.prod.yml`.

## 2. Database Migration Procedure

Run migrations before starting or upgrading the backend:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm backend npm run migration:run
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm backend npm run migration:show
```

- Fresh empty databases run `BaselineSchema1759999999000` followed by `1760000000000`–`1760000000010`.
- Existing legacy schemas skip baseline table creation and apply only pending migrations.

## 3. Startup and Shutdown Procedures

```bash
# Build and start all services
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build

# Graceful shutdown (preserves named volumes pgdata_prod and miniodata_prod)
docker compose -f docker-compose.prod.yml --env-file .env.production down
```

- Graceful shutdown hooks are enabled in `backend/src/main.ts` (`app.enableShutdownHooks()`), allowing NestJS to drain HTTP connections and close TypeORM/PostgreSQL connections cleanly on `SIGTERM`/`SIGINT`.

## 4. Health and Readiness Checks

- Liveness: `GET /api/v1/health` -> `200 {"status":"ok"}`
- Readiness: `GET /api/v1/ready` -> `200 {"status":"ok","checks":{"database":"ok","storage":"ok"}}` (returns `503` if DB or storage is unreachable)
- DB health: `GET /api/v1/db-health`
- Frontend: `GET /` on port `${FRONTEND_PORT:-8080}` -> `200`

## 5. Database Backup and Restore

```bash
# Logical backup (custom format, compressed)
docker compose -f docker-compose.prod.yml --env-file .env.production exec -T db \
  pg_dump -U "$DB_USER" -d "$DB_NAME" -Fc > "imas_backup_$(date +%Y%m%d_%H%M%S).dump"

# Restore into a target database
docker compose -f docker-compose.prod.yml --env-file .env.production exec -T db \
  pg_restore -U "$DB_USER" -d "$DB_NAME" --clean --if-exists < imas_backup.dump
```

## 6. File Storage (MinIO) Backup and Recovery

- Object data is persisted in the `miniodata_prod` volume.
- Mirror bucket to off-host backup storage using MinIO Client (`mc mirror`), or snapshot `miniodata_prod` consistently with database backups so `application_documents`, `daily_logs`, `sgk_tracking`, `employer_evaluations`, and `users.profile_photo_path` references stay synchronized.

## 7. Basic Incident Diagnosis

- **Startup failure (`JWT_SECRET` / `DB_PASSWORD` / `FRONTEND_URLS` error)**: Check `.env.production` for missing or placeholder secrets.
- **503 on `/api/v1/ready`**: Inspect `docker compose -f docker-compose.prod.yml logs backend db minio` to verify PostgreSQL and MinIO connectivity.
- **502 on PDF generation**: Confirm `typst --version` works inside the `backend` container (pinned to `v0.15.1`) and templates exist under `/app/templates`.
- **503 `MAINTENANCE_MODE`**: Check `system_configs` key `MAINTENANCE_MODE`; admins can toggle it via `/api/v1/system-configs/MAINTENANCE_MODE` (cache invalidation runs automatically on update).

## 8. Single-Instance Scope & Deferred Enterprise Scaling

The current production deployment (`docker-compose.prod.yml`) targets a single backend instance with process-local caching (`MAINTENANCE_MODE`, system-config resolution) and in-memory request throttling. Before scaling horizontally across multiple backend replicas or integrating university identity systems, implement the deferred roadmap items tracked in `docs/architecture.md`:
- Redis-backed shared `ICacheService` and distributed `ThrottlerStorage`.
- University OIDC / SAML / LDAP identity provider (`IIdentityProvider`).
- Multi-node database/object-storage high availability and automated off-host backup verification.
