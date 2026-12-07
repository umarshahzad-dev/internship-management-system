# KTÜN IMAS

KTÜN Internship Management and Automation System (IMAS) is an internal university portal for managing the complete internship lifecycle—from a student's application and document submission through SGK processing, daily logbook review, employer evaluation, grading, and QR-based verification.

## Roles

- **Student (Öğrenci):** maintains profile, creates and submits applications, uploads documents, records daily logs, and views outcomes.
- **Academic / Internship Commission (Akademisyen):** reviews department applications and documents, requests revisions, evaluates logbooks, and records grades.
- **Administrative Staff (İdari Personel):** processes department-scoped SGK declarations, uploads evidence, and advances insurance status.
- **Administrator (Yönetici):** manages users, departments, companies, calendars, holidays, announcements, system configuration, and aggregate reports.
- **Employer:** uses short-lived public tokens to approve an application and submit an evaluation.

## Key features

- Department-scoped internship workflow with an explicit status state machine.
- Required-document checklist, versioned uploads, daily logbook, SGK tracking, evaluations, and final grades.
- Admin command-centre dashboard with current-term KPIs, department/status breakdowns, historical exports, and Excel reports.
- Role-safe company directory and public employer approval/evaluation links.
- Typst-generated PDF documents with QR verification and digital employer-signature timestamps.
- HTTP-only browser sessions, CSRF protection, Argon2 password hashing, RBAC, audit logging, and notification outbox processing.

## Technology stack

- **Backend:** NestJS, TypeScript, TypeORM, PostgreSQL, class-validator, Vitest.
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Vitest.
- **Infrastructure:** Docker Compose, MinIO-compatible object storage, Mailpit SMTP sink, Typst PDF compiler.

## Architecture overview

The backend is a modular monolith using hexagonal / clean-architecture boundaries enforced by automated AST dependency tests (`backend/src/architecture/dependency-boundaries.spec.ts` and `frontend/src/architecture/dependency-boundaries.test.ts`). Controllers translate HTTP requests into canonical application use cases in `application/use-cases/`; academic and student portal services delegate write workflows to those use cases while keeping read-only query/export facades thin. Use cases own all business rules and depend only on abstract ports in `application/ports/` (including `IUnitOfWork` for atomic PostgreSQL transactions with `pessimistic_write` locking and `IEmailTransport` for outbox delivery). Cross-cutting infrastructure adapters (`IDateProvider`, `IConfigProvider`, `IApplicationLogger`, `IPdfCompiler`) are provided globally by `PlatformModule`. Domain entities, policies, exceptions (`domain/exceptions/domain.exception.ts`), and value objects are strictly framework-independent. See [docs/architecture.md](docs/architecture.md).

## Getting started

### Prerequisites

- Docker Desktop with Docker Compose v2.
- Git.

### Quick start

```bash
git clone https://github.com/umarshahzad-dev/internship-management-system.git
cd internship-management-system
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up -d --build
```

The development seed runs only when `SEED=true` and `NODE_ENV` is not `production`. Watch the backend logs until `Demo data seeding completed successfully` appears.

### Access URLs

| Service | URL |
| --- | --- |
| Frontend portal | http://localhost:5183 |
| Backend API | http://localhost:3010/api/v1 |
| Health check | http://localhost:3010/api/v1/health |
| Mailpit | http://localhost:8035 |
| MinIO console | http://localhost:9011 |

### Demo credentials

All seeded demo users use the password `Test1234` (development/demo only).

| Role | Email |
| --- | --- |
| Administrator | `admin@example.com` |
| Administrative staff (CS) | `admin_staff@example.com` |
| Administrative staff (SE) | `admin_staff.se@example.com` |
| Academic (CS) | `academic@example.com` |
| Student | `student@example.com` |
| Student (ongoing internship) | `student.c2@example.com` |

Never use these credentials outside a local demo environment.

## Project structure

```text
backend/
  src/domain/             framework-independent entities and value objects
  src/application/        use cases and dependency ports
  src/modules/            NestJS feature modules and HTTP controllers
  src/infrastructure/     TypeORM, MinIO, SMTP, Typst, workers, adapters
  templates/               production Typst templates and branding assets
frontend/
  src/features/           role and domain-oriented pages, hooks, and APIs
  src/components/         shared UI and feedback components
  src/layout/              public and authenticated shells
  src/routes/              routes, guards, and centralized permissions
docs/                      architecture and end-to-end demo workflow
docker-compose.yml         local PostgreSQL, MinIO, backend, frontend, Mailpit
```

## Testing and development workflow

Run checks locally or inside the containers:

```bash
# Backend static checks & DB-free unit suite (includes AST architecture boundaries)
cd backend
npm run lint
npx tsc -p tsconfig.build.json --noEmit
npm run build
npm run test:unit

# Backend database/API integration suite (requires isolated imas_test DB on port 15442)
npm run test:integration

# Frontend static checks, build & unit suite (includes AST architecture boundaries)
cd frontend
npx oxlint
npx tsc -p tsconfig.app.json --noEmit
npm run build
npm test
```

- `backend` separates DB-free unit tests (`npm run test:unit`, excluding `src/**/*.integration.spec.ts`) from live PostgreSQL/HTTP integration tests (`npm run test:integration`).
- In development, Docker Compose mounts enable Vite/Nest watch mode. TypeORM synchronization is enabled outside production; production deployments must run reviewed migrations explicitly (`npm run migration:run`). Set `SEED=true` only for a disposable/demo database.
- Running PDF generation outside Docker requires the `typst` CLI (`v0.15.1`) on `PATH`; inside Docker, `backend/Dockerfile` and `backend/Dockerfile.prod` install and SHA-256 verify Typst `v0.15.1` automatically.

## Environment variables

Copy the example files and replace `change-me` values for any non-local deployment. Root `.env` and `.env.production` are ignored by `.gitignore`.

| File | Key variables |
| --- | --- |
| `.env` | `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`, `COMPOSE_PROJECT_NAME` |
| `.env.production` | Copy from `.env.production.example` for `docker-compose.prod.yml` (strict production validation for `JWT_SECRET`, `DB_PASSWORD`, `FRONTEND_URLS`, SMTP, MinIO) |
| `backend/.env` | database, `JWT_SECRET`, `FRONTEND_URL(S)`, `STORAGE_DRIVER` (`local` or `minio`), MinIO, SMTP, seeding, upload, and test API settings |
| `frontend/.env` | `VITE_API_URL`, optional `VITE_PUBLIC_API_URL` (note: in `docker-compose.yml` these are also passed via environment; in `docker-compose.prod.yml` they are baked at build time via `args`) |

The complete key list is documented in each `.env.example` / `.env.production.example` file.

## Document engine

Application letters, logbooks, mandatory letters, and personnel forms are rendered by Typst (`v0.15.1`) templates in `backend/templates` via `IPdfCompiler` (provided globally by `PlatformModule`). Generated PDFs can include university branding, employer-signature timestamps, and QR codes that point to masked public verification endpoints. Templates and uploads are stored through `IFileStorage` (`StorageModule` with unified `resolveStorageDriver()` defaulting to `local`).

## Security highlights

- Fail-closed global `AuthGuard` (`APP_GUARD`) requiring explicit `@Public()` on unauthenticated routes.
- Argon2 password hashing, session-bound HTTP-only cookies, short-lived JWT/refresh tokens with transactional `pessimistic_write` rotation, token reuse detection revoking active sessions, and password-change session revocation.
- `CsrfGuard` skips CSRF only when `AuthGuard` verified a Bearer token (`request.authMethod === 'bearer'`), blocking cookie + dummy-Bearer bypasses.
- Global DTO whitelisting (`forbidNonWhitelisted`), magic-byte upload validation, Helmet headers, and graceful shutdown hooks (`app.enableShutdownHooks()`).
- Server-side RBAC and department scoping; frontend navigation mirrors the same capability map.
- Audit records for critical mutations and a transactional outbox delivering emails via `IEmailTransport` with hardened SMTP TLS/auth/timeout configuration.
- Public verification and employer-token responses expose only masked projections (student name and student number are both masked).

## Deferred enterprise roadmap

Intentionally out of scope for the current single-instance release and documented in [docs/architecture.md](docs/architecture.md):
- Redis-backed distributed `ICacheService` and multi-replica `ThrottlerStorage`.
- University OIDC / SAML / LDAP identity provider (`IIdentityProvider` + nullable `password_hash`).
- Alternative RDBMS or PDF engine adapters beyond PostgreSQL and Typst.

## License and usage

This repository is provided for KTÜN educational/institutional demonstration and evaluation. Confirm university ownership, branding, data-protection, and deployment approvals before production use. Add an approved license file before redistributing outside the institution.
