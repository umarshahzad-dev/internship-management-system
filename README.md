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

The backend is a modular monolith using clean-architecture boundaries. Controllers translate HTTP requests into application use-case inputs. Use cases contain business rules and depend on ports in `application/ports`; PostgreSQL, MinIO, SMTP, Typst, and clock/token services are infrastructure adapters. Domain entities and value objects are framework-independent. See [docs/architecture.md](docs/architecture.md).

## Getting started

### Prerequisites

- Docker Desktop with Docker Compose v2.
- Git.

### Quick start

```bash
git clone <repository-url>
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

Run checks in the containers:

```bash
docker compose exec backend npm run build
docker compose exec backend npm test
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
docker compose exec frontend npm test -- --run
```

The current repository test suites contain 115 backend tests across 35 files and 88 frontend tests across 27 files (counts can change as coverage grows). In development, the Compose mounts enable Vite/Nest watch mode. TypeORM synchronization is enabled outside production; production deployments should run reviewed migrations explicitly. Set `SEED=true` only for a disposable/demo database.

## Environment variables

Copy the three example files and replace `change-me` values for any non-local deployment.

| File | Key variables |
| --- | --- |
| `.env` | `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`, `COMPOSE_PROJECT_NAME` |
| `backend/.env` | database, `JWT_SECRET`, `FRONTEND_URL(S)`, MinIO, SMTP, seeding, upload, and test API settings |
| `frontend/.env` | `VITE_API_URL`, optional `VITE_PUBLIC_API_URL` |

The complete key list is documented in each `.env.example` file.

## Document engine

Application letters, logbooks, mandatory letters, and personnel forms are rendered by Typst templates in `backend/templates`. Generated PDFs can include university branding, employer-signature timestamps, and QR codes that point to masked public verification endpoints. Templates and uploads are stored through the file-storage port so the adapter can be changed without changing use-case rules.

## Security highlights

- Argon2 password hashing and session-bound HTTP-only cookies for browser authentication.
- Short-lived JWT/refresh-token support for API clients, revocation, idle/absolute session limits, and login throttling.
- CSRF tokens on state-changing browser requests, global DTO whitelisting, upload validation, and Helmet headers.
- Server-side RBAC and department scoping; frontend navigation mirrors the same capability map.
- Audit records for critical mutations and an outbox for reliable notification delivery.
- Public verification and employer-token responses expose only the minimum masked information needed for verification.

## License and usage

This repository is provided for KTÜN educational/institutional demonstration and evaluation. Confirm university ownership, branding, data-protection, and deployment approvals before production use. Add an approved license file before redistributing outside the institution.
