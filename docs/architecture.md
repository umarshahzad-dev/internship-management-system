# IMAS architecture

## Layers and dependency direction

IMAS is a modular NestJS monolith following hexagonal (ports-and-adapters) architecture boundaries, enforced by AST tests in `backend/src/architecture/dependency-boundaries.spec.ts` and `frontend/src/architecture/dependency-boundaries.test.ts`:

```mermaid
flowchart LR
  HTTP[Controllers / guards / portal facades] --> UC[Application use cases]
  UC --> DOMAIN[Domain entities / policies / exceptions]
  UC --> PORTS[Ports: IUnitOfWork, repositories, storage, mail, PDF, platform]
  ADAPTERS[Infrastructure adapters & PlatformModule] -.implements.-> PORTS
  ADAPTERS --> DB[(PostgreSQL)]
  ADAPTERS --> OBJ[(MinIO / local storage)]
  ADAPTERS --> SMTP[(SMTP / Mailpit)]
  ADAPTERS --> TYPST[Typst v0.15.1 compiler]
```

- `domain/` contains entities, value objects, policies (`internship-transitions.ts`, `academic-score-calculator.ts`), and `DomainException` (`domain/exceptions/domain.exception.ts`) with **zero** NestJS, TypeORM, or outward-layer imports.
- `application/use-cases/` owns and executes all business logic directly. Multi-table transactional workflows coordinate through `IUnitOfWork` (`application/ports/unit-of-work.port.ts`) so business rules stay in the application layer while TypeORM transactions, `pessimistic_write` row locking, and constraint translation stay inside `TypeOrmUnitOfWork`.
- `application/ports/` defines abstract-class boundaries (`IUnitOfWork`, repositories, `IFileStorage`, `IEmailSender`, `IEmailTransport`, `IPdfCompiler`, `IDateProvider`, `IConfigProvider`, `IApplicationLogger`, token generation).
- `modules/` owns HTTP DTOs, controllers, guards, DI wiring (`*.module.ts`), and thin read-only query/export facades. Role-portal write workflows in `modules/academic/` and `modules/student/` delegate to canonical use cases in `application/use-cases/` (no duplicated write rules).
- `infrastructure/` implements ports with TypeORM/PostgreSQL, MinIO/local filesystem storage (`resolveStorageDriver()`), hardened SMTP (`IEmailTransport`), Typst (`v0.15.1`), and scheduled workers. Repeated cross-cutting adapters (`IDateProvider`, `IConfigProvider`, `IApplicationLogger`, `IPdfCompiler`) are centralized in `@Global() PlatformModule` (`infrastructure/platform/platform.module.ts`).
- `common/` contains framework filters, interceptors, middleware (`MaintenanceModeMiddleware`), and upload helpers that depend only on ports/contracts—never on concrete `infrastructure/` adapters or TypeORM entities.

AST architecture checks explicitly fail on:
- `domain/` importing outward layers or external frameworks;
- `application/` importing `infrastructure/`, `modules/`, NestJS, or TypeORM;
- `common/` importing `infrastructure/`, `typeorm`, or `@nestjs/typeorm`;
- `infrastructure/` importing `modules/`, `application/services/`, or `application/use-cases/`;
- `modules/` (excluding `*.module.ts` DI wiring) importing concrete `infrastructure/` classes or TypeORM.

## Internship state machine

Canonical transitions are defined in `backend/src/domain/policies/internship-transitions.ts` and enforced both in domain methods (`Internship.update()` and lifecycle methods) and inside transactional use cases:

```text
DRAFT ──► PENDING_COMMISSION ──► APPROVED_PENDING_SGK ──► ONGOING ──► PENDING_EVALUATION ──► EVALUATION ──► GRADED ──► COMPLETED
  │             │   ▲                                                      │  ▲                  │  │           │
  │             │   └──── REVISION_REQUESTED ◄─────────────────────────────┘  │                  │  │           └─► REJECTED
  │             │               │                                 (reopen) ◄──┴──────────────────┘  ├─► COMPLETED
  │             ├───────────────┼───────────────────────────────────────────────────────────────────┼─► REJECTED
  ▼             ▼               ▼                                                                   │
WITHDRAWN ◄─────┴───────────────┘  (also reachable from PENDING_EMPLOYER -> PENDING_COMMISSION / WITHDRAWN)
```

- **Allowed transitions (`ALLOWED_INTERNSHIP_TRANSITIONS`):**
  - `DRAFT` -> `PENDING_COMMISSION`, `WITHDRAWN`
  - `REVISION_REQUESTED` -> `DRAFT`, `PENDING_COMMISSION`, `WITHDRAWN`
  - `PENDING_EMPLOYER` -> `PENDING_COMMISSION`, `WITHDRAWN` (legacy/employer-approval branch)
  - `PENDING_COMMISSION` -> `APPROVED_PENDING_SGK`, `REVISION_REQUESTED`, `REJECTED`, `WITHDRAWN`
  - `APPROVED_PENDING_SGK` -> `ONGOING`
  - `ONGOING` -> `PENDING_EVALUATION`
  - `PENDING_EVALUATION` -> `EVALUATION`, `ONGOING` (logbook reopen)
  - `EVALUATION` -> `ONGOING`, `GRADED`, `COMPLETED`, `REJECTED`
  - `GRADED` -> `COMPLETED`, `REJECTED`
- **Terminal states (`TERMINAL_INTERNSHIP_STATUSES`):** `COMPLETED`, `REJECTED`, `WITHDRAWN` (no outgoing transitions; `Internship.update()` forbids unlocking terminal records).
- **Legacy PostgreSQL enum values (no outgoing transitions):** `APPLIED`, `REVISION`, `APPROVED`, `CANCELLED` (retained strictly for database enum backward compatibility).
- Every transition records an `InternshipStatusHistory` entry and transactional outbox notifications where applicable.

## Department scoping & authentication

- `AuthGuard` is registered globally via `APP_GUARD` (fail-closed); public routes require explicit `@Public()` metadata.
- `CsrfGuard` skips CSRF validation only when `AuthGuard` explicitly authenticated the request via a valid Bearer token (`request.authMethod === 'bearer'`), preventing cookie + dummy-Bearer bypasses.
- Students can read and mutate only their own records. Academic and administrative users are scoped to their assigned department at the use-case/repository boundary; client-supplied department IDs are never trusted for authorization.
- Public employer and verification endpoints use opaque, SHA-256-hashed expiring tokens and return masked projections (`PublicVerificationMapper` masks both student name and student number).

## Testing separation

- **Unit suite (`backend`: `npm run test:unit`):** Runs all pure domain, application, controller, mapper, module-wiring, and AST architecture specs excluding `src/**/*.integration.spec.ts` (strictly DB-free).
- **Integration suite (`backend`: `npm run test:integration`):** Runs `src/**/*.integration.spec.ts` against an isolated test PostgreSQL database (`imas_test` on port `15442`) and isolated storage.

## Frontend boundaries

The React application (`"strict": true` in `tsconfig.app.json`) keeps role/domain features under `frontend/src/features/<feature>/` with root barrel entry points (`index.ts`), shared UI primitives under `components/ui/`, shared helpers/permissions under `lib/`, and route shells under `layout/` and `routes/`. `frontend/src/architecture/dependency-boundaries.test.ts` enforces zero cross-feature deep imports and zero upward layer inversions. TanStack Query owns server state with centralized department-scoped invalidation (`department-query-scope.ts`); URL query parameters own list filters, sorting, and pagination.

## Future / deferred enterprise items

The following architectural capabilities are intentionally deferred until institutional deployment requirements call for them:
- **Multi-replica distributed cache & throttling:** Introduce an `ICacheService` port backed by Redis for shared `MAINTENANCE_MODE` / system-config caching and Redis-backed `ThrottlerStorage` before running multiple backend replicas.
- **University SSO / OIDC / LDAP integration:** Introduce an `IIdentityProvider` port, make `users.password_hash` nullable with `external_id` / `auth_provider` columns, and relax the local password invariant in `User` when integrating with university identity providers.
- **Alternative RDBMS or PDF engines:** PostgreSQL dialect features (`ILIKE`, `jsonb`, `FOR UPDATE SKIP LOCKED`, `23505` unique constraint handling) are encapsulated inside `infrastructure/repositories/`, and Typst template compilation (`v0.15.1`) is encapsulated behind `IPdfCompiler`; swapping either engine requires writing new infrastructure adapters (and translating `.typ` templates if replacing Typst).
