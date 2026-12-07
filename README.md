# KTÜN IMAS

**KTÜN Internship Management and Automation System (IMAS)** is an institutional web portal for managing the end-to-end university internship lifecycle—from student applications and document verification through SGK insurance processing, daily logbook tracking, employer evaluation, grading, and QR-verified PDF generation.

## User Roles

- **Student:** Maintains profile details, creates and submits internship applications, uploads required documents, records daily logbook entries, and tracks outcomes.
- **Academic / Internship Commission:** Reviews department-scoped applications and documents, requests revisions, evaluates logbooks, and records final grades.
- **Administrative Staff:** Processes department-scoped SGK declarations, uploads insurance evidence, and advances insurance status.
- **Administrator:** Manages users, departments, companies, academic calendars, holidays, announcements, system configuration, and aggregate reports.
- **Employer:** Approves applications and submits student evaluations via short-lived public links without requiring a portal account.

## Key Features

- **Lifecycle State Machine:** Department-scoped internship workflow covering draft, commission review, revision requests, SGK processing, ongoing tracking, evaluation, and completion.
- **Document & Logbook Management:** Required-document checklists, versioned file uploads, and business-day-validated daily logbooks.
- **PDF & QR Verification:** Typst-rendered official forms and letters with university branding, employer-signature timestamps, and QR codes pointing to public verification endpoints.
- **Administrative Reporting:** Current-term KPIs, department and status breakdowns, and Excel/CSV exports.
- **Transactional Notifications & Auditing:** Audit trail for critical mutations and a transactional outbox for email delivery.

## Tech Stack

- **Backend:** NestJS 12, TypeScript, TypeORM, PostgreSQL 16, Argon2, `class-validator`, ExcelJS, Vitest
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Vitest
- **Infrastructure:** Docker Compose, MinIO (S3-compatible object storage), Mailpit (local SMTP sink), Typst (PDF compiler)

## Architecture

The backend is structured as a **Modular Monolith** following **Hexagonal Architecture** principles, with dependency boundaries enforced automatically by AST tests (`backend/src/architecture/dependency-boundaries.spec.ts` and `frontend/src/architecture/dependency-boundaries.test.ts`):

- **Domain (`backend/src/domain/`):** Framework-independent entities, enums, policies, exceptions, and value objects.
- **Application (`backend/src/application/`):** Canonical use cases and abstract port interfaces (`IUnitOfWork`, `IFileStorage`, `IEmailTransport`, etc.).
- **Modules (`backend/src/modules/`):** NestJS feature modules and HTTP controllers translating requests into use cases.
- **Infrastructure (`backend/src/infrastructure/`):** TypeORM repositories, MinIO/local storage adapters, SMTP/outbox workers, and the Typst PDF compiler.

For full architectural details, see [docs/architecture.md](docs/architecture.md).

## Quick Start (Local Development)

### Prerequisites

- Docker Desktop with Docker Compose v2
- Git

### Setup & Run

```bash
git clone https://github.com/umarshahzad-dev/internship-management-system.git
cd internship-management-system
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up -d --build
```

When `SEED=true` and `NODE_ENV` is not `production`, the backend seeds demo departments, users, companies, calendars, holidays, and sample internships on startup. Wait until `Demo data seeding completed successfully.` appears in the backend logs.

### Local Service URLs

| Service | URL |
| --- | --- |
| Frontend Portal | http://localhost:5183 |
| Backend API | http://localhost:3010/api/v1 |
| Health Check | http://localhost:3010/api/v1/health |
| Mailpit Web UI | http://localhost:8035 |
| MinIO Console | http://localhost:9011 |

### Demo Credentials

All seeded demo accounts use the password `Test1234` (for local development and demo use only):

| Role | Email |
| --- | --- |
| Administrator | `admin@example.com` |
| Administrative Staff (Computer Eng.) | `admin_staff@example.com` |
| Administrative Staff (Software Eng.) | `admin_staff.se@example.com` |
| Academic (Computer Eng.) | `academic@example.com` |
| Student (completed history) | `student@example.com` |
| Student (ongoing internship) | `student.c2@example.com` |

See [docs/demo-workflow.md](docs/demo-workflow.md) for a guided end-to-end walkthrough.

## Project Structure

```text
backend/
  src/domain/               Framework-independent entities, policies, and value objects
  src/application/          Use cases and abstract port interfaces
  src/modules/              NestJS feature modules and HTTP controllers
  src/infrastructure/       TypeORM, MinIO, SMTP/outbox, Typst PDF compiler, and adapters
  src/architecture/         AST dependency-boundary tests
  src/seed/                 Idempotent development/demo data seeder
  templates/                Typst PDF templates and branding assets
frontend/
  src/features/             Role- and domain-oriented pages, hooks, and API clients
  src/components/           Shared UI and feedback components
  src/layout/               Public and authenticated application shells
  src/routes/               Routes, guards, and centralized capability map
  src/architecture/         AST dependency-boundary tests
docs/
  architecture.md           System architecture and dependency rules
  demo-workflow.md          End-to-end demo walkthrough
  production-operations.md  Production deployment and operations guide
docker-compose.yml          Local development stack (PostgreSQL, MinIO, Mailpit, backend, frontend)
docker-compose.prod.yml     Production stack (PostgreSQL, MinIO, backend, frontend)
.env.example                Root environment template for local development
.env.production.example     Environment template for production deployment
```

## Security Overview

- **Authentication & Sessions:** Fail-closed global `AuthGuard` requiring explicit `@Public()` opt-in on public routes, Argon2 password hashing, session-bound HTTP-only cookies, short-lived JWT access tokens, and rotating refresh tokens.
- **CSRF & Transport Hardening:** `CsrfGuard` protection for cookie-authenticated sessions, Helmet security headers, and rate throttling.
- **Authorization:** Server-side role-based access control (RBAC) and department-level scoping, mirrored in frontend route guards.
- **Input & File Validation:** Global DTO whitelisting (`forbidNonWhitelisted`) and magic-byte validation on uploaded files.
- **Data Protection:** Masked student projections on public verification and employer-token endpoints, plus audit logging for critical state changes.

## Running Tests & Checks

Run the checks inside `backend/` or `frontend/`:

```bash
# Backend static checks & DB-free unit suite (includes AST architecture boundary tests)
cd backend
npm run lint
npx tsc -p tsconfig.build.json --noEmit
npm run build
npm run test:unit

# Backend database/API integration suite (requires a PostgreSQL test instance)
npm run test:integration
```

```bash
# Frontend static checks, build & unit suite (includes AST architecture boundary tests)
cd frontend
npm run lint
npm run build
npm test
```

## Environment & Production Deployment

- **Local Development:** Configured via `.env`, `backend/.env`, and `frontend/.env` (copied from their respective `.env.example` templates).
- **Production:** Use `.env.production.example` as the template for `.env.production` with `docker-compose.prod.yml`. Production deployments disable seeding (`SEED=false`), enforce strict environment validation, and apply schema changes explicitly via `npm run migration:run`.

For full deployment, migration, backup, and monitoring instructions, see [docs/production-operations.md](docs/production-operations.md).

## License & Institutional Usage

This repository is developed for KTÜN institutional and educational use. Confirm university ownership, branding, data-protection, and deployment approvals before operating in a production environment, and add an approved license file prior to external redistribution.
