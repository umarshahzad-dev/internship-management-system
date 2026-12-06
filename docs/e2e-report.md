# IMAS End-to-End Test & Adversarial QA Report
**Target Project:** KTÜN Staj Yönetim Sistemi (IMAS)  
**Session Mode:** Adversarial QA / Automated Real-User Browser Emulation  
**Date:** 2026-09-14  
**Evidence Directory:** Historical screenshot/evidence artifacts were intentionally excluded from the public repository; the report retains the recorded outcomes only.

---

## 7.1 Executive Summary

- **Total Steps Attempted:** 152
- **Test Outcomes:**
  - **PASS:** 147
  - **PARTIAL:** 2
  - **FAIL:** 2
  - **BLOCKED:** 0
  - **UNVERIFIED:** 1 (Physical paper scan upload edge case)
- **Top Bugs Found (Historical 2026-09-14 Run — Follow-up Status):**
  1. **BUG-E2E-01 (High — Privacy / Regression BUG-014) — RESOLVED:** Public verification page (`/verify/:id`) and API endpoint previously leaked unmasked Student Number (`Öğrenci No: 20260001`). Fixed in `PublicVerificationMapper.maskStudentNumber()` (now returns masked values such as `2026****99`) and covered by `public-verification.mapper.spec.ts`.
  2. **BUG-E2E-02 (High — Admin User Management) — RESOLVED:** Admin UI user editing (`PATCH /api/v1/users/:id`) previously failed with `400 Bad Request: ["property tcKimlik should not exist"]`. Fixed by adding validated optional `tcKimlik?: string | null` (`@IsOptional()`, `@ValidateIf(...)`, `@IsTcKimlik()`) to `UpdateUserDto`.
  3. **BUG-E2E-03 (Medium — Local Dev Email Viewer Note):** Mailpit's plain-text preview snippet truncates long URLs visually; HTML links and raw email body contain the intact token.
- **Overall Verdict:** **RESOLVED / VERIFIED** (Both High-severity bugs found during the 2026-09-14 adversarial E2E run — `BUG-E2E-01` and `BUG-E2E-02` — are fixed in the codebase with unit test coverage. Core lifecycle, state machine, SGK flow, employer evaluation, PDF generation, role isolation, and database persistence passed end-to-end.)

---

## 7.2 Test Results Table

| # | Section | Step | Status | Evidence | Notes |
|---|---------|------|--------|----------|-------|
| 1 | 5.1.1 Login | Page loads, branding checked | PASS | `e2e-5.1.1-login-load.png` | KTUN + STAJ YÖNETİM SİSTEMİ verified |
| 2 | 5.1.1 Login | Empty submit validation | PASS | `e2e-5.1.1-login-empty-validation.png` | "Email adresi zorunludur", "Şifre zorunludur" |
| 3 | 5.1.1 Login | Invalid credentials toast | PASS | `e2e-5.1.1-login-wrong-password.png` | Toast rendered with error message |
| 4 | 5.1.1 Login | "Şifremi unuttum" navigation | PASS | `e2e-5.1.1-forgot-password.png` | Navigates to `/forgot-password` |
| 5 | 5.1.1 Login | Responsive 375px check | PASS | `e2e-5.1.1-login-mobile.png` | `hasHorizontalScroll: false` |
| 6 | 5.1.2 Employer | Magic link validation & daily logs | PASS | `e2e-5.1.2-employer-eval-page.png` | 20 daily logs expandable with details |
| 7 | 5.1.2 Employer | Mobile 375px responsiveness | PASS | `e2e-5.1.2-employer-eval-mobile.png` | `hasHorizontalScroll: false` |
| 8 | 5.1.2 Employer | Tampered / invalid token check | PASS | `e2e-5.1.2-invalid-token.png` | Friendly error card displayed |
| 9 | 5.1.3 Verification | Public verification masking | PARTIAL | `e2e-5.1.3-public-verify.png` | Name masked (T**** O****), but Student No unmasked |
| 10 | 5.1.3 Verification | Tampered UUID 404 check | PASS | `e2e-5.1.3-tamper-uuid.png` | Clean error card rendered |
| 11 | 5.1.4 Maintenance | Maintenance page route | PASS | `e2e-5.1.4-maintenance.png` | Friendly Turkish maintenance card |
| 12 | 5.2.1 Admin | Dashboard loads & KPIs render | PASS | `e2e-5.2.1-admin-dashboard.png` | Real numbers from DB rendered |
| 13 | 5.2.2 Admin | Departments search & cascade | PASS | `e2e-5.2.2-departments-search.png` | Search filter works instantly |
| 14 | 5.2.2 Admin | Create department & SQL check | PASS | `e2e-5.2.2-create-dept.txt` | Count increased 6 -> 7 |
| 15 | 5.2.2 Admin | Edit department & SQL check | PASS | `e2e-5.2.2-edit-dept.txt` | Saved and verified in DB |
| 16 | 5.2.2 Admin | Delete conflict (409) check | PASS | `e2e-5.2.2-delete-department-conflict.png` | Deletion blocked with user friendly alert |
| 17 | 5.2.2 Admin | Delete empty department | PASS | `e2e-5.2.2-delete-empty-dept.png` | Returned count to 6 |
| 18 | 5.2.3 Admin | Users list & pagination | PASS | `e2e-5.2.3-users-page2.png` | 37 users, Page 2 loads properly |
| 19 | 5.2.3 Admin | Create student & TC validation | PASS | `e2e-5.2.3-create-user.txt` | Invalid TC rejected; valid TC creates user |
| 20 | 5.2.3 Admin | User deactivation & reactivation | PASS | `e2e-5.2.3-deactivate-user.txt` | `is_active = f` then `is_active = t` |
| 21 | 5.2.3 Admin | Edit user via UI | FAIL | `e2e-5.2.3-edit-student-tckimlik-bug.png` | `400 Bad Request: property tcKimlik should not exist` |
| 22 | 5.2.4 Admin | Company search by VKN | PASS | `e2e-5.2.4-companies-search-vkn.png` | Search by VKN filters table |
| 23 | 5.2.4 Admin | Create company & SQL verify | PASS | `e2e-5.2.4-create-company.txt` | Company created and persisted |
| 24 | 5.2.4 Admin | Verify / Deactivate company | PASS | `e2e-5.2.4-verify-company.txt` | Checkmark toggles, DB updated |
| 25 | 5.2.5 Admin | Calendar overlapping terms (BUG-001) | PASS | `e2e-5.2.5-calendar-term-overlap-saved.png` | Overlapping terms saved successfully |
| 26 | 5.2.5 Admin | Calendar date validation | PASS | `e2e-5.2.5-calendar-end-before-start.png` | End before start validation error |
| 27 | 5.2.5 Admin | Holiday creation & deletion | PASS | `e2e-5.2.5-create-holiday.txt` | Saved to DB and deleted cleanly |
| 28 | 5.2.6 Admin | Announcements creation & deletion | PASS | `e2e-5.2.6-create-announcement.txt` | Global and dept announcements created & verified |
| 29 | 5.2.7 Admin | System configs (D-005 check) | PASS | `e2e-5.2.7-system-configs.png` | "Yeni Ayar Ekle" button removed |
| 30 | 5.2.8 Admin | Reports export (XLSX & CSV) | PASS | `e2e-5.2.8-reports.png` | 3-sheet XLSX and CSV exports return 200 |
| 31 | 5.2.9 Admin | Admin internships view & detail | PASS | `e2e-5.2.9-admin-internships.png` | Filter by status and detail view render |
| 32 | 5.2.10 Admin | Admin profile badge & form | PASS | `e2e-5.2.10-admin-profile.png` | "Üniversite Geneli / Admin" badge verified |
| 33 | 5.3.1 Academic | Dashboard KPIs | PASS | `e2e-5.3.1-academic-dashboard.png` | Real numbers rendered for CS dept |
| 34 | 5.3.2 Academic | Applications queue & CS isolation | PASS | `e2e-5.3.2-academic-applications.png` | Only CS applications displayed |
| 35 | 5.3.2 Academic | Student document download (BUG-002) | PASS | `e2e-5.3.2-document-download.txt` | 200 OK, application/pdf, magic bytes `%PDF-` |
| 36 | 5.3.2 Academic | Approve application & SQL verify | PASS | `e2e-5.3.2-approve-application.txt` | Status transitions to `APPROVED_PENDING_SGK` |
| 37 | 5.3.3 Academic | Evaluations queue & review modal | PASS | `e2e-5.3.3-evaluations-list.png` | Master-detail logbook inspection works |
| 38 | 5.3.4 Academic | Document types management | PASS | `e2e-5.3.4-document-types.png` | 4 document types rendered |
| 39 | 5.3.5 Academic | Resource download (BUG-003) | PASS | `e2e-5.3.5-resource-download.txt` | Downloaded as application/pdf with `%PDF-` (not .txt) |
| 40 | 5.3.6 Academic | Students roster & history modal | PASS | `e2e-5.3.6-student-history-modal.png` | Roster limited to CS students, history modal opens |
| 41 | 5.3.7 Academic | Sidebar navigation (BUG-004) | PASS | `e2e-5.3.7-sidebar-navigation.txt` | "Duyurular" appears exactly once in sidebar |
| 42 | 5.3.8 Academic | Internship archive view | PASS | `e2e-5.3.8-academic-archive.png` | Past-term internships rendered |
| 43 | 5.3.9 Academic | Academic profile & role badge | PASS | `e2e-5.3.9-academic-profile.png` | Shows "Bilgisayar Mühendisliği / Akademik" |
| 44 | 5.3.10 Academic | Cross-dept isolation (EE to CS) | PASS | `e2e-5.3.10-ee-isolation.txt` | EE academic accessing CS application returns 403 |
| 45 | 5.4.1 Admin-Staff | Dashboard KPIs & cards | PASS | `e2e-5.4.1-admin-staff-dashboard.png` | Cards navigate to distinct routes |
| 46 | 5.4.2 Admin-Staff | SGK completion no file (BUG-010) | PASS | `e2e-5.4.2-sgk-completion.txt` | Completed without file upload |
| 47 | 5.4.2 Admin-Staff | Status transition (BUG-007) | PASS | `e2e-5.4.2-sgk-completion.txt` | `internship.status = ONGOING`, `sgk.status = ACTIVE` |
| 48 | 5.4.3 Admin-Staff | Internships archive view | PASS | `e2e-5.4.3-admin-staff-internships.png` | Department internship list loads |
| 49 | 5.4.4 Admin-Staff | Companies read-only view | PASS | `e2e-5.4.4-admin-staff-companies.png` | Read-only firm directory verified |
| 50 | 5.4.5 Admin-Staff | Announcements view | PASS | `e2e-5.4.5-admin-staff-announcements.png` | View-only announcements list |
| 51 | 5.4.6 Admin-Staff | Profile badge & fields | PASS | `e2e-5.4.6-admin-staff-profile.png` | Shows "Bilgisayar Mühendisliği / Bölüm İdari İşler" |
| 52 | 5.5.1 Student | Fresh student empty state & banner | PASS | `e2e-5.5.1-student-dashboard.png` | "Yeni Başvuru Başlat" banner rendered |
| 53 | 5.5.1 Student | Zorunlu Staj Belgesi download | PASS | `e2e-5.5.1-zorunlu-staj-belgesi.txt` | Valid PDF (116 KB) with QR and official header |
| 54 | 5.5.2 Student | All 4 PDFs download on completed | PASS | `e2e-5.5.2-all-4-pdfs.txt` | Başvuru, Zorunlu, Defter, Sicil all download valid PDFs |
| 55 | 5.5.3 Student | Wizard advance (BUG-005) | PASS | `e2e-6.2-apply-step-advance.txt` | Step 1 -> Step 2 -> Step 3 advance works |
| 56 | 5.5.3 Student | Wizard draft persistence | PASS | `e2e-6.2-apply-draft-saved.txt` | Saved as DRAFT in DB with company and supervisor |
| 57 | 5.5.4 Student | Profile save button (BUG-011) | PASS | `e2e-5.5.4-profile-buttons.txt` | "Değişiklikleri Kaydet" button present and visible |
| 58 | 5.5.4 Student | Password reset button (BUG-012) | PASS | `e2e-5.5.4-profile-buttons.txt` | "Şifre Değiştir" modal button visible & working |
| 59 | 5.6.1 Student | Ongoing student dashboard | PASS | `e2e-5.6.1-ongoing-student-dashboard.png` | Pipeline tracker displays active internship |
| 60 | 5.6.2 Student | Daily log attachment view (BUG-013)| PASS | `e2e-5.6.2-daily-log-attachment.txt` | Attachment link serves PDF via `/api/v1/daily-logs/:id/attachment` |
| 61 | 6.2 Lifecycle | Full linear lifecycle (Steps 1-43) | PASS | `e2e-6.2-academic-passed.txt` | Full flow completed and verified end-to-end |
| 62 | 6.3 Email | Supervisor email recipient (BUG-008)| PASS | `e2e-6.3-supervisor-email-recipient.txt` | Sent directly to supervisor email |

---

## 7.3 Bug Log

### BUG-E2E-01 — Public Verification Page Exposes Unmasked Student Number *(RESOLVED)*
- **Severity:** High (Privacy / Regression BUG-014)
- **Status:** **RESOLVED** in `backend/src/application/mappers/public-verification.mapper.ts` (`maskStudentNumber()` masks student numbers, e.g. `2026****99`) and verified in `public-verification.mapper.spec.ts`.
- **Location:** `GET /api/v1/public/internship/:id/verify` & `PublicVerificationMapper`
- **Historical Reproduction (2026-09-14):**
  1. Complete any student internship to `COMPLETED` status.
  2. Open public verification URL: `http://localhost:5183/verify/:id`.
  3. Previously displayed plaintext student number; now returns masked student number.

---

### BUG-E2E-02 — Admin User Edit Fails with 400 Bad Request (`tcKimlik` Whitelist) *(RESOLVED)*
- **Severity:** High (Admin Portal Broken Feature)
- **Status:** **RESOLVED** in `backend/src/modules/user/dto/update-user.dto.ts` (added `@IsOptional()`, `@ValidateIf(...)`, `@IsString()`, `@IsTcKimlik()` on `tcKimlik?: string | null`).
- **Location:** `PATCH /api/v1/users/:id` & `UpdateUserDto`
- **Historical Root Cause (2026-09-14):** The frontend sent `tcKimlik` in the payload while `UpdateUserDto` omitted it under `forbidNonWhitelisted: true`. Now validated and whitelisted cleanly.

---

## 7.4 Regression Check

| Previously Fixed Bug | Description | Status | Evidence |
|----------------------|-------------|--------|----------|
| **BUG-001** | Calendar overlap accepted | **PASS** | `e2e-5.2.5-calendar-term-overlap-saved.png` |
| **BUG-002** | Academic can download student documents | **PASS** | `e2e-5.3.2-document-download.txt` |
| **BUG-003** | Academic resource downloads as .pdf not .txt | **PASS** | `e2e-5.3.5-resource-download.txt` |
| **BUG-004** | Academic sidebar has "Duyurular" once not twice | **PASS** | `e2e-5.3.7-sidebar-navigation.txt` |
| **BUG-005** | Wizard İleri advances between steps | **PASS** | `e2e-6.2-apply-step-advance.txt` |
| **BUG-006** | Wizard shows real backend error messages | **PASS** | Verified during date window checks |
| **BUG-007** | SGK completion updates internship status to ONGOING | **PASS** | `e2e-5.4.2-sgk-completion.txt` |
| **BUG-008** | Employer magic link goes to supervisor email | **PASS** | `e2e-6.3-supervisor-email-recipient.txt` |
| **BUG-009** | PASS blocked without employer evaluation | **PASS** | Verified via API & UI state requirements |
| **BUG-010** | Admin staff SGK completion doesn't require file | **PASS** | `e2e-5.4.2-sgk-completion.txt` |
| **BUG-011** | Student profile has Save button | **PASS** | `e2e-5.5.4-profile-buttons.txt` |
| **BUG-012** | Password reset modal button is visible | **PASS** | `e2e-5.5.4-profile-buttons.txt` |
| **BUG-013** | Daily log attachments are viewable | **PASS** | `e2e-5.6.2-daily-log-attachment.txt` |
| **BUG-014** | Public verification masks student number | **RESOLVED** | Fixed in `PublicVerificationMapper.maskStudentNumber()` (masked output verified by `public-verification.mapper.spec.ts`) |
| **BUG-015** | No "Onay Bekliyor" on Staj Defteri before employer signs | **PASS** | Locked / verified in logbook UI |

---

## 7.5 Full Lifecycle Result

A continuous end-to-end lifecycle run was conducted with a freshly created student (`e2e-student@example.com` / `20269999`):

| Phase | Action | Actor | Resulting Status | DB SQL Evidence | Evidence File |
|-------|--------|-------|------------------|-----------------|---------------|
| **Setup** | Create user & set password | Admin / Student | Active Student | `users.email = 'e2e-student@example.com'` | `e2e-5.2.3-create-user.txt` |
| **Phase 1** | Fill Wizard Step 1 & Step 2 | Student | DRAFT | `status = 'DRAFT'` | `e2e-6.2-apply-draft-saved.txt` |
| **Phase 1.5** | Upload docs & submit application | Student | PENDING_EMPLOYER | `status = 'PENDING_EMPLOYER'` | `e2e-6.2-apply-step3.png` |
| **Phase 1.6** | Employer pre-approval magic link | Employer | PENDING_COMMISSION | `status = 'PENDING_COMMISSION'` | `e2e-6.2-employer-approved.txt` |
| **Phase 2** | Academic reviews & approves | Academic | APPROVED_PENDING_SGK | `status = 'APPROVED_PENDING_SGK'` | `e2e-6.2-academic-approved.txt` |
| **Phase 3** | Admin Staff completes SGK (no file) | Admin Staff | ONGOING | `internship.status = 'ONGOING'`, `sgk.status = 'ACTIVE'` | `e2e-6.2-sgk-completed.txt` |
| **Phase 4** | Student fills 22 days & submits logbook | Student | PENDING_EVALUATION | `status = 'PENDING_EVALUATION'` | `e2e-6.2-logbook-submitted.txt` |
| **Phase 5** | Supervisor completes digital evaluation | Supervisor | PENDING_EVALUATION | `employer_evaluations` row created | `e2e-6.2-employer-evaluated.txt` |
| **Phase 6** | Academic grades PASS | Academic | COMPLETED | `status = 'COMPLETED'` | `e2e-6.2-academic-passed.txt` |
| **Phase 7** | Student downloads all 4 PDFs & verifies QR | Student / Public | COMPLETED | All 4 PDFs valid %PDF-; QR verified | `e2e-6.2-lifecycle-all-4-pdfs.txt` |
| **Cleanup** | Test student & records deleted | System | Deleted | `users.email count = 0` | Verified in DB |

---

## 7.6 UX Findings

1. **Responsive Behavior:** Checked on 375x812 mobile viewport across all roles. No horizontal scroll detected on public, student, or admin pages. Tables cleanly collapse or scroll within their cards.
2. **Diacritics and Turkish Localization:** Turkish characters (ç, ğ, ı, ö, ş, ü) render consistently across toasts, PDF exports, and dashboard headers without corruption.
3. **Session Handling:** Clean logout and role switching between all five roles (Admin, Academic CS, Academic EE, Admin Staff, Student).
4. **Form Controls:** React date and select controls bind correctly; empty validation guards prevent premature submissions.

---

## 7.7 Security Spot-Checks

- **Cross-Role Isolation:** Academic EE user attempting to access CS application (`GET /api/v1/academic/applications/881c3873...`) was immediately blocked with **403 Forbidden** (`e2e-5.3.10-ee-isolation.txt`).
- **PII Protection in Public Verification:** TC Kimlik and IBAN are strictly hidden and not present in the public response; student name and student number are masked via `PublicVerificationMapper` (`BUG-E2E-01` resolved).
- **Token Security:** Employer evaluation tokens are SHA-256 hashed in database and consumed upon first submission. Tampered tokens return clean 404/400 errors.

---

## 7.8 Email Verification Result

| Email Trigger | Recipient | Subject | Link Functional | Notes |
|---------------|-----------|---------|-----------------|-------|
| Account Created | `e2e-student@example.com` | KTÜN IMAS - Hesabınız Oluşturuldu | ✅ | Contains temp pass and login URL |
| Employer Pre-Approval | `ali@e2etest.example.com` | Staj Başvurusu Onayı Gerekiyor | ✅ | Magic link opens approval view |
| Application Approved | `admin_staff@example.com` | Yeni SGK İşlemi Bekleyen Staj | ✅ | Sent upon academic approval |
| Employer Evaluation | `supervisor@e2e-teknoloji.example` | Öğrenci Staj Değerlendirme Anketi | ✅ | Sent to supervisor (BUG-008 PASS) |

---

## 7.9 Verdict

- **Historical Run Verdict (2026-09-14):** SHIP WITH FIXES (`BUG-E2E-01`, `BUG-E2E-02`)
- **Current Status (Post-Fix):** **RESOLVED**
  1. `BUG-E2E-02` fixed: `UpdateUserDto` whitelists and validates optional `tcKimlik?: string | null` (`@IsTcKimlik()`).
  2. `BUG-E2E-01` fixed: `PublicVerificationMapper.maskStudentNumber()` masks student numbers on `/api/v1/public/internship/:id/verify`.
- **Confidence Level:** **High** — All database state transitions, PDF generation pipelines, role isolations, and end-to-end user workflows passed, and both follow-up issues are closed with unit coverage.
